"""Revoice the existing Refrain recording without borrowing audio from the references."""
from session import *
from score import progression
def intact():
 if not (wd/'intact.npy').exists():
  sys.path.insert(0,str(Path('../Guitar').resolve()))
  mix={}
  exec(Path('../Guitar/mix.py').read_text().split('dry=guitar(8)')[0],mix)
  mix['guitar'](8)
  np.save(wd/'intact.npy',mix['guitar'](56))
  np.save(wd/'quartet.npy',mix['strings']())
 return np.load(wd/'intact.npy'),np.load(wd/'quartet.npy')
g,s=intact()
def old(n):return np.load('../Refrain/stems/'+n+'.npy',mmap_mode='r')
m=Mix(len(g)/R,135,.21)
bar=4/3
def curve(seq):
 return slew(g,[(.21+k*bar,v) for k,v in seq])
# The first string has room to decay. Split a second performance off to the left on selected answers.
g=fx(g,88,'highpass')
g=room(g,.141,.87,18)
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
 # Move under the guitar at half the harmonic rate in the very first answer.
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
  # Treble course picks up the last finger motion, alternating sides.
  sec=[69,62,69,60,65,59,56,57][j] if k!=5 else [69,64,62,64,69,71,68,64][j]
  m.pluck('Response',t+bar*.50+.021,sec,.51,.092 if i<32 else .145,.40 if j%2 else -.43,True,False,5100)
  if j in (0,2,4) and i not in (4,28):
   m.pluck('Response',t+bar*.008,64 if j<4 else 62,.68,.113,-.38,True,False,5700)
 # A second melody crosses a sustained E. No sampled phrase from any other score.
 if i in [6,7,14,15,30,31,38,39,46,47,50,51]:
  tone={6:56,7:57,14:59,15:60,30:56,31:57,38:59,39:60,46:59,47:56,50:60,51:55}[i]
  m.inst('Body','va',t+.04,tone,bar-.035,.13 if i<32 else .19,-.38,2050)
# Separate front and back depths. Short, dark returns, with substantially less space on the guitar.
s=spread(s,1.07)*curve([(0,.96),(15,.96),(16,.85),(23,.84),(24,1),(32,1),(39,1),(40,.91),(47,.91),(48,1.03),(52,.84)])
orch=s+fx(old('foundation'),1600)*curve([(0,0),(7,0),(8,.18),(16,.23),(23.9,.26),(24,0),(28,.14),(32,.25),(40,.34),(48,.32),(51.9,.24),(52,0)])
orch+=old('brass')*curve([(0,0),(16,.16),(23.8,.22),(24,0),(32,.25),(40,.28),(47.8,.24),(48,.2),(52,0)])
orch+=old('voices')*.225+old('rhythm')*curve([(0,0),(31,0),(32,.13),(48,.18),(52,0)])
drums=old('drums')*curve([(0,0),(7,0),(8,.51),(16,.57),(23.9,.53),(24,0),(28,.21),(32,.75),(40,.79),(48,.90),(52,.52),(53,0)])
under=room(m.bus('Bows')+m.bus('Body')+m.bus('Breath'),.26,1.35,21)+m.bus('Below')
under+=room(m.bus('Response'),.27,1.28,24)
under*=curve([(0,.89),(7,.89),(8,.98),(16,1.04),(23.9,1.04),(24,.89),(31,.9),(32,1.01),(40,1.03),(48,1.10),(52,.8)])
front=g*curve([(0,.84),(7,.90),(8,.90),(16,.86),(24,.85),(32,.91),(40,.88),(48,.92),(52,.84)])
bed=under+orch+drums
full=front+bed
for i in range(0,56,4):
 q=slice(int(i*bar*R),int((i+4)*bar*R))
 print(i,*[round(float(rms(x[q])),3) for x in [front,orch,drums,under,full]],flush=True)
finish(full,'Refrain-Depth','The Fire Remembers • Refrain, depth mix',-16.7,True)
finish(bed,'Refrain-Depth-Bed','The Fire Remembers • Behind the guitar',-18)
m.rec('Refrain-Added-Layers',(6,8),'Am')
