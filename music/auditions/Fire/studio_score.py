"""Engrave the main title as a piano quintet for MuseScore, with a clean opening for A/B playback."""
from score import events,tempi,chords,progression
import xml.etree.ElementTree as ET
from pathlib import Path
from collections import defaultdict

def e(a,tag,v=None,**attrs):
 n=ET.SubElement(a,tag,{k.replace('_','-'):str(val) for k,val in attrs.items()})
 if v is not None:n.text=str(v)
 return n
parts=[('Violin I','Vln. I','strings.violin',41,'G2'),('Violin II','Vln. II','strings.violin',41,'G2'),('Viola','Vla.','strings.viola',42,'C3'),('Violoncello','Vc.','strings.cello',43,'F4'),('Piano','Pno.','keyboard.piano.grand',1,'G2 F4')]
# Times are sixteenths within the bar. Reassign the inner motion for four players.
def forbar(b,p):
 h=progression[b];bass,x,y,z,top=chords[h]
 src=[(s,round((t-6*b)*2),n,round(2*dur)) for s,t,n,dur,g in events if 6*b<=t<6*b+6]
 def notes(voice):
  return [(t,[n],min(12-t,d)) for s,t,n,d in src if s==voice]
 if p==0:
  if 28<=b<=31:return notes('vn2')
  if b==53:return [(0,[74],6)]
  return notes('vn')
 if p==1:
  if b<2:return [(0,[57],12)]
  if b<4:return [(0,[z],12)]
  if b in (24,25,54,55):return []
  if b in (26,27):return notes('vn2')
  if 28<=b<=31:return [(0,[z+12],12)]
  if 48<=b<=51:return notes('vn2')
  if 40<=b<=47:return notes('vn2')
  if b in (52,53):return [(0,[69 if b==52 else 64],12)]
  return [(t,[n[0]+(12 if n[0]<55 else 0)],d) for t,n,d in notes('va')]
 if p==2:
  if b<2:return []
  if b in [2,3,26,27,52]:return [(0,[y if y>=48 else y+12],12)]
  return [(t,n,(2 if len(notes('as'))==6 else 1)) for t,n,d in notes('as')]
 if p==3:
  if b in (24,25,26,27,54,55):return []
  if b==53:return [(0,[50],12)]
  if b<4 or b==52:return [(0,[x],12)]
  if b<8 or 28<=b<30:return [(0,[x],6),(6,[z],6)]
  return [(0,[x],3),(3,[z],2),(5,[y],1),(6,[x],2),(8,[z],2),(10,[x],2)]
 if b<2:return []
 if p==5:
  if b==55:return [(0,[38,50],12)]
  return [(0,[bass,bass+12] if not 24<=b<28 else [bass],12)]
 if 24<=b<28 or b>=52:
  return [(t,[n],d) for s,t,n,d in src if s=='pn5' and n>=57 and not (b==24 and n==57) and (d<=10 or b==55)]
 if 32<=b<52:
  return [(0,[z,x+12],6),(6,[y+12,z+12],6)]
 if b%2==0:return [(0,[z],6),(6,[y+12],2),(8,[z+12],4)]
 return [(0,[z],6),(6,[y+12],6)]

def direction(meas,pos,tag,text,staff=None):
 dr=e(meas,'direction',placement=pos);dt=e(dr,'direction-type')
 if tag=='dynamic':e(e(dt,'dynamics'),text)
 elif tag=='wedge':e(dt,'wedge',type=text)
 elif tag=='tempo':
  met=e(dt,'metronome');e(met,'beat-unit','quarter');e(met,'beat-unit-dot');e(met,'per-minute',text)
 else:e(dt,tag,text)
 if staff:e(dr,'staff',staff)
 if tag=='tempo':e(dr,'sound',tempo=text*1.5)
