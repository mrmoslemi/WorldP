"""Chamber arrangement. Python with numpy, scipy, mido, ffmpeg."""
import re,base64,subprocess,mido as m,numpy as np
from pathlib import Path
from functools import lru_cache
from scipy.signal import fftconvolve
R=44100
rng=np.random.default_rng(108)
keys=['acoustic_grand_piano','orchestral_harp','violin','cello']
banks=[]
for k in keys:
 f=Path('/tmp/grief-fluid')/(k+'.js')
 f.parent.mkdir(exist_ok=True)
 if not f.exists():subprocess.run(['curl','-fsSL','https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/'+k+'-mp3.js','-o',str(f)],check=True)
 banks.append(dict(re.findall(r'"([^"]+)":\s*"data:audio/mp3;base64,([^"]+)"',f.read_text())))
@lru_cache(None)
def sample(k,n):
 key='C Db D Eb E F Gb G Ab A Bb B'.split()[n%12]+str(n//12-1)
 raw=base64.b64decode(banks[k][key])
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i','pipe:','-ac','1','-ar',str(R),'-f','f32le','-'],input=raw),dtype='f')
 x=x[np.argmax(abs(x)>.003*max(abs(x.max()),abs(x.min()))):]
 return x/np.std(x[:R])
mix=np.zeros((96*R,2),'f')
ev=[[] for _ in keys]
def add(k,b,n,d,v):
 start=max(0,b*.5+rng.uniform(-.014,.014))
 v=round(v*rng.uniform(.96,1.04))
 tick=round(start*480)
 ev[k].extend([(tick,n,v),(tick+round(d*240),n,0)])
 src=sample(k,n)
 tail=[.58,.85,.25,.32][k]
 a=round(start*R)
 l=min(len(src),round((d*.5+tail)*R),len(mix)-a)
 t=np.arange(l)/R
 env=np.minimum(1,(l/R-t)/tail)**1.6
 if k>=2:
  env*=np.minimum(1,t/.085)*(.69+.31*np.sin(np.pi*t/(l/R)))
 else:env*=np.minimum(1,t/.003)
 pan=[.41,.72,.62,.31][k]
 mix[a:a+l]+=(src[:l]*env*(v/60)**1.55*[.59,.52,1,1.04][k])[:,None]*np.sqrt([1-pan,pan])
# D minor, B flat major seventh, F over A, G minor, F, B flat, suspended dominant
chords=[(38,53,57,62),(34,53,57,62),(33,52,57,60),(31,50,55,58),(41,53,57,60),(34,50,53,58),(33,52,57,61),(38,50,53,57)]
A=['69---6765','62-----','64--656462','67-----','65--69-70','69-6564--','64---61-','62-----']
B=['74--727069','70---6965','69-726976-','74--7067-','69--727677','77-747270-','69-676461-','62-----']
def line(k,b,s,v,shift=0):
 notes=re.findall(r'\d\d|-',s)
 assert len(notes)==6,s
 for u,x in enumerate(notes):
  if x=='-':continue
  length=next((j-u for j in range(u+1,6) if notes[j]!='-'),6-u)
  add(k,b+u,int(x)+shift,length-.11,v-(4 if length==1 else 0))
for i in range(32):
 j,r=divmod(i,8)
 b=i*6
 bass,x,y,z=chords[r]
 v=[47,52,60,44][j]-(6 if r==7 else 0)
 add(0,b,bass,4.7,v)
 for u,n in [(.09,x),(.19,y)]:
  add(0,b+u,n,3.8,v-10)
 if j==0 or j==3 and r>=4:
  line(0,b,A[r],v+10)
 if j==1 or j==0 and r>=4:
  line(3,b,A[r],v+2,-12)
 if j==2:
  line(2,b,B[r],v+1)
  line(3,b,['50--4548-','46---50-','45--4841-','43--5055-','53--5248-','46--5350-','45--5255-','50-----'][r],v-6)
 if j==1 and r>=4:
  line(2,b,['72---69-','70--6965-','67--6461-','62-----'][r-4],40)
 if j==3 and r<4:
  line(2 if r<2 else 3,b,A[r],46,0 if r<2 else -12)
 if i>=2 and i<30:
  for u,n in enumerate([x,y,z,x+12,y+12,z+12]):
   if j!=2 and u<3:continue
   if j==3 and r%2:continue
   add(1,b+u,n,2.7,v-9+(4 if u==3 else 0))
mid=m.MidiFile()
for k,events in enumerate(ev):
 tr=mid.add_track(['Grand piano','Harp','Violin','Cello'][k])
 if k==0:tr.extend([m.MetaMessage('set_tempo',tempo=1000000),m.MetaMessage('time_signature',numerator=6,denominator=8)])
 tr.append(m.Message('program_change',channel=k,program=[0,46,40,42][k]))
 last=0
 for tick,n,v in sorted(events):
  tr.append(m.Message('note_on',channel=k,note=n,velocity=v,time=tick-last));last=tick
 tr.append(m.MetaMessage('end_of_track',time=46080-last))
mid.save('Grief.mid')
for c in range(2):
 t=np.arange(R*3)/R
 ir=rng.normal(size=len(t))*np.exp(-2.45*t)*(t>.037)
 mix[:,c]+=fftconvolve(mix[:,c],ir/np.linalg.norm(ir)*.32)[:len(mix)]
mix[-R:]*=np.linspace(1,0,R)[:,None]
mix=np.tanh(mix*.146/np.std(mix))
mix*=.88/np.max(abs(mix))
credit='FluidR3 GM by Frank Wen via github.com/gleitz/midi-js-soundfonts, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ — arranged and mixed'
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-metadata','comment='+credit,'Grief.wav','-metadata','comment='+credit,'-metadata','title=Grief — A Place Left Empty (Chamber Quartet)','-metadata','album=The Whispering Flames','-b:a','256k','Grief.mp3'],input=mix.tobytes(),check=True)
