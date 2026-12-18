"""One solo part for the reconstruction. Eighth note = 176 ms."""
import xml.etree.ElementTree as ET
def e(p,tag,v=None,**attr):
 x=ET.SubElement(p,tag,**attr)
 if v!=None:x.text=str(v)
 return x
t=ET.Element('score-partwise',version='4.0')
e(e(t,'work'),'work-title','Game of Thrones • cello study')
e(e(t,'identification'),'creator','Ramin Djawadi • excerpt study',type='composer')
pl=e(e(t,'part-list'),'score-part',id='P1')
e(pl,'part-name','Violoncello')
ii=e(pl,'score-instrument',id='P1-I1')
e(ii,'instrument-name','Violoncello');e(ii,'instrument-sound','strings.cello')
mid=e(pl,'midi-instrument',id='P1-I1');e(mid,'midi-channel',1);e(mid,'midi-program',43)
p=e(t,'part',id='P1')
first=[(55,6),(48,6),(51,1),(53,1),(55,4),(48,4),(51,1),(53,1),(50,24)]
second=[(53,6),(46,6),(51,1),(50,1),(53,4),(46,4),(51,1),(50,1),(48,24)]
mel=first+second
def write():
 a=0
 for i,(n,d) in enumerate(mel):
  l=d
  while l:
   if not a%6:
    m=e(p,'measure',number=str(a//6+1))
    if not a:
     at=e(m,'attributes');e(at,'divisions',2);e(e(at,'key'),'fifths',-3);meter=e(at,'time');e(meter,'beats',3);e(meter,'beat-type',4);c=e(at,'clef');e(c,'sign','F');e(c,'line',4)
     e(m,'sound',tempo='170')
    if a in [0,12,24,48,60,72]:
     e(e(e(e(m,'direction',placement='below'),'direction-type'),'dynamics'),'mf' if a in (0,24,48,72) else 'f')
   q=min(6-a%6,l)
   nt=e(m,'note')
   pitch=e(nt,'pitch');s='C C# D Eb E F F# G Ab A Bb B'.split()[n%12]
   e(pitch,'step',s[0])
   if len(s)>1:e(pitch,'alter',-1)
   e(pitch,'octave',n//12-1)
   e(nt,'duration',q);ties=[]
   if d!=l:ties.append('stop')
   if q<l:ties.append('start')
   for tp in ties:e(nt,'tie',type=tp)
   e(nt,'type',{6:'half',4:'half',1:'eighth'}[q])
   if q==6:e(nt,'dot')
   ns=e(nt,'notations')
   for tp in ties:e(ns,'tied',type=tp)
   if i%9 in [2,6]:e(ns,'slur',type='start',number='1')
   if i%9 in [4,8] and l==d:e(ns,'slur',type='stop',number='1')
   a+=q;l-=q
 ET.ElementTree(t).write('stems/cello.musicxml',encoding='utf-8',xml_declaration=True)
if __name__=='__main__':write()