def engrave(filename,num,solo=False):
 root=ET.Element('score-partwise',version='4.0')
 e(e(root,'work'),'work-title','The Fire Remembers')
 e(e(root,'identification'),'creator','The Whispering Flames',type='composer')
 pl=e(root,'part-list')
 plist=[0,4] if solo else [0,1,2,3,4]
 for j in plist:
  name,abbr,inst,prog,_=parts[j]
  if solo and not j:name='Violin';abbr='Vln.'
  pid=f'P{j+1}';ins=pid+'-I1'
  if j==0 and not solo:
   gr=e(pl,'part-group',type='start',number=1);e(gr,'group-symbol','bracket');e(gr,'group-barline','yes')
  part=e(pl,'score-part',id=pid);e(part,'part-name',name);e(part,'part-abbreviation',abbr)
  d=e(part,'score-instrument',id=ins);e(d,'instrument-name',name);e(d,'instrument-sound',inst)
  midi=e(part,'midi-instrument',id=ins);e(midi,'midi-channel',j+1);e(midi,'midi-program',prog)
  if j==3:e(pl,'part-group',type='stop',number=1)
 for j in plist:
  part=e(root,'part',id=f'P{j+1}')
  lastdyn=None
  for b in range(num):
   meas=e(part,'measure',number=b+1)
   if solo and b==4:e(meas,'print',new_system='yes')
   if b==0:
    attr=e(meas,'attributes');e(attr,'divisions',4);e(e(attr,'key'),'fifths',-1)
    meter=e(attr,'time');e(meter,'beats',6);e(meter,'beat-type',8)
    if j==4:e(attr,'staves',2)
    for k,clef in enumerate(parts[j][-1].split()):
     c=e(attr,'clef',number=k+1);e(c,'sign',clef[0]);e(c,'line',clef[1])
   if j==0:
    if b in (0,8,16,24,28,32,40,48,52,55):
     if b in (8,16,24,32,40,48,52):direction(meas,'above','rehearsal','ABCDEFG'[[8,16,24,32,40,48,52].index(b)])
     direction(meas,'above','tempo',tempi[b])
    elif tempi[b]!=tempi[b-1]:e(meas,'sound',tempo=tempi[b]*1.5)
   for p in ([4,5] if j==4 else [j]):
    staff=p-3 if p>3 else None
    if p==5:e(e(meas,'backup'),'duration',12)
    bars=sorted(forbar(b,p))
    if bars and p!=5:
     lv=next(v for k,v in reversed([(0,2),(4,3),(8,4),(16,5),(24,2),(28,3),(30,4),(32,5),(40,5),(48,6),(52,3),(54,2)]) if b>=k)
     if p in [1,2,3,4] and not (p==4 and (24<=b<=27 or b>=52)):lv-=1
     if solo:lv+=1
     dyn=['ppp','pp','p','mp','mf','f','ff'][lv]
     if lastdyn!=dyn or b in (24,32,52):direction(meas,'below','dynamic',dyn,staff);lastdyn=dyn
    seq=[];at=0
    for onset,pitches,d in bars+[(12,[],0)]:
     assert at<=onset,(p,b,bars)
     if onset>at:seq.append((at,[],onset-at))
     if d:seq.append((onset,pitches,d))
     at=onset+d
    assert at==12
    first=next((k for k,item in enumerate(seq) if item[1]),-1)
    last=max([k for k,item in enumerate(seq) if item[1]] or [-1])
    slur=(p==0 or (p==1 and b>=40)) and last>first
    for k,(at,pitches,d) in enumerate(seq):
     durations=[]
     while d:
      available=min(d,6-at) if at<6 and at+d>6 and (at or d!=12) else d
      val=next(n for n in (12,8,6,4,3,2,1) if n<=available)
      durations.append(val);d-=val;at+=val
     for a,v in enumerate(durations):
      for l,n in enumerate(pitches or [None]):
       nt=e(meas,'note')
       if l:e(nt,'chord')
       if n is None:e(nt,'rest',**({'measure':'yes'} if v==12 else {}))
       else:
        pitch=e(nt,'pitch');step='C C# D Eb E F F# G Ab A Bb B'.split()[n%12]
        e(pitch,'step',step[0])
        if len(step)>1:e(pitch,'alter',1 if step[1]=='#' else -1)
        e(pitch,'octave',n//12-1)
       e(nt,'duration',v)
       ties=[]
       if n is not None:
        if a:ties.append('stop')
        if a+1<len(durations):ties.append('start')
       for kind in ties:e(nt,'tie',type=kind)
       e(nt,'voice',5 if p==5 else 1)
       if n is not None or v!=12:
        e(nt,'type',{12:'half',8:'half',6:'quarter',4:'quarter',3:'eighth',2:'eighth',1:'16th'}[v])
        if v in [12,6,3]:e(nt,'dot')
       if staff:e(nt,'staff',staff)
       if n is None:continue
       nots=e(nt,'notations')
       for kind in ties:e(nots,'tied',type=kind)
       if slur and k==first and a==0:e(nots,'slur',type='start',number=1)
       if slur and k==last and a+1==len(durations):e(nots,'slur',type='stop',number=1)
       if p in (2,3) and v<=3 and not ties:
        arts=e(nots,'articulations');e(arts,'staccato')
        if seq[k][0] in (0,6) and b>=32:e(arts,'accent')
       if not len(nots):nt.remove(nots)
   if b==num-1:e(e(meas,'barline',location='right'),'bar-style','light-heavy')
 ET.indent(root);Path(filename+'.musicxml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(root,encoding='unicode')+'\n')
engrave('Studio/Opening',8,True)
engrave('Studio/The Fire Remembers',56)
