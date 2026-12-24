'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const melody=[62,65,69,71,74,76,77,79,81,83], codes='asdfghjkl;';
const voices=[
 ['Original DUO','#ff9b43','Pentatonic','Kick','Hi-hat','Two oscillators','Try Detune for a wider interval. The browser approximates the original synth.',[49,51,54,56,58,61,63,66,68,70],'kick','hat'],
 ['Ocarina','#5cafff','D · Five + five','Eureka','Yoo-bip','Breathy and round','Hold a key for gentle vibrato. Then bend it with Detune. The middle is in tune. Try the red, yellow and pink keys.',melody,'boom','chirp'],
 ['Crystal Harp','#bc95ff','D · Five + five','Sparkle','Chime','Glassy plucks','Move Detune for a deep harp or a sparkling one. Try alternating the low and high D keys.',melody,'sparkle','chime'],
 ['Arcade','#ff6660','A minor','Blast','Coin','Pulse and pixels','Push Wave past two thirds to blend in Robot. Keep it centered for the classic pulse sound.',[57,59,60,62,64,65,67,69,71,72],'blast','coin'],
 ['Frog Choir','#b0e447','D · Five + five','Bullfrog','Cricket','Croaks in harmony','Tap short notes. Push Wave up to make them creak. Move Detune to hear more of the pond, or Release to keep them croaking.',melody,'croak','cricket'],
 ['Woodland Flute','#55e2d1','D · Five + five','Wood block','Bird','Airy double flute','Push Wave for a breathy growl. Use Detune to hear a second flute.',melody,'wood','bird'],
 ['Cathedral','#ffdd57','D Dorian','Bell','Gong','Choir and strings','Hold a note for a slow swell. Detune adds bowed strings, and Release opens up the hall.',[50,52,53,55,57,59,60,62,64,65],'bell','gong'],
 ['Cat Piano','#ff8cb9','C pentatonic','Purr','Hiss','Sliding meows','Tap from low to high to go from cat to kitten. Turn Release up for endless meowing.',[48,50,52,55,57,60,62,64,67,69],'purr','hiss']
];
let studio,ctx,bus,analyser,selected=1,timer,beat=0;
// A duet: the loop keeps this voice and these sliders while the keys play `selected`.
let duet=null;
const loopVoice=()=>duet?duet.voice:selected;
// The two voices waiting in the duet box. The loop's follows the voice you pick until you start.
const picks={loop:4,you:1};
const active=new Map(), cache={};
const color=['#ef473c','#efd021','#70be3b','#428aff','#e872da'];
const faces=['duo','ocarina','harp','arcade','frog','flute','bell','cat'];
// Sprites come from docs/art/make_art.py, one letter per pixel.
function paint(c,name,skip=''){
 const rows=art.sprites[name],g=c.getContext('2d');c.width=Math.max(...rows.map(r=>r.length));c.height=rows.length;
 rows.forEach((r,y)=>[...r].forEach((k,x)=>{if(k!=='.'&&k!==skip){g.fillStyle=art.ink[k];g.fillRect(x,y,1,1)}}));return c
}
function sprite(name){return paint(document.createElement('canvas'),name)}
function backdrop(){
 const scale=5,f=document.createElement('canvas'),g=f.getContext('2d');f.width=240;f.height=24;
 for(const [name,x,y] of [['slidertree',6,6],['knob',24,8],['slidertree',44,6],['seed',70,12],['slidertree',92,6],['frog',120,6],['knob',150,8],['slidertree',172,6],['seed',192,12],['knob',214,8]])g.drawImage(sprite(name),x,y);
 for(let x=0;x<240;x++){g.fillStyle=x%5===4?art.ink.k:color[(x/5|0)%5];g.fillRect(x,19,1,2);g.fillStyle=art.ink[x%5===4?'k':'v'];g.fillRect(x,21,1,3)}
 const big=document.createElement('canvas');big.width=240*scale;big.height=24*scale;const b=big.getContext('2d');b.imageSmoothingEnabled=false;b.drawImage(f,0,0,big.width,big.height);
 const s=document.createElement('canvas');s.width=420;s.height=360;const t=s.getContext('2d');let seed=7;
 const next=n=>(seed=(seed*1103515245+12345)%2147483648)%997*n/997|0;
 for(let i=0;i<34;i++){t.fillStyle=['#fffbe8','#a4d8ff','#ff8cc6','#ffd93b'][i%4];t.globalAlpha=.32;const d=i%5?2:4;t.fillRect(next(105)*4,next(90)*4,d,d)}
 document.body.style.setProperty('--stage','url('+big.toDataURL()+')');document.body.style.setProperty('--stars','url('+s.toDataURL()+')')
}
function button(parent,text,click){
 const b=document.createElement('button');b.textContent=text;b.onclick=click;$(parent).appendChild(b);return b
}
function freq(n){return 440*2**((n-69)/12)}
function label(n){return ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n%12]+(Math.floor(n/12)-1)}
function start(){
 if(!ctx){
  ctx=new AudioContext();bus=ctx.createGain();analyser=ctx.createAnalyser();
  bus.connect(analyser).connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  $('#vol').oninput=()=>bus.gain.setTargetAtTime(+$('#vol').value/180,ctx.currentTime,.012);
  $('#vol').oninput()
 }
 if(ctx.state!=='running')ctx.resume()
}
let frame=0;
const data=new Uint8Array(1024);
function draw(){
 const c=$('#wave'),g=c.getContext('2d');
 if(analyser)analyser.getByteTimeDomainData(data);
 g.clearRect(0,0,c.width,c.height);g.fillStyle='#22381f';
 for(let i=0;i<50;i++){
  const y=active.size?(data[i*12]-128)*.11:Math.sin(i*.5)*Math.sin(i*Math.PI/50)*3;
  g.fillRect(i*2,Math.max(0,Math.min(12,Math.round((6+y)/2)*2)),2,2)
 }
 $('.lcd').classList.toggle('sing',active.size>0);frame=active.size&&!$('#play').hidden?requestAnimationFrame(draw):0
}
// Every voice's two pads can play the owner's sounds. pads.js fills these in.
const ownPads=voices.map(()=>[null,null]);
const anyOwn=()=>ownPads.some(two=>two.some(Boolean));
const padId=(i,v=selected)=>ownPads[v][i]?'own'+v+i:voices[v][8+i];
const padName=(i,v=selected)=>ownPads[v][i]?.name||voices[v][3+i];
function padLabels(){
 for(const [i,id,key] of [[0,'#left','Z'],[1,'#right','X']]){
  const b=document.createElement('b');b.textContent=key;$(id).replaceChildren(b,padName(i))
 }
}
function pcm(id){
 if(!cache[id]&&id.startsWith('own')){
  const own=ownPads[+id[3]][+id[4]].pcm,b=ctx.createBuffer(1,own.length,22050),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=own[i]/32768;
  cache[id]=b
 }
 if(!cache[id]){
  const raw=atob(clips[id]),b=ctx.createBuffer(1,raw.length/2,id==='chirp'?32000:22050),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=((raw.charCodeAt(i*2)|raw.charCodeAt(i*2+1)<<8)<<16>>16)/32768;
  cache[id]=b
 }
 return cache[id]
}
function end(k){
 const n=active.get(k);if(!n)return;
 active.delete(k);clearTimeout(n.t);n.b?.classList.remove('hit');
 const now=ctx.currentTime;if(n.g.gain.cancelAndHoldAtTime)n.g.gain.cancelAndHoldAtTime(now);else n.g.gain.cancelScheduledValues(now);n.g.gain.setTargetAtTime(0,now,n.tail);
 n.nodes.forEach(x=>x.stop(now+n.tail*6));
 if(!active.size)$('#pitch').textContent='Ready'
}
// Away from the Play tab, lessons have their own Detune and Wave. The rest stays at home.
const away=()=>$('#play').hidden;
const lesson={wave:512,freq:512,release:512,detune:512,res:512};
// Original DUO uses other notes than the rest. One semitone down, it fits a duet.
const noteOf=(voice,k)=>voices[voice][7][k]-(duet&&voice===0&&duet.voice+selected>0?1:0);
const pitchOf=(voice,k)=>freq(noteOf(voice,k))*(voice===1?2:1);
// Pass the duet as `part` to play one of the loop's own notes. It never touches yours.
function play(k,ms=0,rate=1,part=null){
 const voice=part?part.voice:selected,id=part?'loop'+k:k,sound=()=>solve(voice,part?part.knobs:away()?lesson:knobs,pitchOf(voice,k));
 start();end(id);const v=voices[voice],pad=k>=10,b=part?null:pad?$(k===10?'#left':'#right'):$('#keys').children[k];
 const now=ctx.currentTime,g=ctx.createGain(),nodes=[],s=pad||!voice?null:sound(),tail=pad?.04:s?s.release/4000:.06;
 const n={b,g,nodes,tail};active.set(id,n);b?.classList.add('hit');
 if(!frame&&!$('#play').hidden)frame=requestAnimationFrame(draw);
 const rise=pad?.001:[.004,.011,.001,.002,.001,.01,.055,.002][voice];
 g.connect(bus);g.gain.value=0;g.gain.setTargetAtTime(.72,now,rise);
 if(s&&s.sustain<.9)g.gain.setTargetAtTime(.72*s.sustain,now+rise*4,s.decay/3000);
 const fx=s?colour(voice,pitchOf(voice,k),g,nodes,now):null,layers=[];
 fx?.follow(s,now,true);
 function source(src,level){
  let gain=ctx.createGain();gain.gain.value=level;src.connect(gain).connect(fx?fx.input:g);src.start(now);nodes.push(src);layers.push({src,gain});return layers.at(-1)
 }
 function sample(id,speed,level=1,loop=false){
  let src=ctx.createBufferSource();src.buffer=pcm(id);src.loop=loop;src.playbackRate.value=speed;return source(src,level)
 }
 function osc(type,hz,level){
  const a=ctx.createOscillator();a.type=type;a.frequency.value=hz;source(a,level);return a
 }
 // The second layer follows Detune: its own pitch at home, or an interval above or below the lead.
 function pair(lead,layer,unison,home,level){
  const rate=layer.src.playbackRate||layer.src.frequency;
  n.tune=t=>{
   const at=ctx.currentTime,mix=t.blend;
   rate.setTargetAtTime(t.interval?unison*t.interval:home,at,.003);
   lead.gain.gain.setTargetAtTime(level*(1-mix),at,.01);layer.gain.gain.setTargetAtTime(level*mix,at,.01);
   if(voice===4||voice===7)for(const l of layers)l.src.loop=t.repeat
  };
  n.tune(s)
 }
 if(pad){
  const clip=padId(k-10,voice);sample(clip,rate);ms=pcm(clip).duration*1000/rate;if(!part)$('#pitch').textContent=padName(k-10)
 }else{
  const p=noteOf(voice,k),hz=freq(p);if(!part)$('#pitch').textContent=label(p+([1,5].includes(voice)?12:0));
  switch(voice){
   case 0:osc('square',hz/2,.24);osc('sawtooth',hz*.996,.23);break;
   case 1:{
    let o=osc('sine',2*hz,.56);const third=osc('sine',6*hz,.014);
    o.frequency.setValueAtTime(hz*1.982,now);o.frequency.linearRampToValueAtTime(hz*2,now+.055);
    let vibrato=ctx.createOscillator(),depth=ctx.createGain();vibrato.frequency.value=5.2;
    depth.gain.setValueAtTime(0,now+.06);depth.gain.linearRampToValueAtTime(2*hz*s.vibrato,now+.2);
    n.tune=t=>{
     const at=ctx.currentTime;
     for(const x of [o,third])x.detune.setTargetAtTime(1200*Math.log2(t.bend),at,.008);
     if(at>now+.2){depth.gain.cancelScheduledValues(at);depth.gain.setTargetAtTime(2*hz*t.vibrato,at,.02)}
    };
    for(const x of [o,third])x.detune.value=1200*Math.log2(s.bend);
    vibrato.connect(depth).connect(o.frequency);vibrato.start();nodes.push(vibrato);break
   }
   case 2:pair(sample('fairy',hz/293.665,.82),sample('fairy',hz/146.832,.18),hz/293.665,hz/146.832,1);break;
   case 3:{
    const o=osc('square',hz,.3);osc('triangle',hz*2,.2);const robot=sample('robot',hz/220,0);pair(layers[0],layers[1],hz,hz*2,.47);
    const detune=n.tune;
    n.tune=t=>{
     // Wave narrows the pulse, then hands over to the robot.
     const at=ctx.currentTime,w=part?part.knobs.wave:away()?512:knobs.wave,duty=.5+.45*w/1023,mix=clamp((w-640)/383,0,1);
     const im=new Float32Array(64),re=new Float32Array(64);for(let i=1;i<64;i++){re[i]=2*Math.sin(2*Math.PI*i*duty)/(i*Math.PI);im[i]=2*(1-Math.cos(2*Math.PI*i*duty))/(i*Math.PI)}
     o.setPeriodicWave(ctx.createPeriodicWave(re,im,{disableNormalization:true}));
     detune({...t,blend:t.blend});
     layers[0].gain.gain.cancelScheduledValues(at);layers[1].gain.gain.cancelScheduledValues(at);
     layers[0].gain.gain.setTargetAtTime(.3*(1-mix),at,.01);layers[1].gain.gain.setTargetAtTime((t.interval?.6:.5)*t.blend*(1-mix),at,.01);robot.gain.gain.setTargetAtTime(.8*mix,at,.01)
    };
    n.tune(s);break
   }
   case 4:case 5:{
    const i=Math.min(4,k),r=hz/freq(melody[i]),frog=voice===4,id=(frog?'frog':'flute')+['D','F','A','B','D2'][i];
    pair(sample(id,r,frog?.68:.85,!frog),sample(id,r*(frog?.66742:1.004),frog?.32:.15,!frog),r,r*(frog?.66742:1.004),1);break
   }
   case 6:pair(sample('temple',hz/146.832,.77,true),sample('bow',hz/146.832,.23,true),hz/146.832,hz/146.832,1);break;
   case 7:{const id=hz<392?'cat':'kitten',r=hz/(hz<392?261.626:523.251);pair(sample(id,r),sample(id,r,0),r,r,1);break}
  }
  if(s&&!part)n.follow=()=>{const t=sound();fx.follow(t,ctx.currentTime);n.tune?.(t);n.tail=t.release/4000}
 }
 if(ms)n.t=setTimeout(()=>end(id),ms)
}
function stop(){clearTimeout(timer);timer=null;beat=0;studio?.halt();[...active.keys()].forEach(end)}
// Pick a voice for the loop and the keys. With a duet, only the keys change.
function select(i,audible=true,next=null){
 if(next)[...active.keys()].filter(k=>typeof k==='number').forEach(end);
 else if(timer)[...active.keys()].forEach(end);else stop();
 selected=i;duet=next;const v=voices[i];
 if(duet){picks.loop=duet.voice;picks.you=i}else if(i!==picks.you)picks.loop=i;
$('#num').textContent='0'+(i+1);
 $('.box').style.setProperty('--accent',v[1]);$('#name').textContent=v[0];paint($('#face'),faces[i]);$('#scale').textContent=v[2];
 $('#hint').textContent=v[6];padLabels();
 for(const parent of ['#list','#ring'])all(parent+' button').forEach((el,j)=>{el.classList.toggle('selected',i===j);el.setAttribute('aria-pressed',i===j);el.classList.toggle('looping',duet?.voice===j)});
 document.body.classList.toggle('duet',!!duet);$('main').style.setProperty('--you',v[1]);$('main').style.setProperty('--loop',voices[loopVoice()][1]);
 all('#keys button').forEach((b,k)=>{let note=label(noteOf(i,k)+([1,5].includes(i)?12:0));b.querySelector('span').textContent=note;b.setAttribute('aria-label',note+' key '+(k+1))});
 $('#sliders').disabled=!i;$('#sliderTip').textContent=i?tips[i]:'These work on a real DUO. The browser version of Original DUO keeps them still.';
 studio?.display();if(audible&&(duet||!timer))play(0,300)
}
function solo(i){select(i,true,duet||{voice:selected,knobs:{...knobs}})}
// Tap a voice for everything. Hold it for a second and only the keys change, as on the DUO.
function choose(el,i){
 let wait,held=false;const cancel=()=>{clearTimeout(wait);el.classList.remove('holding')};
 el.onpointerdown=e=>{held=false;if(e.button!==0)return;el.classList.add('holding');wait=setTimeout(()=>{cancel();held=true;solo(i)},1000)};
 el.onpointerup=el.onpointerleave=el.onpointercancel=cancel;
 el.oncontextmenu=e=>e.preventDefault();
 el.onclick=()=>{cancel();if(!held)select(i);held=false}
}
const tips=['','Detune: bend the note up to a whole tone. Wave: vibrato or breath. Res: short plucks or a singing sweep.','Wave: shimmer or grit. Detune: a deep harp or more sparkle.','Wave: thinner pulse, then a robot. Detune: a deep partner or a wide shimmer.','Wave: smooth peeps, or slow, creaky croaks. Detune: a whole pond. Long Release: they keep croaking.','Wave: flutter tongue or a breathy growl. Detune: a second flute.','Wave: slow tremble or grit. Detune: from choir to strings. Release: a huge hall.','Wave: purr or snarl. Detune: two cats arguing. Long Release: they keep meowing.'];
for(const [id,name] of [['wave','Wave'],['freq','Freq'],['release','Release'],['detune','Detune'],['res','Res']]){
 const l=document.createElement('label'),r=document.createElement('input');
 Object.assign(r,{type:'range',min:0,max:1023,value:512,id:'k-'+id});l.append(name,r);$('#sliders').insertBefore(l,$('#center'));
 r.oninput=()=>{knobs[id]=Math.abs(r.value-512)<24?512:+r.value;for(const n of active.values())n.follow?.()};
 r.ondblclick=()=>{r.value=512;r.oninput()}
}
$('#center').onclick=()=>all('#sliders input').forEach(r=>r.ondblclick());
voices.forEach((v,i)=>{
 const angle=(i+.5)*Math.PI/4,b=button('#ring',i+1),l=button('#list','');choose(b,i);choose(l,i);
 b.style.left=50+37*Math.sin(angle)+'%';b.style.top=50-37*Math.cos(angle)+'%';b.title=v[0];b.setAttribute('aria-label','Voice '+(i+1)+' '+v[0]);
 l.innerHTML='<strong>'+(i+1)+' '+v[0]+'<span>'+v[5]+'</span></strong>';l.prepend(sprite(faces[i]));
 const div=document.createElement('article');div.className='card';
 div.innerHTML='<div class="row"><h3>'+v[0]+'</h3><button>Play '+(i+1)+'</button></div><p>'+v[6]+'</p><p><strong>Pads</strong>　'+v[3]+' / '+v[4]+'</p>';
 div.querySelector('button').onclick=()=>{tab('play');select(i)};
 div.querySelector('.row').prepend(sprite(faces[i]));
 $('#cards').appendChild(div);
 for(let el of [b,l,div])el.style.setProperty('--c',v[1])
});
function bind(el,k){
 el.onpointerdown=e=>{if(e.button!==0)return;el.setPointerCapture(e.pointerId);const a=el.getBoundingClientRect();studio.manual(k,0,k<10?1:2**(2*(e.clientX-a.left)/a.width-1));active.get(k).pointer=e.pointerId};
 el.onlostpointercapture=e=>{if(k<10&&active.get(k)?.pointer===e.pointerId){const n=active.get(k);n.t=setTimeout(()=>{if(active.get(k)===n)end(k)},70)}};
 el.onclick=e=>{if(e.detail===0)studio.manual(k,340)}
}
for(let i=0;i<10;i++){
 const b=button('#keys','');b.innerHTML='<i>'+(i+1)+'</i><span></span><kbd>'+codes[i].toUpperCase()+'</kbd>';b.style.setProperty('--c',color[i%5]);bind(b,i)
}
all('[data-art]').forEach(c=>paint(c,c.dataset.art));backdrop();
bind($('#left'),10);bind($('#right'),11);select(1,false);draw();
function key(e){
 if(e.key.length!==1)return;
 const n=(codes+'zx').indexOf(e.key.toLowerCase());if(n<0)return;
 if(e.type==='keyup'){if(n<10&&active.get(n)?.held)end(n);return}
 if(($('#play').hidden&&$('#songs').hidden)||$('#dialog').open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 if(e.target.matches?.('input:not([type=range]),select,textarea'))return;
 studio.manual(n);if(n<10)active.get(n).held=true
}
window.onkeydown=window.onkeyup=key;window.onblur=stop;
function tab(id){
 if($('#install progress')?.hidden===false)return;
 stop();studio.enter(id);all('main section').forEach(s=>s.hidden=s.id!==id);
 all('nav button').forEach(b=>{const active=b.dataset.tab===id;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});window.scrollTo(0,0)
}
all('nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
const dialog=$('#dialog');
function modal(title,msg,action,cb){
 stop();
 dialog.classList.remove('risk');$('#form').hidden=true;$('#form').innerHTML='';$('#yes').disabled=false;
 $('dialog h2').textContent=title;$('dialog p').textContent=msg;$('#yes').hidden=!action;
 $('#cancel').textContent=action?'Cancel':'Close';$('#yes').textContent=action||'';
 $('#yes').onclick=()=>{dialog.close();cb()};dialog.showModal();$('#cancel').focus()
}
$('#cancel').onclick=()=>dialog.close();
dialog.onclose=()=>{if(!dialog.open){$('#form').replaceChildren();$('#form').oninput=null;$('#yes').onclick=null}};
$('#about').onclick=()=>modal('OpenDatoDuo','A free, unofficial project for the Dato DUO. Not affiliated with or supported by Dato or any game company. All sounds in this edition are synthesized. The browser approximates the hardware sound. Based on the MIT-licensed DUO firmware, copyright 2022 DATO. No account, tracking or paid features. The loop, tempo, stars and your own songs are saved only in this browser when storage is available.');
