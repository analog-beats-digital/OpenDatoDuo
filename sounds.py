from pathlib import Path
import wave,sys
import numpy as np

root = Path(sys.argv[1])
rate = 22050
rng = np.random.default_rng(8246)
samples = {}
def add(name, x, loop=False):
    x = x - np.mean(x)
    if not loop:
        x *= np.minimum(1, np.arange(len(x))/32) * np.minimum(1, np.arange(len(x))[::-1]/180)
    assert 200 < len(x) < 60000 and np.std(x) > 0
    x *= min(22000/np.max(np.abs(x)), 7500/np.std(x))
    samples[name] = (np.rint(x).astype('<i2'),loop)

def time(seconds):
    return np.arange(round(seconds*rate))/rate
def sin(cycles):
    return np.sin(2*np.pi*cycles)
def tone(freq):
    return sin(np.cumsum(freq)/rate)
def strike(t,f,decay):
    return sin(f*t)*np.exp(-t/decay)
def burst(t,offset,f,d):
    return np.where(t>=offset,strike(t-offset,f,d),0)
def noise(t):
    return rng.standard_normal(len(t))

# D4 plucked string with slightly stretched partials and delayed glints.
t=time(1.45)
f=293.665
add('fairy',sum(strike(t,f*i*(1+.00032*(i*i-1)),.56/i**.7)/i for i in range(1,9))
    +.17*burst(t,.052,4*f,.33)+.13*burst(t,.105,6*f,.29))
# Integer cycles keep the sustained choir, bow and vocoder loops seamless.
t=time(2)
choir=np.zeros_like(t)
for f in (146,147,148,293,294,295,440,441):
    for k in range(1,21):
        hz=k*f
        vowel=sum(a*np.exp(-((hz-c)/b)**2) for a,c,b in [(1,570,140),(.3,1020,145),(.13,2550,220)])
        choir += (vowel+.10)/k**1.14*sin(hz*t+.029*k*sin(5*t+f)+rng.random()*6)
add('temple',choir,True)
add('bow',sum(sin(f*i*t+.006*i*sin(5.5*t)+rng.random())/i**1.18 for i in range(1,16) for f in (146.5,147.5)),True)
add('robot',sum(sin(220*k*t+.6*sin(62*t))*(.35+np.cos(2*np.pi*(3*t+k/9))**6)/k**.72 for k in range(1,19)),True)
# Sweep from a nasal 'ee' to an open 'ow' with a descending tail.
t=time(.69)
for name,base in [('cat',395),('kitten',790)]:
    u=np.clip((t-.06)/.39,0,1)
    freq=base*(1-.39*np.exp(-t*30)+.14*np.exp(-((t-.12)/.07)**2)-.38*u**2+.012*sin(8*t))
    meow=sum(tone(k*freq)*(.27/k+.74*np.exp(-((k*freq-(2400-1500*u))/480)**2)/k**.5) for k in range(1,10))
    add(name,meow*np.minimum(t/.042,1)*np.exp(-3.3*u**3))

t=time(.84)
add('sparkle',sum(burst(t,i*.054,f,.12) for i,f in enumerate([1319,1760,2217,2637,3520,4435])))
add('chime',strike(t,1046,.28)+.45*strike(t,1570,.31)+.35*strike(t,2630,.23))
t=time(.39)
add('blast',(np.repeat(noise(t[::18]),18)[:len(t)]*.48 + np.sign(tone(50+400*np.exp(-t*18))))*np.exp(-9*t))
add('coin',np.sign(tone(np.where(t<.068,988,1319)))*np.exp(-7*t))
t=time(.55)
# A bullfrog: "jug-o-rum", in slow pulses. The deep note itself is below what the
# DUO's small speaker can play, so most of the sound is in its overtones.
pulse=np.mod(24*t,1)
throat=104+16*np.exp(-t*14)-10*t/.55
add('croak',sum(tone(k*throat)*(np.exp(-((k*throat-520-260*sin(3*t))/210)**2)+.5*np.exp(-((k*throat-1350)/300)**2)+.12)
    for k in range(1,18))*np.exp(-3.2*pulse)*np.minimum(1,pulse/.04)*np.minimum(1,(.55-t)/.12))
add('cricket',sin(3550*t)*np.maximum(0,sin(22*t))**3*np.maximum(0,sin(4*t)))
add('wood',strike(t,382,.048)+.5*strike(t,1070,.024)+noise(t)*np.exp(-t*360))
add('bird',tone(1600+960*sin(6*t))*np.maximum(0,sin(6*t))**2*np.exp(-2*t))
t=time(1.38)
add('bell',sum(strike(t,330*k,.61/k**.58)/k**.65 for k in (1,2,2.39,3,4.2,5.43)))
add('gong',sum(strike(t,133*k,.65/k**.46)/k**.48 for k in (1,1.03,1.51,2.31,3.57,4.4,6.15,8.7))+.15*noise(t)*np.exp(-t*12))
t=time(.66)
add('purr',(.5+.49*sin(26*t))**2*(sin(102*t)+.36*sin(213*t)+.17*noise(t)))
add('hiss',np.diff(noise(t),prepend=0)*np.exp(-4*t)*np.minimum(1,t/.04))

