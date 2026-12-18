"""Refrain. A minor. 6/8 with two even beats, seven eight-bar phrases."""
from pathlib import Path
import numpy as np, mido, json
tempi=[90]*56
grid=np.arange(337)/4.5
def sec(t):return .21+t/4.5
# A repeated E leads into a fourth, then two different answers.
A=['64:2 64 69:3','67:2 64 62:3','64:2 64 69:3','67:2 64 60:3',
   '62:2 62 65:3','64:2 60 59:3','60:2 59 56:3','57:6']
B=['72:3 71:2 69','67:3 64:3','65:3 64:2 62','64:6',
   '72:3 71:2 69','74:3 72:2 71','71:3 68:3','64:5 .']
# Concert pitch. Each cell has bass, a voicing for the quarter-beat figures, and a slow inner part.
chords={'a':(33,45,48,52,60),'g':(31,43,47,50,59),'f':(29,41,45,48,57),
        'c':(36,48,52,55,60),'d':(38,50,53,57,57),'i':(36,45,48,52,57),
        'e':(28,40,44,47,59),'h':(40,47,52,55,60),'s':(28,40,45,47,59)}
progression='agfcdiea'*2+'cgfafdee'+'agfcdiea'*2+'cgfafdee'+'agfcdiea'
events=[]
# Separate quintet shares the melody and harmonic rhythm with the full mix.
sheets=[[[] for _ in range(6)] for i in range(56)]
def staff(p,u,notes,d):
 sheets[i][p].append((round(2*u),notes if isinstance(notes,list) else [notes],round(2*d)))
def put(s,u,n,d,v):
 events.append((s,round(i*6+u,4),int(n),d,v))
def sing(s,row,vol,octave=0,p=None):
 u=0
 for cell in row.split():
  token,_,count=cell.partition(':');dur=int(count or 1)
  if token!='.':
   n=int(token)+octave
   # Two strokes of the same pitch need a clear release between them.
   accent=1 if u==0 else .76 if dur==1 else 1.04
   put(s,u,n,dur-(.23 if u==0 and row.split()[1:2]==[token] else .03),vol*accent)
   if p is not None:staff(p,u,n,dur)
  u+=dur
 assert u==6
def keyboard(g):
 fam='pn9' if loud else 'pn5'
 put(fam,0,bass,5.9,g);put(fam,.064,bass+12,5.74,g*.57)
 staff(5,0,[bass,bass+12],6)
 if quiet:return
 for k,n,v in [(0,z+12,.57),(3,inner,.52),(5,z+12,.26)]:
  if k==5 and (r%2==0 or ending):continue
  put(fam,k+.116 if not k else k+.045,n,2.4,g*v)
 staff(4,0,z+12,3);staff(4,3,inner,2 if r%2 and not ending else 3)
 if r%2 and not ending:staff(4,5,z+12,1)
def bows(g,fast):
 # Compound meter, with one drum pulse for every six short notes at full speed.
 lo,mid,hi=x,y,z
 seq=[lo,hi,mid,lo,hi,mid]
 for k,n in enumerate(seq):
  put('cs',k,n,.83,g*[1,.48,.56,.81,.45,.57][k])
  staff(3,k,n,1)
 arp=[lo+12,mid+12,hi+12,lo+24,hi+12,mid+12]*2 if fast else [lo+12,mid+12,hi+12,lo+24,hi+12,mid+12]
 for k,n in enumerate(arp):
  step=.5 if fast else 1
  put('as',step*k,n,.51 if fast else .82,g*(.63 if k%3==0 else .34))
  staff(2,k*step,n,step)
  if loud and k%3!=1:put('vs',step*k+.011,n+12,.53,g*(.32 if k%3==0 else .17))
def hits(g):
 put('deep',0,36,3,g);put('skin',.04,41,1,g*.5)
 put('skin',3,43,1,g*.66)
 if loud or r%2:put('high',5,47,1,g*.38)
 if loud and r in [3,7]:
  for j in range(3):put('high',3.5+j*.5,46,.45,g*(.19+j*.08))
def ring(g):
 put('bell',.04,64,3.8,g*.25)
 for u,n,v in [(0,76,1),(2,76,.56),(3,81,.8)]:put('hp',u,n,2.25,g*v)
for i,h in enumerate(progression):
 section,r=divmod(i,8)
 bass,x,y,z,inner=chords[h]
 quiet=section==3 or i>=52
 ending=i>=52
 loud=32<=i<52
 bridge=section in [2,5]
 row=(B if bridge else A)[r]
 # 1. The call appears on its own. Piano enters on its first repeat.
 if quiet:
  sing('pn5',row,.67 if not ending else .56,0,4)
  if r>=4 and not ending:
   sing('vn',row,.52,0,0)
  if ending:
   if r==4:sing('vn','69:6',.59,0,0)
   if r==5:sing('vn','64:6',.46,0,0)
   if r==6:sing('vn','59:3 56:3',.36,0,0)
   if r==7:sing('vn','57:6',.35,0,0)
 elif i<8:
  sing('vn',row,[.63,.65,.7,.67,.68,.67,.66,.58][r],0,0)
 else:
  sing('vn',row,1.08 if loud else .9,12 if i>=48 else 0,0)
 if i>=2:keyboard(.35 if quiet else .59 if loud else .47)
 if 2<=i<4 or 26<=i<28 or i in [52,53]:
  put('vc',0,x,5.9,.26);staff(3,0,x,6)
 if 4<=i<24 or 28<=i<=51:
  g=[.42,.65,.77,.42,.8,.87,.92][section]
  put('db',0,bass,5.92,g*.83);put('vc',0,x,5.87,g*.66)
  bows(g,bridge or loud)
  if i>=8 or i==4:hits(g*(1.28 if loud else 1))
  if r in [0,2] and not bridge:ring(.31 if not loud else .45)
  if bridge:
   sing('vn2',row,.42,-12 if r in (0,4,5,6) else 0)
   sing('hn',row,.67,-12)
   put('va',0,inner-12 if inner>=60 else inner,5.9,.33)
   staff(1,0,inner,6)
  elif loud:
   sing('vn2',row,.66,0,1)
   sing('hn',row,.68,-12 if r<6 else 0)
  else:
   put('vn2',0,inner,5.82,.3 if i>=8 else .18)
   staff(1,0,inner,6)
  if loud:
   put('tb',0,x,4.7,.34);put('cm',.05,z,5.78,.22)
   if i>=40:put('cf',0,inner+12,5.85,.29)
   if i>=48:put('hf',0,inner,5.25,.44)
  if r in [1,3,5] and i>=8:
   for j,v in enumerate([z,x+12,y+12,z+12]):put('hp',3+j*.5,v,1.65,.17)
 if i in (7,15,31,39,47):put('rise',0,55,6,.46 if i<20 else .61)
 if i in (16,32,48):put('metal',0,49,5,.24)
 if i==52:put('deep',0,36,3.6,.64)
 if i==55:put('hp',.07,76,4,.17)
