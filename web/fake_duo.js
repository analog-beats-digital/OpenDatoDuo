// A pretend DUO for testing installer.js in a browser without any hardware.
// Load it before the page. window.fake.mode picks what goes wrong.
(()=>{
const fake=window.fake={mode:'ok',stage:'duo',unit:{3:'demo',4:'2.3.0-rc1',6:'2faccfc3',7:'DUO_BRAINS_2.1'},memory:null,ram:[],log:[],asked:0,midi:0,paired:false,cancel:0,granted:new Set(),keepLog:false};
const text=s=>{const b=new Uint8Array(2+s.length*2);b[0]=b.length;b[1]=3;[...s].forEach((c,i)=>b[2+i*2]=c.charCodeAt(0));return b};
const listeners=new Set();
class Hid{
 constructor(vendorId,productId,outputs){Object.assign(this,{vendorId,productId,opened:false,on:new Set()});
  this.collections=[{outputReports:Object.entries(outputs).map(([id,n])=>({reportId:+id,items:[{reportSize:8,reportCount:n}]}))}];this.outputs=outputs}
 async open(){if(this!==current())throw Error('gone');this.opened=true}
 async close(){this.opened=false}
 addEventListener(_,f){this.on.add(f)}
 removeEventListener(_,f){this.on.delete(f)}
 emit(id,bytes){const data=new DataView(new Uint8Array(bytes).buffer);setTimeout(()=>{for(const f of this.on)f({reportId:id,data})},0)}
 async sendReport(id,data){
  if(this!==current()||!this.opened)throw Error('gone');
  if(data.length!==this.outputs[id])throw Error('bad report size '+data.length);
  if(fake.keepLog)fake.log.push([this.productId,id,[...data].map(b=>b.toString(16).padStart(2,'0')).join('')]);
  await this.take(id,new Uint8Array(data))
 }
}
const word=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255],little=n=>word(n).reverse();
class Rom extends Hid{
 constructor(){super(0x1fc9,0x0145,{1:16,2:1024})}
 take(id,d){
  const v=new DataView(d.buffer);
  if(id===1){
   this.tag=v.getUint16(0);this.address=v.getUint32(2);this.left=v.getUint32(7);
   if(this.tag===0x0b0b){if(this.address!==0x20205800)throw Error('jump');this.emit(3,[0x56,0x78,0x78,0x56]);go('gap');setTimeout(()=>go('mboot'),200)}
   return
  }
  fake.ram.push(...d.slice(0,Math.min(this.left,1024)));this.left-=Math.min(this.left,1024);
  if(!this.left){this.emit(3,fake.mode==='locked'?[0x12,0x34,0x34,0x12]:[0x56,0x78,0x78,0x56]);this.emit(4,[...word(0x88888888),...Array(60).fill(0)])}
 }
}
class Tool extends Hid{
 constructor(){super(0x15a2,0x0073,{1:1020-1,2:1020-1})}
 frame(id,bytes){this.emit(id,[0,bytes.length&255,bytes.length>>8,...bytes])}
 reply(tag,values){this.frame(3,[tag,0,0,values.length,...values.flatMap(little)])}
 take(id,d){
  const n=d[1]|d[2]<<8,b=d.slice(3,3+n),v=new DataView(b.buffer);
  if(id===2){
   if(fake.mode==='unplug'&&this.at>200000){go('gone');return}
   fake.memory.set(b,this.at);this.at+=n;
   if(this.at===this.end)this.reply(0xa0,[fake.mode==='writefail'?1:0,4]);
   return
  }
  const p=i=>v.getUint32(4+i*4,true),start=0x60000400;
  switch(b[0]){
   case 7:this.reply(0xa7,[0,p(0)===11?1016:0x4b020700]);break;
   case 5:case 0x11:this.reply(0xa0,[0,b[0]]);break;
   case 2:if(p(0)!==start||p(2))throw Error('erase');fake.memory=new Uint8Array(p(1)).fill(255);setTimeout(()=>this.reply(0xa0,[fake.mode==='erasefail'?101:0,2]),300);break;
   case 4:if(p(0)!==start||b[1]!==1)throw Error('write');this.at=0;this.end=p(1);this.reply(0xa0,[0,4]);break;
   case 3:{const a=p(0)-start,out=new Uint8Array(p(1)).fill(255);out.set(fake.memory.slice(a,a+p(1)));if(fake.mode==='corrupt'&&a>100000)out[5]^=1;
    this.reply(0xa3,[0,p(1)]);this.frame(4,[...out]);this.reply(0xa0,[0,3]);break}
   case 0x0b:this.reply(0xa0,[0,0x0b]);go('gap');if(fake.mode!=='noreturn')setTimeout(()=>{
     const s=new TextDecoder('latin1').decode(fake.memory),mine=s.match(/od010a\d/);
     fake.unit={...fake.unit,4:mine?s.match(/0\.1\.0-alpha\.\d/)[0]:'2.3.0-rc1',6:mine?mine[0]:'2faccfc3'};go('duo')},300);break;
   default:throw Error('command '+b[0])
  }
 }
}
const rom=new Rom,tool=new Tool,duo={vendorId:0x16d0,productId:0x10a7,async open(){if(fake.stage!=='duo')throw Error('gone')},async close(){},
 async controlTransferIn(s){return {status:"ok",data:new DataView(text(fake.unit[s.value&255]).buffer)}}};
const current=()=>({rom,mboot:tool})[fake.stage];
// The real loaders have no serial number, so Chrome forgets them on disconnect.
function go(stage){const old=current();fake.stage=stage;if(old){fake.granted.delete(old);old.opened=false;setTimeout(()=>{for(const f of listeners)f({device:old})},0)}}
fake.go=go;
const list=()=>[current()].filter(d=>d&&fake.granted.has(d));
const define=(k,value)=>Object.defineProperty(navigator,k,{value,configurable:true});
define('platform','MacIntel');
// Test tools can keep a page "clicked" forever, so keep Chrome's five seconds here.
let lastClick=-1e9;
for(const e of ['pointerdown','keydown'])addEventListener(e,()=>lastClick=performance.now(),true);
define('userActivation',{get isActive(){return performance.now()-lastClick<5000}});
const clicked=()=>{if(!navigator.userActivation.isActive)throw Error('needs a click')};
define('usb',{async requestDevice(){clicked();fake.asked++;if(fake.cancel>0){fake.cancel--;throw Error('cancel')}if(fake.stage!=='duo')throw Error('none');fake.paired=true;return duo},async getDevices(){return fake.stage==='duo'&&fake.paired?[duo]:[]}});
// The list stays open while devices come and go. fake.slow is how long a person takes.
define('hid',{async requestDevice({filters}){clicked();fake.asked++;if(fake.cancel>0){fake.cancel--;return []}
  const fits=()=>{const d=current();return d&&filters.some(f=>f.vendorId===d.vendorId&&f.productId===d.productId)?d:null};
  for(let i=0;i<100&&!fits();i++)await new Promise(r=>setTimeout(r,100));
  await new Promise(r=>setTimeout(r,fake.slow||0));
  const d=fits();if(!d)return [];fake.granted.add(d);return [d]},
 async getDevices(){return list()},addEventListener(_,f){listeners.add(f)},removeEventListener(_,f){listeners.delete(f)}});
define('requestMIDIAccess',async()=>(fake.midi++,{outputs:new Map([['1',{name:'Dato DUO',async open(){},send(b){
  if(fake.stage==='duo'&&b.join()==='240,125,100,11,247'){go('gap');setTimeout(()=>go('rom'),400)}}}]])}));
})();
