// Run after rendering both pages. All device APIs are replaced before startup.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const pageURL=name=>pathToFileURL(path.join(__dirname,'../docs',name+'.html')).href;
const loader=process.argv[2];
const errors=[];
// A small WAV made of one tone, for the Sounds tab. Quiet seconds come first.
const wav=(hz,seconds,{level=.5,quiet=0,rate=44100}={})=>{
 const n=Math.round((seconds+quiet)*rate),b=Buffer.alloc(44+n*2);
 b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=Math.round(quiet*rate);i<n;i++)b.writeInt16LE(Math.round(32767*level*Math.sin(2*Math.PI*hz*i/rate)),44+i*2);
 return b
};
const give=(p,i,name,buffer)=>p.setInputFiles('#padCard'+i+' input[type=file]',{name,mimeType:'audio/wav',buffer});
const padSays=(p,i,re)=>p.waitForFunction(([i,re])=>new RegExp(re).test(document.querySelector('#padCard'+i+' .padStatus').textContent),[i,re.source]);

async function padTests(p){
 await p.click('[data-tab=play]');await p.click('#ring button:nth-of-type(2)');
 assert.equal(await p.textContent('#left'),'ZEureka');assert.equal(await p.textContent('#right'),'XYoo-bip');
 await p.click('[data-tab=sounds]');
 await give(p,0,'<b>Doorbell</b>.wav',wav(700,4,{quiet:1}));await padSays(p,0,/^Saved/);
 let own=await p.evaluate(()=>({n:ownPads[1][0].pcm.length,name:ownPads[1][0].name,peak:Math.max(...ownPads[1][0].pcm),start:+document.querySelector('[data-trim=start]').value}));
 assert.equal(own.name,'<b>Doorbell</b>');assert.equal(own.n,33075);assert(own.peak>5000&&own.peak<=22000);assert(own.start>.95&&own.start<1.01);
 await p.fill('#padCard0 [data-trim=length]','0.5');assert.equal(await p.evaluate(()=>ownPads[1][0].pcm.length),11025);
 // Bad files leave the pad alone.
 const kept=await p.evaluate(()=>localStorage.getItem('odd.pad0'));
 for(const [name,data,re] of [['song.txt',Buffer.from('not audio'),/can't read/],['quiet.wav',wav(700,1,{level:0}),/silent/],['tiny.wav',wav(700,.004),/too short/],['empty.wav',Buffer.alloc(0),/can't read/],['big.wav',Buffer.alloc(30e6+1),/too big/]]){
  await give(p,0,name,data);await padSays(p,0,re);assert.equal(await p.evaluate(()=>localStorage.getItem('odd.pad0')),kept)
 }
 // Trimming still works on the last good sound, and a short clip stays short.
 await give(p,1,'blip.wav',wav(1200,.2));await padSays(p,1,/^Saved/);assert(Math.abs(await p.evaluate(()=>ownPads[1][1].pcm.length)-4410)<150);
 await p.reload();assert.equal(await p.textContent('#left'),'Z<b>Doorbell</b>');assert.equal(await p.textContent('#right'),'Xblip');
 await p.keyboard.press('z');assert(await p.evaluate(()=>[...active.keys()].includes(10)&&cache.own10.length===11025));
 await p.click('#ring button:nth-of-type(5)');assert.equal(await p.textContent('#left'),'ZBullfrog');await p.click('#ring button:nth-of-type(2)');
 // Damaged saved sounds are ignored.
 await p.evaluate(()=>{localStorage.setItem('odd.pad0','{"name":"x","data":"AAAA"}');localStorage.setItem('odd.pad1',JSON.stringify({name:'x',data:btoa('a'.repeat(200000))}))});
 await p.reload();assert(!await p.evaluate(()=>anyOwn()));assert.equal(await p.textContent('#left'),'ZEureka');
 await p.click('[data-tab=sounds]');await give(p,0,'a.wav',wav(500,1));await padSays(p,0,/^Saved/);await p.click('#padCard0 [data-do=reset]');
 assert.equal(await p.evaluate(()=>localStorage.getItem('odd.pad0')),null);assert.equal(await p.textContent('#padCard0 .padName'),'Eureka');
 // Every voice has its own pair. Trimming one voice survives a visit to another.
 const show=n=>p.click('#padVoices button:nth-child('+n+')'),name=i=>p.textContent('#padCard'+i+' .padName');
 await show(5);assert.equal(await name(0),'Bullfrog');assert.equal(await name(1),'Cricket');await give(p,0,'moo.wav',wav(300,2));await padSays(p,0,/^Saved/);
 await show(1);assert.equal(await name(0),'Kick');assert(await p.isHidden('#padCard0 .trim'));await give(p,1,'tss.wav',wav(2500,.4));await padSays(p,1,/^Saved/);
 await show(5);assert.equal(await name(0),'moo');assert(await p.isVisible('#padCard0 .trim'));await p.fill('#padCard0 [data-trim=length]','0.5');
 assert.deepEqual(await p.evaluate(()=>ownPads.map(two=>two.map(o=>o?.pcm.length>0?o.name:0))),[[0,'tss'],[0,0],[0,0],[0,0],['moo',0],[0,0],[0,0],[0,0]]);
 assert.equal(await p.evaluate(()=>ownPads[4][0].pcm.length),11025);assert.equal(await p.locator('#padVoices .mine').count(),2);
 await p.reload();await p.click('[data-tab=play]');for(const [n,l,r] of [[1,'Kick','tss'],[2,'Eureka','Yoo-bip'],[5,'moo','Cricket']]){await p.click('#ring button:nth-of-type('+n+')');assert.equal(await p.textContent('#left'),'Z'+l);assert.equal(await p.textContent('#right'),'X'+r)}
 await p.keyboard.press('z');assert(await p.evaluate(()=>cache.own40?.length===11025));
 // All 16 at full length still fit in the browser's storage.
 assert(await p.evaluate(()=>voices.every((_,v)=>[0,1].every(i=>{ownPads[v][i]={name:'n'.repeat(18),pcm:new Int16Array(33075).fill(v*100+i+1)};return savePad(v,i)}))));
 await p.reload();assert(await p.evaluate(()=>voices.every((_,v)=>[0,1].every(i=>ownPads[v][i]?.pcm.length===33075&&ownPads[v][i].pcm[9]===v*100+i+1))));
 await p.evaluate(()=>localStorage.clear());await p.reload();await p.click('[data-tab=sounds]');
 // The microphone, using Chrome's built-in test beeps.
 await p.click('#padCard1 [data-do=record]');await padSays(p,1,/^Recording/);assert.equal(await p.locator('#padVoices button:disabled').count(),8);await p.waitForTimeout(2200);await p.click('#padCard1 [data-do=record]');
 await padSays(p,1,/^Saved/);assert(await p.evaluate(()=>ownPads[1][1].pcm.length>2000));assert.equal(await p.locator('#padVoices button:disabled').count(),0);
 await p.evaluate(()=>localStorage.clear());await p.reload();
 console.log('PASS own pad sounds: files, trim, bad files, saving, damage, reset and microphone')
}

