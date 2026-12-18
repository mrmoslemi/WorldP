"""Refrain • A minor for nylon guitar and strings. All notes stored at concert pitch."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Refrain'))
from score import sheets,tempi,A,B,progression
from copy import deepcopy
original=deepcopy(sheets)
# Standard tuning EADGBE. Alternate open strings and stopped notes at the same pitch.
open_strings=[40,45,50,55,59,64]
shape={'a':(45,52,57,60,64),'g':(43,50,55,59,67),'f':(53,48,57,60,65),
       'c':(48,52,55,60,64),'d':(50,45,57,62,65),'i':(48,52,57,60,64),'e':(40,47,56,59,64)}
plucks=[]
def play(t,n,d,k=None,g=1.0,voice=4):
 if k is None:k=max(j for j,low in enumerate(open_strings) if low<=n)
 fret=n-open_strings[k]
 assert 0<=fret<=14
 sheets[b][voice].append((round(t*2),[n],round(d*2)))
 plucks.append((b,t,n,d,k,g,voice))
for b,h in enumerate(progression):
 r=b%8;block=b//8
 sheets[b][4]=[];sheets[b][5]=[]
 bass,low,mid,high,top=shape[h]
 if block in (2,5):
  # Keep the top string clear for the answering violin.
  if h=='f':bass,low=41,48
  for t,n in enumerate([bass,mid,high,top,high,mid]):
   play(t,n,1,g=[.88,.5,.56,.81,.56,.49][t])
 else:
  u=0
  for token in A[r].split():
   n,_,d=token.partition(':');n=int(n);d=int(d or 1)
   k=None
   if n==64 and not u and r==0 and b<48:k=4
   if n==59 and r==5:k=4
   play(u,n,d,k,.74 if d==1 else 1.03 if u==3 else 1)
   u+=d
  if b<55:
   play(0,bass,3,g=.6,voice=5)
   # F3 on the fourth string and an open A under the fifth-fret A.
   if h=='f':low=45
   play(3,low,3,g=.45,voice=5)
  else:play(0,bass,6,g=.66,voice=5)
 if b<8:
  for p in range(4):sheets[b][p]=[]
  if b>=4:
   sheets[b][3]=[(0,[{'d':50,'i':48,'e':40,'a':45}[h]],12)]
   sheets[b][2]=[(0,[mid],12)]
 elif 8<=b<16:
  # First response is only in the spaces at the ends of the phrases.
  sheets[b][0]=[(6,[n],6) for n in [[72],[71],[69],[67],[65],[64],[59],[64]][r]] if r%2 else []
  sheets[b][1]=[(0,[high],12)]
 elif b in range(24,28) or b>=52:
  for p in range(4):sheets[b][p]=[]
 elif 32<=b<40:
  sheets[b][1]=[(0,[high],12)]
# No collisions on any guitar string.
assert len(set((b,t,k) for b,t,n,d,k,g,v in plucks))==len(plucks)
if __name__=='__main__':
 import xml.etree.ElementTree as ET
 src=Path('../Refrain/studio_score.py').read_text()
 src=src[:src.index("engrave('Studio/Opening")].replace('from score import sheets,tempi','').replace('The Fire Remembers — Refrain','Refrain — Guitar & Strings')
 src=src.replace("('Piano','Pno.','keyboard.piano.grand',1,'G2 F4')","('Classical Guitar','Gtr.','pluck.guitar.nylon-string',25,'G2')")
 src=src.replace("if j==4:e(attr,'staves',2)","").replace("if j==0:\n    if b in", """if j==4:
     e(c,'clef-octave-change',-1)
     trans=e(attr,'transpose');e(trans,'diatonic',0);e(trans,'chromatic',0);e(trans,'octave-change',-1)
   if j==0:
    if b in""")
 src=src.replace("staff=p-3 if p>3 else None","staff=None\n    if p==5 and not sheets[b][5]:continue").replace("5 if p==5 else 1","2 if p==5 else 1").replace("pitch=e(nt,'pitch')","n+=12 if p in [4,5] else 0\n        pitch=e(nt,'pitch')").replace("if p in [1,2,3,4]","if p in [1,2,3]").replace("or (p==4 and (24<=b<32 or b>=52))","").replace("if staff:e(nt,'staff',staff)","if j==4 and n is not None and sheets[b][5]:e(nt,'stem','up' if p==4 else 'down')")
 exec(src)
 engrave('Guitar',56)
 xml=ET.parse('Guitar.musicxml');root=xml.getroot()
 root.remove(root.findall('part')[-1]);pl=root.find('part-list');pl.remove(pl.findall('score-part')[-1])
 xml.write('stems/strings.musicxml',encoding='utf-8',xml_declaration=True)
 print(len(plucks))