# Five original croaks and seamless flutes, with integer cycle counts.
# "Rib" is a closed mouth and "bit" an open one that jumps up at the end. Half-pitch
# overtones make it gruff. The creaking itself is added live, by the Wave slider.
for name,hz in zip(('D','F','A','B','D2'),(293.665,349.228,440,493.883,587.33)):
    t=time(.34)
    bit=np.clip((t-.135)/.03,0,1)
    glottis=hz*(1-.16*np.exp(-t*45)-.10*np.exp(-((t-.15)/.02)**2)+.07*np.clip((t-.25)/.09,0,1))
    croak=.5*tone(glottis)
    for k in range(1,25):
        h=k*glottis/2
        mouth=np.exp(-((h-620-330*bit)/230)**2)+.75*np.exp(-((h-1250-650*bit)/300)**2)+.3*np.exp(-((h-3000)/500)**2)
        croak+=(mouth+.05)*(.45 if k%2 else 1)*sin(np.cumsum(h)/rate+.37*k*k)
    add('frog'+name,croak*(1-.75*np.exp(-((t-.137)/.016)**2))*np.minimum(1,(.34-t)/.07))
    frames=round(73*rate/(2*hz))
    phi=np.arange(frames)/frames
    phase=73*phi+.013*sin(phi)
    add('flute'+name,sin(phase)+.23*sin(2*phase)+.07*sin(3*phase)+.017*noise(phi),True)
# The two Ocarina pads. Both files keep the names the firmware looks for.
# Left, "Eureka": a pop, then four glassy notes that skip up, sag and leap.
# Mostly above 500 Hz, because that is what the DUO's small speaker can play.
t=time(1.05)
def glass(offset,f,d,level):
    body=burst(t,offset,f,d)+.32*burst(t,offset,2.01*f,d*.6)+.16*burst(t,offset,4.1*f,d*.22)
    return level*body
eureka=.55*tone(210+700*np.exp(-t*55))*np.exp(-t*45)
for offset,f,d,level in [(.0,587.33,.11,.8),(.085,987.77,.10,.8),(.215,880,.12,.75),(.40,1318.51,.27,1)]:
    eureka+=glass(offset,f,d,level)
eureka+=.22*burst(t,.40,2637,.3)*(.5+.5*sin(13*(t-.4)))
add('boom',eureka)
# Right, "Yoo-bip": Toot the snail calling. A small mouth slides from "ee" to
# "oo", shuts for a moment, then pops open on a higher, shorter "bip".
# It plays back at 32 kHz, so it is written in that time.
t=np.arange(round(.36*32000))/32000
def ramp(a,b):
    return np.clip((t-a)/(b-a),0,1)
second=t>=.225
pitch=np.where(second,1010-190*ramp(.225,.33),720-190*ramp(.02,.17)**1.3)
front=np.where(second,3300,3500-2150*ramp(.0,.13))
mouth=np.where(second,620,470+120*ramp(.03,.12))
open_=np.where(second,ramp(.225,.231)*np.exp(-np.maximum(t-.27,0)*30),ramp(0,.02)*(1-ramp(.15,.185)))
cycles=np.cumsum(pitch)/32000
call=np.zeros_like(t)
for k in range(1,13):
    hz=k*pitch
    voice=1.0*np.exp(-((hz-mouth)/330)**2)+.62*np.exp(-((hz-front)/420)**2)+.16*np.exp(-((hz-5200)/700)**2)+.05
    call+=voice/k**.35*sin(k*cycles)*(hz<14000)
add('chirp',call*open_)
folder=root/'brains2/apps/duo'
def write(x,file):
    for i in range(0,len(x),24):
        print(','.join(map(str,x[i:i+24]))+',',file=file)
for name in ('boom','chirp'):
    with (folder/(name+'_pcm.inc')).open('w') as file:
        write(samples[name][0],file)
out=folder/'voice_bank.inc'
with out.open('w') as file:
    for name,(x,loop) in samples.items():
        if name in ('boom','chirp'): continue
        print('static const int16_t '+name+'_pcm[] = {',file=file)
        write(x,file)
        print('};',file=file)
        print('static constexpr Clip %s = {%s_pcm, %d, %s};'%(name,name,len(x),str(loop).lower()),file=file)
print('Generated',len(samples),'original sounds')