async function installTests(p){
 await p.addInitScript({path:path.join(__dirname,'fake_duo.js')});
 // Respond to simulated HID events without nested timer throttling.
 await p.addInitScript(()=>{
  const later=window.setTimeout;
  window.setTimeout=(fn,ms,...a)=>ms===0?queueMicrotask(()=>fn(...a)):later(fn,ms,...a)
 });
 await p.route('https://raw.githubusercontent.com/**',r=>loader?
  r.fulfill({path:loader,headers:{'Access-Control-Allow-Origin':'*'}}):r.abort());
 await p.goto(pageURL('index'));
 assert(await p.evaluate(()=>window.fake?.stage==='duo' && Object.hasOwn(navigator,'usb') &&
  Object.hasOwn(navigator,'hid') && Object.hasOwn(navigator,'requestMIDIAccess')));
 const first=()=>p.click('#actions button:first-child');
 const status=()=>p.textContent('#status');
 const says=text=>p.waitForFunction(t=>document.querySelector('#status').textContent.includes(t),text);
 const checked=async(name)=>{
  await first();
  // An install goes straight to the risk questions. A restore waits for its button.
  await p.waitForFunction(()=>/check passed/.test(document.querySelector('#status').textContent));
  if(!await p.locator('#dialog').evaluate(d=>d.open))await (name?p.getByText(name,{exact:true}).click():first());
  if(await p.locator('#printed').count()){
   await p.fill('#printed','4999');
   for(const c of await p.locator('#form input[type=checkbox]').all())await c.check();
   assert(await p.isDisabled('#yes'));
   await p.fill('#printed','6001')
  }else await p.check('#form input[type=checkbox]');
  await p.click('#yes');
  await p.waitForSelector('#printed',{state:'detached'})
 };
 const done=async()=>{
  await p.waitForFunction(()=>document.querySelector('#install progress').hidden);
  assert.match(await status(),/Verified on restart/);
  assert(await p.isEnabled('[data-tab=play]'))
 };
 await p.click('[data-tab=install]');
 await p.evaluate(()=>fake.unit[7]='DUO_BRAINS_2.2');
 await first();await says('Brains 2.2');
 await p.evaluate(()=>{fake.unit[7]='DUO_BRAINS_2.1';fake.paired=false;fake.cancel=1});
 await first();await says('No DUO chosen');
 await first();await says(loader?'check passed':'download');
 if(loader)await p.keyboard.press('Escape');
 await p.evaluate(async()=>{
  const [d]=await navigator.usb.getDevices();
  const original=d.controlTransferIn;
  d.controlTransferIn=async()=>({status:'ok',data:new DataView(new Uint8Array([6,3,65,0]).buffer)});
  window.revert=()=>d.controlTransferIn=original
 });
 await p.getByText(loader?'Check again':'Check my DUO',{exact:true}).click();await says('Incomplete');
 await p.evaluate(()=>revert());
 if(!loader){
  await first();await p.waitForFunction(()=>/download/.test(document.querySelector('#status').textContent));
  assert(await p.evaluate(()=>!document.querySelector('#dialog').open && fake.stage==='duo'));
  console.log('PASS read-only checks and missing loader. Supply the loader file for simulated writes.');return
 }
 await p.evaluate(()=>{window.listDevices=navigator.hid.getDevices;navigator.hid.getDevices=async()=>[SDP,MBOOT]});
 await checked();await p.waitForFunction(()=>document.querySelector('#install progress').hidden);
 assert.match(await status(),/Multiple USB loaders/);
 assert(await p.evaluate(()=>!fake.memory && fake.stage==='duo'));
 await p.evaluate(()=>navigator.hid.getDevices=listDevices);
 // An older release can be updated in place, or put back to Dato's.
 await p.evaluate(()=>{fake.unit[4]='0.1.0-alpha.1';fake.unit[6]='od010a1'});
 await p.getByText('Check my DUO',{exact:true}).click();await says('check passed');
 if(await p.locator('#dialog').evaluate(d=>d.open))await p.keyboard.press('Escape');
 assert.deepEqual(await p.locator('#actions button').allTextContents(),['Update OpenDatoDuo','Restore Dato 2.3.0-rc1','Check again']);
 await p.evaluate(()=>{fake.unit[4]='2.3.0-rc1';fake.unit[6]='2faccfc3'});
 await p.getByText('Check again',{exact:true}).click();await p.waitForSelector('#printed');await p.keyboard.press('Escape');
 const asked=await p.evaluate(()=>fake.asked);
 await p.getByText('Install OpenDatoDuo',{exact:true}).click();await p.fill('#printed','6001');
 for(const c of await p.locator('#form input[type=checkbox]').all())await c.check();
 await p.click('#yes');await p.waitForFunction(()=>!document.querySelector('#install progress').hidden);
 assert(await p.isDisabled('[data-tab=songs]'));
 await done();assert.match(await status(),/alpha/);
 assert.equal(await p.evaluate(()=>fake.asked)-asked,2,'a known DUO needs two device lists and no extra buttons');
 await p.click('#actions button:last-child');
 await p.waitForFunction(()=>/check passed/.test(document.querySelector('#status').textContent));
 // Someone slow enough to use up the click, who also closes the first list.
 await p.evaluate(()=>{fake.slow=5500;fake.cancel=1});
 await p.getByText('Restore Dato 2.3.0-rc1',{exact:true}).click();await p.check('#form input[type=checkbox]');await p.click('#yes');
 await p.getByText('Connect to my DUO',{exact:true}).click();
 await p.getByText('Connect one more time',{exact:true}).click();
 await done();assert.match(await status(),/2.3.0-rc1/);
 await p.evaluate(()=>fake.slow=0);
 // Own pad sounds: only the reserved space may differ, and the DUO can still be changed again or restored.
 await p.click('[data-tab=sounds]');await give(p,0,'dog.wav',wav(600,3));await padSays(p,0,/^Saved/);await give(p,1,'cat.wav',wav(900,.3));await padSays(p,1,/^Saved/);
 await p.click('#toInstall');assert.match(await p.textContent('#padsLine'),/Ocarina left "dog", right "cat"\. All other/);
 const agree=async()=>{await p.waitForSelector('#printed');assert.match(await p.textContent('#dialog p'),/pads to install/i);await p.fill('#printed','6001');for(const c of await p.locator('#form input[type=checkbox]').all())await c.check();await p.click('#yes');await p.waitForSelector('#printed',{state:'detached'})};
 const flashed=()=>p.evaluate(async()=>{
  const clean=await firmware('install'),{at,size,frames}=images.install.pads,m=fake.memory,v=new DataView(m.buffer);let outside=0;
  for(let i=0;i<clean.length;i++)if(m[i]!==clean[i]&&(i<at||i>=at+size))outside++;
  const all=ownPads.flat(),count=all.map((_,i)=>v.getUint32(at+i*4,true));
  // The firmware's own decoder, from user_pads.h.
  const unpack=c=>{const u=~c&255,n=(((u&15)<<3)+132<<(u>>4&7))-132;return u&128?-n:n};
  return {size:m.length===clean.length,outside,count,sound:all.every((o,i)=>o?count[i]===o.pcm.length&&o.pcm.every((s,k)=>Math.abs(unpack(m[at+64+i*frames+k])-s)<=4+Math.abs(s)/30):!count[i])}
 });
 await p.getByText('Check again',{exact:true}).click();await agree();await done();
 let f=await flashed();assert(f.size&&f.sound);assert.equal(f.outside,0);assert.equal(f.count[2],33075);assert(f.count[3]>6000&&f.count[3]<7000);
 await p.click('[data-tab=sounds]');await p.click('#padCard0 [data-do=reset]');await p.click('#toInstall');
 await p.getByText('Check again',{exact:true}).click();await says('check passed');
 await p.getByText('Put my sounds on this DUO',{exact:true}).click();await agree();await done();
 f=await flashed();assert.equal(f.outside,0);assert.equal(f.count[2],0);assert(f.count[3]>6000&&f.sound);
 // Sixteen loud, full-length sounds, from the quietest value to the loudest.
 await p.evaluate(()=>{window.before=ownPads.map(two=>[...two]);voices.forEach((_,v)=>[0,1].forEach(i=>ownPads[v][i]={name:'s',pcm:Int16Array.from({length:33075-v*2-i},(_,k)=>k*(2*v+i+1)%65536-32768)}))});
 await p.getByText('Check again',{exact:true}).click();await says('check passed');await p.getByText('Put my sounds on this DUO',{exact:true}).click();await agree();await done();
 f=await flashed();assert(f.size&&f.sound);assert.equal(f.outside,0);assert(f.count.every((n,i)=>n===33075-i));await p.evaluate(()=>before.forEach((two,v)=>ownPads[v]=two));
 // A sound with an impossible length never reaches the DUO.
 for(const n of [10,33076]){
  await p.getByText('Check again',{exact:true}).click();await says('check passed');
  await p.evaluate(n=>{window.goodPad=ownPads[1][1];ownPads[1][1]={name:'bad',pcm:new Int16Array(n)};window.asked=fake.memory.slice()},n);
  await p.getByText('Put my sounds on this DUO',{exact:true}).click();await agree();await says('wrong length');
  assert(await p.evaluate(()=>{ownPads[1][1]=goodPad;return fake.stage==='duo'&&same(asked,fake.memory)}));
  await p.getByText('Check my DUO',{exact:true}).click();await says('check passed')
 }
 await p.getByText('Restore Dato 2.3.0-rc1',{exact:true}).click();await p.check('#form input[type=checkbox]');await p.click('#yes');await p.waitForFunction(()=>!document.querySelector('#install progress').hidden);
 await done();assert.match(await status(),/2.3.0-rc1/);assert(await p.evaluate(async()=>same(fake.memory,await firmware('restore'))));
 console.log('PASS own pad sounds on a pretend DUO: install, change, impossible lengths and restore');
 console.log('PASS browser installer guards, simulated write, byte comparison, restart, restore');
 await p.evaluate(()=>fake.mode='corrupt');
 await p.click('#actions button:last-child');
 await p.waitForSelector('#printed');await p.fill('#printed','6001');
 for(const c of await p.locator('#form input[type=checkbox]').all())await c.check();
 await p.click('#yes');
 await p.waitForFunction(()=>document.querySelector('#install progress').hidden);
 assert.match(await status(),/did not finish/);
 await p.evaluate(()=>fake.mode='ok');
 await first();
 for(const c of await p.locator('#form input[type=checkbox]').all())await c.check();
 await p.click('#yes');
 await done();assert.match(await status(),/2.3.0-rc1/);
 console.log('PASS corrupt readback blocked and simulated recovery verified')
}

