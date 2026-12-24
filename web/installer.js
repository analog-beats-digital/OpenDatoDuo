const promises={
 hardware:'With nothing in the headphone jack, this DUO\'s built-in speaker works on its current firmware. As far as I know, it has a Brains 2.1 board and has never run Dato 2.4.0 or newer.',
 same:'This is the same Brains 2.1 DUO that was being updated by OpenDatoDuo when it stopped. No other USB device is waiting for firmware.',
 damage:'I understand this is barely tested and could permanently break my DUO, and that restoring might not work.',
 warranty:'I understand this may void my warranty, and that Dato does not support it.'
};
function risk(action,cb){
 // Whatever does the writing repeats every one of these checks first.
 const install=action==='install',form=$('#form');
 modal(install?'Last chance to turn back':action==='rescue'?'Rescue your DUO?':'Restore Dato 2.3.0-rc1?',install?'This replaces the firmware on your DUO. It is unofficial, and this version hasn\'t been tried on a real DUO yet. The one before it has worked on just one. Answer honestly. A wrong answer here can break your instrument. '+(local?'':padsText()):action==='rescue'?'This writes Dato 2.3.0-rc1 to a DUO that stopped partway through an update. That has never been tested on a real DUO, and it might not work. Never use it on a DUO that came with 2.4.0 or newer.':'This erases OpenDatoDuo and writes Dato 2.3.0-rc1. Going back has worked on one real DUO, but it might not work on yours. Save any pattern first.',install?'Install at my own risk':action==='rescue'?'Rescue at my own risk':'Restore at my own risk',()=>cb(answers()));
 dialog.classList.add('risk');form.hidden=false;
 form.innerHTML=(install?'<label class="serial">Serial number printed on your DUO (5000 or higher)<input id="printed" inputmode="numeric" autocomplete="off" maxlength="6"></label>':'')+(install?['hardware','damage','warranty']:action==='rescue'?['same','damage']:['damage']).map(k=>'<label><input type="checkbox" name="'+k+'"><span>'+promises[k]+'</span></label>').join('');
 const answers=()=>({printed_serial:install?$('#printed').value.trim():'',...Object.fromEntries([...form.querySelectorAll('[type=checkbox]')].map(b=>[b.name,b.checked]))});
 const ready=()=>{const a=answers();$('#yes').disabled=(install&&!(/^[0-9]{4,6}$/.test(a.printed_serial)&&+a.printed_serial>=5000))||[...form.querySelectorAll('[type=checkbox]')].some(b=>!b.checked)};
 form.oninput=ready;form.onsubmit=e=>e.preventDefault();ready()
}
$('#why').onclick=()=>tab('install');$('#why').onkeydown=e=>{if(e.key==='Enter')tab('install')};
window.addEventListener('beforeunload',e=>{if(!$('#install progress').hidden){e.preventDefault();e.returnValue=''}});
const local=location.hostname==='127.0.0.1'&&location.hash.length>32;
let token=local?location.hash.slice(1):'';
function installProgress(value){
 const busy=value!==null;
 all('nav button').forEach(b=>b.disabled=busy);
 $('#install progress').hidden=!busy;
 $('#install progress').value=value||0
}
async function api(path,body={}){
 if(path==='write')installProgress(0);
 $('#actions').replaceChildren();
 try{
  const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-OpenDatoDuo':token},body:JSON.stringify(body)});
  if(!r.ok)throw Error();
  const s=await r.json();$('#status').textContent=s.message;$('#mode').textContent=s.board?s.board+' • '+s.version:'Local installer';
  installProgress(s.phase==='writing'?s.percent||0:null);
  $('#detail').textContent=s.phase==='writing'?'Leave the DUO plugged in and this window open.':s.phase==='complete'?'Your DUO is back online.':s.phase==='failed'?'Do not start another update. See the recovery guide.':'Checking is read-only. The board name comes from the firmware, so a pass here does not prove which hardware you have. You will be asked about that before anything is written.';
  if(s.phase==='writing'){setTimeout(()=>api('status'),500);return}
  for(const action of s.actions||[]){
   const label=action==='install'?'Install OpenDatoDuo':'Restore Dato 2.3.0-rc1';
   button('#actions',label,()=>risk(action,answers=>api('write',{...answers,action,challenge:s.challenge}))).className='primary danger'
  }
  if(s.phase!=='failed')button('#actions','Check DUO',()=>api('check')).className='dark'
 }catch{
  $('#status').textContent='Helper unavailable';$('#detail').textContent='If an update was running, keep the DUO connected. Otherwise reopen the desktop app.';button('#actions','Retry',()=>api('status')).className='dark'
 }
}

