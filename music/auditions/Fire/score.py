"""The Fire Remembers — opening titles in D minor. Durations in eighths, two pulses per bar."""
from pathlib import Path
import math, json, numpy as np
import mido
# Tempo is hand drawn, including a held breath at the end of each statement.
tempi=[74,78,81,82,84,86,86,83, 89,90,90,90,92,92,94,92,
       94,94,96,96,97,97,94,81, 72,74,78,82,85,87,91,92,
       94,94,95,96,96,97,98,97, 98,98,98,99,100,100,99,94,
       94,91,88,77,74,69,60,50]
grid=np.r_[0,np.cumsum(np.repeat(20/np.array(tempi),6))]
def sec(t):return .25+np.interp(t,np.arange(len(grid)),grid)
# D minor, B-flat major seventh, G minor ninth, C, F/A, suspended A and open fifths
# root in bass, broken chord in the middle register
chords={
 'd':(38,50,53,57,62),'b':(34,46,50,53,58),'g':(31,43,46,50,55),
 'c':(36,48,52,55,60),'f':(41,48,53,57,60),'a':(33,45,49,52,57),
 's':(33,45,50,52,57),'i':(33,45,48,53,57),'j':(36,48,50,53,57),
 'u':(34,46,50,55,58),'p':(38,50,55,58,62),'o':(38,45,50,52,57),
 'e':(39,46,51,55,58),'l':(36,48,53,55,60)}
progression=['dpgc','djad','dbgc','dbad','fcbg','dbea','dbgc','gbe'+'a','dbgc','dbad','fcbg','dbea','dbsa','dobd']
progression=''.join(progression)
assert len(progression)==len(tempi)
# Two phrases. The hook opens a fifth and leans on a semitone on the second downbeat.
A=['62:2 69:3 67','70:3 69:2 65','67:2 65 64:2 62','64:4 . 57',
   '62:2 69:3 72','74:3 72 69:2','67:2 64:2 61:2','62:5 .']
B=['77:4 76 74','72:2 67:3 69','70:2 74:3 72','70:3 69 67:2',
   '69:2 74:3 76','77:3 74 70:2','67:2 70 75:2 74','73:5 .']
# Independent answering voices, never as busy as the bowed pulse.
inner=['53:5 52','50:6','50:3 46:3','48:6','53:3 57:3','58:4 53:2','52:3 49:3','50:6']
answer=['57:3 60:3','55:3 52:3','53:6','50:3 55:3','53:3 57:3','58:6','58:3 55:3','57:3 61:3']
events=[]
def put(s,t,n,L,g):
 if g>.0001:events.append((s,round(t,4),int(n),round(L,4),round(g,5)))
def line(s,row,g,trans=0):
 pos=0
 for token in row.split():
  n,_,d=token.partition(':');dur=int(d or 1)
  if n!='.':put(s,t+pos,int(n)+trans,dur,g*(.79 if dur==1 else 1)*(.94 if pos not in [0,3] else 1))
  pos+=dur
 assert pos==6
def play(s,n,g,L=6,k=0):put(s,t+k,n,L,g)
def keys(g,bright=False):
 # open left hand, delayed right hand. Let each attack fall into a gap in the top line.
 p='pn9' if bright else 'pn5'
 play(p,bass,g,6);play(p,bass+12,g*.53,5.4,.08)
 play(p,z,g*.58,4.2,.145)
 play('pn5',y+12,.46*g,3,3.05)
 if i%2==0:play('pn5',z+12,.32*g,2,4.04)
def motor(g,full):
 # Low bows pull against a six-in-the-bar figure. Accents shift after the first beat.
 for k,n,v in [(0,x,1),(1.5,z,.73),(2.5,y,.55),(3,x,.92),(4,z,.59),(5,x,.68)]:
  play('cs',n,g*v,.84,k)
 if full:
  pattern=[z,x+12,y+12,z+12,y+12,x+12,z,y+12,x+12,z+12,y+12,x+12]
  if i%2:pattern=[x+12,z,y+12,x+12,z+12,y+12,x+12,z,y+12,x+12,z,y+12]
  for k,n in enumerate(pattern):
   play('as',n,g*[.66,.35,.47,.74,.34,.44,.62,.32,.5,.68,.39,.45][k],.52,k/2)
  if i>=32:
   for j in [0,2,3,5,6,8,9,11]:
    play('vs',pattern[j]+12,g*(.39 if j%3==0 else .235),.52,j/2+.03)
 else:
  for k,n in enumerate([z,x+12,y+12,z+12,y+12,x+12]):play('as',n,g*(.54 if k%3==0 else .37),.68,k)
def strike(g,full):
 play('deep',36,.96*g,3.6)
 play('skin',41,.59*g,1.3,.07)
 if i%2==0 or full:play('skin',43,.48*g,1.4,3.05)
 if full:
  play('high',47,.41*g,1.1,2.48)
  if i%2:play('skin',40,.5*g,1.36,5)
  if i%4==2:play('deep',36,.55*g,1.7,3)
  if i%4==3:
   for j in range(4):play('high',46+j%2,g*(.24+.087*j),.65,4+j*.48)
