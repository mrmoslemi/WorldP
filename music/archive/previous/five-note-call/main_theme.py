"""The Whispering Flames. Main titles in D minor, 4/4."""
import numpy as np, mido as m, subprocess, warnings
from scipy.io.wavfile import read,WavFileWarning
from scipy.signal import butter,sosfilt,oaconvolve
from functools import lru_cache
from orchestra_samples import cache,gather
warnings.simplefilter('ignore',WavFileWarning)
R=48000
rng=np.random.default_rng(411)
# MIDI channel, program, sample family, seat from audience left
parts={
 'First violins':(0,48,'vn',.19),'Second violins':(1,48,'vn',.36),
 'Violas':(2,41,'va',.57),'Cellos':(3,42,'vc',.76),'Double basses':(4,43,'db',.63),
 'Flute':(5,73,'fl',.38),'Oboe':(6,68,'ob',.53),'Clarinet':(7,71,'cl',.61),
 'Horns':(8,60,'hn',.32),'Trombones':(10,57,'tb',.67),'Trumpets':(11,56,'tr',.48),
 'Harp':(12,46,'hp',.23),'Glockenspiel':(13,9,'gl',.69),'Timpani':(14,47,'ti',.52),
 'Bass drum':(9,0,'bd',.5),'Suspended cymbal':(9,0,'cy',.58),'Horn harmony':(15,60,'hn',.46)}
V,W,Y,C,D,F,O,L,H,T,U,P,G,K,B,X,J=parts
N='Grand piano'
parts[N]=(15,0,'pn',.49)
parts[J]=(8,60,'hn',.32)
import re
Z='Wordless choir'
parts[Z]=(0,52,'ah',.52)
Low,High,Side,Wood,Roll='Low tenor','High tenor','Field snare','Log drum','Cymbal roll'
for key,family,seat in [(Low,'lo',.31),(High,'hi',.71),(Side,'sn',.55),(Wood,'wd',.63),(Roll,'sw',.4)]:
 parts[key]=(9,0,family,seat)
notes={k:[] for k in parts}
rates=[
 96,96,98,98,100,101,102,100,
 104,104,104,105,106,106,106,101,
 96,96,97,98,100,101,104,104,
 108,108,109,110,110,110,108,96,
 84,85,86,86,90,94,98,99,
 104,104,106,106,108,108,107,103,
 102,102,99,96,86,80,74,60]
grid=np.r_[0,np.cumsum(np.repeat(30/np.array(rates),8))]
def sec(u):return np.interp(u,np.arange(len(grid)),grid)
# The first four attacks span one bar. The fifth note is the downbeat of the answer.
CALL='d--fe-a,-'
theme=[CALL,'d----cb,-',CALL,'d--ce-g-',
       'f--ab-ag','b,--d-gf-','e--dc#-a,-','d-------']
second=['a--gc+-a-','b---agf-','g--ac+-g-','a------.',
        'b--ad+-c+-','a--gf-ed','e--dc#-a,-','d----...']
reply=['f---e-d-','b,--a,g,--.','a,----f,-.','g,--c---e',
       'd---c-b,-','g,---a,b,a,g,','a,---g,e,--','f,----...']
# D minor, flat VI, tonic, flat VII. The dominant arrives just before the answer.
changes=['dbdcbgad','dbdcbgad','fbcdbiad','dgbadgsa','dbdcbgsa','dbdcbgad','dbdcbsad']
ch={'d':(38,45,50,53,57,62),'c':(36,43,48,52,55,60),'b':(34,41,46,50,53,58),
    'a':(33,40,45,49,52,57),'g':(31,38,43,46,50,55),'f':(41,48,53,57,60,65),
    'i':(33,41,45,48,53,57),'s':(33,40,45,50,52,57)}
def put(k,u,n,d,v,art=None):
 assert 0<=u and u+d<=len(grid)-1 and 20<n<100,(k,u,n,d)
 notes[k].append((u,n,d,v,art or parts[k][2]))
def line(k,row,g,trans=0,art=None):
 seq=re.findall(r'[a-g]#?[+,]?|[-.]',row)
 assert len(seq)==8,(row,seq)
 for u,x in enumerate(seq):
  if x in '-.':continue
  p=dict(c=60,d=62,e=64,f=65,g=67,a=69,b=70)[x[0]]+('#' in x)+12*(('+' in x)-(',' in x))
  length=1
  while u+length<8 and seq[u+length]=='-':length+=1
  gain=g*(.81 if length==1 else 1)
  if u==0:gain*=1.06
  put(k,t+u,p+trans,length-.065,gain,art)