// The installer that runs inside the page. It needs Chrome or Edge on a Mac or Windows.
//
// Three stages, each one a different USB device as far as the browser knows:
//   1. The playing DUO. WebUSB reads its name on a Mac, and one MIDI message restarts it.
//   2. The chip's built-in loader (NXP SDP). It receives a small flash tool.
//   3. The flash tool (NXP mboot). It erases, writes and reads back the firmware.
// Stages 2 and 3 speak HID reports. Nothing is erased before stage 3.
//
// helper/device.py is the terminal version of the same steps. Keep them alike.

const BOARD='DUO_BRAINS_2.1',START=0x60000400,LOADER_AT=0x20205800,CONFIG_AT=0x20202000;
const DUO={vendorId:0x16d0,productId:0x10a7},SDP={vendorId:0x1fc9,productId:0x0145},MBOOT={vendorId:0x15a2,productId:0x0073};
const LOADER_URL='https://raw.githubusercontent.com/datomusic/duo-imxrt/d5abf45c9bf540929cb42a3cc8c134bbf2858235/tools/updater/data/ivt_flashloader.bin';
class Halt extends Error{}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);

async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function verified(kind,bytes){
 if(await digest(bytes)!==images[kind].sha256)throw new Halt('A firmware file is damaged. Nothing was written. Download OpenDatoDuo again.');
 return bytes
}
async function firmware(kind){
 const packed=Uint8Array.from(atob(images[kind].data),c=>c.charCodeAt(0));
 const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
 return verified(kind,new Uint8Array(await new Response(stream).arrayBuffer()))
}
// The owner's pad sounds go into one reserved space, as 16 lengths and then 16 sounds
// of one mu-law byte per sample. See user_pads.h. With that space blanked again,
// the image must still match the release, so no other byte can have changed.
function blanked(bytes,pads){return pads?bytes.slice().fill(0,pads.at,pads.at+pads.size):bytes}
// Standard G.711 mu-law. unpack() in user_pads.h turns it back.
function pack(s){
 const size=Math.min(32635,Math.abs(s))+132,e=24-Math.clz32(size);
 return ~((s<0?128:0)|e<<4|size>>e+3&15)&255
}
async function withPads(image){
 const {pads,sha256}=images.install,own=ownPads.flat().map(p=>p?.pcm);
 if(!own.some(Boolean))return image;
 const out=image.slice(),v=new DataView(out.buffer);
 own.forEach((pcm,i)=>{
  if(!pcm)return;
  if(pcm.length<64||pcm.length>pads.frames)throw new Halt('A pad sound has the wrong length. Nothing was written.');
  v.setUint32(pads.at+i*4,pcm.length,true);
  pcm.forEach((s,k)=>out[pads.at+4*own.length+i*pads.frames+k]=pack(s))
 });
 if(out.length!==image.length||await digest(blanked(out,pads))!==sha256)throw new Halt('Your sounds did not fit safely. Nothing was written.');
 return out
}
async function loader(){
 let bytes;
 try{
  const r=await fetch(LOADER_URL);
  if(!r.ok)throw Error();
  bytes=new Uint8Array(await r.arrayBuffer())
 }catch{throw new Halt("Couldn't download Dato's USB loader. Nothing was written. Check your internet connection and try again.")}
 return verified('loader',bytes)
}

