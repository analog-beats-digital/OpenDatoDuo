// Loaded after fake_duo.js. Puts Windows' limits, as written in Chrome's source, on the pretend DUO.
(()=>{
const w=window.win={ports:['Dato DUO'],usbTried:0,midiDenied:false,writes:0,erases:0,sent:[]};
const define=(k,value)=>Object.defineProperty(navigator,k,{value,configurable:true});
define('platform','Win32');
// usb_device_handle_win.cc: opening works, but no transfer does without the WinUSB driver.
const duo={vendorId:0x16d0,productId:0x10a7,async open(){},async close(){},async controlTransferIn(){w.usbTried++;throw new DOMException('A transfer error has occurred.','NetworkError')}};
define('usb',{async requestDevice(){w.usbTried++;return duo},async getDevices(){return [duo]}});
// midi_manager_win.cc: ports exist only while the playing DUO is connected.
define('requestMIDIAccess',async()=>{
 if(w.midiDenied)throw new DOMException('denied','NotAllowedError');
 const names=w.ports.filter(n=>!/duo/i.test(n)||fake.stage==='duo');
 return {outputs:new Map(names.map((name,i)=>[''+i,{name,async open(){},send(b){w.sent.push(name);
  if(/duo/i.test(name)&&fake.stage==='duo'&&b.join()==='240,125,100,11,247'){fake.go('gap');setTimeout(()=>fake.go('rom'),400)}}}]))}
});
// hid_connection_win.cc: every input report arrives padded to the longest one.
const seen=new Set();
w.wrap=async()=>{
 const get=navigator.hid.getDevices,ask=navigator.hid.requestDevice;
 const fix=d=>{const proto=Object.getPrototypeOf(Object.getPrototypeOf(d));
  if(!seen.has(proto)){seen.add(proto);const emit=proto.emit;
   proto.emit=function(id,bytes){const max=this.productId===0x0145?64:1019;const full=new Uint8Array(Math.max(max,bytes.length));full.set(bytes);emit.call(this,id,full)}}
  const own=Object.getPrototypeOf(d);
  if(d.productId===0x0073&&!seen.has(own)){seen.add(own);const take=own.take;own.take=function(id,b){if(id===2)w.writes++;else if(b[3]===2)w.erases++;return take.call(this,id,b)}}
  return d};
 navigator.hid.getDevices=async()=>(await get()).map(fix);
 navigator.hid.requestDevice=async o=>(await ask(o)).map(fix)
};
w.wrap()
})();
