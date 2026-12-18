"""The Oath, two violin studies. VSCO 2 Community Edition samples, CC0."""
from pathlib import Path
import numpy as np,subprocess
from scipy.signal import butter,sosfilt,oaconvolve
from scipy.io.wavfile import read
import sys,re
shift=int(sys.argv[1])
assert shift in (3,5)
R=48000
rng=np.random.default_rng(59)
root=Path(__file__).resolve().parents[1]/'samples/symph'
def load(f):
 r,x=read(f)
 x=x.astype(float)
 if x.ndim==2:x=x.mean(1)
 x-=x.mean()
 return r,x[max(0,np.argmax(abs(x)>.045*abs(x).max())-int(r*.015)):]
# Bow groups, note lengths in eighths and individual dynamic targets.
bars=[
[(62,1,.48),(67,2,.81),(69,1,.68),(70,2,.92)],
[(74,3,1.08),(72,1,.81),(69,1,.62),(70,1,.60)],
[(65,1,.55),(69,2,.78),(70,1,.73),(72,2,.93)],
[(69,4,.79),(65,1,.49),(63,1,.44)],
[(62,1,.62),(67,2,.9),(69,1,.74),(70,2,.99)],
[(74,3,1.08),(75,1,1.12),(74,1,.97),(70,1,.77)],
[(72,2,.96),(69,1,.67),(65,2,.6),(69,1,.58)],
[(67,6,.83)]]
beats=[.76,.70,.73,.77,.68,.69,.79,.87,.69,.66,.68,.72,.74,.85,.98,1.18]
def time(j):return .23+np.interp(j,np.arange(17)*3,np.r_[0,np.cumsum(beats)])
end=time(48)+2.4
violin=np.zeros(int(R*end));harp=np.zeros_like(violin)
ev=[]
for i,row in enumerate(bars):
 j=i*6
 for n,l,g in row:
  ev.append((time(j)+rng.normal(0,.009),n-shift,g,j));j+=l
# Preserve the recorded vibrato. Estimate the center of each excerpt from the harmonic series.
def center(x,r,p):
 x=x[:int(r*.78)]
 a=abs(np.fft.rfft(x*np.hanning(len(x)),r))
 semis=np.arange(-.55,.56,.01)
 f=440*2**((p+semis-69)/12)
 y=sum(np.interp(f*h,np.arange(len(a)),a)**.8 for h in range(1,8))
 return np.average(semis,weights=y**2)
bows={0,1,6,9,12,16,19,24,25,30,36,39,42,48}
for i,(start,n,g,j) in enumerate(ev):
 stop,nn,_,jj=ev[i+1] if i+1<len(ev) else (time(48),67,0,48)
 new=j in bows
 release=jj in bows
 p=min([55,57,60,64,67,69,72,76],key=lambda m:abs(n-m))
 r,x=load(root/f'pv-{p}-1.wav')
 offset=0 if new and j in [0,6,12,24,36] else rng.uniform(.32,2.4)
 x=x[int(offset*r):]
 attack=(.148 if j==0 else .069) if new else .032
 tail=.69 if j==42 else .096 if release else .038
 st=int((start-attack*.46)*R)
 t=np.arange(int((stop+tail*.51)*R)-st)/R
 pitch=center(x[:int(len(t)*r/R)],r,p)
 # Connected notes share a brief change of finger, with fresh bow attacks at phrase boundaries.
 bend=np.zeros_like(t)
 if not new:bend-=np.sign(n-ev[i-1][1])*.32*np.exp(-t/.022)
 if not release:bend+=np.sign(nn-n)*.32*np.exp((t-t[-1])/.023)
 pos=np.cumsum(r/R*2**((n-p-pitch+bend)/12))
 y=np.interp(pos,np.arange(len(x)),x)
 env=np.sin(np.clip(t/attack,0,1)*np.pi/2)*np.sin(np.clip((t[-1]-t)/tail,0,1)*np.pi/2)
 if j==42:env*=np.interp(t/t[-1],[0,.17,.48,.8,1],[.81,1,.82,.39,.1])
 elif len(t)>R*.38:env*=np.interp(t/t[-1],[0,.37,1],[.82,1,.84 if j!=18 else .54])
 if jj in [12,24]:env*=np.clip((t[-1]-t-.06)/.09,0,1)
 violin[st:st+len(t)]+=g*env*y/y.std()
violin=sosfilt(butter(2,[125,4050],fs=R,btype='bandpass',output='sos'),violin)
for j,n,g in [(6,51,.42),(6.19,58,.28),(7,67,.23),(10,70,.15),(12,53,.37),(12.3,60,.27),(15,65,.2),(18,50,.39),(18.3,57,.22),(20,65,.2),(24,43,.4),(24.14,50,.35),(25,58,.26),(26,62,.22),(27,67,.18),(29,70,.17),(30,51,.39),(30.21,58,.31),(31,63,.26),(32,67,.22),(33,70,.17),(36,53,.35),(36.2,60,.27),(37,65,.2),(39,60,.21),(41,57,.16),(42,43,.4),(42.2,50,.34),(42.5,58,.24),(43,62,.23),(45,74,.12)]:
 n-=shift
 p=min([47,50,53,57,60,64,67,71,74,77,81,84],key=lambda m:abs(n+12-m))
 r,x=load(root/f'hp-{p}-1.wav')
 a=int(R*time(j));rate=r/R*2**((n-p+12.08)/12)
 l=min(int(len(x)/rate),int(R*2.7),len(harp)-a)
 y=np.interp(np.arange(l)*rate,np.arange(len(x)),x)
 harp[a:a+l]+=g*y/np.std(y[:R//3])*np.minimum(1,np.arange(l)[::-1]/(R*.52))
def room(x,pan):
 out=[]
 for c in range(2):
  t=np.arange(3*R)/R
  h=sosfilt(butter(2,[180,4100],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))*np.exp(-3.25*t)*(t>.037)
  h*=.28/np.linalg.norm(h)
  for ms,w in [(16,.13),(28,.09),(48,.08)]:h[(ms+c*4)*48]+=w
  out.append(x*np.sqrt([1-pan,pan][c])+oaconvolve(x,h)[:len(x)])
 return np.array(out).T
v=room(violin,.48);h=room(harp,.66)
names=('H-E-Minor','J-E-Minor-Harp') if shift==3 else ('I-D-Minor','K-D-Minor-Harp')
for name,mix in zip(names,[v,v+h]):
 mix=mix.copy();mix[-R:]*=np.linspace(1,0,R)[:,None]
 mix*=.6/abs(mix).max()
 cmd=['ffmpeg','-hide_banner','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-']
 raw=mix.astype('<f4').tobytes()
 analysis=subprocess.run(cmd+['-af','ebur128=peak=true','-f','null','-'],input=raw,capture_output=True,check=True).stderr.decode()
 db=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',analysis)[-1])
 subprocess.run(cmd+['-loglevel','error','-af',f'volume={-19-db}dB','-metadata','title=The Oath — '+name.replace('-',' '),'-metadata','comment=VSCO 2 Community Edition, CC0. Original arrangement.','-b:a','320k',name+'.mp3'],input=raw,check=True)