// The loop keeps its voice and sliders. The keys get their own and never change the loop.
async function duetTests(p){
 await p.goto(pageURL('play'));
 const ring=i=>p.locator('#ring button').nth(i),code=()=>p.inputValue('#myCode');
 const hold=async(el,ms)=>{await el.scrollIntoViewIfNeeded();const b=await el.boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up()};
 const state=()=>p.evaluate(()=>({selected,loop:duet?.voice??null}));
 // Write down every sound that starts: which voice, whose slider, which note.
 const spy=()=>p.evaluate(()=>{window.heard=[];const real=solve;solve=(voice,k,hz)=>{heard.push([voice,k.wave,Math.round(hz)]);return real(voice,k,hz)}});
 await spy();
 await ring(4).click();await p.fill('#k-wave','900');await p.click('#run');const kept=await code();assert.match(kept,/^OD1-5-/);
 // A short press is still a tap. A second makes a duet, and letting go does nothing more.
 await hold(ring(1),700);assert.deepEqual(await state(),{selected:1,loop:null});await ring(4).click();assert.equal(await p.inputValue('#k-wave'),'900');
 await hold(ring(1),1150);assert.deepEqual(await state(),{selected:1,loop:4});
 assert.equal(await p.textContent('#run'),'Stop');assert.equal(await code(),kept);assert.equal(await p.inputValue('#soloVoice'),'1');
 assert(await p.isDisabled('#write'));assert.match(await p.textContent('#editHint'),/Frog Choir.*Ocarina/);
 await p.fill('#k-wave','100');await p.waitForTimeout(400);await p.evaluate(()=>{heard.length=0});
 await p.keyboard.down('a');await p.waitForTimeout(3000);
 let got=await p.evaluate(()=>({heard:[...heard],mine:active.has(0),hit:document.querySelectorAll('#keys .hit').length}));
 assert(got.mine);assert.equal(got.hit,1);// a held key outlasts the loop's notes, and the loop doesn't press your keys
 assert(got.heard.filter(h=>h[0]===4).length>5);assert(got.heard.every(h=>h[0]===4?h[1]===900:h[0]===1&&h[1]===100));
 await p.keyboard.up('a');for(const k of 'sdfghjkl;zx')await p.keyboard.press(k);
 assert.equal(await p.textContent('#left'),'ZEureka');assert.equal(await code(),kept);
 // Steps mute instead of changing.
 await p.click('.step:nth-child(1) .stepnote');assert.match(await p.getAttribute('.step:nth-child(1) .stepnote','aria-label'),/muted/);assert.equal(await code(),kept);
 await p.click('.step:nth-child(1) .stepnote');assert.doesNotMatch(await p.getAttribute('.step:nth-child(1) .stepnote','aria-label'),/muted/);
 // Stop and start: still a duet, still nothing recorded.
 await p.click('#run');for(const k of 'asdf')await p.keyboard.press(k);assert.equal(await code(),kept);assert.deepEqual(await state(),{selected:1,loop:4});await p.click('#run');
 // Another hold changes your voice only. The list and the menu do the same.
 await hold(p.locator('#list button').nth(7),1150);assert.deepEqual(await state(),{selected:7,loop:4});
 await p.selectOption('#soloVoice','0');assert.deepEqual(await state(),{selected:0,loop:4});
 // Original DUO moves down a semitone to fit, as loop or keys, but not when both are.
 const note=k=>p.evaluate(k=>noteOf(0,k),k);assert.equal(await note(0),48);
 await ring(4).click();assert.deepEqual(await state(),{selected:4,loop:null});assert.equal(await note(0),49);
 await ring(0).click();await hold(ring(0),1150);assert.equal(await note(0),49);await p.selectOption('#soloVoice','2');assert.equal(await note(0),48);
 // A tap ends it. So does another tab, and the loop's voice comes back.
 await ring(5).click();assert.deepEqual(await state(),{selected:5,loop:null});assert(await p.isEnabled('#write'));
 await hold(ring(6),1150);await p.click('[data-tab=songs]');await p.click('[data-tab=play]');assert.deepEqual(await state(),{selected:5,loop:null});
 await hold(ring(6),1150);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('odd.voice'))),5);
 // The duet box: a first visit is one press from frogs and an ocarina.
 await p.evaluate(()=>localStorage.clear());await p.reload();await spy();
 const box=()=>p.evaluate(()=>[+$('#duetLoop').value,+$('#soloVoice').value,$('#duetGo').textContent,$('#run').textContent]);
 assert.deepEqual(await box(),[4,1,'Start a duet','Play']);const mine=await code();
 await p.click('#duetGo');assert.deepEqual(await state(),{selected:1,loop:4});assert.deepEqual(await box(),[4,1,'Stop the duet','Stop']);
 await p.waitForTimeout(900);await p.keyboard.press('a');assert(await p.evaluate(()=>heard.some(h=>h[0]===4)&&heard.some(h=>h[0]===1)));
 await p.selectOption('#soloVoice','7');await p.selectOption('#duetLoop','2');assert.deepEqual(await state(),{selected:7,loop:2});assert.equal(await p.textContent('#run'),'Stop');
 await p.click('#run');assert.deepEqual(await box(),[2,7,'Start a duet','Play']);await p.click('#duetGo');assert.deepEqual(await state(),{selected:7,loop:2});await p.click('#duetGo');
 assert.deepEqual(await state(),{selected:2,loop:null});
 // Stopping gives back the voice you had. Your loop is safe, and an empty one gets the demo.
 await p.selectOption('#duetLoop','4');await p.selectOption('#soloVoice','1');await ring(1).click();assert.equal(await code(),mine);
 await p.click('#duetGo');await p.click('#duetGo');assert.deepEqual(await state(),{selected:1,loop:null});assert.equal(await code(),mine);assert.deepEqual(await box(),[4,1,'Start a duet','Play']);
 await ring(3).click();assert.deepEqual((await box()).slice(0,2),[3,1]);
 await p.click('#clear');await p.click('#duetGo');assert.match(await code(),/-13542310-/);await p.click('#duetGo');await p.click('#undo');assert.match(await code(),/-00000000-/);
 // The guide leads here and back.
 await p.click('#duetHow');assert(await p.isVisible('#duetGuide canvas'));await p.click('#duetTry');assert.deepEqual(await box(),[3,1,'Stop the duet','Stop'])

 for(const width of [320,390,768,1280]){await p.setViewportSize({width,height:840});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'duet '+width)}
 // Every pair of voices makes both sounds.
 await p.setViewportSize({width:1280,height:840});await p.reload();await spy();
 for(let l=1;l<8;l++)for(let k=1;k<8;k++){
  await p.evaluate(([l,k])=>{stop();select(l,false);solo(k);heard.length=0;play(0,80,1,duet);play(4,80)},[l,k]);
  assert.deepEqual(await p.evaluate(()=>heard.map(h=>h[0])),[l,k])
 }
 await p.evaluate(()=>localStorage.clear());
 console.log('PASS duet: hold, tap, own sliders, nothing recorded, mute, tuning, every pair and layout')
}

