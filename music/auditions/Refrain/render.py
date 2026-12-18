"""Stereo score renderer. Sample attacks and decays kept in stereo. Render by instrumental section."""
from score import *
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import read
from functools import lru_cache
import sys,subprocess,re,warnings
warnings.filterwarnings('ignore',category=UserWarning)
R=48000
samples=Path(__file__).resolve().parents[2]/'samples'
lib=samples/'hall'
aux=samples/'symph'
work=Path(__file__).resolve().parent/'stems'
work.mkdir(exist_ok=True)
frames=int(R*(sec(336)+1.85))
banks={}
for f in sorted(lib.glob('*_*')):
 family,p=f.stem.split('_',1)
 if p.isdigit():banks.setdefault(family,[]).append((int(p),f))
# Sample positions already contain stage information. Narrow the spread toward each desk.
pan={'vn':-.24,'vn2':.22,'va':.08,'vc':.19,'db':.09,'hn':-.15,'hf':-.16,'tb':.2,'bell':.14,'hp':-.29,'as':-.07,'vs':.26,'cs':-.19,'skin':.24,'high':-.34}
sections={'theme':['vn','vn2'],'foundation':['db','vc','va'],'rhythm':['cs','as','vs'],'brass':['hn','hf','tb'],'keys':['pn5','pn9','hp','bell'],'voices':['cm','cf','trm'],'drums':['deep','skin','high','rise','metal']}
def filt(x,cut,n=2,mode='lowpass'):
 return sosfilt(butter(n,cut,fs=R,btype=mode,output='sos'),x,axis=0).astype('f')
def rms(x):return float(np.sqrt((x*x).mean()+1e-14))
@lru_cache(maxsize=56)
def sample(f,s):
 if f.suffix=='.flac':
  r=R;x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-f','f32le','-t','5','-ar',str(r),'-ac','2','pipe:']),'<f4').reshape(-1,2).copy()
 else:
  r,x=read(f); x=x[:r*6].astype('f')
  if x.ndim==1:x=np.stack([x,x],1)
 x-=x.mean(0)
 edge=np.max(np.abs(x),axis=1)
 offset=max(0,np.argmax(edge>edge.max()*(.022 if s.startswith('pn') else .057))-int(.009*r))
 x=x[offset:]
 impulse=s in ['cs','as','vs','deep','skin','high','hp','bell','metal'] or s.startswith('pn')
 length=.23 if impulse else .81
 x=x/max(rms(x[:int(r*length)]),np.max(abs(x))*(.085 if impulse else .122))
 return r,x
def obtain(s,n,count):
 if s=='deep':return 1.0, lib/'bass_drum-f.wav' if count%3 else lib/'bass_drum-p.wav'
 if s in ['skin','high']:return (1.36 if s=='skin' else 1.09),aux/(('tenor_ff_' if s=='skin' else 'tenorH_f_')+str(count%3+1)+'.wav')
 if s=='metal':return 1.15,aux/'cymbal-crash1_ff_rr1.wav'
 if s=='rise':return 1.,aux/'susCymb1-cresc-Short_v1.wav'
 k=s+str(1+count%2) if s in ['cs','as','vs'] else s
 p,f=min(banks[k],key=lambda t:abs(n-t[0]))
 # Sonatina's second staccato set is recorded a semitone high.
 p+=1 if k in ['as2','vs2','cs2'] else .15 if k=='hp' else -.04 if k=='vs1' else -.14 if k=='bell' else 0
 return 2**((p-n)/12),f
