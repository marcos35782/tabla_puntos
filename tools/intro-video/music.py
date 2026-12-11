import os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR=44100; DUR=32.0; N=int(SR*DUR); BEAT=0.5
L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def t_(d): return np.arange(int(SR*d))/SR
def add(sig,start,gain=1.0,pan=0.0):
    i=int(start*SR); j=min(N,i+len(sig)); s=sig[:j-i]*gain
    L[i:j]+=s*(1-max(0,pan)); R[i:j]+=s*(1+min(0,pan))
def env(n,a=0.005,d=None):
    e=np.ones(n); na=max(1,int(a*SR)); e[:na]=np.linspace(0,1,na)
    if d: e*=np.exp(-np.arange(n)/SR/d)
    return e
def lp(x,f): return sosfilt(butter(2,f,'low',fs=SR,output='sos'),x)
def hp(x,f): return sosfilt(butter(2,f,'high',fs=SR,output='sos'),x)
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def saw(f,d):
    t=t_(d); return 2*((t*f)%1)-1
def note(n): return 440*2**((n-69)/12)
def kick(d=0.45):
    t=t_(d); f=45+120*np.exp(-t*30); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*7)*1.0 + hp(rng.standard_normal(len(t))*np.exp(-t*200),2000)*0.15
def snare(d=0.3):
    t=t_(d); n=bp(rng.standard_normal(len(t)),900,7000)*np.exp(-t*16)
    return n*0.7+np.sin(2*np.pi*190*t)*np.exp(-t*25)*0.4
def hat(d=0.06):
    t=t_(d); return hp(rng.standard_normal(len(t)),7000)*np.exp(-t*60)*0.35
def impact(d=2.5):
    t=t_(d); f=35+90*np.exp(-t*8); ph=2*np.pi*np.cumsum(f)/SR
    boom=np.sin(ph)*np.exp(-t*1.6)
    noise=lp(rng.standard_normal(len(t)),3000)*np.exp(-t*4)*0.5
    return (boom*1.1+noise)
def whoosh(d=1.0,up=True):
    t=t_(d); n=rng.standard_normal(len(t)); out=np.zeros_like(n)
    for k in range(8):  # barrido de filtro por tramos
        a=int(k*len(t)/8); b=int((k+1)*len(t)/8); fc=(300+k*900) if up else (7500-k*900)
        out[a:b]=bp(n,max(100,fc*0.6),min(18000,fc*1.6))[a:b]
    e=(t/d)**2 if up else (1-t/d)**2
    return out*e*0.6
def beep(f=880,d=0.18):
    t=t_(d); return (np.sign(np.sin(2*np.pi*f*t))*0.25+np.sin(2*np.pi*f*t)*0.5)*env(len(t),0.003)*np.exp(-t*6)
def pad(notes,d,gain=0.12):
    t=t_(d); s=np.zeros(len(t))
    for n in notes:
        for det in (-0.12,0,0.12): s+=saw(note(n+det),d)
    s=lp(s,1800)/ (len(notes)*3)
    e=np.minimum(1,t/0.25)*np.minimum(1,(d-t)/0.2)
    return s*e*gain
def bassline(root,d):
    out=np.zeros(int(SR*d)); step=BEAT/4
    for k in range(int(d/step)):
        f=note(root+(12 if k%4==2 else 0)); s=saw(f,step*0.9)
        s=lp(s,700)*env(len(s),0.002,0.09)
        i=int(k*step*SR); out[i:i+len(s)]+=s[:len(out)-i]
    return out*0.45
def stab(notes,d=0.35,gain=0.18):
    t=t_(d); s=sum(saw(note(n),d)+saw(note(n)*1.005,d) for n in notes)
    return lp(s,3500)*np.exp(-t*7)*gain/len(notes)

# 1) Luces de largada: zumbido + 5 pitidos + silencio tenso + LARGADA en 3.0 s
drone=lp(saw(note(33),3.0)+saw(note(33)*1.01,3.0),300)*np.linspace(0,1,int(3*SR))**1.5*0.25
add(drone,0)
for i in range(5): add(beep(660),0.5+i*0.5,0.5)
add(whoosh(0.9,True),2.1,0.9)
add(impact(),3.0,0.9)

# 2) Groove 3.0 → 24.0 (A menor: Am F C G), golpe en cada piloto
prog=[45,41,48,43]   # A2 F2 C3 G2
chords={45:[57,60,64],41:[53,57,60],48:[55,60,64],43:[55,59,62]}
bar=2.0
for b in range(int((24.0-3.0)/bar)+1):
    t0=3.0+b*bar
    if t0>=24.0: break
    root=prog[b%4]; d=min(bar,24.0-t0)
    add(bassline(root-12+12,d),t0,0.9)
    add(pad(chords[root],d,0.10 if b<2 else 0.14),t0,1.0)
    for k in range(4):
        tb=t0+k*BEAT
        if tb>=24.0: break
        add(kick(),tb,0.95)
        if b>=1 and k in (1,3): add(snare(),tb,0.55, pan=0.05)
        add(hat(),tb+BEAT/2,0.6,pan=-0.3)
        if b>=2: add(hat(0.03),tb+BEAT/4,0.25,pan=0.3); add(hat(0.03),tb+3*BEAT/4,0.25,pan=0.3)
# circuitos 6→8: un golpe corto en cada corte (corcheas)
for i in range(8):
    add(stab([69+(i%2)*3,72,76],0.18,0.14),6.0+i*0.25,1.0); add(hat(0.08),6.0+i*0.25,0.6)
# golpes: título 4.0, circuitos 6.0, pilotos 8,10,...,20; podio 22
for tt in [4.0,6.0]+[8.0+2*i for i in range(7)]+[22.0]:
    add(stab([69,72,76],0.4),tt,1.0); add(kick(0.6),tt,0.4)
    add(whoosh(0.35,True),tt-0.35,0.35)

# 3) Subida 24→26 y golpe final en 26 con acorde largo
add(whoosh(2.0,True),24.0,1.0)
for i in range(16): add(snare(0.12),24.0+i*0.125,0.15+0.35*i/16)
add(impact(4.0),26.0,1.0)
add(pad([57,64,69,72,76],6.0,0.22),26.0)
add(stab([69,72,76,81],1.2,0.25),26.0)

mix=np.stack([L,R],1)
mix=np.tanh(mix*1.4)/np.tanh(1.4)       # compresión suave
fade=int(SR*2.0); mix[-fade:]*=np.linspace(1,0,fade)[:,None]
mix=mix/np.max(np.abs(mix))*0.89
wavfile.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'music.wav'),SR,(mix*32767).astype(np.int16))
print('ok',mix.shape)