async function playerTests(p){
 const raw=fs.readFileSync(new URL(pageURL('play')),'utf8');
 assert.doesNotMatch(raw,/navigator\.(usb|hid|requestMIDIAccess)|fetch\(|"sha256"|data-tab="install"|\/Users\//);
 const calls=[];
 await p.route(/^https?:/,r=>{calls.push(r.request().url());return r.abort()});
 await p.goto(pageURL('play'));
 await padTests(p);
 const code=()=>p.inputValue('#myCode');
 const original=await code();
 // Each browser voice should produce a measurable signal before the mixer output.
 for(let i=0;i<8;i++){
  await p.locator('#list button').nth(i).click();
  await p.keyboard.down('a');
  await p.waitForFunction(()=>{
   const wave=new Float32Array(analyser.fftSize);
   analyser.getFloatTimeDomainData(wave);
   return wave.some(n=>Math.abs(n)>.001)
  });
  await p.keyboard.up('a');
  await p.keyboard.press('z');await p.keyboard.press('x');
  assert(await p.evaluate(()=>active.has(10)&&active.has(11)))
 }
 // Sliders change the sound of a held note, and Original DUO keeps them still.
 assert(await p.isEnabled('#k-wave'));
 const before=await p.evaluate(()=>solve(1,knobs,600).drive);
 await p.fill('#k-wave','1023');assert(await p.evaluate(()=>solve(1,knobs,600).drive)>before);
 await p.click('#center');assert.equal(await p.inputValue('#k-wave'),'512');
 await p.locator('#list button').first().click();assert(await p.isDisabled('#k-wave'));
 await p.locator('#list button').nth(1).click();
 await p.click('#clear');
 await p.click('#quickKeys button:nth-child(10)');
 await p.keyboard.press('a');await p.click('#rest');
 await p.click('.step:nth-child(1) .drum:last-child');
 assert.equal(await code(),'OD1-2-90-A1000000-20000000');
 await p.click('#write');
 await p.click('#share summary');
 await p.fill('#otherCode','OD1-5-181-13435431-10002000');await p.click('#loadLoop button');
 assert.match(await p.textContent('#shareStatus'),/unchanged/);
 const test='OD1-5-120-13435431-10002000';
 await p.fill('#otherCode',test);await p.click('#loadLoop button');
 assert.equal(await code(),test);
 await p.click('#undo');assert.equal(await code(),'OD1-2-90-A1000000-20000000');
 await p.fill('#otherCode',test);await p.click('#loadLoop button');
 await p.reload();assert.equal(await code(),test);
 await p.click('#demo');await p.click('#ring button:nth-of-type(3)');
 assert.equal(await p.textContent('#run'),'Stop');
 assert.equal(await code(),test.replace('OD1-5','OD1-3'));
 await p.click('[data-tab=songs]');
 await p.click('#listen');await p.waitForTimeout(420);
 assert.equal(await p.locator('#songProgress').evaluate(el=>el.value),0);
 await p.keyboard.press('a');assert.match(await p.textContent('#feedback'),/Try again/);
 await p.keyboard.press(';');assert.equal(await p.textContent('#progressLabel'),'1 / 17 notes');
 await p.click('#songNotes button:last-child');await p.click('#keys button:nth-child(8)');
 assert.equal(await p.textContent('#songCount'),'0 / 15 learned');
 for(let i=0;i<15;i++){
  await p.locator('#tunes button').nth(i).click();
  await p.evaluate(()=>{for(const b of document.querySelectorAll('#songNotes button'))document.querySelector('#keys').children[Number(b.textContent)-1].click()});
  assert.equal(await p.textContent('#songCount'),(i+1)+' / 15 learned')
 }
 // Slides: Listen moves the lesson sliders, and then they return to the middle.
 const pick=name=>p.locator('#tunes button',{hasText:name}).click();
 await pick('Good Morning, Radish');assert(await p.isVisible('#slideBox'));
 const heard=await p.evaluate(async()=>{
  document.querySelectorAll('#songNotes button')[3].click();await new Promise(r=>setTimeout(r,560));
  const during=lesson.detune;stop();return [during,lesson.detune]
 });
 assert.deepEqual(heard,[799,512]);
 await p.click('#songNotes button:nth-child(4)');assert.match(await p.textContent('#feedback'),/slide Detune up one semitone/);
 await pick('Patapan');await p.click('#songNotes button:nth-child(18)');assert.equal(await p.evaluate(()=>lesson.detune),225);
 await pick('Hot Cross Buns');assert(!await p.isVisible('#slideBox'));assert.equal(await p.evaluate(()=>lesson.detune),512);
 // Make a song: it starts empty, keeps timing, takes a slide, survives a reload and can be deleted.
 assert.equal(await p.locator('#makerNotes button').count(),0);assert(await p.isDisabled('#makerSave'));
 assert.equal(await p.locator('#tunes h3',{hasText:'My songs'}).count(),0);
 await p.click('#make');
 await p.keyboard.press('a');await p.waitForTimeout(700);await p.keyboard.press('h');await p.waitForTimeout(100);await p.keyboard.press('g');
 await p.click('#make');assert.equal(await p.locator('#makerNotes button').count(),3);
 await p.click('#makerNotes button:nth-child(2)');await p.click('[data-set="↓"]');
 await p.fill('#songName','<b>My tune</b>');await p.click('#makerSave');
 assert.equal(await p.textContent('#songTitle'),'<b>My tune</b>');
 const songs=await p.evaluate(()=>JSON.parse(localStorage.getItem('odd.mine')));
 assert.deepEqual(songs[0].keys,[1,6,5]);assert.deepEqual(songs[0].marks,['','↓','']);
 assert(songs[0].beats[0]>1.7&&songs[0].beats[0]<3&&songs[0].beats[1]<1,JSON.stringify(songs[0].beats));
 for(const k of ['a','h','g'])await p.keyboard.press(k);assert.match(await p.textContent('#feedback'),/whole tune/);
 await p.click('#listen');await p.waitForTimeout(300);await p.click('#listen');
 await p.reload();await p.click('[data-tab=songs]');await pick('My tune');
 assert.equal(await p.textContent('#songCount'),'15 / 15 learned');
 await p.click('#deleteSong');await p.click('#cancel');assert(await p.isVisible('#deleteSong'));
 await p.click('#deleteSong');await p.click('#yes');
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('odd.mine'))),[]);
 await p.uncheck('#timing');await p.click('#make');await p.keyboard.press('s');await p.waitForTimeout(500);await p.keyboard.press('d');
 await p.click('#makerUndo');assert.equal(await p.locator('#makerNotes button').count(),1);
 // Leaving mid-recording gives the keyboard back. Damaged saved songs are ignored.
 await p.click('[data-tab=play]');assert(await p.isVisible('#keys button:first-child'));
 await p.evaluate(()=>localStorage.setItem('odd.mine','[{"name":"x","keys":[99],"beats":[1],"marks":[""],"voice":1},null]'));
 await p.reload();await p.click('[data-tab=songs]');assert.equal(await p.locator('#tunes button').count(),15);
 // Bend school wants the real position on a held note.
 await p.click('[data-tab=guide]');const slideTo=(id,v)=>p.fill('#bends [data-slide='+id+']',String(v)),read=()=>p.textContent('#bendReadout');
 for(const [step,id,value] of [[2,'detune',799],[3,'detune',1023],[4,'detune',0],[6,'wave',60]]){
  await p.click('#bendSteps button:nth-child('+step+')');await slideTo(id,value);assert.doesNotMatch(await read(),/Got it/);await slideTo(id,512);
  await p.click('#bendHold');await slideTo(id,value);assert.match(await read(),/Got it/);await p.click('#bendHold')
 }
 await p.click('#bendSteps button:nth-child(5)');await p.click('#bendHold');await slideTo('detune',225);assert.doesNotMatch(await read(),/Got it/);
 await p.click('#bendHold');await slideTo('detune',225);await p.click('#bendHold');assert.match(await read(),/Got it/);
 await p.click('#bendSteps button:nth-child(1)');await p.click('#bendHold');await slideTo('detune',900);await slideTo('detune',512);assert.match(await read(),/Got it/);
 await p.click('#bendSteps button:nth-child(4)');await p.click('#bendHear');await p.waitForTimeout(1900);assert.match(await read(),/key 5/);
 await p.click('#bendSong');assert.equal(await p.textContent('#songTitle'),'Pillow Moon');
 await p.click('[data-tab=play]');assert.equal(await code(),test.replace('OD1-5','OD1-3'));
 await p.reload();await p.click('[data-tab=songs]');assert.equal(await p.textContent('#songCount'),'15 / 15 learned');
 for(const width of [320,390,768,1280]){
  await p.setViewportSize({width,height:840});
  for(const tab of ['play','songs','guide','sounds']){
   await p.click('[data-tab='+tab+']');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+tab)
  }
 }
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
 await p.reload();await p.click('#clear');await p.click('#quickKeys button:first-child');
 assert.equal(await code(),'OD1-2-90-10000000-00000000');
 assert.deepEqual(calls,[]);assert.equal(original,'OD1-2-90-13542310-10000002');
 console.log('PASS offline player, recording, loop exchange, undo, tempo, voice, all lessons, slides, song maker, Bend school, persistence and layout')
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 try{
  for(const test of [duetTests,playerTests,installTests]){
   const p=await browser.newPage();
   p.setDefaultTimeout(16000);
   p.on('pageerror',e=>{console.error(e);errors.push(e)});
   try{await test(p)}catch(e){console.error(await p.locator('#status,.padStatus').allTextContents());throw e}
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