def render(tag):
 mix=np.zeros((frames,2),'f')
 idx=0;counts={}
 rng=np.random.default_rng(1086+list(sections).index(tag))
 for s,t,n,L,g in sorted(events,key=lambda e:e[1]):
  if s not in sections[tag]:continue
  counts[s]=counts.get(s,-1)+1;idx+=1
  rate,f=obtain(s,n,counts[s])
  r,x=sample(f,s);rate=r/R/rate
  onset=sec(t);dur=sec(t+L)-onset
  short=s in ['as','vs','cs']
  bow=s in ['vn','vn2','va','vc','db','hn','hf','tb','cm','cf','trm']
  if s in ['cf','cm']:
   rate*=2**(-{('cf',69):-.23,('cm',53):.21,('cm',55):-.21,('cm',57):-.30}.get((s,int(f.stem.split('_')[1])),0)/12)
  if short:rate*=2**(rng.normal(0,.026)/12)
  lead={'vn':.114,'vn2':.113,'va':.094,'vc':.096,'db':.068,'hn':.116,'hf':.097,'tb':.075,'cf':.14,'cm':.11,'trm':.12,'vs':.044,'cs':.049,'as':.048}.get(s,.006)
  attack=.012 if short else min(.121,dur*.32) if bow else .002
  tail=.125 if short else .27 if bow else .31
  if bow:
   if L<=1.1:tail=.126
   if s in ['hn','hf','vn','vn2','va'] and L<5:
    if L<=2.1 and t>0:
     # Join interior notes on the same bow.
     offset=int(r*(.18+.08*rng.random()))
     x=x[offset:];lead=.068;attack=.086
    tail=.078 if L<1.9 else .115 if L<=2 else .163
   if s in ['cm','cf','trm']:attack=.233;tail=.43
   if t>=312:tail=.47
  if short:dur=.122 if s!='cs' else .169;tail=.133
  if s.startswith('pn'):
   tail=.52 if t<312 else .74
   dur=max(dur, .65 if t<312 else 1.12)
  if s=='hp':dur=.52;tail=.62
  if s=='bell':dur=.72;tail=1.13
  if s in ['skin','high']:dur=.148;tail=.28
  if s=='deep':dur=.53;tail=.55
  if s=='metal':dur=.65;tail=1.21
  if s=='rise':
   rate=np.abs(x).max(axis=1).argmax()/(R*dur)
   rate=max(.45,min(1.7,rate));attack=.24;tail=.19
  start=max(0,round(R*(onset-lead+rng.normal(0,.004 if not bow else .009))))
  length=min(frames-start,int((dur+lead+tail)*R),int((len(x)-1)/rate))
  u=np.arange(length)*rate;j=u.astype(np.int32)
  y=x[j]+(x[j+1]-x[j])*(u-j).astype('f')[:,None]
  q=np.arange(length,dtype='f')/R
  env=np.sin(np.minimum(1,q/attack)*np.pi/2)**1.37*np.sin(np.minimum(1,(length/R-q)/tail)*np.pi/2)**1.85
  if bow:
   env*=.77+.23*np.sin(np.pi*q/(length/R))
   if t==0:env*=np.sin(np.minimum(1,q/.29)*np.pi/2)**2
   if t>=312:env*=1-.52*q/(length/R)
  if s=='rise':env*=np.minimum(1,q/dur)**1.65
  if s=='deep':
   # Reinforce a large acoustic drum with a fast descending membrane resonance.
   phase=2*np.pi*(44*q+3.1*(1-np.exp(-q*18)))
   y=.78*y+1.57*(np.sin(phase)*np.exp(-5.3*q)+.49*np.sin(phase*1.95)*np.exp(-9*q))[:,None]
  if s=='db':
   hz=440*2**((n-69)/12)
   y=.82*y+.62*np.sin(2*np.pi*q*hz)[:,None]
  if bow:y=filt(y, min(9900,2050+g*4350) if s not in ['db','vc'] else 2600)
  if short:y=filt(y,2200+g*4600)
  if s in ['pn5','pn9']:y=filt(y,3350 if s=='pn5' else 5000)
  if s=='bell':y=filt(y,3900)
  if s=='skin':y=filt(y,2100)
  if s=='deep':y=filt(y,1500)
  if s in ['cm','cf']:y=filt(y,2650)
  m=y.mean(axis=1)
  spread=.21 if s in ['db','deep'] else .59 if short else .64 if s in ['vc','va','vn','vn2'] else .75
  y=y*spread+(1-spread)*m[:,None]
  side=pan.get(s,0)
  g*=rng.uniform(.96,1.04)*dict(cf=.78,cm=.79,hf=.83,db=1.03,vc=.91,skin=.84,high=.73,rise=.43,metal=.62,vs=.88,bell=.6,hp=.91).get(s,1.)
  mix[start:start+length]+=y*env[:,None]*g*np.sqrt([1-side,1+side])
 print(tag,idx,round(rms(mix),3),round(float(abs(mix).max()),3),flush=True)
 np.save(work/(tag+'.npy'),mix)
if __name__=='__main__':
 for tag in sys.argv[1:] or sections:render(tag)
