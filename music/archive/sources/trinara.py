# Python 3, numpy, scipy, mido. Run from this directory.
import numpy as np, mido as m
from scipy import signal
from scipy.io.wavfile import write
R=44100
N=96*R
rng=np.random.default_rng(11)
mix=np.zeros((N,2))
mid=m.MidiFile(ticks_per_beat=480)
events=[[] for i in range(5)]
def noise(t,f):
 return signal.sosfilt(signal.butter(2,f,fs=R,output='sos'),rng.normal(size=len(t)))
def play(k,b,n,d,v,p):
 ch=[0,1,2,3,9][k]
 tick=round(b*240)
 for dt,vel in [(0,min(120,int(34+v*210))),(round(d*228),0)]:
  events[k].append((tick+dt,m.Message('note_on',channel=ch,note=n,velocity=vel)))
 a=b/3+rng.uniform(-.012,.012)
 D=d/3
 t=np.arange(int((D+[1.6,2,.55,2,1][k])*R))/R
 f=440*2**((n-69)/12)
 w=2*np.pi*t
 s=np.sin
 if k==0: # paired plucked strings
  x=sum(h**(-1.45)*s(w*f*h*(1+.00013*h*h))*np.exp(-t*(1.55+.48*h)) for h in range(1,8))
  x=(x+.46*s(w*f*1.003)*np.exp(-2*t))*(1-np.exp(-500*t))
 elif k==4:
  x=s(w*(49 if n==36 else 89)-9*np.exp(-41*t))*np.exp(-6*t)+.64*noise(t,2200)*np.exp(-35*t)
  x*=1-np.exp(-800*t)
 else:
  flute=k==2
  x=0
  for j in ([-1,1] if flute else [-2,-1,0,1,2]):
   z=w*f*(1+j*(.00045 if flute else .002))+rng.uniform(-3,3)+f*.00053*s(w*rng.uniform(4.5,5.3)+j)*np.minimum(t*2,1)+f*.0006*np.exp(-19*t)
   x+=sum(g*s(z*h) for h,g in enumerate(([1,.23,.09,.028] if flute else [1,.51,.31,.16,.11,.08,.04]),1))
  x/=2 if flute else 3
  if flute:x+=.15*noise(t,4800)
  x*= (1-np.exp(-t/[1,.52,.057,.31][k]))*np.exp(-np.maximum(t-D+.05,0)/(.093 if flute else .38))*(.83+.17*s(np.pi*np.minimum(t/D,1)))
 x*=v*rng.uniform(.91,1.08)
 x[-800:]*=np.linspace(1,0,800)
 start=round(a*R)%N
 y=x[:,None]*np.sqrt([1-p,p])
 l=min(N-start,len(t))
 mix[start:start+l]+=y[:l]
 mix[:len(t)-l]+=y[l:]
chords={'d':[38,50,57,62,65,69],'b':[34,50,53,58,65,69],'f':[41,48,53,60,65,69],'c':[36,48,55,60,64,67],'g':[31,50,55,58,65,70],'a':[33,45,52,57,62,64],'e':[40,52,55,59,62,67]}
A=['62:3 69:2 67','65:4 64 62','60:3 65:3','64:5 -','62:2 65 69:2 72','70:3 69:2 67','65:2 64 62:3','-:6']
B=['69:3 72:2 74','76:2 74 72:3','70:4 69 67','69:5 -','67:2 69 70:3','69:2 65 64:3','62:5 -','-:3 57 60 64']
for i,c in enumerate('dbfcgbda'+'dbfcgbda'+'fcgdgcda'+'dbfcgbca'+'bfcgdbda'+'dbfcgbda'):
 j=i//8
 r=i%8
 b=i*6
 q=chords[c]
 power=[.52,.76,.87,1,1.12,.54][j]
 for h in [0,2,3,4]:
  if j==0 and h==4:continue
  play(1,b,q[h],6.1,power*(.19 if h==0 else .079),[.5,0,.25,.73,.6][h])
 for u,h in enumerate(([1,2,4,3,5,4] if i%2==0 else [1,3,4,2,4,3])):
  if u in ([0,2,3] if j in [0,5] else [0,1,2,3,4,5]):
   play(0,b+u,q[h],2,power*[.16,.068,.11,.12,.08,.074][u],.31+.35*(u%2))
 if j in [1,2,3,4]:
  for u in ([0,3,5] if j>=3 else [0,3]):
   play(4,b+u,36 if u==0 else 41,1,power*{0:.29,3:.13,5:.08}[u],.49)
 if j in [3,4] or (j==0 and r<2):
  play(3,b,([50,57,53,52,55,58,55,52] if j!=4 else [58,57,55,50,53,50,45,52])[r],5.9,.146,.39)
 line=[['-:6']*6+['69:3 67:2 65','64:4 -:2'],A,B,A[:-2]+['67:2 64 60:3','64:4 -:2'],['74:3 81:2 79','77:4 76 74','72:3 76:2 74','70:5 -','69:2 65 62:3','65:3 64:2 62','62:5 -','-:6'],A[:4]+['62:4 -:2','-:6','-:6','-:6']][j][r]
 for tok in line.split():
  n,_,dur=tok.partition(':')
  d=int(dur or 1)
  if n!='-':play(2,b,int(n),d-.06,.172*power,.56)
  b+=d
for k,ev in enumerate(events):
 tr=mid.add_track(['Lyre','Strings','Reed','Low bow','Drum'][k])
 if not k:tr.extend([m.MetaMessage('set_tempo',tempo=666667),m.MetaMessage('time_signature',numerator=6,denominator=8)])
 if k!=4:tr.append(m.Message('program_change',channel=k,program=[46,48,77,42][k]))
 last=0
 for tick,msg in sorted(ev,key=lambda e:e[0]):
  tr.append(msg.copy(time=tick-last));last=tick
 tr.append(m.MetaMessage('end_of_track',time=288*240-last))
mid.save('Trinara.mid')
for k in range(2):
 t=np.arange(R*4)/R
 ir=noise(t,4900)*np.exp(-2.2*t)*(t>.034)
 ir*=.25/np.linalg.norm(ir)
 wet=signal.fftconvolve(mix[:,k],ir)
 mix[:,k]+=wet[:N]
 mix[:len(wet)-N,k]+=wet[N:]
mix=np.tanh(mix*1.45)
write('Trinara.wav',R,(mix*29200/abs(mix).max()).astype('int16'))
