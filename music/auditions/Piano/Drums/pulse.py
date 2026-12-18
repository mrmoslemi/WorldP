"""Refrain • piano, orchestral bass drum, tuned timpani and tenor drums, in 6/8."""
from pathlib import Path
import numpy as np,sys,json,subprocess,mido
from scipy import signal
from scipy.ndimage import maximum_filter1d,uniform_filter1d
from functools import lru_cache
sys.path.insert(0,str(Path('../../Depth').resolve()))
sys.path.insert(0,str(Path('../../Refrain').resolve()))
from session import R,read,rms,room,taper,grab,playrate,fx,panning,spread,normalize,hz,LU
from score import progression
base=read('../Refrain-Piano.wav')
T=R*2/9
rng=np.random.default_rng(907)
def time(b,u):return int(.21*R+T*(6*b+u)+.5)
def low(x,cut):return signal.sosfiltfilt(signal.butter(2,cut,fs=R,output='sos'),x,axis=0).astype('f')
aux=Path(__file__).resolve().parents[3]/'samples/symph'
drums=np.zeros_like(base)
timp=np.zeros_like(base)
skin=np.zeros_like(base)
events=[[],[],[]]
def event(track,b,u,pitch,g):
 events[track].append((b,round(2*u),pitch,max(27,min(116,round(32+g*60)))))
def add(dest,f,b,u,g,p,rate,cut,length,hpf,offset=0):
 z=grab(f)
 x=playrate(z,rate*rng.uniform(.994,1.006),length)
 x=fx(fx(x,hpf,'highpass'),cut)
 y=taper(x,.0011,min(.17,length*.42))
 y=normalize(spread(y,.75 if dest is skin else .35),.112)
 start=time(b,u)+int((rng.normal(0,.0036)+offset)*R)
 dest[start:start+len(y)]+=panning(y,p)*g*rng.uniform(.965,1.036)
def boom(b,u,g):
 f='BDrumNewhit_v6_rr1_Sum.wav' if g<.72 else 'BDrumNewhit_v7_rr%d_Sum.wav'%(1+(b+int(u))%2)
 add(drums,aux/f,b,u,.116*g,.015,.805 if u==0 else .948,2700,.89,32,-.010)
 # A low, short falling resonance under the acoustic mallet attack.
 q=np.arange(int(R*.69))/R
 a=2*np.pi*(51*q+.62*(1-np.exp(-53*q)))
 v=(np.sin(a)+.21*np.sin(1.95*a))*np.exp(-7.3*q)*(1-np.exp(-150*q))
 start=time(b,u)+265
 drums[start:start+len(v)]+=(v*.138*g)[:,None]
 event(0,b,u,36,g)
def tom(b,u,g,hi=False):
 if hi:prefix='tenorH_f_';p=.31;rate=1.02
 else:prefix='tenor_ff_';p=-.27;rate=.843
 f=prefix+str((len(events[1])%3)+1)+'.wav'
 add(skin,aux/f,b,u,.068*g,p,rate,4800,.41,60,-.003)
 event(1,b,u,47 if hi else 41,g)
def kettle(b,u,n,g,d=.88):
 add(timp,aux/'Timpani1_Hit_v3_rr1_Sum.wav',b,u,.096*g,-.09,hz(n)/90,2050,d,33,-.011)
 event(2,b,u,n,g)
notes={'a':45,'g':43,'f':41,'c':48,'d':50,'i':48,'e':40}
for b,h in enumerate(progression):
 if b<2 or 24<=b<28 or b>52:continue
 r=b%8
 w=([.40,.875,.81,.56,1.04,1.00,1.11][b//8]*[1.12,.84,1,.86,1.06,.86,.98,.90][r])
 if b==52:
  boom(b,0,.62);kettle(b,0,50,.44,1.2);continue
 if b<=3:
  if b==2:boom(b,0,.41);kettle(b,0,45,.24)
  else:tom(b,5,.25)
  continue
 if b<8:w*=1.33
 if 28<=b<=31:w*=1+(b-28)*.14
 boom(b,0,w)
 kettle(b,0,notes[h],w*.68,1.02 if r%2==0 else .76)
 if b in [23,51]:
  # Cut the ensemble short before the piano returns.
  tom(b,1.5,.51);tom(b,2,.63,True);boom(b,3,.78)
  continue
 if b in [7,15,31,39,47]:
  # A short response grows into the next eight bars.
  for u,v,hi in [(2,.46,True),(3,.78,False),(4,.50,True),(4.5,.62,True),(5,.85,False)]:
   tom(b,u,w*v,hi)
  if b>=15:boom(b,3,w*.73)
  continue
 tom(b,3,w*.93)
 if b>=8 and b not in (28,29):
  if r in [0,2,4,6]:
   tom(b,2,w*.46,True)
   if b>=32:tom(b,4.5,w*.38,True)
  if r in [1,3,5,6]:tom(b,5,w*.62,True)
  if r in [0,3,4,6] or b>=40:boom(b,3,w*.64)
  if b>=32 and r in [1,2,5,6]:kettle(b,3,notes[h],w*.53,.53)
 elif r%2:tom(b,5,w*.49,True)
# Reinforce the existing pitched bass, preserving its phase, note lengths and register.
bass=low(base,86)
boost=np.interp(np.arange(len(base)),[time(b,0) for b in (0,2,4,8,22,24,28,32,51,52,55)],[0,0,.145,.16,.17,.03,.10,.155,.14,.035,0]).astype('f')
new=room(skin,.24,1.24,17)+room(timp,.19,1.32,14)+room(drums,.115,.95,13)
full=base+new+bass*boost[:,None]
for b in range(0,56,4):
 q=slice(time(b,0),time(b+4,0));print(b,*[round(float(rms(x[q])),3) for x in [base,drums,timp,skin,new,full]])
# A linked limiter catches only occasional drum transients.
def output(x):
 x=x.copy()
 x*=10**((-16.7-LU(x))/20)
 peaks=maximum_filter1d(abs(x).max(1),2101)
 x*=uniform_filter1d(np.minimum(1,.824/(peaks+1e-8)),1600)[:,None]
 x*=10**((-16.7-LU(x))/20)
 print('Integrated',LU(x),'peak',abs(x).max(),flush=True)
 credit=subprocess.check_output(['ffprobe','-v','error','-show_entries','format_tags=comment','-of','default=nw=1:nk=1','../Refrain-Piano.mp3'],text=True).strip()
 tags=['-metadata','album=The Whispering Flames','-metadata','title=The Fire Remembers • Piano and Drums','-metadata','comment='+credit]
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-']+tags+['-b:a','320k','Piano-and-Drums.mp3']+tags+['-c:a','pcm_s24le','Piano-and-Drums.wav'],input=x.astype('<f4').tobytes(),check=True)
 peaks=np.array([rms(y) for y in np.array_split(x,320)])
 tape={'wave':(peaks/peaks.max()*100).round().astype(int).tolist(),'parts':[[round(time(b,0)/R-.09,2),n] for b,n in [(0,'Grand piano'),(2,'First low drum'),(4,'Tenor drums'),(8,'Full pulse'),(16,'Violin'),(24,'Piano break'),(28,'Drums return'),(32,'Orchestra'),(48,'Climax'),(52,'Closing piano')]]}
 Path('time.js').write_text('const tape='+json.dumps(tape)+';')
output(full)
Path('drums.json').write_text(json.dumps(events))
