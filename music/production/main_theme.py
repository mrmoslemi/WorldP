"""The Whispering Flames. Main titles in D minor, 4/4."""
import numpy as np, mido as m, subprocess, warnings
from scipy.io.wavfile import read,WavFileWarning
from scipy.signal import butter,sosfilt,oaconvolve
from functools import lru_cache
from orchestra_samples import cache,gather
from paths import ALBUM, MASTERS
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
 114,114,118,120,122,124,124,124,
 126,126,126,126,128,128,128,126,
 122,122,122,124,124,126,128,128,
 130,130,132,132,134,134,132,124,
 112,112,114,116,118,122,124,126,
 128,128,130,130,132,132,130,126,
 126,126,124,122,116,106,94,66]
grid=np.r_[0,np.cumsum(np.repeat(30/np.array(rates),8))]
def sec(u):return np.interp(u,np.arange(len(grid)),grid)
# The bell and violin share a pickup, a held crest, and a falling answer.
call=['a,cd--a,f-','b,---a,g,f,-','a,cd--a,c-','e--dc-g,-',
      'd-fb--ag','b,--d-gf-','e---c#-e-','d-----..']
flight=['f--ga-c+-','d+--c+ba--','g--ac+-g-','a----gf-',
        'b-d+f+--d+c+','e+--d+c+-a-','g---ec#--','d-------']
undertone=['a,---c-f-','d---f-d-','e--dc---','f---ed--',
           'd--fg--b','g-----e-','e---c#---','d-------']
changes=['dbdcbgad','dbdcbgad','fbcdbcad','dbdcbgad','dbdcbgad','dbdcbgad','dbdcbgad']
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
  put(k,t+u,p+trans,length-.04,g*(.77 if length==1 else 1),art)
def hold(k,n,v,d=7.95,offset=0):
 put(k,t+offset,n,d,v)
# The bell doubles the high points of the bowed figure. Lower strings
# take its rhythm between melody statements.
def spiral(g,half=False):
 # Three notes per beat, changing direction at each crest.
 arc=[root,third,fifth,top,third+12,top,fifth,third,root,lo,root,third]
 if r%2:arc=[fifth,third,root,lo,root,third,fifth,top,third+12,top,fifth,third]
 for z,n in enumerate(arc):
  if half and z%3==1:continue
  weight=[1,.5,.68,.94,.65,.53,1,.57,.53,.85,.58,.7][z]
  put(W,t+z*2/3,n+12,.51,g*weight,'vs')
  if z%3==0 or (not half and z%3==2):
   put(P,t+z*2/3,n+12,.99,g*(.55 if z%3==0 else .33))
def counter(g):
 for u,n in enumerate([root,lo,third,fifth,root,third,lo,fifth]):
  put(Y,t+u,n,.76,g*(.95 if u%2==0 else .5),'cs')
def bells(g):
 for u,n,w in [(0,81,1),(1,84,.58),(2,86,.88),(5,81,.66)]:
  put(G,t+u,n,1.35,g*w)
def drum(k,u,v):
 put(k,t+u,{B:36,Low:41,High:47,Side:38,X:49}[k],2.2 if k==X else .76,v)
def drive(g,dense=False):
 drum(B,0,g*.86);drum(Low,.045,g*.47)
 drum(High,8/3,g*.43);drum(Low,4,g*.64)
 drum(High,6,g*.4)
 if r%2:drum(Low,22/3,g*.37)
 if dense:
  drum(B,4,g*.58)
  drum(Side,3.87,g*.14);drum(Side,4.03,g*.33)
  drum(High,4/3,g*.28);drum(High,16/3,g*.32)
  hold(K,38 if r%2==0 else 45,g*.44,1.85)
  if r in [3,7]:
   for z in range(5):drum(Side,6.33+z/3,g*(.12+z*.051))
def sweep(g):
 hold(Roll,55,g,2,8-1.19*rates[i]/30)
def stone(g):
 hold(D,bass,.57*g)
 hold(C,root,.39*g,3.66)
 hold(C,lo,.35*g,3.83,4)
def choir(g):
 hold(Z,root+12,g,7.77)
 hold(Z,fifth,g*.85,7.46,.39)
def piano(g):
 for u,n,v in [(0,bass,1),(.1,lo,.7),(2,third,.61),(4,fifth,.68),(6,top,.4)]:
  hold(N,n,g*v,1.92 if u>=2 else 3.65,u)
