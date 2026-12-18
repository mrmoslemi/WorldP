from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'production'))
import main_theme as a
import numpy as np
from main_theme import V,W,Y,C,D,H,P,G,N,K,B,Low,High,Z,put,notes
# Sixth-note grid per bar, dotted quarter = one pulse
pieces=[
('A-Ashes',80,'dbfgdbad',[
'62:2 70:3 69','65:3 64 62:2','60:2 65:3 64','62:4 60:2',
'62:2 70:3 69','74:3 72 69:2','67:2 65 64:2 61','62:6']),
('B-The-Oath',94,'meknmekm',[
'62 67:2 69 70:2','74:3 72 69 70','65 69:2 70 72:2','69:4 65 63',
'62 67:2 69 70:2','74:3 75 74 70','72:2 69 65:2 69','67:6']),
('C-Northern-Lights',88,'xuvwxuvx',[
'71:3 66 67 71','76:2 74:3 71','69:2 66 62:2 64','67:4 69:2',
'71:3 66 67 71','76:2 79:2 76 74','69:3 74 73 69','71:6'])]
# bass, root, fifth and third
ch={'d':(38,50,57,65),'b':(34,46,53,62),'f':(33,48,53,57),'g':(31,43,50,58),'a':(33,45,52,61),
'm':(31,43,50,58),'e':(39,51,58,67),'k':(41,53,60,69),'n':(38,50,57,65),
'x':(40,52,59,67),'u':(36,48,55,64),'v':(38,50,57,66),'w':(33,45,52,60)}
def make(idx,color=0):
 name,tempo,harmony,rows=pieces[idx]
 if color:name=['','D-Harp-and-Cello','E-Horns-and-Drums'][color]
 for v in notes.values():v.clear()
 a.rng=np.random.default_rng(413)
 a.rates=[tempo]*8+[tempo*.91,tempo*.8]
 a.grid=np.r_[0,np.cumsum(np.repeat(20/np.array(a.rates),6))]
 a.rates=a.rates[:8] # renderer reports groups of 64 subdivisions
 for i,(h,row) in enumerate(zip(harmony,rows)):
  t=i*6;b,r,f,q=ch[h]
  def add(k,u,n,d,g,art=None):put(k,t+u,n,d,g,art)
  j=0
  for s in row.split():
   n,l=map(int,(s if ':' in s else s+':1').split(':'))
   gain=[.57,.58,.57,.53,.63,.66,.58,.54][i]*(.86 if l==1 else 1)
   if color==1:
    add(C,j,n-12,l-.025,gain*.93)
    if i>=4:add(V,j,n,l-.04,gain*.55,'pv')
   elif color==2:
    add(H,j,n-12,l-.02,gain*.81)
    add(V,j,n,l-.04,gain*.74,'vn')
   else:add(V,j,n,l-.015,gain,'pv')
   j+=l
  assert j==6
  if i>=1 or color:
   if color!=1:
    add(N,0,b,4.7,.35)
    add(N,.07,b+12,4,.2)
    add(N,.14,f,3.8,.165)
    if i<7:
     add(N,3,q,2.4,.225);add(N,4.52,f,1.3,.14)
   else:
    for u,n in enumerate([r,f,q,r+24,q,f] if i<7 else [r,f,q,r+24]):
     add(P,u*.88,n,1.45,.31 if u in (0,3) else .19)
  if i>=2 or color==2:
   if color!=1:add(C,0,r,5.9,.26)
   add(Y,.1,q-12 if q>=62 else q,5.8,.155)
  if i>=4 or color==2:
   add(D,0,b,5.8,.27)
   if i<7:
    lo,mid,hi=sorted([x+12 if x<55 else x for x in (r,f,q)])
    for j,n in enumerate([lo,mid,hi,lo+12,hi,mid,lo,hi,mid,lo+12,hi,mid]):
     if color==1:continue
     add(W,j*.5,n,.39,(.185 if j%3==0 else .108)*(.68 if i<4 else 1),'vs')
   if color==1:
    add(W,0,f+12,5.84,.16)
    if i in (4,7):add(G,.12,79,2,.105)
   else:
    depth=1.48 if color==2 else .86
    add(B,0,36,1.35,.49*depth)
    if i<7:
     add(Low,3,41,.85,.31*depth)
     if i%2 or color==2:add(High,5,47,.65,.225*depth)
     if color==2:add(Low,2,41,.55,.18)
    if color==2 and i>=4:
     add(Z,.12,f+12,5.65,.18);add(Z,.2,q,5.55,.14)
    if i in (4,7):add(P,.09,f+12,1.4,.23)
  if i==7:add(N if color!=1 else P,.35,r+24,4,.17)
 a.render(name, Path('.'), Path('.'))
for idx in range(3):make(idx)
for color in [1,2]:make(1,color)
import subprocess,re
for f in Path('.').glob('*.wav'):
 if f.name[1]!='-':continue
 info=subprocess.run(['ffmpeg','-i',str(f),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
 level=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',info)[-1])
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(f),'-af',f'volume={-19-level}dB','-metadata','title='+f.stem.replace('-',' '),'-b:a','320k',str(f.with_suffix('.mp3'))],check=True)
