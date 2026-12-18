"""The Fire Remembers • Ember. Concert pitch, 6/8. Units in the score are sixteenths."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
sys.path.insert(0,str(Path('../Refrain').resolve()))
from score import progression,tempi,chords
sheets=[[[] for p in range(6)] for i in range(56)]
# The leap of a fifth overshoots by one semitone. Its answer first falls, then rises.
call='57:2 64 65:2 64'
A=[call,'62:3 59:2 .',call,'67:2 64 60:3',
   '62:2 65 69:2 67','64:3 60:2 59','60:2 59 56:2 52','57:5 .']
# At the turn, the short F-E sigh becomes a long descending line.
B=['67:2 72 71:2 69','67:3 62:2 64','65:2 69 67:2 65','64:5 .',
   '65:2 69 72:2 71','69:2 65 62:2 60','59:2 64 65:2 64','59:3 56:2 .']
C=['57:3 64:2 65','64:2 62 59:3',call,'67:3 64:2 60',
   '62:2 65 69:2 67','64:2 60 59:2 60','59:2 64 65:2 64','57:3 . 52 56']
D=[call,'62:3 59:2 60',call,'67:2 69 72:3',
   '69:2 65 62:2 60','64:3 60:2 59','60:2 59 56:2 52','57:6']
right={'a':[57,60,64,69,64,60],'g':[55,59,62,67,62,59],'f':[57,60,65,69,65,60],
 'c':[55,60,64,67,64,60],'d':[57,62,65,69,65,62],'i':[57,60,64,69,64,60],'e':[56,59,64,68,64,59]}
fifth=dict(a=52,g=50,f=48,c=55,d=57,i=52,e=47)
def put(p,t,n,d):
 sheets[i][p].append((round(t*2),[n] if type(n)==int else n,round(d*2)))
def line(p,phrase,trans=0):
 t=0
 for item in phrase.split():
  n,_,d=item.partition(':');d=int(d or 1)
  if n!='.':put(p,t,int(n)+trans,d)
  t+=d
 assert t==6
for i,h in enumerate(progression):
 section,r=divmod(i,8)
 bass,lo,mid,hi,inner=chords[h]
 hook=[A,A,B,C,A,B,D][section][r]
 if i==15:hook='57:3 60 62 64'
 if i==39:hook='57:3 60 64 65'
 if i==45:hook='74:2 72 69:2 65'
 if i==47:hook='68:3 71:2 .'
 # Left hand opens on a low octave, with more air in the next bar.
 if i in (0,24,55):
  put(5,0,[33,45],6)
 elif i in (1,25):put(5,0,lo,5)
 elif i in (2,3,26,27) or i>=52:
  put(5,0,lo,3);put(5,3,fifth[h],3)
 elif section in (2,5):
  put(5,0,[bass,lo],6)
 else:
  put(5,0,[bass,lo] if i in (8,16,32,36,48) else lo,3)
  put(5,3,fifth[h],3)
 if section in (2,5):
  for j,n in enumerate(right[h]):
   if i in (23,47) and j>=4:break
   put(4,j,n,1)
  line(0,hook)
  put(1,0,{'c':64,'g':59,'f':60,'a':60,'d':57,'e':59}[h],6)
 else:
  line(4,hook)
  if i==55:sheets[i][4][0][1].append(64)
  if i==3:line(0,'.:3 64:2 67')
  if 4<=i<8:
   line(0,['69:3 65:3','64:3 60:3','59:3 56:3','57:3 .:3'][r-4])
  if section==1:
   line(0,['69:3 72:3','71:3 67:3','69:3 72:3','76:3 72:3','74:3 72:2 69','69:3 64:3','68:3 71:3','69:5 .'][r])
   put(1,0,right[h][2],6)
  if 27<=i<32:line(0,['.:3 67:2 64','65:3 69:2 67','64:3 60:3','59:3 56:3','57:4 .:2'][i-27])
  if section==4 or 48<=i<52:
   line(0,hook,12)
   line(1,['64:3 60:3','59:3 62:3','60:3 57:3','64:3 67:3','65:3 62:3','60:3 64:3','59:3 64:3','60:5 .'][r])
  if i in (52,53,54):line(0,['69:3 65:3','64:5 .','59:3 56:2 .'][r-4])
 if i in [2,3,26,27]:
  put(3,0,lo,6)
 elif 4<=i<8 or 28<=i<32 or i in (52,53,54):
  put(3,0,lo,6)
  put(2,0,52 if h=='e' else mid,6 if i!=31 else 3)
 elif 8<=i<24 or 32<=i<52:
  # Lower strings maintain a rocking figure. Double the inner motion only at the peak.
  for j,n in enumerate((lo,hi,mid,lo,hi,mid)):
   if i in (23,47,51) and j>=4:break
   put(3,j,n,1)
  arp=[lo+12,mid+12,hi+12,lo+24,hi+12,mid+12]
  fast=16<=i<23 or 36<=i<47 or 48<=i<51
  for j,n in enumerate(arp*(2 if fast else 1)):
   t=j*.5 if fast else j
   if i in (23,47,51) and t>=4:break
   put(2,t,n,.5 if fast else 1)
for b in sheets:
 for p in b:
  assert all(t+d<=12 for t,_,d in p)
if __name__=='__main__':
 code=Path('../Refrain/studio_score.py').read_text().split("engrave('Studio/Opening")[0]
 code=code.replace("from score import sheets,tempi","").replace("The Fire Remembers — Refrain","The Fire Remembers — Ember").replace("if p in [1,2,3,4] and not (p==4 and (24<=b<=27 or b>=52))","if p in [1,2,3]").replace("p==4 and (24<=b<32 or b>=52)","p==4 and b//8 not in (2,5)")
 exec(code)
 engrave('Quintet',56)
 tree=ET.parse('Quintet.musicxml');root=tree.getroot();root.remove(root.findall('part')[-1])
 pl=root.find('part-list');pl.remove(pl.findall('score-part')[-1])
 tree.write('stems/ember-strings.musicxml',encoding='utf-8',xml_declaration=True)
