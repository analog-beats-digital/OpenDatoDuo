// Usage: node test_windows.cjs LOADER. The pretend DUO follows Windows' limits.
const {chromium}=require('playwright-core');const assert=require('assert/strict');
const path=require('node:path');const loader=process.argv[2];
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});let bad=0;
 async function run(name,setup,act){
  const p=await b.newPage();p.setDefaultTimeout(30000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript({path:path.join(__dirname,'fake_duo.js')});await p.addInitScript({path:path.join(__dirname,'fake_windows.js')});
  await p.addInitScript(()=>{const l=window.setTimeout;window.setTimeout=(f,ms,...a)=>ms===0?queueMicrotask(()=>f(...a)):l(f,ms,...a)});
  await p.route('https://raw.githubusercontent.com/**',r=>r.fulfill({path:loader,headers:{'Access-Control-Allow-Origin':'*'}}));
  await p.goto(require('node:url').pathToFileURL(path.join(__dirname,'../docs/index.html')).href);
  // Start with the real firmware bytes in the pretend DUO's flash.
  const flash=k=>p.evaluate(async k=>{const i=await firmware(k);fake.memory=new Uint8Array(1200000).fill(255);fake.memory.set(i)},k);
  await flash('restore');await p.click('[data-tab=install]');
  const h={p,flash,status:()=>p.textContent('#status'),mode:()=>p.textContent('#mode'),
   btn:t=>p.getByRole('button',{name:t,exact:true}).click(),
   go:async(which)=>{await h.btn('Check my DUO');await h.start(which)},
   start:async(which)=>{await h.btn(which);if(await p.locator('#printed').count())await p.fill('#printed','6001');for(const c of await p.locator('#form input[type=checkbox]').all())await c.check();await p.click('#yes')},
   connect:async()=>{},
   end:()=>p.waitForFunction(()=>document.querySelector('#install progress').hidden,null,{timeout:60000}),
   says:re=>p.waitForFunction(r=>new RegExp(r).test(document.querySelector('#status').textContent),re.source),
   w:()=>p.evaluate(()=>({...win,stage:fake.stage,asked:fake.asked}))};
  try{if(setup)await p.evaluate(setup);await act(h);assert.deepEqual(errs,[]);console.log('PASS',name)}
  catch(e){bad++;console.log('FAIL',name,'|',await h.mode(),'|',await h.status(),'|',e.message.slice(0,300))}
  await p.close()}
 const clean=async h=>{const w=await h.w();assert.equal(w.erases,0);assert.equal(w.writes,0)};
 await run('install then restore, no WebUSB used',null,async h=>{
  const before=await h.w();await h.go('Install OpenDatoDuo');await h.end();assert.match(await h.status(),/Verified on restart.*alpha/);
  assert.equal((await h.w()).asked-before.asked,2);
  let w=await h.w();assert.equal(w.usbTried,0);assert.equal(w.erases,1);assert(w.writes>900);
  assert(await h.p.evaluate(async()=>{const i=await firmware('install');return same(fake.memory.subarray(0,i.length),i)}));
  await h.btn('Check again');await h.start('Restore Dato 2.3.0-rc1');await h.end();assert.match(await h.status(),/Verified on restart.*2\.3\.0-rc1/)});
 for(const [n,at] of [['first',0],['version text',79750],['last',83191]])await run('refuses firmware differing in one byte ('+n+')',null,async h=>{
  await h.p.evaluate(at=>fake.memory[at]^=1,at);await h.go('Install OpenDatoDuo');await h.connect();await h.end();
  assert.match(await h.status(),/not running an exact copy of Dato/);await clean(h);await h.p.waitForFunction(()=>fake.stage==='duo')});
 // Put sounds in the reserved space of the pretend DUO's flash, as a working DUO would hold them.
 const sounds=h=>h.p.evaluate(()=>{const {at,frames}=images.install.pads,v=new DataView(fake.memory.buffer);v.setUint32(at,frames,true);v.setUint32(at+4,500,true);for(let i=at+8;i<at+8+4*frames;i++)fake.memory[i]=i*7});
 for(const which of ['Install OpenDatoDuo','Restore Dato 2.3.0-rc1'])await run('accepts a DUO that holds custom sounds: '+which,null,async h=>{
  await h.flash('install');await sounds(h);await h.go(which);await h.end();assert.match(await h.status(),/Verified on restart/);assert.equal((await h.w()).erases,1);
  if(/^Install/.test(which))assert(await h.p.evaluate(async()=>{const i=await firmware('install');return same(fake.memory.subarray(0,i.length),i)}))});
 for(const [where,shift] of [['before','-1'],['after','size']])await run('refuses one changed byte just '+where+' the custom sounds',null,async h=>{
  await h.flash('install');await sounds(h);await h.p.evaluate(s=>{const {at,frames}=images.install.pads;fake.memory[s==='size'?at+8+4*frames:at-1]^=1},shift);
  await h.go('Install OpenDatoDuo');await h.end();assert.match(await h.status(),/not running/);await clean(h);await h.p.waitForFunction(()=>fake.stage==='duo')});
 await run('writes own pad sounds, then rescues a stopped one',null,async h=>{
  await h.p.evaluate(()=>{ownPads[0]={name:'x',pcm:Int16Array.from({length:33075},(_,i)=>i-16000)}});
  await h.go('Install OpenDatoDuo');await h.end();assert.match(await h.status(),/Verified on restart.*alpha/);
  assert(await h.p.evaluate(async()=>same(fake.memory,await withPads(await firmware('install')))&&await digest(blanked(fake.memory,images.install.pads))===images.install.sha256));
  await h.p.evaluate(()=>{const t=setInterval(()=>{if(win.erases>1){fake.mode='unplug';clearInterval(t)}},1)});
  await h.btn('Check again');await h.start('Install OpenDatoDuo');await h.end();assert.match(await h.status(),/did not finish/);
  await h.p.evaluate(()=>{fake.mode='ok';if(fake.stage==='gone')fake.go('rom')});
  await h.btn('Rescue my DUO');for(const c of await h.p.locator('#form input[type=checkbox]').all())await c.check();await h.p.click('#yes');
  await h.end();assert.match(await h.status(),/Verified on restart.*2\.3\.0-rc1/)});
 await run('refuses restore over stock',null,async h=>{await h.go('Restore Dato 2.3.0-rc1');await h.connect();await h.end();assert.match(await h.status(),/not running an exact copy of OpenDatoDuo/);await clean(h)});
 for(const which of ['Install OpenDatoDuo','Restore Dato 2.3.0-rc1'])await run('older release: '+which,null,async h=>{
  await h.p.evaluate(async()=>{const old=(await firmware('install')).slice(0,900000);old[500]^=1;Object.assign(images.older[0],{size:old.length,sha256:await digest(old)});fake.memory.set(old)});
  await h.go(which);await h.end();assert.match(await h.status(),/Verified on restart/);assert.equal((await h.w()).erases,1)});
 // The release before this one, with the owner's sounds in it. A changed byte outside them still stops it.
 for(const [name,harm] of [['updates',false],['refuses a changed copy of',true]])await run(name+' an older release that holds custom sounds',null,async h=>{
  await h.p.evaluate(async harm=>{const old=(await firmware('install')).slice(),o=images.older.at(-1);old[500]^=1;const {at,frames}=o.pads=images.install.pads;
   Object.assign(o,{size:old.length,sha256:await digest(old)});for(let i=at;i<at+8+4*frames;i++)old[i]=i*7;if(harm)old[at-1]^=1;fake.memory.set(old)},harm);
  await h.go('Install OpenDatoDuo');await h.end();
  if(harm){assert.match(await h.status(),/not running/);await clean(h)}else{assert.match(await h.status(),/Verified on restart/);assert.equal((await h.w()).erases,1)}});
 await run('names other MIDI devices when no DUO',()=>{win.ports=['Launchkey']},async h=>{await h.btn('Check my DUO');await h.says(/lists: Launchkey/)});
 await run('refuses two DUOs',()=>{win.ports=['Dato DUO','2- Dato DUO']},async h=>{await h.btn('Check my DUO');await h.says(/More than one/)});
 await run('MIDI permission denied',()=>{win.midiDenied=true},async h=>{await h.btn('Check my DUO');await h.says(/permission/)});
 await run('locked chip',()=>{fake.mode='locked'},async h=>{await h.go('Install OpenDatoDuo');await h.end();assert.match(await h.status(),/locked/);await clean(h)});
 for(const mode of ['writefail','corrupt','unplug'])await run(mode+' then rescue',null,async h=>{
  // Corrupt readback only applies after the first check, so switch it on at the erase.
  await h.p.evaluate(m=>{const t=setInterval(()=>{if(win.erases){fake.mode=m;clearInterval(t)}},1)},mode);
  await h.go('Install OpenDatoDuo');await h.connect();await h.end();assert.match(await h.status(),/did not finish/);
  await h.p.evaluate(()=>{fake.mode='ok';if(fake.stage==='gone')fake.go('rom')});
  await h.btn('Rescue my DUO');for(const c of await h.p.locator('#form input[type=checkbox]').all())await c.check();await h.p.click('#yes');
  await h.end();assert.match(await h.status(),/Verified on restart.*2\.3\.0-rc1/)});
 await b.close();process.exitCode=bad?1:0})();
