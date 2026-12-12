import os, json, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
# Tiempos de las escenas, los mismos que usa render.py
TM=json.loads(subprocess.check_output([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),"render.py"),"times"]))
SR=44100; DUR=TM["total"]; N=int(SR*DUR); BEAT=0.5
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

# --- sonidos de auto (sintetizados: motor de 4 cilindros, cambios, frenadas)
# Apagados a pedido de MarKE para el próximo video; poner True para volver a usarlos.
ENGINE_SOUNDS = False

def engine(rpm, gain=1.0):
    """rpm: arreglo por muestra. 4 cilindros = 2 explosiones por vuelta."""
    if not ENGINE_SOUNDS:
        return np.zeros(len(rpm))
    f=rpm/60*2; ph=2*np.pi*np.cumsum(f)/SR
    s=np.zeros(len(rpm))
    for h,a in ((1,1.0),(2,0.55),(3,0.35),(4,0.22),(6,0.12)):
        s+=a*np.sin(h*ph+0.3*h)
    s+=0.35*np.sign(np.sin(ph))                      # aspereza
    rough=1+0.25*np.sin(ph/2)                       # irregularidad de cilindros
    n=lp(rng.standard_normal(len(rpm)),1500)*0.25*(rpm/7000)
    out=lp(s*rough+n,2600)*0.22*gain
    return out
def rpm_path(points):
    """[(t, rpm), ...] → rampa lineal por muestra (t relativo)."""
    ts=np.arange(int(points[-1][0]*SR))/SR
    return np.interp(ts,[p[0] for p in points],[p[1] for p in points])
def launch(d=2.2, gain=1.0):
    pts=[(0,3200),(0.55,7300),(0.62,5200),(1.2,7400),(1.27,5600),(d,7200)]
    r=rpm_path(pts); e=np.ones(len(r)); e[-int(0.6*SR):]=np.linspace(1,0,int(0.6*SR))
    return engine(r,gain)*e
def blip(gain=0.7):
    r=rpm_path([(0,3500),(0.08,6200),(0.3,4200),(0.38,6000),(0.6,3800)])
    e=np.minimum(1,np.arange(len(r))/SR/0.02)*np.linspace(1,0.2,len(r))
    return engine(r,gain)*e
def passby(d=1.3, rpm=7000, gain=1.0):
    t=t_(d); x=(t-d*0.45)/0.18                      # el auto pasa por el centro a 0,45·d
    dop=1+0.06*(-np.tanh(x))                        # más agudo al acercarse, más grave al irse
    amp=1/(1+x**2*0.6)
    return engine(np.full(len(t),rpm)*dop,gain)*amp
def screech(d=0.7, gain=0.5):
    t=t_(d)
    if not ENGINE_SOUNDS:
        return np.zeros(len(t))
    n=bp(rng.standard_normal(len(t)),2200,4200)
    tone=np.sin(2*np.pi*(2900+120*np.sin(2*np.pi*9*t))*t)*0.4
    e=np.minimum(1,t/0.04)*np.exp(-t*2.2)
    return (n*0.6+tone)*e*gain
def idle_grid(d, n=7, gain=0.5):
    out=np.zeros(int(SR*d))
    for i in range(n):
        base=900+i*37; t=t_(d)
        r=base+250*np.sin(2*np.pi*(0.7+i*0.13)*t+i)+np.where((t>0.8+i*0.35)&(t<1.1+i*0.35),2600,0)
        r=r+np.clip((t-d+1.6)/1.6,0,1)*2400          # todos aceleran antes del cierre
        out+=engine(r,gain/n**0.5)
    e=np.minimum(1,np.arange(len(out))/SR/0.4)
    return out*e

C0, STEP, NC = TM['circ'], TM['step'], TM['n_circ']
D0, DL, ND = TM['drv'], TM['drv_len'], TM['n_drv']
T_ST, T_GR, T_END = TM['stand'], TM['grid'], TM['end']
GROOVE_END = T_END - 2.0

