from session import *
from cello import mel
def printmix(m,lead,bed,name,title,metre,key):
 m.rec(name,metre,key)
 print(name,[(k,round(float(rms(v)),2)) for k,v in m.buses.items()],flush=True)
 finish(lead+bed,name,title+' • instrumental reconstruction')
 finish(bed,name+'-Bed',title+' • reconstructed accompaniment')
def throne():
 m=Mix(26.63,170,.2);b=m.t;bar=b*3
 # Readings from the MP3. The four short gestures occupy 3 + 1 + 1 + 1 eighths.
 for i in range(24):
  t=bar*i
  low=36 if i<12 else [31,34,29][(i-12)//4]
  root=low+12
  third=4 if i in (0,1,4,5) or low==34 else 3
  line=[root+7,root,root+third,root+5]
  if i%2==0:
   m.inst('Pedal','db',t,low,bar*1.93,.74 if i%4==0 else .44,0,740)
   m.inst('Pedal','vc',t,root,bar*1.87,.265,.26,1550)
  for j,(u,n,d) in enumerate(zip([0,1.5,2,2.5],line,[1.32,.42,.42,.42])):
   m.inst('Bows','cs',t+u*b,n,d*b,[.53,.39,.33,.32][j],.22,2850)
   m.inst('Bows','as',t+u*b+.012,n+12,d*b,[.38,.29,.26,.26][j]*min(1,.52+i*.13),-.45,3550)
  if i%2==0:
   m.inst('Skins','deep',t,36,1.23,.86 if i%4==0 else .65,.06,1100)
   m.low('Skins',t,24 if low==36 else low,.83,1.34 if i%4==0 else .92)
  if i>=6:
   for j in [0,2]:
    m.inst('Skins','skin',t+b*j,43,.23,.47 if not j else .29,-.25,1450)
   if i%4==3:
    for j in (1,1.5,2.5):m.inst('Skins','high',t+b*j,47,.165,.31,.32,2200)
  if i in (6,7,10,14,18,22,23):
   m.inst('Skins','deep',t+b,36,.57,.45,.12,1280)
 cello=read(wd/'cello.wav')
 cello=normalize(cello,6);m.audio('Solo',bar*8,fx(cello,4700),.63,-.055)
 start=bar*8
 for n,l in mel:
  m.note('Solo cello',42,start,n,l*b/2,.83);start+=l*b/2
 bed=room(m.bus('Bows')+m.bus('Pedal')+m.bus('Skins'),.30,1.7)
 # Push energy back into the low pedal and drum decay without raising the cello.
 bed+=.72*signal.sosfiltfilt(signal.butter(2,89,fs=R,output='sos'),bed,axis=0).astype('f')
 printmix(m,m.bus('Solo'),bed,'Thrones','Game of Thrones',(3,4),'Cm')
def last():
 m=Mix(28.83,103,.20);b=m.t
 # Two notes to each long/short beat. B3 rings between the changing fretted notes.
 top=[67,64,69,66,71,0,0,67, 67,64,69,66,67,0,0,67, 70,69,67,64,0,0,64,64, 64,0,64,0,64,0,62,64,
      71,74,0,74,0,73,76,73, 71,72,0,76,72,0,71,0]
 for i,n in enumerate(top):
  t=i*b
  if n:
   amount=1 if i%8<4 else .61
   if i>30:amount=.74
   if i==4:m.pluck('Courses',t-.046,70,.069,.29,-.14,True)
   m.pluck('Courses',t,n,b*(.79 if i%8<=3 else 1.64),.65*amount,-.08,True,(i%4 in [0,2] and i<24),7600,True)
  if i<32:
   m.pluck('Open B',t+b*2/3,59,.71,.46 if i%8<5 else .28,.095,True,False,5600)
   if not n and i!=6:m.pluck('Open B',t,64,.55,.22,-.13,True)
  elif i%2==0:
   m.pluck('Open B',t+.034,59 if i<36 or i>43 else 57,1.3,.28,.09,True)
  if i%4==0:
   root=40 if i<36 or i>=44 else 45
   m.pluck('Underneath',t+.035,root,2.25,.134 if i<24 else .305,.26,False,False,1100)
   m.inst('Underneath','vc',t,root+12,2.32,.105 if i<24 else .28,-.35,1110)
   if i>=24:
    m.low('Underneath',t,35 if i==24 else root,2.07,.79 if i==24 else .67)
    m.inst('Underneath','pn5',t,root+7,2.47,.36,.19,1500)
    m.inst('Underneath','va',t,64 if i!=32 else 62,2.35,.20,.45,1650)
    m.inst('Underneath','vc',t,root+7,2.27,.32,.2,1160)
   elif i in [8,12,16,20]:m.low('Underneath',t,40,1.76,.18)
  if i>=24 and i%2==0:
   m.inst('Pulse','deep',t,36,.72,.24 if i%4==0 else .115,-.09,1570)
   m.inst('Pulse','skin',t+.018,41,.25,.18,.23,2600)
   if i%4==2:m.inst('Pulse','high',t+b*1.66,47,.13,.14,-.27,2500)
  if i in [22,30]:m.inst('Pulse','rise',t,55,.99,.17,.22,3500)
 lead=room(fx(m.bus('Courses'),143,'highpass'),.28,1.4,22)
 bed=room(m.bus('Open B'),.24,1.3)+room(m.bus('Underneath')+m.bus('Pulse'),.28,1.7)
 push=slew(bed,[(0,1.08),(3,.89),(11,.86),(13.8,.86),(14.3,1.12),(18.3,1.23),(18.85,1.68),(28,1.43)])
 bed=spread(bed,1.22)*push
 lead=spread(lead,1.2)*push
 lead+=.54*fx(lead,1850,'highpass')
 printmix(m,lead,bed,'Last-of-Us','The Last of Us',(4,4),'Em')
def dark():
 m=Mix(28.70,87,.20);b=m.t
 for i in range(40):
  t=b*i
  m.knock('Piano case',t,.83 if i%4==0 else .70)
  if i%4 in (0,2):m.knock('Piano case',t+b*.75,.132,.52)
  if i%8 in (0,3,6):m.knock('Piano case',t+b*.3,.071,-.63)
  if i%4==0:
   n=[80,80,80,78,76,73,80,78,76,76][i//4]
   m.pluck('Harmonics',t+.02,n,2.1,.124,-.45,True,False,4300)
   m.pluck('Harmonics',t+b*2.75,n-12,1.12,.12,.43,True,False,4900)
   if i<8:continue
   j=(i-8)//4
   chord=[[37,49,56,61,63,68],[35,47,51,54,58,63],[33,45,52,56,61,64],[40,52,54,57,61,64],
          [37,49,52,56,61,64],[35,47,51,54,58,63],[33,45,52,56,61,64],[33,45,52,56,61,64]][j]
   for k,h in enumerate(chord):
    m.inst('Felt','pn5',t+.009*k,h,3.04,[.82,.47,.54,.33,.26,.29][k],(k-2)*.12,1250+k*160)
   m.low('Bass',t,chord[0],2.42,1.13 if j!=3 else .4)
   m.inst('Tape','vc',t,chord[2],2.74,.22,-.43,760)
   m.inst('Tape','va',t+.045,chord[-2],2.78,.157,.41,1050)
   m.inst('Tape','trm',t+.067,68 if j not in (1,5) else 66,2.74,.084,-.18,1900)
 # An instrumental stand-in for the suspended pitch and its answering line.
 for t,n,d,g in [(0,68,6.35,.22),(8,68,1.6,.24),(10,66,.85,.18),(11,68,1.2,.26),(12.3,67,.63,.14),(13,66,2.3,.19),(16,64,1,.21),(17,68,2.55,.18),(20,69,.85,.21),(21,68,2.6,.22),(24,68,2.85,.29),(28,66,2,.24),(30,63,1.5,.18),(32,64,1.89,.23),(34,68,5.75,.31)]:
  m.inst('Wordless','cf',t*b,n,d*b,g,.12,2140)
  m.inst('Wordless','va',t*b+.045,n,d*b,g*.55,-.33,1800)
 lead=room(m.bus('Wordless'),.39,2.35,29)
 bed=room(m.bus('Piano case'),.21,1.18)+room(m.bus('Harmonics'),.50,2.5)+room(m.bus('Felt')+m.bus('Tape'),.32,1.91)+m.bus('Bass')
 # Slight scrape and muted string noise on the upper offbeats.
 for i in [0,2,4,7,8,9,10,11,12,13,16,19,21,24,26,27,28,30,31,32,36]:
  t=i*b
  a=grab(nylon/('5-69-2.ogg' if i%2 else '4-62-2.ogg'))
  z=fx(playrate(a,m.rng.uniform(.66,1.25),.172),2750,'highpass')
  m.audio('Fret',t+b*.75,taper(normalize(z),.002,.13),.057 if i%4==0 else .024,m.rng.uniform(-.55,.55))
 bed+=room(m.bus('Fret'),.45,1.31)
 bed+=.245*signal.sosfiltfilt(signal.butter(2,142,fs=R,output='sos'),bed,axis=0).astype('f')
 printmix(m,lead,bed,'Goodbye','Dark • Goodbye',(4,4),'C#m')
if __name__=='__main__':
 for name in sys.argv[1:] or ['throne','last','dark']:globals()[name]()
