from score import *
out=mido.MidiFile(ticks_per_beat=960)
meta=out.add_track('The Fire Remembers')
meta.append(mido.MetaMessage('time_signature',numerator=6,denominator=8,clocks_per_click=36))
meta.append(mido.MetaMessage('key_signature',key='Dm'))
for i,bpm in enumerate(tempi):
 meta.append(mido.MetaMessage('set_tempo',tempo=round(40000000/bpm),time=0 if not i else 2880))
 if i in (0,8,16,24,32,40,48,52):
  meta.append(mido.MetaMessage('marker',text={0:'First call',8:'Pulse',16:'Horns',24:'Piano',32:'Return',40:'Choir',48:'High strings',52:'Last ember'}[i]))
for keys,name,channel,program in [
 ('vn','Violin I',0,48),('vn2','Violin II',1,48),('va','Violas',2,41),('vc','Low strings',3,42),('db','Basses',4,43),
 ('cs','Celli / short',5,42),('as','Violas / short',6,41),('vs','Violins / short',7,48),('hn hf','Horns',8,60),('tb','Trombones',10,57),
 ('cm cf','Voices',11,52),('trm','Tremolo',12,44),('hp','Harp',13,46),('bell','Chimes',14,14),('pn5 pn9','Grand',15,0),('deep skin high rise metal','Drums and cymbals',9,0)]:
 tr=out.add_track(name)
 if channel!=9:tr.append(mido.Message('program_change',channel=channel,program=program))
 bynote={}
 for s,t,n,L,g in events:
  if s not in keys.split():continue
  if s=='rise':n=51
  if s=='skin':n=41
  if s=='high':n=47
  start=round(t*480);stop=round((t+L)*480)-9
  bynote.setdefault(n,{}).setdefault(start,(stop,min(119,round(95*g**.72))))
 ev=[]
 for n,notes in bynote.items():
  starts=sorted(notes)
  for t,nextstart in zip(starts,starts[1:]+[10**8]):
   stop,v=notes[t]
   ev.extend([(t,n,v),(min(stop,nextstart-1),n,0)])
 prev=0
 for t,n,v in sorted(ev):
  tr.append(mido.Message('note_on' if v else 'note_off',note=n,channel=channel,velocity=v,time=t-prev));prev=t
out.save('The-Fire-Remembers.mid')
print(mido.MidiFile('The-Fire-Remembers.mid').length)