// Stage 1: the playing DUO.
async function identify(usb){
 const text=async i=>{
  const r=await usb.controlTransferIn({requestType:'standard',recipient:'device',request:6,value:0x300|i,index:0x409},255);
  if(r.status!=='ok'||!r.data)throw new Halt('Could not read this DUO.');
  const b=new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength);
  if(b.length<2||b[1]!==3||b[0]!==b.length||b.length%2)throw new Halt('Incomplete DUO identification.');
  return new TextDecoder('utf-16le').decode(b.slice(2,b[0]))
 };
 await usb.open();
 try{return {serial:await text(3),version:await text(4),commit:await text(6),board:await text(7)}}
 finally{await usb.close()}
}
// Every firmware this page knows, and where a DUO running it may go next.
const releases=[images.restore,images.install,...images.older];
const paths=r=>r===images.restore?['install']:['install','restore'];
const verb=(action,from)=>action==='restore'?'Restore Dato 2.3.0-rc1':images.older.includes(from)?'Update OpenDatoDuo':from===images.install?anyOwn()?'Put my sounds on this DUO':'Install it again':'Install OpenDatoDuo';
const padsText=()=>anyOwn()?'Your own pads to install: '+voices.map((v,n)=>[0,1].filter(i=>ownPads[n][i]).map(i=>(i?'right ':'left ')+'"'+padName(i,n)+'"').join(', ')).map((t,n)=>t&&voices[n][0]+' '+t).filter(Boolean).join('; ')+'. All other pads keep their original sounds.':'Pads to install: the original sounds on every voice.';
window.showPads=()=>$('#padsLine').textContent=local?'This local installer always uses the original pad sounds.':padsText();
$('#toInstall').onclick=()=>tab('install');
function options(unit){
 if(!unit.serial||!unit.board)throw new Halt('Stop. This is not a verified Brains 2.1 DUO.');
 if(unit.board!==BOARD)throw new Halt(unit.board.startsWith('DUO_BRAINS_2.')?'Stop. This DUO reports Brains '+unit.board.split('_').pop()+'. OpenDatoDuo is only for Brains 2.1. Do not downgrade it to get past this check.':'Stop. This is not a verified Brains 2.1 DUO.');
 const release=releases.find(r=>r.version===unit.version&&r.commit===unit.commit);
 return release?paths(release):[]
}
function refusal(action,a){
 const need=action==='install'?['hardware','damage','warranty']:action==='rescue'?['same','damage']:['damage'];
 if(need.some(k=>a[k]!==true))return 'Read and tick every box before continuing.';
 if(action==='install'&&!(/^[0-9]{4,6}$/.test(a.printed_serial)&&+a.printed_serial>=5000))return 'Stop. OpenDatoDuo needs a DUO with serial number 5000 or higher.';
 return ''
}