def piano(v):
 base=bass-12 if bass>=33 else bass
 put(N,t,base,5.25,v)
 put(N,t+.036,base+12,3.8,v*.68)
 put(N,t+2,lo,2.4,v*.44)
 put(N,t+3,third,2.65,v*.53)
 put(N,t+3.06,fifth,2.55,v*.42)
 put(N,t+6,root,1.9,v*.44)
def voices(v):
 for p in (third+12,fifth+12):put(Z,t,p,7.88,v)
def bassline(v):put(D,t,bass,7.85,v)
def harp(v):
 for u,p in enumerate([lo,root,fifth,top,third+12,top,fifth,root]):
  put(P,t+u,p,1.45,v*(1 if u in (0,4) else .71))
def strings(v,upper=False):
 # Three rising gestures with space after each accent.
 for u,n,g in [(0,root,1),(1,lo,.47),(2.5,third,.44),(3,fifth,.84),(4,root,.5),(5,lo,.45),(6,root,.92),(7,third,.51)]:
  put(C,t+u,n,.43 if u==2.5 else .76,v*g,'cs')
 if upper:
  for u,n in enumerate([root,fifth,third,root,top,third,fifth,third]):
   put(W,t+u,n+12,.72,v*(.8 if u in (0,3,6) else .43),'vs')
def hit(k,u,v):
 pitch={B:36,Low:41,High:47,Side:38,Wood:76,Roll:55,X:49}[k]
 put(k,t+u,pitch,2 if k in (X,Roll) else .82 if k==B else .41,v)
def flourish(v):
 for u in range(6):
  hit(High if u<2 else Low,6+u*.318,v*(.28+u*.115))
def march(v,density):
 # Downbeats outline 3+3+2. The two tenor drums answer one another across the stereo field.
 hit(B,0,v*.83)
 hit(Low,.045,v*.53)
 hit(High,3,v*.69)
 hit(Low,6,v*.63)
 if r%2==0:hit(B,6,v*.46)
 if density>=1:
  for u in (1.5,4.5,7):hit(Wood,u,.26*v)
  hit(Low,2.5,.23*v)
  hit(High,5.5,.28*v)
 if density>=2:
  hit(Side,3.04,v*.32)
  hit(Side,6.04,v*.25)
  hit(Side,2.84,v*.12)
  hit(High,1,v*.28)
  if r%2:
   hit(Side,7.5,v*.2)
   hit(Side,7.75,v*.09)
  put(K,t,38 if r in [0,2,4,7] else 45,1.66,v*.53)
 if density==3:
  hit(B,3,v*.51)
  for u in [2,3.5,5,6.5]:hit(High,u,v*.31)
  if r in [1,3,5]:put(K,t+5,45,.8,.38)
def swell(v):
 # Align the peak of the recorded suspended cymbal roll with the next downbeat.
 hit(Roll,8-1.19*rates[i]/30,v)
