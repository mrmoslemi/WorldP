from pathlib import Path
import xml.etree.ElementTree as ET
import json,mido
events=json.load(open('drums.json'))
tree=ET.parse('../Refrain-Piano.musicxml')
root=tree.getroot()
root.find('work/work-title').text='The Fire Remembers — Piano and Drums'
def e(a,t,v=None,**k):
 b=ET.SubElement(a,t,**k)
 if v is not None:b.text=str(v)
 return b
def score_part(id,name,abbr):
 a=e(root.find('part-list'),'score-part',id=id)
 e(a,'part-name',name);e(a,'part-abbreviation',abbr)
 return a
drum={36:('Bass Drum','F',4),41:('Low Floor Tom','A',4),47:('Low-Mid Tom','D',5)}
tp=score_part('P6','Timpani','Timp.')
ins=e(tp,'score-instrument',id='P6-I1')
e(ins,'instrument-name','Timpani');e(ins,'instrument-sound','drum.timpani')
ii=e(tp,'midi-instrument',id='P6-I1');e(ii,'midi-channel',7);e(ii,'midi-program',48)
dp=score_part('P7','Percussion','Perc.')
for n,(nm,_,__) in drum.items():
 ins=e(dp,'score-instrument',id='P7-I'+str(n))
 e(ins,'instrument-name',nm)
for n in drum:
 ii=e(dp,'midi-instrument',id='P7-I'+str(n));e(ii,'midi-channel',10);e(ii,'midi-program',1);e(ii,'midi-unpitched',n+1)
for pitched,ev in [(True,events[2]),(False,events[0]+events[1])]:
 staff=e(root,'part',id='P6' if pitched else 'P7')
 prev=None
 for b in range(56):
  m=e(staff,'measure',number=str(b+1))
  if b==0:
   a=e(m,'attributes');e(a,'divisions',4);e(e(a,'key'),'fifths',0)
   ts=e(a,'time');e(ts,'beats',6);e(ts,'beat-type',8)
   c=e(a,'clef');e(c,'sign','F' if pitched else 'percussion');e(c,'line',4 if pitched else 2)
  hits={s:(n,v) for bar,s,n,v in ev if bar==b}
  if hits and b in [2,4,8,16,28,32,40,48,52]:
   dyn='p' if b in [2,52] else 'mp' if b in [4,28] else 'mf' if b<32 else 'f'
   if dyn!=prev:e(e(e(e(m,'direction',placement='below'),'direction-type'),'dynamics'),dyn);prev=dyn
  t=0
  while t<12:
   nt=e(m,'note')
   if t in hits:
    n,v=hits[t]
    if pitched:
     pp=e(nt,'pitch');e(pp,'step','C D EF G A B'[n%12]);e(pp,'octave',n//12-1)
    else:
     pp=e(nt,'unpitched');e(pp,'display-step',drum[n][1]);e(pp,'display-octave',drum[n][2])
   else:e(nt,'rest',**({'measure':'yes'} if not hits else {}))
   end=min([s for s in hits if s>t]+[6 if t<6 else 12])
   l=12 if not hits else next(j for j in [6,4,3,2,1] if j<=end-t and (j!=3 or t%3==0))
   e(nt,'duration',l)
   if not pitched and t in hits:e(nt,'instrument',id='P7-I'+str(n))
   e(nt,'voice',1)
   if hits:
    e(nt,'type',{6:'quarter',4:'quarter',3:'eighth',2:'eighth',1:'16th'}[l])
    if l in (6,3):e(nt,'dot')
    if t in hits and v>=89:e(e(e(nt,'notations'),'articulations'),'accent')
   if not pitched and t in hits:
    for bar,at,num,vel in ev:
     if bar!=b or at!=t or num==n:continue
     other=e(m,'note');e(other,'chord')
     pp=e(other,'unpitched');e(pp,'display-step',drum[num][1]);e(pp,'display-octave',drum[num][2])
     e(other,'duration',l);e(other,'instrument',id='P7-I'+str(num));e(other,'voice',1)
     e(other,'type',{6:'quarter',4:'quarter',3:'eighth',2:'eighth',1:'16th'}[l])
     if l in (6,3):e(other,'dot')
   t+=l
  if b==55:e(e(m,'barline',location='right'),'bar-style','light-heavy')
ET.indent(tree)
tree.write('Piano-and-Drums.musicxml',encoding='utf-8',xml_declaration=True)
mid=mido.MidiFile('../Refrain-Piano.mid')
for k,part in enumerate(events):
 tr=mid.add_track(['Bass drum','Tenor drums','Timpani'][k])
 ch=9 if k<2 else 6
 if k==2:tr.append(mido.Message('program_change',channel=ch,program=47))
 ts=[]
 for bar,u,n,v in part:
  tick=(bar*12+u)*mid.ticks_per_beat//4
  ts.extend([(tick,n,v),(tick+(90 if k<2 else 640),n,0)])
 now=0
 for tick,n,v in sorted(ts):
  tr.append(mido.Message('note_on' if v else 'note_off',channel=ch,note=n,velocity=v,time=tick-now))
  now=tick
mid.save('Piano-and-Drums.mid')