# 1) Luces de largada: zumbido + 5 pitidos + motores acelerando + LARGADA en 3.0 s
drone=lp(saw(note(33),3.0)+saw(note(33)*1.01,3.0),300)*np.linspace(0,1,int(3*SR))**1.5*0.25
add(drone,0)
for i in range(5):
    add(beep(660),0.5+i*0.5,0.5)
    add(engine(rpm_path([(0,1500),(0.1,3800+i*500),(0.45,1800)]),0.45),0.55+i*0.5,1.0,pan=-0.2+i*0.1)
add(whoosh(0.9,True),2.1,0.9)
add(impact(),3.0,0.9)
add(launch(2.4),3.0,0.9)

# 2) Groove 3.0 → GROOVE_END (A menor: Am F C G)
prog=[45,41,48,43]   # A2 F2 C3 G2
chords={45:[57,60,64],41:[53,57,60],48:[55,60,64],43:[55,59,62]}
bar=2.0
for b in range(int((GROOVE_END-3.0)/bar)+1):
    t0=3.0+b*bar
    if t0>=GROOVE_END: break
    root=prog[b%4]; d=min(bar,GROOVE_END-t0)
    add(bassline(root,d),t0,0.9)
    add(pad(chords[root],d,0.10 if b<2 else 0.14),t0,1.0)
    for k in range(4):
        tb=t0+k*BEAT
        if tb>=GROOVE_END: break
        add(kick(),tb,0.95)
        if b>=1 and k in (1,3): add(snare(),tb,0.55, pan=0.05)
        add(hat(),tb+BEAT/2,0.6,pan=-0.3)
        if b>=2: add(hat(0.03),tb+BEAT/4,0.25,pan=0.3); add(hat(0.03),tb+3*BEAT/4,0.25,pan=0.3)
# circuitos: golpe corto en cada corte, rebaje con frenada en algunos
for i in range(NC):
    tc=C0+i*STEP
    add(stab([69+(i%2)*3,72,76],0.22,0.14),tc,1.0); add(hat(0.08),tc,0.6)
    if i%2==0: add(blip(0.55),tc+0.05,1.0,pan=(-0.4 if i%4==0 else 0.4))
    if i in (2,5): add(screech(0.6,0.35),tc+0.1,1.0,pan=0.3)
# golpes: título, circuitos, cada piloto, clasificación y grilla; cada piloto entra con su auto pasando
for tt in [4.0,C0]+[D0+DL*i for i in range(ND)]+[T_ST,T_GR]:
    add(stab([69,72,76],0.4),tt,1.0); add(kick(0.6),tt,0.4)
    add(whoosh(0.35,True),tt-0.35,0.35)
for i in range(ND):
    add(passby(1.4,6800+i*60,0.9),D0+DL*i-0.25,1.0,pan=(0.5 if i%2 else -0.5))
# grilla: todos los motores en ralentí, aceleran antes del cierre
add(idle_grid(T_END-T_GR),T_GR,0.9)

# 3) Subida y golpe final con largada y acorde largo
add(whoosh(2.0,True),GROOVE_END,1.0)
for i in range(16): add(snare(0.12),GROOVE_END+i*0.125,0.15+0.35*i/16)
add(impact(4.0),T_END,1.0)
add(launch(2.6,1.1),T_END,0.8)
add(pad([57,64,69,72,76],6.0,0.22),T_END)
add(stab([69,72,76,81],1.2,0.25),T_END)

mix=np.stack([L,R],1)
mix=np.tanh(mix*1.4)/np.tanh(1.4)       # compresión suave
fade=int(SR*2.0); mix[-fade:]*=np.linspace(1,0,fade)[:,None]
mix=mix/np.max(np.abs(mix))*0.89
wavfile.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'music.wav'),SR,(mix*32767).astype(np.int16))
print('ok',mix.shape)