// Stages 2 and 3: numbered HID reports in both directions.
class Reports{
 constructor(hid){this.hid=hid;this.queue=[];this.waiting=null;this.gone=false;
  this.size={};
  for(const c of hid.collections)for(const r of c.outputReports||[])this.size[r.reportId]=(r.items||[]).reduce((n,i)=>n+i.reportSize*i.reportCount,0)/8;
  this.input=e=>{const m={id:e.reportId,data:new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength).slice()};if(this.waiting)this.waiting(m);else this.queue.push(m)};
  this.lost=e=>{if(e.device===hid){this.gone=true;if(this.waiting)this.waiting(null)}}
 }
 async open(){if(!this.hid.opened)await this.hid.open();this.hid.addEventListener('inputreport',this.input);navigator.hid.addEventListener('disconnect',this.lost)}
 async close(){this.hid.removeEventListener('inputreport',this.input);navigator.hid.removeEventListener('disconnect',this.lost);try{await this.hid.close()}catch{}}
 async send(id,bytes){
  if(this.gone)throw new Halt('The DUO disconnected.');
  const full=new Uint8Array(Math.max(bytes.length,this.size[id]||0));full.set(bytes);
  await this.hid.sendReport(id,full)
 }
 async read(seconds=10){
  if(this.queue.length)return this.queue.shift();
  if(this.gone)throw new Halt('The DUO disconnected.');
  let timer;
  const m=await new Promise(r=>{this.waiting=r;timer=setTimeout(()=>r(null),seconds*1000)});
  this.waiting=null;clearTimeout(timer);
  if(!m)throw new Halt(this.gone?'The DUO disconnected.':'The DUO stopped answering.');
  return m
 }
}
async function startFlashTool(link,code){
 const command=(tag,address,count)=>{const v=new DataView(new ArrayBuffer(16));v.setUint16(0,tag);v.setUint32(2,address);v.setUint32(7,count);return link.send(1,new Uint8Array(v.buffer))};
 const answer=async id=>{const m=await link.read();if(m.id!==id||m.data.length<4)throw new Halt('Unexpected answer from the USB loader.');return new DataView(m.data.buffer).getUint32(0)};
 const unlocked=async()=>{if(await answer(3)!==0x56787856)throw new Halt('This DUO is locked. Nothing was written.')};
 const size=link.size[2]||1024;
 await command(0x0404,LOADER_AT,code.length);
 for(let i=0;i<code.length;i+=size)await link.send(2,code.subarray(i,i+size));
 await unlocked();
 if(await answer(4)!==0x88888888)throw new Halt('Loader transfer failed. Nothing was written.');
 await command(0x0b0b,LOADER_AT,0);
 await unlocked()
}
class FlashTool{
 constructor(link){this.link=link}
 frame(id,bytes){const f=new Uint8Array(3+bytes.length);f[1]=bytes.length&255;f[2]=bytes.length>>8;f.set(bytes,3);return this.link.send(id,f)}
 async read(seconds){
  const {id,data}=await this.link.read(seconds),n=data[1]|data[2]<<8;
  if(!n)throw new Halt('The DUO stopped the transfer.');
  const body=data.slice(3,3+n);
  if(id===4)return {bytes:body};
  if(id!==3||n<8)throw new Halt('Unexpected answer from the flash tool.');
  const v=new DataView(body.buffer);
  return {tag:body[0],values:Array.from({length:body[3]},(_,i)=>v.getUint32(4+i*4,true))}
 }
 async reply(tag,command,seconds){
  const r=await this.read(seconds);
  if(r.bytes||r.values[0]!==0||r.tag!==tag&&r.tag!==0xa0||r.tag===0xa0&&r.values[1]!==command)throw new Halt('The DUO reported a problem.');
  return r.values
 }
 async command(tag,params,{reply=0xa0,seconds=10,data=0}={}){
  const v=new DataView(new ArrayBuffer(4+params.length*4));
  v.setUint8(0,tag);v.setUint8(1,data);v.setUint8(3,params.length);params.forEach((p,i)=>v.setUint32(4+i*4,p,true));
  await this.frame(1,new Uint8Array(v.buffer));
  return this.reply(reply,tag,seconds)
 }
 async setup(){
  const version=await this.command(7,[1,0],{reply:0xa7});
  if(!version[1])throw new Halt('Unexpected flash tool. Nothing was written.');
  const packet=(await this.command(7,[11,0],{reply:0xa7}))[1];
  this.packet=Math.min(packet,(this.link.size[2]||packet+3)-3);
  if(!(this.packet>=32&&this.packet<=1024))throw new Halt('Unexpected flash tool. Nothing was written.');
  await this.command(5,[CONFIG_AT,4,0xc0000007]);
  await this.command(5,[CONFIG_AT+4,4,0]);
  await this.command(0x11,[9,CONFIG_AT],{seconds:30})
 }
 // Reads flash only. The version, commit and board names are inside these bytes,
 // so an exact match with a release says what this DUO runs.
 async installed(allowed,report){
  const all=new Uint8Array(Math.max(...allowed.map(r=>r.size)));
  for(let i=0;i<all.length;i+=this.packet){
   all.set(await this.fetch(i,Math.min(this.packet,all.length-i)),i);
   report('Checking the firmware on your DUO',30+4*i/all.length)
  }
  for(const r of allowed)if(await digest(blanked(all.subarray(0,r.size),r.pads))===r.sha256)return r
 }
 async fetch(offset,count){
  const got=new Uint8Array(count);
  await this.command(3,[START+offset,count,0],{reply:0xa3});
  for(let n=0;n<count;){
   const {bytes}=await this.read(10);
   if(!bytes||n+bytes.length>count)throw new Halt('The DUO reported a problem while checking.');
   got.set(bytes,n);n+=bytes.length
  }
  await this.reply(0xa0,3,10);
  return got
 }
 async restart(){try{await this.command(0x0b,[],{seconds:3})}catch{}} // It may restart before it answers.
 async write(image,report){
  report('Erasing the old firmware. This can sit still for a while.',35);
  await this.command(2,[START,image.length,0],{seconds:300});
  await this.command(4,[START,image.length,0],{data:1,seconds:30});
  for(let i=0;i<image.length;i+=this.packet){
   if(this.link.queue.length)throw new Halt('The DUO stopped the transfer.');
   await this.frame(2,image.subarray(i,i+this.packet));
   report('Writing the new firmware',40+25*i/image.length)
  }
  await this.reply(0xa0,4,60);
  for(let i=0;i<image.length;i+=this.packet){
   const want=image.subarray(i,i+this.packet);
   if(!same(await this.fetch(i,want.length),want))throw new Halt('The written firmware does not match.');
   report('Comparing every byte',65+28*i/image.length)
  }
  report('Restarting your DUO',95);
  await this.restart()
 }
}