for i in range(len(rates)):
 t=i*8
 j,r=divmod(i,8)
 bass,lo,root,third,fifth,top=ch[changes[j][r]]
 a=[1,.93,1,.86,1.02,1.03,1.02,.91][r]
 if j==0:
  # First the violin, then the ringing answer. Piano joins on bar two.
  line(V,call[r],(.39 if r<2 else .58)*a,0,'pv')
  spiral([.17,.23,.32,.35,.4,.42,.45,.43][r])
  if r in [0,2]:bells(.083 if r==0 else .112)
  if r:piano(.32 if r<4 else .41)
  if r==1:
   drum(B,4,.29)
   for u,n in [(3,77),(4,74),(6,70)]:hold(P,n,.16,1.66,u)
  if r>=2:
   hold(D,bass,.32)
   drive(.45 if r<4 else .7)
   if r<4:line(C,call[r],.48,-12)
   else:
    counter(.34)
    line(H,undertone[r],.39,-12)
  if r==7:sweep(.15)
 elif j in (1,5):
  high=j==5
  g=(1 if high else .84)*a
  line(V,call[r],g*.82,12)
  line(H,call[r],g*.83,-12)
  spiral(g*.48)
  counter(g*.38)
  stone(g)
  drive(g,high or r>=4)
  if r in (0,2):bells(.146*g)
  if r in (0,4):drum(X,0,.24*g)
  if high:
   choir(.26*g)
   line(U,call[r],g*.39)
   hold(T,root,.43*g,3.72)
   if r%2:line(F,['....f-dc','....gedc','....d-cb,','....a-gf'][r//2],.235,12)
  elif r%2:line(O,['....f-dc','....gedc','....d-cb,','....a-gf'][r//2],.23)
 elif j==2:
  # Ascending answer over a descending cello phrase.
  line(V,flight[r],.67*a,0)
  line(C,undertone[r],.51,-12)
  line(F,flight[r],.25,12)
  spiral(.36)
  hold(D,bass,.35)
  if r%2==0:drum(B,0,.51)
  for z,p in enumerate([root,third,top,third+12,top,fifth,third,lo]):
   hold(N,p,.22,.93,z)
  if r>=4:
   choir(.19);line(H,flight[r],.43,-12)
  if r==7:sweep(.21)
 elif j==3:
  # A lower answer to the signature. Leave the violins out for two bars.
  line(H,call[r],.7,-12)
  drive(.91,True)
  stone(.88)
  counter(.49)
  hold(T,root,.34,2.7)
  if r>=2:spiral(.51)
  if r in (2,4):bells(.14)
  if r>=4:line(V,call[r],.67,12)
 elif j==4:
  # Keep the inner movement going under the quiet cello.
  if r<4:
   line(C,call[r],.63,-12)
   for z,n in enumerate([root,third,fifth,top,third+12,top,fifth,third,root,lo,root,third]):
    hold(P,n+12,.16,.9,z*2/3)
   if r%2:line(V,'....f-dc',.29,0,'pv')
  else:
   line(V,call[r],.5,0,'pv')
   hold(D,bass,.3)
   choir(.19)
   spiral(.28+.035*(r-4))
   if r<7:drive(.47)
   else:
    for z in range(9):hold(K,45,.11+.032*z,.32,4+z*.4)
    sweep(.23)
 else:
  if r<4:
   line(V,call[r],.61,12)
   line(H,call[r],.63,-12)
   stone(.77);drive(.72);spiral(.44)
   if r%2==0:bells(.126)
  elif r<6:
   line(V,call[r],.46,0,'pv')
   piano(.34);spiral(.29,True)
   hold(C,root,.32)
  elif r==6:
   line(H,'e---c#-..',.43,-12)
   for z,n in enumerate([45,52,57,61,64,69,64,61,57]):
    hold(P,n,.28,.91,z*2/3)
  else:
   drum(B,0,.76);drum(X,.05,.17)
   for k,n,v in [(D,38,.44),(C,50,.44),(H,57,.41),(V,74,.35),(Y,53,.28),(N,38,.41)]:
    hold(k,n,v,3.8)
   bells(.13)
def midi(stem):
 file=m.MidiFile()
 tr=file.add_track('Conductor')
 tr.append(m.MetaMessage('time_signature',numerator=4,denominator=4))
 tr.append(m.MetaMessage('key_signature',key='Dm'))
 sections=['First spark','The call','Flight','Drums','Nightfall','Eleven realms','Afterglow']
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
  violin_programs={round(u*240):40 if art in ("sv","pv") else 48 for u,n,d,g,art in events} if k==V else {}
  for tick,v,n in sorted(e for u,n,d,g,_ in events for e in [(round(u*240),min(124,round(25+93*g)),n),(round((u+d)*240),0,n)]):
   if v and tick in violin_programs and violin_programs[tick]!=pg:
    pg=violin_programs[tick]
    tr.append(m.Message('program_change',channel=ch,program=pg,time=tick-last))
    last=tick
   tr.append(m.Message('note_on',channel=ch,note=n,velocity=v,time=tick-last))
   last=tick
  tr.append(m.MetaMessage('end_of_track',time=len(rates)*1920-last))
 file.save(MASTERS/(stem+'.mid'))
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
def render(stem, wav_dir=MASTERS, mp3_dir=ALBUM):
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
  if s=='pv':
   # Center the two most exposed notes without removing natural vibrato.
   p+={60:.22,67:-.11}.get(p,0)
  r,x=wave(f)
  hit=s in drums or s in ('pn','gl','hp','bd','cy','ti','vs','cs')
  delay={'vc':.047,'vn':.054,'va':.035,'hn':.026,'fl':.018,'cs':.012,'vs':.012}.get(s,.009)
  start=max(0,sec(u)-delay+rng.normal(0,.003 if s=='pn' else .009))
  dur=sec(u+d)-sec(u)+delay
  rate=r/R*2**((n-p+rng.normal(0,.002 if s=='pn' else .021))/12)
  tail={'big':1.04,'sw':3.3,'hi':.34,'lo':.38,'sn':.17,'wd':.19,'pn':(.34 if d<1.6 else .68),'gl':2.8,'hp':1.32,'cy':3.7,'bd':1,'ti':.54,'cs':.12,'vs':.105}.get(s,.095 if d<2 else .21)
  if s=="sw":dur=1.27
  if s in ('vs','cs'):
   tail=.095
   x=x[int(.009*r):]
  if s=='pv':
   tail=.115 if d<1.6 else .22
   if u<32 and d>=4:g*=.8
  attack=.003 if hit else min(.32 if s=='ah' else .11 if d>3 else .048,dur*.28)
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
  if s in ('sv','pv'):
   pan=.44
   # Soften upper bow noise on the exposed violin.
   y=.2*y+.8*sosfilt(butter(2,2850,fs=R,output='sos'),y)
   if u==0:
    # Let the first bow emerge out of silence, including on loop.
    y*=np.sin(np.minimum(1,t/.105)*np.pi/2)**2
   if u<32 and d>2:
    y*=.82+.18*np.sin(np.pi*t/(l/R))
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
  ir=sosfilt(butter(2,[120,5600],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))*np.exp(-2.62*t)*(t>.042)
  ir*=.39/np.linalg.norm(ir)
  for ms,v in [(17,.12),(29,.105),(38,.09),(52,.075),(69,.055)]:ir[int((ms+c*3)*R/1000)]+=v
  mix[:,c]+=oaconvolve(.6*dry[:,c]+.4*dry[:,1-c],ir.astype('f'))[:len(mix)]
 mix=sosfilt(butter(2,31,fs=R,btype='high',output='sos'),mix,axis=0).astype('f')
 mix[-R*2:]*=np.linspace(1,0,R*2)[:,None]
 print('Duration',grid[-1],flush=True)
 for i in range(0,len(rates),8):
  chunk=mix[int(grid[8*i]*R):int(grid[min(8*(i+8),len(grid)-1)]*R)]
  print(i,round(grid[i*8],2),round(float(chunk.std()),3),round(float(abs(chunk).max()),3))
 # Preserve the wide dynamic range while rounding the loudest transients.
 # Ease into the full mix without obscuring the opening figure.
 end=int(grid[32]*R)
 mix[:end]*=np.interp(np.arange(end),[0,2*R,4*R,end],[.66,.72,.81,1])[:,None]
 mix=.9*np.tanh(mix*.139)
 credit="Piano and choir: FluidR3 GM by Frank Wen, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ arranged and mixed. Versilian Studios Chamber Orchestra 2 Community Edition, CC0. github.com/sgossner/VSCO-2-CE"
 tags=['-metadata','title=The Whispering Flames — Main Theme','-metadata','album=The Whispering Flames','-metadata','comment='+credit]
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*tags,'-c:a','pcm_s24le',wav_dir/(stem+'.wav'),*tags,'-b:a','320k',mp3_dir/(stem+'.mp3')],input=mix.astype('<f4').tobytes(),check=True)
if __name__=='__main__':
 midi('Overture')
 render('Overture')
