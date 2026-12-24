"""Render the self-contained web app: player, sounds, installer and firmware.

    python3 web/render.py OUT/source PAGE.html [OUT/OpenDatoDuo-2.1.bin]
"""
import argparse,base64,gzip,hashlib,json,re,sys,struct,math,random
from pathlib import Path
here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source',type=Path)
parser.add_argument('output',type=Path)
parser.add_argument('firmware',type=Path,nargs='?',default=here.parent/'firmware/OpenDatoDuo-2.1.bin')
parser.add_argument('--play-only',action='store_true',help='Omit firmware and all hardware access')
args=parser.parse_args()
src=args.source/'brains2/apps/duo'
samples=dict(re.findall(r'static const int16_t (\w+)_pcm\[\] = \{([^}]+)\};',(src/'voice_bank.inc').read_text()))
for name in ['boom','chirp']: samples[name]=(src/(name+'_pcm.inc')).read_text()
assert len(samples)==30
def encode(a):return base64.b64encode(struct.pack('<%dh'%len(a),*a)).decode()
data={k:encode(list(map(int,a.strip().rstrip(',').split(',')))) for k,a in samples.items()}
rng=random.Random(24)
time=[i/22050 for i in range(7000)]
data['kick']=encode([int(23500*math.sin(6.283*(64*t+4*(1-math.exp(-46*t))))*math.exp(-18*t)) for t in time])
data['hat']=encode([int(11300*rng.uniform(-1,1)*math.exp(-42*t)) for t in time])
sys.path.insert(0,str(here.parent/'docs/art'))
sys.dont_write_bytecode=True
from make_art import INK,SPRITES,SONGS,guide_steps
images={}
if not args.play_only:
    sys.path.insert(0,str(here.parent/'helper'))
    from device import IMAGES,OLDER,VERSION
    images={'loader':{'sha256':IMAGES['loader'][1]}}
    for kind,file in [('install',args.firmware),('restore',here.parent/'firmware/dato-2.3.0-rc1.bin')]:
        raw=file.read_bytes();_,digest,commit=IMAGES[kind]
        if hashlib.sha256(raw).hexdigest()!=digest: raise SystemExit(f'{file} does not match the fingerprint in helper/device.py')
        images[kind]={'sha256':digest,'commit':commit,'size':len(raw),'version':VERSION if kind=='install' else '2.3.0-rc1','data':base64.b64encode(gzip.compress(raw,9,mtime=0)).decode()}
    # The one part of our image that may differ from the release: room for two pad sounds on each voice.
    # Keep this layout in step with user_pads.h. When a new release comes out, this one
    # moves to OLDER and still needs its pads entry, or Windows can't recognize it.
    raw=args.firmware.read_bytes();tag=b'ODD-USER-PADS-02';at=raw.find(tag);frames=33075;size=16*4+16*frames
    if raw.count(tag)!=1 or any(raw[at+16:at+16+size]) or at+16+size>len(raw): raise SystemExit('Check the pad sound space in the firmware')
    images['install']['pads']={'at':at+16,'size':size,'frames':frames}
    images['older']=[]
    for version,commit,size,digest,*pads in OLDER:
        old={'version':version,'commit':commit,'size':size,'sha256':digest}
        if pads: old['pads']=dict(zip(('at','size'),pads))
        images['older'].append(old)
names=['duo','ocarina','harp','arcade','frog','flute','bell','cat','seed','slidertree','knob']
art={'ink':INK,'sprites':{n:SPRITES[n].strip('\n').split('\n') for n in names}}
art['sprites'].update({name+str(i+1):rows for name,steps in zip(('duet','lock'),guide_steps()) for i,rows in enumerate(steps)})
font=base64.b64encode((here/'pixel.woff2').read_bytes()).decode()
songs=[]
arrangements=json.loads((here/'lessons.json').read_text())
for line in (here.parent/'docs/SONGBOOK.md').read_text().splitlines():
    if line.startswith('| **'):
        played=re.findall(r'(\d+)([↑↗↓↘~♭♯]?)',line.split('|')[3])
        keys=[int(n) for n,_ in played];marks=[m for _,m in played]
        if not keys or not all(1<=n<=10 for n in keys):
            raise ValueError(f'Invalid song {line}')
        name=line.split('**')[1]
        printed,_,_,lines=SONGS[len(songs)]
        if printed!=name.upper() or [n+m for n,m in played]!=[n for n in ' '.join(lines).split() if n!='-']:
            raise ValueError(f'Printed and interactive songbooks disagree on {name}')
        arrangement=arrangements.pop(name)
        if len(arrangement['beats'])!=len(keys) or not all(b>0 for b in arrangement['beats']):
            raise ValueError(f'Check rhythm for {name}')
        if not arrangement['voices'] or not all(v in range(8) for v in arrangement['voices']):
            raise ValueError(f'Check instrument choices for {name}')
        if any(marks) and arrangement['voices']!=[1]:
            raise ValueError(f'Slides only work on the Ocarina: {name}')
        songs.append(dict(name=name,keys=keys,marks=marks,**arrangement))
if arrangements or len(songs)!=len(SONGS):
    raise ValueError('Check the songbook against the lesson arrangements in lessons.json')

html=(here/'index.html').read_text()
if args.play_only:
    html=re.sub(r'<!--hardware-->.*?<!--/hardware-->','',html,flags=re.S)
    html=html.replace('Eight voices for your DUO','Play Edition')
values={
    'FONT':font, 'ART':json.dumps(art), 'SAMPLES':json.dumps(data), 'IMAGES':json.dumps(images),
    'SELECT':base64.b64encode((here.parent/'docs/art/select.svg').read_bytes()).decode(),
    'SLIDERS':(here/'sliders.js').read_text(), 'PLAYER':(here/'player.js').read_text(), 'PADS':(here/'pads.js').read_text(), 'STYLES':(here/'studio.css').read_text(),
    'STUDIO':(here/'studio.html').read_text(),
    'LESSONS':(here/'studio.js').read_text().replace('__TUNES__',json.dumps(songs).replace('<',r'\u003c')),
    'INSTALLER':"tab('play');" if args.play_only else (here/'installer.js').read_text()
}
for key,value in values.items():
    html=html.replace('__'+key+'__',value)
notice=(here.parent/'LICENSE').read_text()
if not args.play_only:
    # The single file carries both firmware images, so it carries their notices too.
    for path in [here.parent/'THIRD_PARTY.md',*sorted((here.parent/'licenses').glob('*.txt'))]:
        notice+='\n\n===== '+path.name+' =====\n\n'+path.read_text()
    if '-->' in notice or '--!>' in notice: raise SystemExit('A license notice would end the HTML comment early')
html=html.replace('<!doctype html>', '<!doctype html>\n<!--\n'+notice+'\n-->')
args.output.write_text(html)
