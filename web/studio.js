// Keep the editor local. Never send key presses to the device or installer.
studio = (() => {
 const defaults = () => [0,2,4,3,1,2,0,-1].map((note,i)=>({note,left:i===0,right:i===7}));
 const read = (key, fallback) => {
  try {return JSON.parse(localStorage.getItem('odd.'+key)) ?? fallback} catch {return fallback}
 };
 const save = (key, data) => {
  try {localStorage.setItem('odd.'+key, JSON.stringify(data));return true} catch {return false/* local files can disallow storage */}
 };
 const valid = p => Array.isArray(p) && p.length===8 && p.every(s=>s &&
   Number.isInteger(s.note) && s.note>=-1 && s.note<10 &&
   typeof s.left==='boolean' && typeof s.right==='boolean');
 const muted=new Set(); // only during a duet, and never saved
 let pattern=read('loop',null), cursor=0, recording=false, history=[];
 if(!valid(pattern)) pattern=defaults();
 const tempo=read('tempo',90);
 $('#speed').value=Number.isInteger(tempo)&&tempo>=50&&tempo<=180?tempo:90;
 $('#speed').oninput=()=>{
  $('#shareStatus').textContent='';
  $('#bpm').textContent=$('#speed').value+' BPM';
  save('tempo',+$('#speed').value);$('#myCode').value=code()
 };
 $('#editLoop').onclick=()=>{$('#write').focus({preventScroll:true});$('#studio').scrollIntoView({block:'center'})};
 for(let k=0;k<10;k++){
  const b=button('#quickKeys',k+1,()=>manual(k,270));
  b.style.setProperty('--c',color[k%5]);b.setAttribute('aria-label','Record key '+(k+1))
 }
 // Compact, versioned text format, independent of page URL or device IDs.
 const code=()=>['OD1',loopVoice()+1,$('#speed').value,
  pattern.map(s=>(s.note+1).toString(11)).join(''),
  pattern.map(s=>Number(s.left)+2*Number(s.right)).join('')].join('-').toUpperCase();
 $('#copyCode').onclick=async()=>{
  $('#myCode').select();
  try{await navigator.clipboard.writeText(code());$('#shareStatus').textContent='Copied!'}
  catch{$('#shareStatus').textContent='Select Copy to copy the highlighted code.'}
 };
 $('#loadLoop').onsubmit=e=>{
  e.preventDefault();
  const m=/^OD1-([1-8])-([1-9][0-9]{1,2})-([0-9A]{8})-([0-3]{8})$/i.exec($('#otherCode').value.trim());
  if(!m||+m[2]<50||+m[2]>180){
   $('#shareStatus').textContent='Check the code. The loop is unchanged.';return
  }
  stop();
  edit(()=>{
   pattern=[...m[3]].map((n,i)=>({note:parseInt(n,11)-1,left:!!(m[4][i]&1),right:!!(m[4][i]&2)}));
   cursor=0;recording=false;setSound(+m[1]-1,m[2])
  },true);
  $('#otherCode').value='';$('#run').focus();
  $('#shareStatus').textContent='Loop loaded. Press Play to hear it or Undo to go back.'
 };
 function setSound(voice,tempo){
  $('#speed').value=tempo;$('#speed').oninput();select(voice,false)
 }
 const cells=pattern.map((_,i)=>{
  const cell=document.createElement('div');
  cell.className='step';
  cell.innerHTML='<button class="stepnote"><small>'+(i+1)+'</small><span></span></button><button class="drum">L</button><button class="drum">R</button>';
  const [note,left,right]=cell.children;
  note.onclick=()=>{
   if(duet){if(!muted.delete(i))muted.add(i)}else{cursor=i;recording=true}
   display()
  };
  for(const [b,key] of [[left,'left'],[right,'right']])b.onclick=()=>{
   edit(()=>pattern[i][key]=!pattern[i][key]);
   if(!timer&&pattern[i][key])play(key==='left'?10:11,0,1,duet)
  };
  $('#steps').appendChild(cell);
  return cell
 });
 function display(){
  if(duet)recording=false;else{muted.clear();came=null}
  $('#duetLoop').value=picks.loop;$('#soloVoice').value=picks.you;duetLook();
  $('#quickKeys').hidden=!recording;
  $('#myCode').value=code();
  $('#shareStatus').textContent='';
  if(!elsewhere)save('voice',loopVoice());
  cells.forEach((cell,i)=>{
   const step=pattern[i],n=step.note;
   const [b,l,r]=cell.children;
   b.querySelector('span').textContent=n<0?'–':String(n+1);
   b.style.setProperty('--c',n<0?'#544880':color[n%5]);
   b.classList.toggle('muted',muted.has(i));
   b.setAttribute('aria-label','Step '+(i+1)+(n<0?', rest':', key '+(n+1))+(muted.has(i)?', muted':''));
   b.setAttribute('aria-pressed',cursor===i&&recording);
   [l,r].forEach((drum,j)=>{
    drum.setAttribute('aria-pressed',j?step.right:step.left);
    drum.title=loopVoice()===1?padName(j):voices[loopVoice()][3+j];
    drum.setAttribute('aria-label','Step '+(i+1)+' '+drum.title)
   })
  });
  $('#undo').disabled=!history.length;$('#rest').disabled=!recording;$('#write').disabled=!!duet;
  $('#write').setAttribute('aria-pressed',recording);
  $('#write').textContent=recording?'Done':'Record keys';
  $('#editHint').textContent=duet?'Duet • The loop stays '+voices[duet.voice][0]+' and your keys play '+voices[selected][0]+'. Tap a step to mute it.':recording?'Step '+(cursor+1)+' • Play a key or choose Rest. The next step follows automatically.':
   'Choose a step to change its key. Toggle L and R for '+voices[selected][3]+' and '+voices[selected][4]+'. Change voices to hear the same keys in another scale.'
 }
 function edit(fn,includeSound=false){
  const sound=includeSound?[loopVoice(),$('#speed').value]:null;
  history.push({pattern:JSON.stringify(pattern),cursor,recording,sound});
  if(history.length>48)history.shift();
  fn();save('loop',pattern);display()
 }
 function put(n){
  edit(()=>{pattern[cursor].note=n;cursor=(cursor+1)%8;if(cursor===0)recording=false})
 }
 $('#write').onclick=()=>{recording=!recording;if(recording)cursor=0;display()};
 // The duet box. One button starts a loop in one voice and gives your keys the other.
 let came=null; // the voice to go back to when that button started the duet
 for(const id of ['#duetLoop','#soloVoice'])voices.forEach((v,i)=>$(id).add(new Option(v[0],i)));
 const middle={wave:512,freq:512,release:512,detune:512,res:512};
 $('#duetLoop').onchange=e=>{
  picks.loop=+e.target.value;if(duet){came=null;select(selected,false,{voice:picks.loop,knobs:middle})}else duetLook();
  e.target.blur()
 };
 $('#soloVoice').onchange=e=>{picks.you=+e.target.value;if(duet)solo(picks.you);else duetLook();e.target.blur()};
 function duetLook(){
  const on=!!(duet&&timer);
  $('#duetBar').classList.toggle('on',on);$('#duetBar').style.setProperty('--l',voices[picks.loop][1]);$('#duetBar').style.setProperty('--y',voices[picks.you][1]);
  paint($('#loopFace'),faces[picks.loop]);paint($('#soloFace'),faces[picks.you]);
  $('#duetGo').textContent=on?'Stop the duet':'Start a duet';
  $('#duetSay').textContent=on?'Now play the keys!':'Two voices at once.'
 }
 function homeVoice(){const v=duet?came??duet.voice:selected;came=null;return v}
 $('#duetGo').onclick=()=>{
  const {loop,you}=picks;
  if(duet&&timer){stop();select(homeVoice(),false);Object.assign(picks,{loop,you});return display()}
  if(!duet){
   if(pattern.every(s=>s.note<0&&!s.left&&!s.right))edit(()=>{pattern=defaults()});
   came=selected;select(you,false,{voice:loop,knobs:loop===selected?{...knobs}:middle})
  }
  if(!timer)$('#run').onclick();
  if(matchMedia('(max-width:920px)').matches)$('#duetBar').scrollIntoView({block:'start'})
 };
 $('#duetHow').onclick=()=>{tab('guide');$('#duetGuide').scrollIntoView({block:'start'})};
 $('#duetTry').onclick=()=>{tab('play');$('#duetGo').onclick()};
 $('#rest').onclick=()=>{recording=true;put(-1)};
 $('#undo').onclick=()=>{
  const previous=history.pop();if(!previous)return;
  if(previous.sound)setSound(...previous.sound);
  pattern=JSON.parse(previous.pattern);cursor=previous.cursor;recording=previous.recording;save('loop',pattern);display()
 };
 $('#clear').onclick=()=>edit(()=>{pattern=defaults().map(()=>({note:-1,left:false,right:false}));cursor=0;recording=true});
 $('#preset').onclick=()=>edit(()=>{pattern=defaults();cursor=0;recording=false});
 function transport(on){
  $('#demo').textContent=on?'Stop loop':'Play a loop';
  $('#run').textContent=on?'Stop':'Play';
  if(!on)cells.forEach(c=>c.classList.remove('live'));
  duetLook()
 }
 let nextBeat=0;
 function tick(){
  const step=pattern[beat],delay=30000/Number($('#speed').value);
  cells.forEach((c,i)=>c.classList.toggle('live',beat===i));
  if(step.note>=0&&!muted.has(beat))play(step.note,delay*(loopVoice()===6?.92:.74),1,duet);
  if(step.left)play(10,0,1,duet);
  if(step.right)play(11,0,1,duet);
  beat=(beat+1)%8;
  const now=performance.now();
  nextBeat=Math.max(now,nextBeat+delay);
  timer=setTimeout(tick,nextBeat-now)
 }
 $('#demo').onclick=$('#run').onclick=()=>{
  if(timer)return stop();
  start();nextBeat=performance.now();tick();transport(true)
 };

 // Lesson progress is separate from listening, seeking and the play tab.
 const tunes=__TUNES__;
 const marksAllowed='↑↗↓↘~♭♯';
 // Your own songs live only in this browser. Anything damaged is left out.
 const validSong=t=>t&&typeof t.name==='string'&&t.name.trim()&&t.name.length<=40&&Array.isArray(t.keys)&&t.keys.length>0&&t.keys.length<=200&&
  t.keys.every(n=>Number.isInteger(n)&&n>=1&&n<=10)&&Array.isArray(t.beats)&&t.beats.length===t.keys.length&&t.beats.every(b=>typeof b==='number'&&b>=.2&&b<=8)&&
  Array.isArray(t.marks)&&t.marks.length===t.keys.length&&t.marks.every(m=>m===''||(typeof m==='string'&&m.length===1&&marksAllowed.includes(m)))&&
  Number.isInteger(t.voice)&&!!voices[t.voice];
 const own=t=>({name:t.name,keys:t.keys,beats:t.beats,marks:t.marks,voice:t.voice,star:t.star===true,mine:true,group:'mine',
  voices:[t.voice,...voices.map((_,i)=>i).filter(i=>i!==t.voice)]});
 const kept=read('mine',[]);
 let mine=(Array.isArray(kept)?kept.filter(validSong).slice(0,30):[]).map(own);
 const keep=()=>save('mine',mine.map(({name,keys,beats,marks,voice,star})=>({name,keys,beats,marks,voice,star})));
 const stored=read('stars',[]);
 const stars=new Set(Array.isArray(stored)?stored.filter(i=>Number.isInteger(i)&&i>=0&&i<tunes.length):[]);
 let current=tunes[0],pos=0,listenTimer=null,heard=0,earnedFromStart=true,previousVoice=1,elsewhere=false,making=false,playing=null;
 const notes=()=>current.keys;
 const home=$('#keys').parentElement;
 const volume=$('#vol').parentElement;
 const volumeHome=volume.parentElement;

 // Slides. Detune bends the Ocarina and Wave adds vibrato, as on the DUO.
 const pots={'↑':1023,'↗':799,'↘':225,'↓':0,'♯':799,'♭':225};
 let sliding=null;
 function setSlider(id,value){
  lesson[id]=value;for(const n of active.values())n.follow?.();
  all('[data-slide='+id+']').forEach(r=>{r.value=value})
 }
 function center(){clearInterval(sliding);sliding=null;setSlider('detune',512);setSlider('wave',512)}
 function slide(mark,ms){
  center();if(!mark||selected!==1)return;
  if(mark==='♯'||mark==='♭')return setSlider('detune',pots[mark]);
  const id=mark==='~'?'wave':'detune',to=mark==='~'?90:pots[mark],began=performance.now();
  sliding=setInterval(()=>{
   const x=clamp(((performance.now()-began)/ms-.3)/.3,0,1);
   setSlider(id,Math.round(512+(to-512)*x));if(x===1){clearInterval(sliding);sliding=null}
  },16)
 }
 const cues={'↑':'slide Detune all the way up while it sounds','↗':'slide Detune up one semitone, about halfway from the middle to the end','↘':'slide Detune down one semitone, about halfway from the middle to the end','↓':'slide Detune all the way down while it sounds','~':'slide Wave down for vibrato','♯':'set Detune one semitone up before you press','♭':'set Detune one semitone down before you press'};
 all('[data-slide]').forEach(r=>{r.oninput=()=>{
  clearInterval(sliding);sliding=null;const v=+r.value;setSlider(r.dataset.slide,Math.abs(v-512)<24?512:v);judge()
 }});

 const groups=[['mine','My songs'],['ocarina','OpenDatoDuo originals'],['traditional','Old favorites']];
 let tuneButtons=[];
 const shelf=()=>groups.flatMap(([id])=>[...mine,...tunes].filter(t=>t.group===id));
 function tuneList(){
  $('#tunes').replaceChildren();tuneButtons=[];
  for(const [id,title] of groups){
   const group=shelf().filter(t=>t.group===id);if(!group.length)continue;
   const h=document.createElement('h3');h.textContent=title;$('#tunes').append(h);
   for(const t of group){
    const b=button('#tunes',t.name,()=>{
     load(t);
     if(matchMedia('(max-width:980px)').matches)$('.lesson').scrollIntoView({block:'start'})
    });
    b.prepend(sprite(faces[t.voices[0]]));b.appendChild(document.createElement('b'));tuneButtons.push([t,b])
   }
  }
 }
 function tally(){
  $('#songCount').textContent=stars.size+' / '+tunes.length+' learned';
  tuneButtons.forEach(([t,b])=>{
   b.querySelector('b').textContent=(t.mine?t.star:stars.has(tunes.indexOf(t)))?'★':'';
   b.setAttribute('aria-pressed',t===current)
  })
 }
 function highlight(i){
  all('#songNotes button').forEach((b,j)=>{
   b.setAttribute('aria-current',i===j?'true':'false');
   b.classList.toggle('done',j<i)
  });
  all('#keys button').forEach((b,k)=>b.classList.toggle('next',!making&&k+1===notes()[i]))
 }
 const cueAt=i=>selected===1&&current.marks[i]?' • '+cues[current.marks[i]]:'';
 function prompt(again=false){
  highlight(pos);const total=notes().length;
  $('#songProgress').max=total;$('#songProgress').value=pos;
  $('#progressLabel').textContent=pos+' / '+total+' notes';
  if(pos===total){
   $('#feedback').textContent=earnedFromStart?'★ You played the whole tune!':'Great finish! Start over to earn a star.';
   return
  }
  const n=notes()[pos];
  $('#feedback').textContent=(again?'Try again • ':'Next • ')+'Key '+n+' • '+['red','yellow','green','blue','pink'][(n-1)%5]+' • '+$('#keys').children[n-1].querySelector('span').textContent+' • '+codes[n-1].toUpperCase()+cueAt(pos)
 }
 function chip(parent,n,mark,click){
  const b=button(parent,n,click);
  b.style.setProperty('--c',color[(n-1)%5]);b.classList.toggle('upper',n>5);if(mark)b.dataset.mark=mark;return b
 }
 const showSlides=()=>{$('#slideBox').hidden=selected!==1||!current.marks.some(Boolean)};
 function load(t){
  stop();unmake();current=t;pos=0;earnedFromStart=true;
  $('#songTitle').textContent=t.name;$('#deleteSong').hidden=!t.mine;
  const choices=$('#songVoice');choices.replaceChildren();
  for(const v of t.voices)choices.add(new Option(voices[v][0],v));
  choices.disabled=choices.length===1;
  select(+choices.value,false);showSlides();
  $('#songNotes').replaceChildren();
  notes().forEach((n,j)=>{
   const b=chip('#songNotes',n,t.marks[j],()=>{
    stop();pos=j;earnedFromStart=j===0;prompt();slide(t.marks[j],600);play(n-1,600)
   });
   b.setAttribute('aria-label','Practice from note '+(j+1)+', key '+n+(t.marks[j]?', '+cues[t.marks[j]]:''))
  });
  tally();prompt()
 }
 const beatMs=t=>(t.beat||350)*100/Number($('#pace').value);
 function manual(k,ms,rate){
  if(!$('#songs').hidden){
   if(k>=10)return;
   if(making){note(k);return play(k,ms,rate)}
   if(listenTimer||playing)stop();
   if(pos===notes().length){pos=0;earnedFromStart=true}
   if(k+1===notes()[pos]){
    if($('#autoSlide').checked)slide(current.marks[pos],current.beats[pos]*beatMs(current)*.83);
    pos++;
    if(pos===notes().length&&earnedFromStart){
     if(current.mine){current.star=true;keep()}else{stars.add(tunes.indexOf(current));save('stars',[...stars])}
     tally()
    }
    prompt()
   }else{
    if($('#autoSlide').checked)center();
    prompt(true);
    const b=$('#keys').children[k];b.classList.add('miss');
    setTimeout(()=>b.classList.remove('miss'),220)
   }
  }else if(recording&&k<10)put(k);
  play(k,ms,rate)
 }
 $('#songVoice').onchange=e=>{stop();select(+e.target.value,false);e.target.blur();showSlides();prompt()};
 $('#restart').onclick=()=>{stop();pos=0;earnedFromStart=true;prompt()};
 $('#nextTune').onclick=()=>{const s=shelf();load(s[(s.indexOf(current)+1)%s.length])};
 $('#deleteSong').onclick=()=>{
  const t=current;
  modal('Delete '+t.name+'?','This removes your song from this browser. It cannot be undone.','Delete song',()=>{
   mine=mine.filter(x=>x!==t);keep();tuneList();load(tunes[0])
  })
 };
 $('#pace').oninput=()=>$('#paceLabel').textContent=$('#pace').value+'%';
 function listen(){
  if(heard===notes().length){stop();return}
  const delay=current.beats[heard]*beatMs(current);
  highlight(heard);$('#feedback').textContent='Listening • '+(heard+1)+' of '+notes().length+cueAt(heard);
  slide(current.marks[heard],delay*.83);play(notes()[heard]-1,delay*.83);heard++;
  listenTimer=setTimeout(listen,delay)
 }
 $('#listen').onclick=()=>{
  if(listenTimer)return stop();
  stop();unmake();heard=0;$('#listen').textContent='Stop';listen()
 };

 // Make your own song. Recording borrows the keyboard, then gives it back.
 let draft={keys:[],beats:[],marks:[]},picked=-1,pressed=0;
 voices.forEach((v,i)=>$('#makerVoice').add(new Option(v[0],i,i===1,i===1)));
 const makerVoice=()=>+$('#makerVoice').value;
 for(const [m,title] of [['','None'],['↗','↗ Up 1'],['↑','↑ Up 2'],['↘','↘ Down 1'],['↓','↓ Down 2'],['~','~ Vibrato']]){
  const b=button('#marks',title,()=>{draft.marks[picked]=m;makerShow();const n=picked;stop();select(makerVoice(),false);slide(m,800);play(draft.keys[n]-1,800)});
  b.className='mini';b.type='button';b.dataset.set=m
 }
 function makerShow(){
  $('#makerNotes').replaceChildren();
  draft.keys.forEach((n,i)=>{
   const b=chip('#makerNotes',n,draft.marks[i],()=>{picked=i;makerShow()});
   b.setAttribute('aria-pressed',i===picked);b.setAttribute('aria-label','Note '+(i+1)+', key '+n)
  });
  const some=draft.keys.length>0;
  $('#marks').hidden=!some||makerVoice()!==1;
  all('[data-set]').forEach(b=>b.setAttribute('aria-pressed',some&&draft.marks[picked]===b.dataset.set));
  for(const id of ['#makerPlay','#makerUndo','#makerClear','#makerSave'])$(id).disabled=!some
 }
 function note(k){
  const now=performance.now(),i=draft.keys.length;
  if(i>=200){unmake();$('#makerStatus').textContent='That is 200 notes, the most one song can hold.';return}
  if(i&&pressed&&$('#timing').checked)draft.beats[i-1]=Math.round(clamp((now-pressed)/350,.25,4)*20)/20;
  draft.keys.push(k+1);draft.beats.push(1);draft.marks.push('');pressed=now;picked=i;makerShow();
  $('#makerStatus').textContent='Recording • '+(i+1)+(i?' notes':' note')
 }
 function unmake(){
  if(!making)return;
  making=false;pressed=0;$('#lessonKeys').append($('#keys'));
  $('#make').textContent='Keep recording';$('#make').setAttribute('aria-pressed',false);
  $('#makerStatus').textContent=draft.keys.length?'Tap a note to add a slide, or name your song and save it.':'';
  if(!draft.keys.length)$('#make').textContent='Start recording';
  select(+$('#songVoice').value,false);prompt()
 }
 $('#make').onclick=()=>{
  if(making){stop();return unmake()}
  stop();making=true;pressed=0;select(makerVoice(),false);$('#makerKeys').append($('#keys'));
  $('#make').textContent='Stop recording';$('#make').setAttribute('aria-pressed',true);
  $('#makerStatus').textContent='Recording • Play your tune on the keys';highlight(pos)
 };
 $('#makerVoice').onchange=e=>{stop();if(making)select(makerVoice(),false);e.target.blur();makerShow()};
 $('#makerUndo').onclick=()=>{for(const list of Object.values(draft))list.pop();picked=draft.keys.length-1;pressed=0;makerShow()};
 $('#makerClear').onclick=()=>{draft={keys:[],beats:[],marks:[]};picked=-1;pressed=0;makerShow();$('#makerStatus').textContent='';if(!making)$('#make').textContent='Start recording'};
 $('#makerPlay').onclick=()=>{
  if(playing)return stop();
  stop();unmake();select(makerVoice(),false);$('#makerPlay').textContent='Stop';let i=0;
  const next=()=>{
   if(i===draft.keys.length)return stop();
   const ms=draft.beats[i]*350;all('#makerNotes button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
   slide(draft.marks[i],ms*.83);play(draft.keys[i]-1,ms*.83);i++;playing=setTimeout(next,ms)
  };
  next()
 };
 $('#saveSong').onsubmit=e=>{
  e.preventDefault();stop();unmake();
  const name=$('#songName').value.trim();
  if(!name||!draft.keys.length)return;
  if(mine.length>=30){$('#makerStatus').textContent='You have 30 songs. Delete one to save another.';return}
  const voice=makerVoice(),song=own({name,...draft,marks:draft.marks.map(m=>voice===1?m:''),voice});
  mine.push(song);const safe=keep();tuneList();load(song);
  draft={keys:[],beats:[],marks:[]};picked=-1;$('#songName').value='';makerShow();$('#make').textContent='Start recording';
  $('#makerStatus').textContent=safe?'Saved under My songs, only in this browser.':'Added under My songs. This browser is not saving, so it lasts until you close the page.';
  $('.lesson').scrollIntoView({block:'start'})
 };

 // Bend school. Each step listens to the sliders while you hold the note.
 const steps=[
  {name:'Find the middle',key:5,goal:'home',text:'Hold the note, push Detune away, then bring it back. The green part is all in tune, so you never need the exact center.'},
  {name:'Up one',key:6,mark:'↗',to:7,song:'Good Morning, Radish',text:'Hold key 6 and slide Detune up about halfway from the middle to the end. There is a small flat spot there, and it matches key 7.'},
  {name:'Up two',key:8,mark:'↑',to:9,song:'Thunder Kettle',text:'Hold key 8 and slide Detune all the way up. Two semitones later you land on key 9.'},
  {name:'Down two',key:6,mark:'↓',to:5,song:'Pillow Moon',text:'Hold key 6 and let Detune fall all the way down. It sinks to key 5, like a sigh.'},
  {name:'Set it first',key:5,mark:'♭',song:'Patapan',text:'Let go of the note. Set Detune about halfway from the middle to the bottom, then hold key 5. Now it plays C♯, a note with no key of its own.'},
  {name:'Vibrato',key:5,mark:'~',song:'Pillow Moon',text:'Hold a long note and slide Wave down. The further you go, the more it sings. Bring it back for a plain note.'}
 ];
 let step=0,held=false,wandered=false,demo=null,ready=false;
 const stepButtons=steps.map((s,i)=>{const b=button('#bendSteps',(i+1)+' '+s.name,()=>school(i));b.className='mini';return b});
 function school(i){
  stop();step=i;wandered=false;const s=steps[i];
  $('#bendTitle').textContent=(i+1)+'. '+s.name;$('#bendText').textContent=s.text;
  $('#bendSong').hidden=!s.song;$('#bendSong').textContent=s.song?'Play '+s.song:'';
  $('#bendReadout').textContent='Hear it first, then try it yourself.';
  stepButtons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 }
 function judge(){
  if($('#guide').hidden)return;
  const s=steps[step],bend=bendSteps(lesson.detune),flat=Math.abs(bend)<.01;
  let text=flat?'In tune':(bend>0?'Up ':'Down ')+Math.abs(bend).toFixed(1)+' semitones',won=false;
  if(held){
   if(Math.abs(bend)>=1)wandered=true;
   if(s.goal==='home')won=wandered&&flat;
   else if(s.mark==='~'){won=lesson.wave<200;text=lesson.wave<440?'Vibrato on':'Plain note'}
   else won=Math.abs(bend-{'↗':1,'↑':2,'↓':-2,'♭':-1}[s.mark])<.03&&(s.mark!=='♭'||ready)
  }else text+=' • Now hold the note';
  if(won){text+=' • ★ Got it!';stepButtons[step].textContent=(step+1)+' '+s.name+' ★'}
  $('#bendReadout').textContent=text
 }
 $('#bendHold').onclick=()=>{
  if(held)return stop();
  const at=lesson.detune,wave=lesson.wave;stop();setSlider('detune',at);setSlider('wave',wave);
  ready=Math.abs(bendSteps(at)+1)<.03;held=true;wandered=false;
  $('#bendHold').textContent='Let go';$('#bendHold').setAttribute('aria-pressed',true);
  play(steps[step].key-1);judge()
 };
 $('#bendHear').onclick=()=>{
  stop();const s=steps[step];$('#bendReadout').textContent='Listen, and watch the slider';
  slide(s.goal==='home'?'↗':s.mark,1500);play(s.key-1,1500);
  demo=setTimeout(()=>{center();if(s.to){play(s.to-1,800);$('#bendReadout').textContent='And this is key '+s.to+'. They match.'}else $('#bendReadout').textContent='Your turn. Hold the note and try it.'},1650)
 };
 $('#bendSong').onclick=()=>{current=tunes.find(t=>t.name===steps[step].song);tab('songs')};

 function halt(){
  transport(false);clearTimeout(demo);center();
  if(held){held=false;$('#bendHold').textContent='Hold the note';$('#bendHold').setAttribute('aria-pressed',false)}
  if(playing){clearTimeout(playing);playing=null;$('#makerPlay').textContent='Play back';select(+$('#songVoice').value,false);makerShow();prompt()}
  if(listenTimer){clearTimeout(listenTimer);listenTimer=null;$('#listen').textContent='Listen';prompt()}
 }
 function enter(id){
  recording=false;unmake();
  if(id!=='play'&&!elsewhere){previousVoice=homeVoice();elsewhere=true}
  const inSongs=$('#keys').parentElement!==home;
  if(id==='songs'&&!inSongs){
   $('#lessonVolume').append(volume);$('#lessonKeys').append($('#keys'));load(current)
  }else if(id!=='songs'){
   if(inSongs){home.append($('#keys'));all('#keys button').forEach(b=>b.classList.remove('next'))}
   (id==='guide'?$('#bendVolume'):volumeHome).append(volume)
  }
  if(id==='guide'){select(1,false);school(step)}
  if(id==='play'&&elsewhere){elsewhere=false;select(previousVoice,false)}
  display()
 }
 tuneList();makerShow();
 const voice=read('voice',1);
 if(Number.isInteger(voice)&&voices[voice])select(voice,false);
 $('#speed').oninput();display();
 return {manual,halt,enter,display}
})();