// The page: one card that shows where we are and which button comes next.
let running=false;
function show(mode,message,detail,percent=null,buttons=[]){
 installProgress(percent);
 $('#mode').textContent=mode;$('#status').textContent=message;$('#detail').textContent=detail;
 $('#actions').replaceChildren();
 for(const [label,click,kind] of buttons)button('#actions',label,click).className=kind||'dark'
}
const KEEP='Keep the DUO plugged in, this tab open and your computer awake.';
const report=(message,percent)=>{$('#status').textContent=message;$('#install progress').value=percent};
const browserReady=()=>window.isSecureContext&&navigator.hid&&navigator.usb&&navigator.requestMIDIAccess&&window.DecompressionStream;
const onMac=()=>/Mac/.test(navigator.platform)&&!navigator.maxTouchPoints;
// Windows gives a playing DUO to its own MIDI driver, so the page can't read the
// version over USB there. It compares the whole installed firmware before erasing.
const onWindows=()=>/^Win/.test(navigator.platform);
const NEW_ON_WINDOWS='Installing from Windows has not been tested on a real DUO yet.';
function home(message,detail){
 if(!browserReady()||!onMac()&&!onWindows())return show('Voices only on this device','Installing needs a computer with Chrome or Edge','You can still play every voice here. To install, open this same file in Chrome or Edge on a Mac or a Windows PC. Safari and Firefox can\'t talk to a DUO.',null,[['Explore the voices',()=>tab('play')]]);
 show('Ready when you are',message||'Plug in your DUO',detail||'Read the red box first. Then connect one DUO, switch it on and choose Check my DUO. Checking changes nothing.'+(onWindows()?' '+NEW_ON_WINDOWS:''),null,[['Check my DUO',check,'primary'],['My DUO went dark during an update',rescue]])
}
function explain(e){return e instanceof Halt?e.message:'The USB connection stopped.'}
// Everything that can be done before the risk questions, so nothing slow or
// unexpected sits between the last click and the browser's device lists.
async function prepare(rescuing){
 const kit={install:await firmware('install'),restore:await firmware('restore'),code:await loader()};
 if(!rescuing)try{kit.midi=await navigator.requestMIDIAccess({sysex:true})}
 catch{throw new Halt('The browser needs permission to use MIDI devices. Allow it, then check your DUO again.')}
 return kit
}
function duoPort(midi){
 const all=[...midi.outputs.values()],ports=all.filter(p=>/dato duo/i.test(p.name));
 if(ports.length>1)throw new Halt('More than one DUO is connected. Leave only one.');
 if(!ports.length)throw new Halt('No DUO found. '+(all.length?'This computer lists: '+all.map(p=>p.name).join(', ')+'.':'This computer lists no MIDI devices.'));
 return ports[0]
}
const RETRY='Nothing was changed. Close other music apps, leave one DUO connected and try again.';
const GETTING='Checking the firmware files. If the browser asks to use MIDI devices, choose Allow. Nothing is written yet.';
async function checkWindows(){
 try{
  show('Windows','Getting ready',GETTING);
  const kit=await prepare();duoPort(kit.midi);
  show('Windows','DUO found','Is this DUO on Dato 2.3.0-rc1 or OpenDatoDuo? Before erasing anything, this page reads all of its firmware. If even one byte is unexpected, it stops and restarts your DUO unchanged. '+NEW_ON_WINDOWS,null,
   [...['install','restore'].map(a=>[verb(a),()=>risk(a,answers=>begin(a,answers,kit)),a==='install'?'primary danger':'dark']),['Check again',check]])
 }catch(e){home(e instanceof Halt?e.message:'Could not find this DUO',RETRY)}
}
async function check(){
 if(onWindows())return checkWindows();
 let usb;
 try{
  // The browser remembers a DUO you picked before. Only ask if there's a choice to make.
  const known=(await navigator.usb.getDevices()).filter(d=>matches(d,DUO));
  usb=known.length===1?known[0]:await navigator.usb.requestDevice({filters:[DUO]})
 }catch{return home('No DUO chosen','Pick "Dato DUO" in the browser\'s list. If the list is empty, check that the DUO is on and that the cable carries data, not only power.')}
 try{
  const unit=await identify(usb),actions=options(unit),from=releases.find(r=>r.commit===unit.commit);
  if(!actions.length)return home('This firmware isn\'t one we know','It reports '+unit.version+'. OpenDatoDuo only installs over Dato 2.3.0-rc1. Nothing was changed. Do not downgrade a DUO that has run 2.4.0 or newer.');
  show('Brains 2.1 • '+unit.version,'Getting ready',GETTING);
  const kit=await prepare(),ask=action=>risk(action,answers=>begin(action,answers,kit,unit,usb));
  show('Brains 2.1 • '+unit.version,'Firmware check passed','The board name comes from the firmware, so this does not prove which hardware you have. You will be asked about that before anything is written.',null,
   [...actions.map((action,i)=>[verb(action,from),()=>ask(action),i?'dark':'primary danger']),['Check again',check]]);
  if(actions.join()==='install'&&!$('#install').hidden)ask('install')
 }catch(e){home(e instanceof Halt?e.message:'Could not read this DUO',RETRY)}
}
async function rescue(){
 let kit;const ready=prepare(true).then(k=>kit=k);ready.catch(()=>{});
 risk('rescue',async answers=>{try{await ready}catch(e){return home(explain(e),'Nothing was changed.')}begin('rescue',answers,kit)})
}
// Only granted devices are visible here. Keep the one-device warning in the UI.
const matches=(d,f)=>d.vendorId===f.vendorId&&d.productId===f.productId;
const uniqueLoader=devices=>{
 const loaders=devices.filter(d=>matches(d,SDP)||matches(d,MBOOT));
 if(loaders.length>1)throw new Halt('Multiple USB loaders found. Leave only your DUO connected.');
 return loaders[0]
};
// The DUO turns into two different USB devices on the way. Neither has a serial
// number, so the browser forgets them when they disconnect and must ask each time.
// A page may only open that list within five seconds of a click. When there is
// still time we open it straight away. When there isn't, we need a button.
async function pick(filters,label,step,flow){
 const known=uniqueLoader(await navigator.hid.getDevices());
 if(known&&filters.some(f=>matches(known,f)))return known;
 return new Promise((done,reject)=>{
  const buttons=note=>{if(!flow.over)show('Your click is needed','Connection '+step+' of 2',note+' '+KEEP,step*10,[[label,choose,'primary'],...flow.optional?[['Stop',()=>done(null)]]:[]])};
  async function choose(){
   show('Your browser is asking','Connection '+step+' of 2','Pick the only device in the list, then choose Connect. It can take a few seconds to appear, and its name will look strange. '+KEEP,step*10);
   let list=[];
   try{list=await navigator.hid.requestDevice({filters})}catch{}
   if(!list.length)return buttons('Nothing was chosen. Click the button and pick the only device in the list. If the list is empty, wait a few seconds.');
   try{uniqueLoader(await navigator.hid.getDevices());done(uniqueLoader(list))}catch(e){reject(e)}
  }
  if(navigator.userActivation?.isActive)choose();
  else buttons('Your DUO is turning into a new USB device. Click the button, then pick the only device in the list.')
 })
}
async function restartToLoader(unit,usb,midi){
 if(!onWindows()){
  const now=await identify(usb);
  if(['serial','version','commit','board'].some(k=>now[k]!==unit[k]))throw new Halt('The DUO changed. Check it again.')
 }
 const port=duoPort(midi);
 if(uniqueLoader(await navigator.hid.getDevices()))throw new Halt('A USB loader is already connected. Check which device is waiting for firmware before starting.');
 await port.open();port.send([0xf0,0x7d,0x64,0x0b,0xf7])
}
async function confirmRestart(action,unit){
 const expected=images[action==='install'?'install':'restore'];
 if(onWindows()){
  // Every byte already matched. The MIDI port only comes back if that firmware runs.
  for(let i=0;i<30;i++){
   try{duoPort(await navigator.requestMIDIAccess({sysex:true}));return expected}catch{}
   await pause(1000)
  }
  return
 }
 for(let i=0;i<30;i++){
  for(const d of await navigator.usb.getDevices()){
   if(d.vendorId!==DUO.vendorId||d.productId!==DUO.productId)continue;
   try{const now=await identify(d);if(now.board===BOARD&&now.version===expected.version&&now.commit===expected.commit&&(!unit||now.serial===unit.serial))return now}catch{}
  }
  await pause(1000)
 }
}
async function begin(action,answers,kit,unit,usb){
 const no=refusal(action,answers);
 if(no)return home('Not started',no);
 if(running)return;
 running=true;
 let erased=false,left=false,link,wake,image;
 const flow={over:false};
 try{
  show(action==='install'?'Installing OpenDatoDuo':'Restoring Dato 2.3.0-rc1','Checking the firmware files',KEEP,2);
  image=action==='install'?await withPads(kit.install):kit.restore;
  navigator.wakeLock?.request('screen').then(w=>{if(flow.over)w.release();else wake=w}).catch(()=>{});
  let device;
  if(action==='rescue'){
   // A stopped update can leave either stage waiting.
   flow.optional=true;
   device=await pick([SDP,MBOOT],'Find my DUO',1,flow);
   if(!device)return home();
   flow.optional=false;left=true
  }else{
   report('Asking your DUO to wait for new firmware',8);
   await restartToLoader(unit,usb,kit.midi);left=true;
   device=await pick([SDP],'Connect to my DUO',1,flow)
  }
  if(matches(device,SDP)){
   // Ask for the next device now. It appears in the open list once the flash tool starts.
   const next=pick([MBOOT],'Connect one more time',2,flow);
   next.catch(()=>{});
   link=new Reports(device);await link.open();
   await startFlashTool(link,kit.code);await link.close();link=null;
   device=await next;
   await pause(500)
  }
  show('Working. Hands off!','Getting the memory ready',KEEP+' Do not unplug anything until this finishes.',30);
  link=new Reports(device);await link.open();
  const tool=new FlashTool(link);
  await tool.setup();
  if(onWindows()&&action!=='rescue'){
   const from=await tool.installed(releases.filter(r=>paths(r).includes(action)),report);
   if(!from){
    await tool.restart();
    throw new Halt(action==='install'?'This DUO is not running an exact copy of Dato 2.3.0-rc1 or OpenDatoDuo.':'This DUO is not running an exact copy of OpenDatoDuo.')
   }
  }
  erased=true;
  await tool.write(image,report);
  await link.close();link=null;
  report('Waiting for your DUO to come back',97);
  const now=await confirmRestart(action,unit);
  const done=action==='install'?'Turn the volume down, then hold both red arrow buttons for 2 seconds to choose a voice.':'Your DUO is back on Dato 2.3.0-rc1.';
  if(now)show('Done','Verified on restart • '+now.version,done,null,[['See how to choose a voice',()=>tab('guide'),'primary'],['Check again',check]]);
  else show('Written and compared','Every byte matches. Now check that it starts','The new firmware is on your DUO, but this page could not see it restart. If it is dark, switch it off and on once. Then choose Check my DUO.',null,[['Check my DUO',check,'primary'],['My DUO went dark during an update',rescue]])
 }catch(e){
  flow.over=true;
  if(link)await link.close();
  const again=[['Rescue my DUO',rescue,'primary']];
  if(erased)show('Stopped partway',explain(e)+' The update did not finish','Do not unplug the DUO. Choose Rescue my DUO to try to put Dato 2.3.0-rc1 on it.',null,again);
  else if(left)show('Stopped before erasing',explain(e)+' Your old firmware was not erased','Switch the DUO off and on. It should start as before. If it stays dark, choose Rescue my DUO.',null,[['Check my DUO',check,'primary'],...again.map(b=>b.slice(0,2))]);
  else home(explain(e),'Nothing was changed.')
 }finally{running=false;flow.over=true;try{await wake?.release()}catch{}}
}
showPads();
if(local){tab('install');api('status')}else{tab('play');home()}