def air(g):
 for j,n in enumerate([x,z,y+12,x+12,z+12]):play('hp',n,g*[.84,.77,.94,.55,.63][j],2.65,[0,.53,1.5,2.48,3][j])
def ground(g):
 play('db',bass,g,5.9);play('vc',x,g*.87,5.95)
def flame(g):
 # a pitched stroke and a short answering chime
 play('bell',62,.35*g,5.2,.045);play('hp',81,g*.8,3.3,.08);play('hp',76,g*.51,2,1.57)
for i,h in enumerate(progression):
 t=i*6;r=i%8;bass,x,y,z,top=chords[h]
 if i<8:
  line('vn',A[r],[.49,.62,.61,.53,.73,.77,.69,.52][i])
  if i<2:play('va',57,.13,5.8)
  if i==0:play('vc',50,.23);play('hp',57,.13,2.6,.02)
  if i==1:play('vc',50,.21)
  if i>=2:
   keys(.57 if i!=4 else .68);ground(.28)
  if i>=4:
   line('va',inner[r],.27);motor(.28+.035*r,False)
   if i==4:strike(.46,False)
  if i==7:flame(.41)
 elif i<16:
  ground(.51);line('vn',A[r],.89);line('va',inner[r],.42)
  keys(.55);motor(.65,r>=4)
  if r in [0,2,4,6]:strike(.72,False)
  if r in [0,4]:flame(.57)
  if r>=4:line('hn',A[r],.41,-12)
  if r in [3,7]:air(.32)
 elif i<24:
  ground(.65);line('vn',B[r],1.03);line('hn',answer[r],.61)
  line('va',B[r],.58,-12);play('vn2',z+12,.33)
  motor(.74,True);strike(.85,r>2);keys(.47,True)
  if r in [0,4,6]:air(.41)
  if r==7:play('trm',73,.25,4)
 elif i<28:
  # break: a close grand piano alone finishes the question
  line('pn5',A[r],.64);play('pn5',bass,.39,6);play('pn5',z,.21,5,.12)
  if i==24:flame(.41)
  if i>=26:play('vn2',z+12,.18);play('va',y,.23)
 elif i<32:
  line('vn2',['58:2 62:3 65','69:3 67 65:2','63:3 62:3','61:4 64 69'][i-28],.47+(i-28)*.14)
  strong=(i-27)/4
  ground(.21+strong*.3);motor(.24+.54*strong,i>=30)
  keys(.43);play('trm',z+12,strong*.29)
  play('hn',x,.36*strong)
  if i==28:strike(.39,False)
  if i>28:
   for j in range(2 if i<31 else 6):play('skin',42,.28+.15*strong+.05*j,1,j*(3 if i<31 else 1))
 elif i<48:
  theme=A if i<40 else B
  intense=i>=40
  loud=1 if intense else .9
  ground(.81*loud);motor(.91*loud,True);strike(1.11*loud,True)
  line('vn',theme[r],1.19*loud)
  line('hn',theme[r],.79*loud,-12)
  line('va',inner[r] if not intense else answer[r],.55)
  if not intense:
   line('vn2',A[r],.52)
   if r in [0,4,7]:flame(.74)
  else:
   line('vn2',B[r],.58,-12)
   play('cf',z+12,.29)
   if r in [0,2,4,6]:play('hf',y,.37)
  if r<7 or intense:play('tb',x,.42*loud,4.7)
  play('cm',z,.27*loud,5.9)
  if r%2==0:air(.47)
  keys(.63,True)
 elif i<52:
  ground(.79);motor(.88,True);strike(1.18,True)
  row=['74:2 81:3 79','82:3 81:2 77','79:2 77 76:2 74','76:3 73:2 .'][r]
  line('vn',row,1.12);line('vn2',row,.93,-12)
  line('hf',row,.66,-12);play('tb',x,.49);play('cf',z+12,.37)
  keys(.71,True);air(.47)
  if i==48:flame(.81)
 else:
  if i==52:ground(.58);strike(.94,False);flame(.65);play('vn',74,.72,8.6);play('va',53,.42)
  if i==53:play('vc',50,.34)
  if i==54:play('vn2',57,.25)
  line('pn5',['62:2 69:3 67','64:4 . .','65:3 64:2 .','62:6'][i-52], [.65,.49,.48,.42][i-52])
  play('pn5',bass,.44 if i<55 else .28,6)
  if i==55:play('hp',69,.17,4,.19);play('pn5',50,.21,5.9,.12)
for bar,g in [(8,.34),(16,.61),(23,.42),(32,.82),(40,.71),(48,.88),(52,.53)]:
 put('rise',bar*6-6,55,6,g)
for bar in [16,32,40,48]:put('metal',bar*6,49,5,.24)
if __name__=='__main__':
 print('length',sec(336),len(events))
 for j in [0,2,4,8,16,24,28,32,40,48,52,55]:print(j,sec(j*6))
