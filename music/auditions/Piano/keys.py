"""Play the Refrain at its original pitch and pulse with separate hammer dynamics."""
from parts import *
sys.path.insert(0,str(Path('../Depth').resolve()))
import session
from session import *
from scipy.signal import resample_poly
N=len(np.load('../Refrain/stems/drums.npy',mmap_mode='r'))
s=np.load(wd/'quartet.npy') if (wd/'quartet.npy').exists() else None
if s is None:
 import importlib
 env={}
 exec(Path('../Guitar/mix.py').read_text().split('dry=guitar(8)')[0],env)
 s=env['strings']()
g=np.zeros((N,2),'f')
performance=np.random.default_rng(6927)
def key(out,t,n,length,gain,layer,p,cutoff,release):
 choices=[k for k in ('pn3','pn5','pn7','pn9') if k in orch.banks and min(abs(m-n) for m,f in orch.banks[k])<=1]
 family=min(choices,key=lambda k:(abs(int(k[2:])-layer),-int(k[2:]) if layer==7 else 0))
 rate,path=orch.obtain(family,n,0)
 r,x=orch.sample(path,family)
 y=playrate(x,r/R/rate,length+release)
 # Preserve hammer noise. Bring the sides slightly inward and keep each note audible in mono.
 c=np.corrcoef(y[:9000].T)[0,1]
 if c<-.14:
  y=y.copy();y[:,1]*=-1
 y=spread(y,.68 if n>54 else .50)
 y=normalize(fx(y,cutoff),.26)
 taper(y,.0018,release)
 st=round(R*(t-.006))
 M=min(len(y),N-st)
 out[st:st+M]+=panning(y[:M],p)*gain
def main_piano():
 for b,u,n,d,_,accent,voice in sorted(plucks):
  block=b//8;arp=block in (2,5);bass=(voice==5 or (arp and u==0))
  loud=32<=b<52
  v=[.80,1.04,.93,.81,1.16,.98,1.18][block]
  if b<2:v*=.9
  if b>=52:v=.79 if b<55 else .69
  if b%8==7:v*=.93
  if arp:
   length=min(.69,(6-u)/4.5) if u else 1.21
   gain=accent*v*(.75 if u==0 else .87)
   release=.24
  elif bass:
   length=.74 if u else 1.03
   gain=accent*v*.88
   release=.27
  else:
   length=d/4.5+(.105 if d==1 else .14)
   if u==0 and b%8 in (0,2,4):length=.33
   gain=accent*v*1.065
   release=.105 if u==0 and b%8 in (0,2,4) else .19 if d==1 else .26
  if b==55:length,release=1.94,.97
  layer=3 if b>=52 or (bass and not loud) or (b<4 and d==1) else 5
  if loud and not bass and not arp:layer=9 if u==3 else 7
  elif block==1 and u==3 and not bass:layer=7
  elif arp:layer=5 if u not in (0,3) else 7
  offset=performance.normal(0,.004)+(.014 if u==0 and not bass else 0)+(.007 if d==1 and u==2 else 0)
  t=.21+(b*6+u)/4.5+offset
  key(g,t,n,length,gain*performance.uniform(.97,1.03),layer,(n-56)*.010,2380 if bass else 4850 if loud else 3680,release)
 return room(fx(g,65,'highpass'),.133,.87,18)
g=main_piano()
# Soft piano responses use the same positions and timing as the original answering part.
def answer(track,t,n,d,gain,p,*_):
 key(m.bus(track),t+.21,n,d,gain,3,p*.64,3080,.31)
 # Keep the random timing of all the orchestral takes identical.
 m.rng.normal(0,.022);m.rng.normal(0,.003);m.rng.normal(0,.022);m.rng.uniform(.008,.015)
def old(n):return np.load('../Refrain/stems/'+n+'.npy',mmap_mode='r')
m=Mix(len(g)/R,135,.21)
bar=4/3
def curve(seq):
 return slew(g,[(.21+k*bar,v) for k,v in seq])
