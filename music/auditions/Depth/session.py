"""Private listening studies. Build new performances using samples and resonators."""
from pathlib import Path
import numpy as np,sys,json,subprocess,re,mido
from scipy import signal
from scipy.ndimage import maximum_filter1d,uniform_filter1d
from functools import lru_cache
sys.path.insert(0,str(Path('../Refrain').resolve()))
import render as orch
R=48000
wd=Path(__file__).resolve().parent/'stems'
nylon=Path(__file__).resolve().parents[2]/'samples/guitar'
def fx(x,hz,kind='lowpass',n=2):
 return signal.sosfilt(signal.butter(n,hz,fs=R,btype=kind,output='sos'),x,axis=0).astype('f')
def rms(x):return np.sqrt((x*x).mean()+1e-14)
def read(path):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(path),'-vn','-ar',str(R),'-ac','2','-f','f32le','-']),'<f4').reshape(-1,2).copy()
def hz(n):return 440*2**((n-69)/12)
def taper(x,on,off):
 for dur,y in [(on,x),(off,x[::-1])]:
  n=min(len(y),round(dur*R));y[:n]*=np.sin(np.linspace(0,np.pi/2,n))[:,None]**1.65
 return x
def spread(x,w):return x*w+(1-w)*x.mean(1)[:,None]
def panning(x,p):return x*np.sqrt([1-p,1+p])
def normalize(x,s=1):return x/max(rms(x[:int(R*s)]),np.abs(x).max()*.08)
def slew(x,values):return np.interp(np.arange(len(x))/R,*zip(*values)).astype('f')[:,None]
@lru_cache(None)
def grab(k):
 x=read(k);i=max(0,np.argmax(abs(x).max(1)>.032*abs(x).max())-100)
 return normalize(x[i:],.22)
def playrate(x,speed,dur,v=0):
 t=np.arange(min(int(R*dur),int((len(x)-1)/speed)-1))
 u=t*speed
 if v:u+=R*v/1000*np.sin(2*np.pi*t/R*4.6)*(1-np.exp(-t/R*4))
 i=np.minimum(u.astype(int),len(x)-2)
 return x[i]+(x[i+1]-x[i])*(u-i).astype('f')[:,None]
def room(x,ratio,length,delay=15):
 # Small early reflections and a band-limited, diffuse tail. No feedback delay.
 rng=np.random.default_rng(42)
 t=np.arange(int(length*R))/R
 w=rng.normal(size=(len(t),2)).astype('f')*np.exp(-7.3*t/length)[:,None]
 w[:int(R*delay/1000)]=0
 for tm,p in [(22,-.5),(29,.55),(39,-.63),(54,.72),(77,-.34)]:
  w[int(tm*R*.001)]+=np.sqrt([1-p,1+p])*rng.choice([-1,1])*12
 v=signal.oaconvolve(fx(fx(x,110,'highpass'),4400),w.astype('f'),axes=0)[:len(x)]
 return x+v*(rms(x)*ratio/rms(v))
def LU(x):
 p=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(R),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True)
 return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',p.stderr.decode())[-1])
def finish(x,file,title,target=-18,lossless=False):
 x=fx(x,24,'highpass')
 x=taper(x,.024,1.06)
 x*=.70/np.max(np.abs(x))
 x*=10**((target-LU(x))/20)
 if abs(x).max()>.84:
  ceiling=maximum_filter1d(abs(x).max(1),size=2100)
  x*=uniform_filter1d(np.minimum(1,.83/(ceiling+1e-8)),1600)[:,None]
 x*=10**((target-LU(x))/20)
 if abs(x).max()>.88:x*=.88/abs(x).max()
 assert np.isfinite(x).all()
 tags=['-metadata','album=The Whispering Flames • Listening studies','-metadata','title='+title,'-metadata','comment=Performance using Sonatina Symphonic Orchestra (Mattias Westlund and contributors, CC Sampling Plus 1.0, github.com/peastman/sso), VSCO 2 CE (CC0), Salamander Grand Piano A. Holm (CC BY 3.0, github.com/sfzinstruments/SalamanderGrandPiano), Meta Nylon Guitar (CC0) and Muse Strings as detailed in Listen.html. Samples edited, revoiced and mixed.']
 cmd=['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','2','-i','-']+tags+['-b:a','320k',file+'.mp3']
 if lossless:cmd+=tags+['-c:a','pcm_s24le',file+'.wav']
 subprocess.run(cmd,input=x.astype('<f4').tobytes(),check=True)
 print(file,round(len(x)/R,3),LU(x),round(float(abs(x).max()),3),flush=True)
