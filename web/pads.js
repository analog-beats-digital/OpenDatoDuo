// Your own sounds for the two pads of every voice. Files and recordings are decoded,
// trimmed and saved in this browser. Nothing is sent anywhere.
// Each one becomes plain samples in the shape the firmware's reserved space expects.
const PAD_FRAMES=33075,PAD_RATE=22050,LONGEST=60,BIGGEST=30e6;
// The Ocarina came first, so its two names have no voice number.
const padKey=(v,i)=>'odd.pad'+(v===1?'':v+'.')+i;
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
function savePad(v,i){
 const own=ownPads[v][i];
 try{
  if(!own){localStorage.removeItem(padKey(v,i));return true}
  const bytes=new Uint8Array(own.pcm.buffer,own.pcm.byteOffset,own.pcm.byteLength);let raw='';
  for(let k=0;k<bytes.length;k+=8192)raw+=String.fromCharCode(...bytes.subarray(k,k+8192));
  localStorage.setItem(padKey(v,i),JSON.stringify({name:own.name,data:btoa(raw)}));return true
 }catch{return false}
}
function loadPad(v,i){
 try{
  const {name,data}=JSON.parse(localStorage.getItem(padKey(v,i))),raw=atob(data),n=raw.length/2;
  if(typeof name!=='string'||!Number.isInteger(n)||n<64||n>PAD_FRAMES)return null;
  return {name:name.slice(0,18),pcm:new Int16Array(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)}
 }catch{return null}
}
voices.forEach((_,v)=>[0,1].forEach(i=>ownPads[v][i]=loadPad(v,i)));
let padVoice=1,busy=0; // the voice on the Sounds tab, and how many sounds are still being read
const padButtons=voices.map((v,n)=>{
 const b=button('#padVoices','',()=>showPadVoice(n));b.append(sprite(faces[n]),v[0]);b.style.setProperty('--c',v[1]);return b
});
function padVoices(){
 padButtons.forEach((b,n)=>{
  const mine=ownPads[n].filter(Boolean).length;
  b.disabled=!!recorder||busy>0;b.setAttribute('aria-pressed',n===padVoice);b.classList.toggle('mine',mine>0);
  b.setAttribute('aria-label',voices[n][0]+(mine?', '+mine+' of your own':''))
 })
}
const padChanged=(v,i)=>{delete cache['own'+v+i];padLabels();studio?.display();padVoices();window.showPads?.()};
const padCards=[];
function showPadVoice(v){if(recorder||busy)return;padCards.forEach(c=>c.keep());padVoice=v;padVoices();padCards.forEach(c=>c.open())}
let recorder=null;
[0,1].forEach(i=>{
 const card=$('#padCard'+i),q=s=>card.querySelector(s),say=t=>q('.padStatus').textContent=t;
 const trimStart=q('[data-trim=start]'),trimLength=q('[data-trim=length]');
 let source=null,job=0;const edits={}; // sounds that can still be trimmed, one for each voice
 function picture(){
  const c=q('canvas'),g=c.getContext('2d'),own=ownPads[padVoice][i],data=source||own?.pcm;g.clearRect(0,0,c.width,c.height);
  if(!data)return;
  const top=source?data.reduce((a,b)=>Math.max(a,Math.abs(b)),1e-6):32768,cols=c.width/4,from=source?+trimStart.value*PAD_RATE:0,to=source?from+trimLength.value*PAD_RATE:data.length;
  for(let x=0;x<cols;x++){
   const a=Math.floor(x*data.length/cols),b=Math.max(a+1,Math.floor((x+1)*data.length/cols));let v=0;for(let k=a;k<b;k++)v=Math.max(v,Math.abs(data[k]||0));
   const h=Math.max(1,Math.round(v/top*8))*4;g.fillStyle=b>from&&a<to?'#4fe3d0':'#4a4180';g.fillRect(x*4,(c.height-h)/2,3,h)
  }
 }
 function draw(){
  const own=ownPads[padVoice][i];q('.padName').textContent=padName(i,padVoice);q('[data-do=reset]').hidden=!own;q('.trim').hidden=!source;q('canvas').hidden=!own&&!source;
  if(source){q('[data-out=start]').textContent=(+trimStart.value).toFixed(2)+' s';q('[data-out=length]').textContent=(+trimLength.value).toFixed(2)+' s'}
  picture()
 }
 function apply(name){
  const own={name,pcm:toPad(source,Math.round(trimStart.value*PAD_RATE),Math.min(PAD_FRAMES,Math.round(trimLength.value*PAD_RATE)))};
  ownPads[padVoice][i]=own;const kept=savePad(padVoice,i);padChanged(padVoice,i);draw();
  say(kept?'Saved in this browser.':"This browser won't save it, so keep this page open.")
 }
 function hear(){
  start();const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=pcm(padId(i,padVoice));g.gain.value=.8;s.connect(g).connect(bus);s.start()
 }
 async function take(blob,name){
  const mine=++job;busy++;padVoices();say('Reading the sound…');
  try{
   const got=await decode(blob);if(mine!==job)return;
   const peak=got.reduce((a,b)=>Math.max(a,Math.abs(b)),0);if(!(peak>.002))throw new PadError('That sound is silent.');
   // Skip any quiet lead-in, so the pad answers at once.
   const first=Math.max(0,got.findIndex(v=>Math.abs(v)>peak*.06)-110)/PAD_RATE,seconds=got.length/PAD_RATE;
   source=got;trimStart.max=Math.max(0,seconds-.05).toFixed(2);trimStart.value=first.toFixed(2);
   trimLength.value=Math.min(1.5,Math.max(.05,seconds-trimStart.value));apply(name);hear()
  }catch(e){if(mine===job)say((e instanceof PadError?e.message:'Something went wrong with that sound.')+' Your pad is unchanged.')}
  finally{busy--;padVoices()}
 }
 for(const r of [trimStart,trimLength])r.oninput=()=>{try{apply(ownPads[padVoice][i]?.name||'My sound')}catch(e){draw();say(e instanceof PadError?e.message:'Something went wrong.')}};
 for(const r of [trimStart,trimLength])r.onchange=hear;
 const file=q('input[type=file]');
 q('[data-do=file]').onclick=()=>file.click();
 file.onchange=()=>{const f=file.files[0];file.value='';if(f)take(f,f.name.replace(/\.[^.]*$/,'').trim().slice(0,18)||'My sound')};
 const rec=q('[data-do=record]');
 rec.onclick=async()=>{
  if(recorder){if(recorder.pad===i)recorder.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return say("This browser can't record. Choose a file instead.");
  recorder={pad:i,stop(){}};padVoices();let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true}})}
  catch{recorder=null;padVoices();return say('The browser needs permission to use the microphone. Nothing was recorded.')}
  try{
   const tape=new MediaRecorder(stream),parts=[];let timer;
   recorder.stop=()=>{clearTimeout(timer);if(tape.state!=='inactive')tape.stop()};
   tape.ondataavailable=e=>parts.push(e.data);
   tape.onstop=()=>{stream.getTracks().forEach(t=>t.stop());recorder=null;padVoices();rec.textContent='Record';rec.setAttribute('aria-pressed',false);take(new Blob(parts,{type:tape.mimeType}),'My sound')};
   tape.start();timer=setTimeout(recorder.stop,5000);rec.textContent='Stop';rec.setAttribute('aria-pressed',true);say('Recording. It stops by itself after 5 seconds.')
  }catch{stream.getTracks().forEach(t=>t.stop());recorder=null;padVoices();say("This browser can't record. Choose a file instead.")}
 };
 q('[data-do=hear]').onclick=hear;
 q('[data-do=reset]').onclick=()=>{job++;source=null;delete edits[padVoice];ownPads[padVoice][i]=null;savePad(padVoice,i);padChanged(padVoice,i);draw();say('Back to '+padName(i,padVoice)+', the original.')};
 padCards.push({
  keep(){if(source)edits[padVoice]={source,max:trimStart.max,start:trimStart.value,length:trimLength.value}},
  open(){
   job++;const e=edits[padVoice];source=e?.source||null;
   if(e){trimStart.max=e.max;trimStart.value=e.start;trimLength.value=e.length}
   draw();say(source?'Saved in this browser.':ownPads[padVoice][i]?'Saved in this browser. To trim it differently, choose the file again.':'This is the original.')
  }
 })
});
padLabels();studio?.display();showPadVoice(1);