ch={'a':33,'g':31,'f':29,'c':36,'d':38,'i':36,'e':28}
fifth={'a':52,'g':50,'f':48,'c':55,'d':57,'i':52,'e':47}
for i,h in enumerate(progression):
 t=i*bar;j=i%8;k=i//8
 root=ch[h];mid=fifth[h]
 if i<2:continue
 if i==55:
  m.inst('Bows','db',t,33,1.74,.22,-.09,700)
  m.inst('Body','pn5',t+.034,45,2.4,.15,.23,1200)
  continue
 # Move under the piano at half the harmonic rate in the very first answer.
 if i in (2,3):root=33
 if i in (2,4,6,7,24,26,28,30,52,54) or 8<=i<24 or 32<=i<52:
  length=bar*(1.9 if i in (2,4,24,26,28,30,52) else .945)
  amount=[.40,.73,.77,.45,.83,.88,.86][k]
  if i in [2,24]:amount=.21
  if i in [52,54]:amount=.37
  if i==24:root=33
  m.inst('Bows','db',t+.038,root,length,amount*.79,-.08,640)
  m.low('Below',t+.013,root,length,amount*1.22)
  m.inst('Body','pn5',t+.027,root+12,length+.38,.38*amount,.27,1120)
  if i>=4:
   m.inst('Bows','vc',t+.058,root+12,length,amount*.31,.42,1380)
  if i in (7,15,23,31,39,47,51):
   m.inst('Body','pn5',t+.069,mid+12,1.95,.16,-.51,2060)
 # Case pulse, with empty space before the first full drum. Triple-meter accents remain intact.
 if 4<=i<24 or 26<=i<52:
  force=[.31,.53,.44,.28,.54,.51,.66][k]
  m.knock('Breath',t,.6*force,-.24)
  if j not in (3,7):m.knock('Breath',t+bar*.5,.34*force,.4)
  if j in (3,7):m.knock('Breath',t+bar*5/6,.27*force,.36)
 if 4<=i<16 or 28<=i<=51:
  # Treble response picks up the melody, alternating sides.
  sec=[69,62,69,60,65,59,56,57][j] if k!=5 else [69,64,62,64,69,71,68,64][j]
  answer('Response',t+bar*.50+.021,sec,.51,.092 if i<32 else .145,.40 if j%2 else -.43,True,False,5100)
  if j in (0,2,4) and i not in (4,28):
   answer('Response',t+bar*.008,64 if j<4 else 62,.68,.113,-.38,True,False,5700)
 # A second melody crosses a sustained E. No sampled phrase from any other score.
 if i in [6,7,14,15,30,31,38,39,46,47,50,51]:
  tone={6:56,7:57,14:59,15:60,30:56,31:57,38:59,39:60,46:59,47:56,50:60,51:55}[i]
  m.inst('Body','va',t+.04,tone,bar-.035,.13 if i<32 else .19,-.38,2050)
# Separate front and back depths. Short, dark returns, with substantially less space on the piano.
s=spread(s,1.07)*curve([(0,.96),(15,.96),(16,.85),(23,.84),(24,1),(32,1),(39,1),(40,.91),(47,.91),(48,1.03),(52,.84)])
orch=s+fx(old('foundation'),1600)*curve([(0,0),(7,0),(8,.18),(16,.23),(23.9,.26),(24,0),(28,.14),(32,.25),(40,.34),(48,.32),(51.9,.24),(52,0)])
orch+=old('brass')*curve([(0,0),(16,.16),(23.8,.22),(24,0),(32,.25),(40,.28),(47.8,.24),(48,.2),(52,0)])
orch+=old('voices')*.225+old('rhythm')*curve([(0,0),(31,0),(32,.13),(48,.18),(52,0)])
drums=old('drums')*curve([(0,0),(7,0),(8,.51),(16,.57),(23.9,.53),(24,0),(28,.21),(32,.75),(40,.79),(48,.90),(52,.52),(53,0)])
under=room(m.bus('Bows')+m.bus('Body')+m.bus('Breath'),.26,1.35,21)+m.bus('Below')
under+=room(m.bus('Response'),.27,1.28,24)
under*=curve([(0,.89),(7,.89),(8,.98),(16,1.04),(23.9,1.04),(24,.89),(31,.9),(32,1.01),(40,1.03),(48,1.10),(52,.8)])
front=.911*g*curve([(0,.84),(7,.90),(8,.90),(16,.86),(24,.85),(32,.91),(40,.88),(48,.92),(52,.84)])
bed=under+orch+drums
full=front+bed
for i in range(0,56,4):
 q=slice(int(i*bar*R),int((i+4)*bar*R))
 print(i,*[round(float(rms(x[q])),3) for x in [front,orch,drums,under,full]],flush=True)
# Keep the instrument credits specific to this mix.
session_code=Path('../Depth/session.py').read_text()
exec(session_code[session_code.index('def finish'):session_code.index('class Mix:')].replace('Meta Nylon Guitar (CC0) and Muse Strings as detailed in Listen.html','and Muse Strings').replace('The Whispering Flames • Listening studies','The Whispering Flames'))
finish(full,'Refrain-Piano','The Fire Remembers • Piano and Orchestra',-16.7,True)