for i in range(len(rates)):
 t=i*8
 j,r=divmod(i,8)
 q=ch[changes[j][r]]
 bass,lo,root,third,fifth,top=q
 a=[1,.94,1.04,.92,1.04,.98,1.02,.92][r]
 if j==0:
  line(V,theme[r],.9*a,12,'sv')
  if r==0:
   hit(B,6,.88);hit(Low,6.05,.46);hit(High,7.5,.31)
   continue
  piano(.72 if r==1 else .58)
  if r==1:
   hit(B,0,.79);hit(Low,3,.44);hit(High,6,.37);hit(High,7,.21)
   continue
  march(.78 if r<4 else .89,0 if r<4 else 1)
  if r<4:
   # The cellos echo the five notes before taking up the rhythm.
   line(C,theme[r],.64,-12)
  else:
   bassline(.42);strings(.49)
   put(Y,t,third,7.86,.25)
   line(H,reply[r],.47,-12)
  if r==7:
   flourish(.62);swell(.22)
 elif j in (1,5):
  high=j==5
  scale=a*(1 if high else .88)
  line(H,theme[r],scale*.91,-12)
  line(V,theme[r],scale*1.03,12)
  line(Y,reply[r],scale*.37,-12 if r!=1 else 0)
  bassline(.53*scale)
  strings(.49*scale,high)
  if not high:
   # Leave the third open when the violin falls from F to E.
   put(W,t,fifth+12 if r in (0,2) else third+12,7.8,.26)
   if r%2:line(O,['....f-dc','....edc.','....d-b,-','....f-e-'][r//2],.32,12)
  put(T,t,root,2.66,scale*.51)
  march(scale,3 if high else 2)
  if r in (0,4):
   hit(X,0,.27 if high else .22)
   put(N,t,bass,2.6,.49)
   put(N,t+.05,fifth,2.36,.34)
  if high:
   if r in (0,2):
    put(Z,t,62,7.82,.21)
    put(Z,t,69,7.82,.22)
    put(J,t,53,3.8,.26)
    put(J,t+4,50,3.78,.24)
   else:
    voices(.24*a)
    put(J,t,third,7.73,.26)
   line(U,theme[r],.42*a)
   if r not in (0,2):harp(.19)
   if r%2:line(F,['....f-dc','....gedc','....gab-','....a-g-'][r//2],.27,12)
  if r==3 or (r==7 and high):flourish(.56)
 elif j==2:
  # Contrasting long notes above a lighter, half-time version of the pulse.
  line(O if r<4 else V,second[r],.62*a,0 if r<4 else 12)
  line(C,['a,---c-f-','d---f-d-','e--dc---','f---ed--',
          'd--f---d','c---a,--c','a,--g,e,--.','d-------'][r],.53,-12)
  harp(.29)
  put(Y,t,third+12,7.8,.27)
  if r%2==0:put(G,t,top+24,2.6,.088)
  if r>=2:
   bassline(.33)
   hit(B,0,.54);hit(Low,4,.34);hit(High,6,.24)
  if r>=4:voices(.21)
  if r==7:swell(.23)
 elif j==3:
  # A drum-led section. Fragments of the call come from opposite sides.
  march(.89 if r<4 else .99,2 if r<4 else 3)
  strings(.49,True)
  bassline(.46)
  put(T,t,root,2.8,.45)
  if r in (0,4):
   line(H,CALL,.82,-12)
   hit(X,0,.21)
  elif r in (1,5):
   line(H,'d-------',.68,-12)
   line(V,'...d-fg-',.52,12)
  else:
   line(V,['b--ag-f-','e--dc#---','a--gf-e-','c#---....'][[2,3,6,7].index(r)],.62,12)
  if r%2==0:put(J,t+4,third,3.83,.34)
  if r in (1,3,5):flourish(.54)
 elif j==4:
  # Leave a gap for the cello and a bare piano before the last answer.
  if r<4:
   line(C,theme[r],.74,-12)
   if r>0:
    put(N,t,bass,5,.43)
    put(N,t+.07,fifth,3.75,.28)
   if r%2:line(V,['....f-ed','....g-fe'][r//2],.38,12,'sv')
  elif r<7:
   line(N,theme[r],.68)
   line(V,theme[r],.48,12,'sv')
   voices(.21)
   bassline(.34)
   hit(B,0,.49);hit(Low,6,.32)
  else:
   put(H,t,49,4.35,.49)
   put(N,t,33,3,.42)
   for u in range(12):put(K,t+3+u*.39,45,.34,.11+u*.035)
   flourish(.69);swell(.26)
 else:
  if r<4:
   line(V,theme[r],.75*a,12)
   line(H,theme[r],.76*a,-12)
   bassline(.49);voices(.27)
   put(C,t,root,7.86,.45)
   harp(.23);march(.81,1)
  elif r<6:
   line(V,['d--fe-a,-','d---...a,'][r-4],.62,12,'sv')
   put(C,t,root,6.9,.45)
   piano(.53)
   hit(B,0,.55)
  elif r==6:
   line(H,'e--dc#---',.67,-12)
   for u in range(7):put(K,t+3+u*.4,45,.3,.1+u*.055)
   hit(High,5.5,.36);hit(Low,6,.55)
  else:
   hit(B,0,.96);hit(X,0,.3);hit(Low,.04,.48)
   for k,n,v in [(D,38,.51),(C,50,.56),(H,57,.49),(T,50,.47),(Y,53,.38),(V,74,.56),(W,65,.4),(N,26,.64),(N,38,.42),(N,62,.45),(N,69,.31)]:
    put(k,t,n,4.5,v)
   put(P,t+1,76,1.6,.14)
def midi(stem):
 file=m.MidiFile()
 tr=file.add_track('Conductor')
 tr.append(m.MetaMessage('time_signature',numerator=4,denominator=4))
 tr.append(m.MetaMessage('key_signature',key='Dm'))
 sections=['The call','The banners','Across the water','The drums','The fallen','Eleven realms','Afterlight']
 for i,bpm in enumerate(rates):
  tr.append(m.MetaMessage('set_tempo',tempo=round(60e6/bpm),time=1920 if i else 0))
  if not i%8:tr.append(m.MetaMessage('marker',text=sections[i//8]))
 tr.append(m.MetaMessage('end_of_track',time=1920))
 for k,events in notes.items():
  ch,pg,_,pan=parts[k]

  if not events:continue
  if k==V:pg=40
  tr=file.add_track(k)
  if k==Z:tr.append(m.MetaMessage('midi_port',port=1))
  if ch!=9:
   tr.append(m.Message('program_change',channel=ch,program=pg))
   tr.append(m.Message('control_change',channel=ch,control=10,value=round(pan*127)))
  last=0
  violin_programs={round(u*240):40 if art=="sv" else 48 for u,n,d,g,art in events} if k==V else {}
  for tick,v,n in sorted(e for u,n,d,g,_ in events for e in [(round(u*240),min(124,round(25+93*g)),n),(round((u+d)*240),0,n)]):
   if v and tick in violin_programs and violin_programs[tick]!=pg:
    pg=violin_programs[tick]
    tr.append(m.Message('program_change',channel=ch,program=pg,time=tick-last))
    last=tick
   tr.append(m.Message('note_on',channel=ch,note=n,velocity=v,time=tick-last))
   last=tick
  tr.append(m.MetaMessage('end_of_track',time=len(rates)*1920-last))
 file.save(stem+'.mid')
@lru_cache(60)
def wave(path):
 r,x=read(path)
 x=x[:r*6].astype('f')
 if x.ndim==2:x=x.mean(axis=1)
 x-=x.mean()
 start=max(0,np.argmax(abs(x)>.045*abs(x).max())-int(r*.012))
 x=x[start:]
 rms=max(np.std(x[:r]),abs(x).max()*.103)
 return r,x/rms
def bank(part,family,filename,patch):
 import base64,json
 from orchestra_samples import fetch
 bank=cache/filename
 fetch('https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/'+patch+'-mp3.js',bank)
 samples=dict(re.findall(r'"([^"]+)":\s*"data:audio/mp3;base64,([^"]+)"',bank.read_text()))
 for n in {e[1] for e in notes[part]}:
  f=cache/f'{family}-{n}-1.wav'
  if f.exists():continue
  key='C Db D Eb E F Gb G Ab A Bb B'.split()[n%12]+str(n//12-1)
  subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:','-ac','1',str(f)],input=base64.b64decode(samples[key]),check=True)
def render(stem):
 bank(N,'pn','grand.js','acoustic_grand_piano')
 bank(Z,'ah','choir.js','choir_aahs')
 gather()
 import title_drums
 drums=title_drums.samples()
 rotation={k:0 for k in drums}
 files={}
 for f in cache.glob('??-*-*.wav'):
  k,p,v=f.stem.split('-')
  files.setdefault(k,[]).append((int(p)-(12.08 if k=='hp' else 12 if k=='sv' else 0),int(v),f))
 for key,pattern,n in [('ti','Timpani*',41.46),('bd','BDrum*',36),('cy','cymbal*',49)]:
  files[key]=[(n,1,next(cache.glob(pattern+'.wav')))]
 mix=np.zeros((round(grid[-1]*R),2),'f')
 def sound(k,u,n,d,g,s):

  accent=g>.5 or (k in [W,Y] and 40<=u/8<48)
  level=3 if accent else 1
  if k==B:s='big'
  if s in drums:
   variants=drums[s]
   f=variants[rotation[s]%len(variants)]
   rotation[s]+=1
   # Tune the large drum toward D, and give the tenor pair distinct registers.
   p=n+dict(big=3,lo=7,hi=-1,sn=3,wd=2,sw=0)[s]
  else:
   p,_,f=min(files[s],key=lambda z:abs(z[0]-n)+abs(z[1]-level)*.68)
  r,x=wave(f)
  hit=s in drums or s in ('pn','gl','hp','bd','cy','ti','vs','cs')
  delay={'vc':.047,'vn':.054,'va':.035,'hn':.026,'fl':.018,'cs':.012,'vs':.012}.get(s,.009)
  start=max(0,sec(u)-delay+rng.normal(0,.003 if s=='pn' else .009))
  dur=sec(u+d)-sec(u)+delay
  rate=r/R*2**((n-p+rng.normal(0,.002 if s=='pn' else .021))/12)
  tail={'big':1.04,'sw':3.3,'hi':.34,'lo':.38,'sn':.17,'wd':.19,'pn':(.34 if d<1.6 else .68),'gl':2.8,'hp':1.32,'cy':3.7,'bd':1,'ti':.54,'cs':.12,'vs':.105}.get(s,.18 if d<2 else .32)
  if s=="sw":dur=1.27
  attack=.003 if hit else min(.43 if s=='ah' else .108,dur*.32)
  a=int(R*start)
  l=min(len(mix)-a,int((dur+tail)*R),int((len(x)-1)/rate))
  t=np.arange(l,dtype='f')/R
  idx=np.arange(l)*rate
  base=idx.astype(int)
  y=x[base]+(idx-base)*(x[base+1]-x[base])
  env=np.minimum(1,t/attack)*np.minimum(1,(l/R-t)/tail)**1.55
  if not hit:
   env*=.72+.28*np.sin(np.pi*t/(l/R))**1.4
  y*=env*g*rng.uniform(.94,1.05)*{'gl':.65,'tr':.73,'ob':.78,'fl':.82,'db':1.12,'bd':1.26,'hp':1.15,'cy':.64}.get(s,1)
  pan=np.clip(.49+(n-53)*.006,.3,.7) if s=='pn' else parts[k][3]
  if s=='sv':
   pan=.44
   # Soften upper bow noise on the exposed violin.
   y=.39*y+.61*sosfilt(butter(2,3700,fs=R,output='sos'),y)
  if s=='big' and (u%8==0 or u==6):
   # A second stroke, one octave lower, behind the initial attack.
   ix=np.arange(l)*rate*.5
   low=np.interp(ix,np.arange(min(len(x),int(ix[-1])+2)),x[:int(ix[-1])+2])
   low=sosfilt(butter(2,104,fs=R,output='sos'),low)
   y+=.58*env*g*low
  mix[a:a+l,0]+=y*np.sqrt(1-pan)
  mix[a:a+l,1]+=y*np.sqrt(pan)
 for k,events in notes.items():
  for ev in events:sound(k,*ev)
 # Shared hall with early reflections and darker late field
 dry=mix.copy()
 for c in range(2):
  t=np.arange(4*R)/R
  ir=sosfilt(butter(2,[120,5600],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))*np.exp(-2.39*t)*(t>.042)
  ir*=.43/np.linalg.norm(ir)
  for ms,v in [(17,.12),(29,.105),(38,.09),(52,.075),(69,.055)]:ir[int((ms+c*3)*R/1000)]+=v
  mix[:,c]+=oaconvolve(.6*dry[:,c]+.4*dry[:,1-c],ir.astype('f'))[:len(mix)]
 mix=sosfilt(butter(2,31,fs=R,btype='high',output='sos'),mix,axis=0).astype('f')
 mix[-R*2:]*=np.linspace(1,0,R*2)[:,None]
 print('Duration',grid[-1],flush=True)
 for i in range(0,len(rates),8):
  chunk=mix[int(grid[8*i]*R):int(grid[min(8*(i+8),len(grid)-1)]*R)]
  print(i,round(grid[i*8],2),round(float(chunk.std()),3),round(float(abs(chunk).max()),3))
 # Preserve the wide dynamic range while rounding the loudest transients.
 mix=.9*np.tanh(mix*.135)
 credit="Piano and choir: FluidR3 GM by Frank Wen, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ arranged and mixed. Versilian Studios Chamber Orchestra 2 Community Edition, CC0. github.com/sgossner/VSCO-2-CE"
 tags=['-metadata','title=The Whispering Flames — Main Theme','-metadata','album=The Whispering Flames','-metadata','comment='+credit]
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*tags,'-c:a','pcm_s24le',stem+'.wav',*tags,'-b:a','320k',stem+'.mp3'],input=mix.astype('<f4').tobytes(),check=True)
if __name__=='__main__':
 midi('Overture')
 render('Overture')
