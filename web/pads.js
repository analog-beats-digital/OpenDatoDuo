// Your own sounds for the Ocarina's two pads. Files and recordings are decoded,
// trimmed and saved in this browser. Nothing is sent anywhere.
// Each one becomes plain samples in the shape the firmware's reserved space expects.
const PAD_FRAMES=33075,PAD_RATE=22050,LONGEST=60,BIGGEST=30e6;
const padKey=i=>'odd.pad'+i;
class PadError extends Error{}
// Same treatment as sounds.py: no offset, soft ends, a safe and even level.
function toPad(source,from,count){
 const x=Float64Array.from(source.subarray(from,from+count));
 if(x.length<64)throw new PadError('That piece is too short.');
 const mean=x.reduce((a,b)=>a+b,0)/x.length;let peak=0,power=0;
 for(let i=0;i<x.length;i++){x[i]=(x[i]-mean)*Math.min(1,i/32)*Math.min(1,(x.length-1-i)/180);peak=Math.max(peak,Math.abs(x[i]));power+=x[i]**2}
 if(!(peak>.002))throw new PadError('That piece is silent. Move Start, or try another sound.');
 const scale=Math.min(22000/peak,7500/Math.sqrt(power/x.length));
 return Int16Array.from(x,v=>Math.round(v*scale))
}
async function decode(blob){
 if(blob.size>BIGGEST)throw new PadError('That file is too big. Use one under 30 MB.');
 let heard;
 try{heard=await new OfflineAudioContext(1,1,44100).decodeAudioData(await blob.arrayBuffer())}
 catch{throw new PadError("This browser can't read that file. Try a WAV, MP3 or M4A.")}
 const seconds=Math.min(LONGEST,heard.duration);
 if(!(seconds>=.01))throw new PadError('That sound is too short.');
 const off=new OfflineAudioContext(1,Math.max(1,Math.floor(seconds*PAD_RATE)),PAD_RATE),s=off.createBufferSource();
 s.buffer=heard;s.connect(off.destination);s.start();
 return (await off.startRendering()).getChannelData(0)
}
function savePad(i){
 const own=ownPads[i];
 try{
  if(!own){localStorage.removeItem(padKey(i));return true}
  const bytes=new Uint8Array(own.pcm.buffer,own.pcm.byteOffset,own.pcm.byteLength);let raw='';
  for(let k=0;k<bytes.length;k+=8192)raw+=String.fromCharCode(...bytes.subarray(k,k+8192));
  localStorage.setItem(padKey(i),JSON.stringify({name:own.name,data:btoa(raw)}));return true
 }catch{return false}
}
function loadPad(i){
 try{
  const {name,data}=JSON.parse(localStorage.getItem(padKey(i))),raw=atob(data),n=raw.length/2;
  if(typeof name!=='string'||!Number.isInteger(n)||n<64||n>PAD_FRAMES)return null;
  return {name:name.slice(0,18),pcm:new Int16Array(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)}
 }catch{return null}
}
const padChanged=()=>{delete cache.own0;delete cache.own1;padLabels();window.showPads?.()};
let recorder=null;
[0,1].forEach(i=>{
 const card=$('#padCard'+i),q=s=>card.querySelector(s),say=t=>q('.padStatus').textContent=t;
 const trimStart=q('[data-trim=start]'),trimLength=q('[data-trim=length]');
 let source=null,job=0;
 function picture(){
  const c=q('canvas'),g=c.getContext('2d'),own=ownPads[i],data=source||own?.pcm;g.clearRect(0,0,c.width,c.height);
  if(!data)return;
  const top=source?data.reduce((a,b)=>Math.max(a,Math.abs(b)),1e-6):32768,cols=c.width/4,from=source?+trimStart.value*PAD_RATE:0,to=source?from+trimLength.value*PAD_RATE:data.length;
  for(let x=0;x<cols;x++){
   const a=Math.floor(x*data.length/cols),b=Math.max(a+1,Math.floor((x+1)*data.length/cols));let v=0;for(let k=a;k<b;k++)v=Math.max(v,Math.abs(data[k]||0));
   const h=Math.max(1,Math.round(v/top*8))*4;g.fillStyle=b>from&&a<to?'#4fe3d0':'#4a4180';g.fillRect(x*4,(c.height-h)/2,3,h)
  }
 }
 function draw(){
  const own=ownPads[i];q('.padName').textContent=padName(i);q('[data-do=reset]').hidden=!own;q('.trim').hidden=!source;q('canvas').hidden=!own&&!source;
  if(source){q('[data-out=start]').textContent=(+trimStart.value).toFixed(2)+' s';q('[data-out=length]').textContent=(+trimLength.value).toFixed(2)+' s'}
  picture()
 }
 function apply(name){
  const own={name,pcm:toPad(source,Math.round(trimStart.value*PAD_RATE),Math.min(PAD_FRAMES,Math.round(trimLength.value*PAD_RATE)))};
  ownPads[i]=own;const kept=savePad(i);padChanged();draw();
  say(kept?'Saved in this browser.':"This browser won't save it, so keep this page open.")
 }
 function hear(){
  start();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=pcm(padId(i));g.gain.value=.8;s.connect(g).connect(bus);s.start()
 }
 async function take(blob,name){
  const mine=++job;say('Reading the sound…');
  try{
   const got=await decode(blob);if(mine!==job)return;
   const peak=got.reduce((a,b)=>Math.max(a,Math.abs(b)),0);if(!(peak>.002))throw new PadError('That sound is silent.');
   // Skip any quiet lead-in, so the pad answers at once.
   const first=Math.max(0,got.findIndex(v=>Math.abs(v)>peak*.06)-110)/PAD_RATE,seconds=got.length/PAD_RATE;
   source=got;trimStart.max=Math.max(0,seconds-.05).toFixed(2);trimStart.value=first.toFixed(2);
   trimLength.value=Math.min(1.5,Math.max(.05,seconds-trimStart.value));apply(name);hear()
  }catch(e){if(mine===job)say((e instanceof PadError?e.message:'Something went wrong with that sound.')+' Your pad is unchanged.')}
 }
 for(const r of [trimStart,trimLength])r.oninput=()=>{try{apply(ownPads[i]?.name||'My sound')}catch(e){draw();say(e instanceof PadError?e.message:'Something went wrong.')}};
 for(const r of [trimStart,trimLength])r.onchange=hear;
 const file=q('input[type=file]');
 q('[data-do=file]').onclick=()=>file.click();
 file.onchange=()=>{const f=file.files[0];file.value='';if(f)take(f,f.name.replace(/\.[^.]*$/,'').trim().slice(0,18)||'My sound')};
 const rec=q('[data-do=record]');
 rec.onclick=async()=>{
  if(recorder){if(recorder.pad===i)recorder.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return say("This browser can't record. Choose a file instead.");
  recorder={pad:i,stop(){}};let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}
  catch{recorder=null;return say('The browser needs permission to use the microphone. Nothing was recorded.')}
  try{
   const tape=new MediaRecorder(stream),parts=[];let timer;
   recorder.stop=()=>{clearTimeout(timer);if(tape.state!=='inactive')tape.stop()};
   tape.ondataavailable=e=>parts.push(e.data);
   tape.onstop=()=>{stream.getTracks().forEach(t=>t.stop());recorder=null;rec.textContent='Record';rec.setAttribute('aria-pressed',false);take(new Blob(parts,{type:tape.mimeType}),'My sound')};
   tape.start();timer=setTimeout(recorder.stop,5000);rec.textContent='Stop';rec.setAttribute('aria-pressed',true);say('Recording. It stops by itself after 5 seconds.')
  }catch{stream.getTracks().forEach(t=>t.stop());recorder=null;say("This browser can't record. Choose a file instead.")}
 };
 q('[data-do=hear]').onclick=hear;
 q('[data-do=reset]').onclick=()=>{job++;source=null;ownPads[i]=null;savePad(i);padChanged();draw();say('Back to '+padName(i)+', the original.')};
 ownPads[i]=loadPad(i);draw();if(ownPads[i])say('Saved in this browser. To trim it differently, choose the file again.')
});
padChanged();