class Mix:
 def __init__(self,length,tempo,offset=.20):
  self.N=round(R*length);self.t=60/tempo;self.tempo=tempo;self.offset=offset
  self.buses={};self.events={};self.rng=np.random.default_rng(973);self.count={}
 def bus(self,s):
  if s not in self.buses:self.buses[s]=np.zeros((self.N,2),'f')
  return self.buses[s]
 def audio(self,s,t,x,g=1,p=0):
  i=round((t+self.offset)*R);j=min(i+len(x),self.N)
  if i>=j or j<=0:return
  self.bus(s)[max(0,i):j]+=panning(x[max(-i,0):j-i],p)*g
 def note(self,part,gm,t,n,d,g):
  self.events.setdefault((part,gm),[]).append((t,n,d,g))
 def rec(self,stem,metre=(4,4),key='Am'):
  m=mido.MidiFile(ticks_per_beat=480);tr=m.add_track('Conductor')
  tr.append(mido.MetaMessage('time_signature',numerator=metre[0],denominator=metre[1]));tr.append(mido.MetaMessage('key_signature',key=key))
  tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(self.tempo)))
  for k,((name,prog),seq) in enumerate(self.events.items()):
   tr=m.add_track(name);ch=(k if k<9 else k+1)%16
   if prog<0:ch=9
   else:tr.append(mido.Message('program_change',channel=ch,program=prog))
   entries=[]
   for t,n,d,g in seq:
    a=max(0,round(t*480/self.t));b=a+max(1,round(d*480/self.t))
    entries+=[(a,1,n,int(np.clip(38+g*60,25,118))),(b,0,n,0)]
   last=0
   for t,on,n,vol in sorted(entries):
    tr.append(mido.Message('note_on' if on else 'note_off',channel=ch,note=n,velocity=vol,time=t-last));last=t
  m.save(stem+'.mid')
 def inst(self,s,snd,t,n,d,g,p=0,lp=None):
  i=self.count.get(snd,0);self.count[snd]=i+1
  rate,path=orch.obtain(snd,n,i)
  r,sample=orch.sample(path,snd)
  rate=r/R/rate*2**(self.rng.normal(0,.018)/12)
  short=snd in ['cs','as','vs'];perc=snd in ['deep','skin','high','rise','metal'];keys=snd in ['pn5','hp','bell']
  onset=.045 if short else .009 if perc or keys else min(.115,d*.25)
  lag=.103 if short else .27 if keys or perc else min(.29,d*.32)
  attack=.01 if short else .002 if perc else .012 if keys else min(.14,d*.31)
  x=playrate(sample,rate,d+onset+lag)
  if not len(x):return
  taper(x,attack,lag)
  if not (short or keys or perc):
   x*=.79+.21*np.sin(np.linspace(0,np.pi,len(x)))[:,None]
  if snd=='db':
   t1=np.arange(len(x))/R
   z=(np.sin(t1*hz(n)*2*np.pi)+.12*np.sin(t1*hz(n)*4*np.pi))[:,None]
   x=spread(x,.46)*.84+taper(z,.147,min(.3,d*.38))*.93
  if lp:x=fx(x,lp)
  self.audio(s,t-onset+self.rng.normal(0,.006),x,g*self.rng.uniform(.964,1.036),p)
  self.note(s+' '+snd,{'db':43,'vc':42,'va':41,'vn':40,'cs':42,'as':41,'vs':40,'pn5':0,'hp':46,'bell':10,'cm':52,'cf':52,'trm':48,'hn':60}.get(snd,-1),t,n,d,g)
 def pluck(self,s,t,n,d,g,p=0,double=False,pick=False,cut=6200,glide=False):
  for j in range(1+int(double)):
   choices=[(int(f.name.split('-')[0]),int(f.name.split('-')[1]),f) for f in nylon.glob('*-'+str(2 if pick and not j else 1)+'.ogg')]
   k,base,file=min(choices,key=lambda a:abs(a[1]-n)*3+(-1 if not j else 1)*a[0])
   x=grab(file)
   speed=2**((n-base+(.022 if j==0 else -.053)+self.rng.normal(0,.022))/12)
   q=playrate(x,speed,d+.14,.105 if glide else 0)
   q=taper(fx(q,cut if not j else cut*.79),.0025,min(d*.51,.32))
   self.audio(s,t+(self.rng.uniform(.008,.015) if j else self.rng.normal(0,.003)),q,g*(.63 if j else 1),p+(.19 if j else -.14) if double else p)
  self.note(s+' / picked',24,t,n,d,g)
 def knock(self,s,t,g,p=0,full=1):
  # A struck case model. No reference recording is sampled. Inharmonic low resonances decay independently.
  r=self.rng;q=np.arange(int(R*1.23))/R
  v=np.zeros((len(q),2),'f')
  for i,(freq,a,dec) in enumerate([(55,1.16,.11),(73,.79,.099),(84,.68,.148),(96.8,.65,.128),(108,.44,.155),(115,.38,.153),(134.5,.57,.204),(146,.46,.206),(153,.51,.29),(163,.39,.233),(265,.17,.284),(418,.051,.23),(619,.064,.30)]):
   y=np.sin(2*np.pi*(q*freq+.37*(1-np.exp(-q*58)))+r.uniform(-.45,.45))*np.exp(-q/dec)
   v+=panning(y[:,None],r.uniform(-.58,.58) if i>=2 else .06)*a
  z=grab(next(orch.aux.glob('LogDrumLo_*rr'+str(r.integers(1,3))+'*wav')))
  wood=playrate(z,r.uniform(.81,1.01),.31)
  v[:len(wood)]+=fx(wood,1800)*.20
  self.audio(s,t-.002,taper(v,.005,.23),g*full,p)
  self.note(s+' / case hit',-1,t,41,.19,g)
 def low(self,s,t,n,d,g):
  q=np.arange(int(R*(d+.31)))/R
  phi=2*np.pi*q*hz(n)+.25*(1-np.exp(-q*35))
  y=(np.sin(phi)+.34*np.sin(phi*2.002)+.11*np.sin(phi*3.004))*np.exp(-q/max(.29,d*.83))
  self.audio(s,t-.026,taper(np.repeat(y[:,None],2,axis=1),.064,.34),g)
  self.note(s+' / low tone',33,t,n,d,g)
