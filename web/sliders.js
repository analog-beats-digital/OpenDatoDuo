// The five sound sliders. This follows voice_controls.h in firmware.patch, so the
// browser and the DUO agree on what each slider does. Middle is each voice's home sound.
const knobs={wave:512,freq:512,release:512,detune:512,res:512};
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x)),between=(a,b,x)=>a*(b/a)**x;
const right=pot=>clamp((pot-584)/430,0,1),left=pot=>clamp((440-pot)/430,0,1);
const bendSteps=pot=>{const up=right(pot),x=up||left(pot),steps=x<.42?x/.42:x<.58?1:1+(x-.58)/.42;return up?steps:-steps};
// voice is 1 (Ocarina) to 7 (Cat Piano). hz is the pitch you hear.
function solve(voice,k,hz){
 const s={},ocarina=voice===1,arcade=voice===3,tone=ocarina||arcade,again=voice===4||voice===7;
 const push=arcade?0:right(k.wave)**1.3;
 s.flutter=tone?0:left(k.wave)**1.2;s.flutterHz=[0,7,9,24,17,21,3.2,24][voice];s.drive=push;s.bend=ocarina?2**(bendSteps(k.detune)/12):1;s.vibrato=ocarina?.004+.026*left(k.wave)**1.2:0;
 s.creak=s.creakHz=0;
 if(voice===4){const air=right(k.wave),smooth=left(k.wave);s.flutter=0;s.drive=.3*push;s.creak=air>0?.8+.2*air:.8*(1-smooth);s.creakHz=air>0?between(30,9,air):between(30,48,smooth)}
 s.breath=(ocarina?1.05:.8)*(1+5*right(k.wave));
 const middle=ocarina?3170:arcade?2540:9900,dark=left(k.freq),bright=right(k.freq),closed=hz*(tone||voice===2?1.1:1.3);
 let cut=dark>0?between(middle,Math.min(closed,middle),dark):between(middle,10000,bright);
 s.presence=bright;s.octaves=4-2*dark;
 const pluck=left(k.res)**1.2,sing=right(k.res)**1.3,homeQ=tone?1.95:1.2,peak=2.2*hz;
 s.q=pluck>0?homeQ+(.7-homeQ)*pluck:homeQ+(4.2-homeQ)*sing;
 if(cut>peak)cut=between(cut,peak,sing);
 s.cutoff=cut;s.trim=1/(1+.22*Math.max(0,s.q-homeQ));s.sweep=15+Math.floor(200*sing);
 const full=ocarina?.9:1;
 s.sustain=full+((again?.3:.1)-full)*pluck;s.decay=pluck>0?between(700,170,pluck):95;
 const home=[0,0,.18,.4,.32,.16,.24,0][voice],low=left(k.detune),high=right(k.detune),twin=voice===5||voice===6,top=voice===6?.8:.5;
 s.interval=0;s.blend=home;
 if(ocarina);
 else if(low>=.3){s.interval=.5;s.blend=(voice===6?.5:.34)*((low-.3)/.7)**1.3}
 else if(low>0)s.blend=home*(1-low/.3);
 else if(high>0&&(voice===2||voice===4))s.blend=home+.3*high;
 else if(high>0&&!twin&&high<.1)s.blend=home*(1-high/.1);
 else if(high>0){s.interval=1.003+.01*high*high;s.blend=twin?home+(top-home)*high:top*Math.sqrt((high-.1)/.9)}
 const base=[0,138,282,157,157,157,377,267][voice],dry=left(k.release),ring=right(k.release);
 s.release=dry>0?between(base,14,dry):between(base,3200,ring);
 s.repeat=again&&ring>.12;
 return s
}
const FOLD=16;
let folded,air,creaks;
// Growl, brightness, flutter and filter for one held note. Returns where the sound
// goes in, and a function that follows the sliders while the note is held.
function colour(voice,hz,out,nodes,now){
 const G=(gain=1)=>{const g=ctx.createGain();g.gain.value=gain;return g};
 folded||=Float32Array.from({length:8193},(_,i)=>Math.sin((i/4096-1)*FOLD));
 const input=G(),dry=G(),pre=G(),fold=ctx.createWaveShaper(),wet=G(),shelf=ctx.createBiquadFilter(),wave=G(),filter=ctx.createBiquadFilter(),lfo=ctx.createOscillator(),depth=G(0);
 fold.curve=folded;shelf.type='highshelf';filter.type='lowpass';
 input.connect(dry).connect(shelf);input.connect(pre).connect(fold).connect(wet).connect(shelf);
 shelf.connect(wave);
 let last=wave,creak;
 // Eight slightly uneven pulses that jump up and die away. Only the frogs creak.
 if(voice===4){
  if(!creaks){const beats=[.9,1.06,1.12,.93,1.02,.87,1.09,1.01].map(x=>Math.round(x*1024));creaks=ctx.createBuffer(1,beats.reduce((a,b)=>a+b),ctx.sampleRate);const d=creaks.getChannelData(0);let at=0;for(const n of beats){for(let i=0;i<n;i++)d[at+i]=Math.exp(-3*i/1024)*Math.min(1,(i+1)/24);at+=n}}
  const pulses=ctx.createBufferSource(),swing=G(0),gate=G();
  pulses.buffer=creaks;pulses.loop=true;pulses.connect(swing).connect(gate.gain);pulses.start(now);nodes.push(pulses);
  last=wave.connect(gate);creak={pulses,swing,gate}
 }
 last.connect(filter).connect(out);
 lfo.connect(depth).connect(wave.gain);lfo.start(now);nodes.push(lfo);
 let breath;
 if(voice===1||voice===5){
  if(!air){air=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=air.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const noise=ctx.createBufferSource(),band=ctx.createBiquadFilter();breath=G(0);
  noise.buffer=air;noise.loop=true;band.type='bandpass';band.frequency.value=Math.min(6000,hz*2.5);band.Q.value=.8;
  noise.connect(band).connect(breath).connect(shelf);noise.start(now);nodes.push(noise)
 }
 const reference=voice===1?.5:.37,tame=voice===1?0:1;
 function follow(s,when,first){
  const set=(p,v)=>{if(first)p.setValueAtTime(v,when);else{p.cancelScheduledValues(when);p.setTargetAtTime(v,when,.015)}};
  const amount=Math.min(.6,s.drive*2.4);
  set(dry.gain,1-amount);set(pre.gain,(1+(voice===1?1.5:2.5)*s.drive)/(reference*FOLD));set(wet.gain,amount*reference/(1+1.2*tame*s.drive));
  shelf.frequency.value=2.2*hz;shelf.gain.value=20*Math.log10(1+3*s.presence);
  set(wave.gain,s.trim*(1-.46*s.flutter)/(1+(.4+tame)*s.presence));set(depth.gain,.46*s.flutter*s.trim);lfo.frequency.value=s.flutterHz;
  if(creak){const loud=1+.75*s.creak;set(creak.gate.gain,(1-s.creak)*loud);set(creak.swing.gain,s.creak*loud);creak.pulses.playbackRate.value=s.creakHz*1024/ctx.sampleRate}
  if(breath)set(breath.gain,.03*(s.breath-(voice===1?1.05:.8)));
  set(filter.Q,20*Math.log10(s.q));
  if(first){filter.frequency.setValueAtTime(s.cutoff/2**(s.octaves*.787),when);filter.frequency.exponentialRampToValueAtTime(s.cutoff,when+s.sweep/1000)}
  else set(filter.frequency,s.cutoff)
 }
 return {input,follow}
}
