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
  68,68,70,72,74,75,72,66,
  76,77,78,79,80,80,77,71,
  82,83,84,84,86,86,82,74,
  68,69,72,73,76,78,80,76,
  80,81,82,83,84,82,78,70,
  69,68,67,65,62,60,55,50]
grid=np.r_[0,np.cumsum(np.repeat(30/np.array(rates),8))]
def sec(u):return np.interp(u,np.arange(len(grid)),grid)
# Four falling notes from Grief. The next breath reaches a sixth upward.
lament=['a----gf-', 'd-----..', 'a,--f--ec', 'g-----..',
        'g---ab--','a---g-f-','e----fc#-', 'd-------']
summit=['d---a-c+-','d+----c+ba','g---c+--g','a-----..',
        'b---d+-f+-','e+---d+c+a-','b---ag-f','f-------']
# Inner lines use contrary motion beneath the long solo notes.
answer=['d---e-f-','f----ed-', 'c-----d-', 'e---g-e-',
        'd---f-g-', 'f---e-d-', 'c#---e---','a,-------']
cantus=['f---e-d-', 'c---a,--c','e---g---','f---ed--',
        'd--fg--b','g-----e-','d---c---','a,-------']
changes=['dbicgbad','dbicgbad','bfcdgcbd','dbicgbsa','dbicgbad','dbicgsad']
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
def choir(g):
 # Open vowels in two registers. Let the third enter after the bass.
 hold(Z,62 if bass==34 else root+12,g,7.44)
 hold(Z,fifth,g*.8,6.83,.56)
def keys(g):
 for off,pitch,weight in [(0,bass,1),(.1,lo,.62),(.21,third,.61),(4,fifth,.41)]:
  hold(N,pitch,g*weight,3.8,off)
def harp(g):
 for u,p in zip([0,.66,1.33,2,4,5.33,6],[lo,third,fifth,top,third+12,top,fifth]):
  hold(P,p,g*(1 if u in [0,4] else .71),1.85,u)
def toll(g):
 hold(B,36,g,1.65)
 hold(K,38 if r in [0,4,7] else 45,.68*g,2.5,.07)
def swell(g):
 hold(Roll,55,g,2,8-1.19*rates[i]/30)
for i in range(len(rates)):
 t=i*8
 j,r=divmod(i,8)
 bass,lo,root,third,fifth,top=ch[changes[j][r]]
 a=[.88,.8,.97,.85,1.06,1.02,.92,.78][r]
 if j==0:
  # First statement. Leave the space at the end of each line for the cellos.
  line(V,lament[r],a*(.34 if r<2 else .49),0,'pv')
  if r==0:
   hold(C,50,.17,3.8,4)
   continue
  keys(.25 if r<4 else .35)
  line(C,answer[r],a*(.29 if r<3 else .4),-12)
  if r>=2:hold(Y,fifth,.21)
  if r>=4:
   hold(D,bass,.33)
   hold(H,root,.28)
   if r in [4,5]: choir(.14)
  if r==7:swell(.12)
 elif j==1:
  # The same melody goes to the horn. The string line keeps descending.
  line(H,lament[r],.68*a,-12)
  line(W,answer[r],.42*a)
  hold(D,bass,.4)
  hold(C,root,.36,4.7)
  hold(C,lo,.29,3.1,4.85)
  hold(Y,third,.28)
  harp(.17)
  if r%2==0:toll(.45)
  if r>=2:
   choir(.2*a)
   line(V,lament[r],.46*a,12)
  if r==7:swell(.21)
 elif j==2:
  # A high string arch with a different melody in the cellos below.
  line(V,summit[r],.66*a)
  if r<4:line(F,summit[r],.23*a,12)
  line(C,cantus[r],.58*a,-12)
  line(H,summit[r],.69*a,-12)
  hold(D,bass,.49)
  hold(W,top+12,.28)
  hold(Y,fifth,.26)
  harp(.21)
  choir(.235)
  if r in [0,4]:toll(.73)
  if r==4:hold(X,49,.16,3)
  if r<7:
   hold(T,root,.35,4.6)
   hold(K,45,.21,1.2,6)
  if r==7:hold(N,38,.44,5)
 elif j==3:
  # The strings fall away, leaving an answer from a single woodwind.
  if r<4:
   line(C,lament[r],.54,-12)
   if r>0:keys(.29)
   if r%2:line(O,['..d--cb,-','..g--ed-'][r//2],.28)
  else:
   line(O,lament[r] if r<6 else ['e---d---','c#-----..'][r-6],.42)
   line(Y,answer[r] if r<6 else ['d-------','e-------'][r-6],.28,-12)
   hold(D,bass,.34)
   choir(.205)
   if r==7:
    for z in range(13):hold(K,45,.063+.019*z,.33,3+z*.37)
    swell(.26)
 elif j==4:
  # Climax. The horn and strings sing the lament two octaves apart.
  line(H,lament[r],.84*a,-12)
  line(V,lament[r],.79*a,12)
  line(C,answer[r],.5*a,-12)
  line(W,['f----ed-','d---f---','c---a,---','e----d-c',
          'b,---d---','d---c-b,-','a,---c#---','f-------'][r],.36)
  hold(Y,fifth,.32)
  hold(D,bass,.56)
  hold(T,root,.46,5.8)
  hold(J,lo,.32)
  choir(.32*a)
  harp(.2)
  if r in [0,2,4,6]:toll(.76)
  if r in [0,4]:hold(X,49,.21,3)
  if r<7:
   hold(K,38 if r%2==0 else 45,.29,1.35,4.2)
   hold(K,45,.23,1.22,6.45)
  if r in [1,3,5]:line(F,['....f-ed','....g-ed','....d-cb,'][r//2],.23,12)
 else:
  if r<4:
   line(C,lament[r],.51,-12)
   line(V,lament[r],.41,0,'pv')
   hold(D,bass,.29);keys(.26)
   if r<2:choir(.16)
  elif r<7:
   line(V,['g---ab--','a---g-e-','e---c#-..'][r-4],.33,0,'pv')
   hold(C,root,.26,6.97)
   if r<6:keys(.23)
  else:
   for k,n,v in [(D,38,.19),(C,50,.24),(Y,53,.15),(N,38,.25),(N,57,.2)]:
    hold(k,n,v,4.56)
   put(V,t,62,4.55,.29,'pv')
   hold(P,76,.076,1.77,1.54)
def midi(stem):
 file=m.MidiFile()
 tr=file.add_track('Conductor')
 tr.append(m.MetaMessage('time_signature',numerator=4,denominator=4))
 tr.append(m.MetaMessage('key_signature',key='Dm'))
 sections=['Lament','The oath','Beyond the mountains','One voice','The returning host','Embers']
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
  if s=='pv':
   # Center the two most exposed notes without removing natural vibrato.
   p+={60:.22,67:-.11}.get(p,0)
  r,x=wave(f)
  hit=s in drums or s in ('pn','gl','hp','bd','cy','ti','vs','cs')
  delay={'vc':.047,'vn':.054,'va':.035,'hn':.026,'fl':.018,'cs':.012,'vs':.012}.get(s,.009)
  start=max(0,sec(u)-delay+rng.normal(0,.003 if s=='pn' else .009))
  dur=sec(u+d)-sec(u)+delay
  rate=r/R*2**((n-p+rng.normal(0,.002 if s=='pn' else .021))/12)
  tail={'big':1.04,'sw':3.3,'hi':.34,'lo':.38,'sn':.17,'wd':.19,'pn':(.34 if d<1.6 else .68),'gl':2.8,'hp':1.32,'cy':3.7,'bd':1,'ti':.54,'cs':.12,'vs':.105}.get(s,.18 if d<2 else .46)
  if s=="sw":dur=1.27
  if s=='pv':
   tail=.24 if d<1.6 else .38
   if u<32 and d>=4:g*=.8
  attack=.003 if hit else min(.56 if s=='ah' else .21 if d>3 else .09,dur*.32)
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
    y*=np.sin(np.minimum(1,t/.35)*np.pi/2)**2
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
  ir=sosfilt(butter(2,[120,5600],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(t)))*np.exp(-1.91*t)*(t>.042)
  ir*=.54/np.linalg.norm(ir)
  for ms,v in [(17,.12),(29,.105),(38,.09),(52,.075),(69,.055)]:ir[int((ms+c*3)*R/1000)]+=v
  mix[:,c]+=oaconvolve(.6*dry[:,c]+.4*dry[:,1-c],ir.astype('f'))[:len(mix)]
 mix=sosfilt(butter(2,31,fs=R,btype='high',output='sos'),mix,axis=0).astype('f')
 mix[-R*2:]*=np.linspace(1,0,R*2)[:,None]
 print('Duration',grid[-1],flush=True)
 for i in range(0,len(rates),8):
  chunk=mix[int(grid[8*i]*R):int(grid[min(8*(i+8),len(grid)-1)]*R)]
  print(i,round(grid[i*8],2),round(float(chunk.std()),3),round(float(abs(chunk).max()),3))
 # Preserve the wide dynamic range while rounding the loudest transients.
 mix=.9*np.tanh(mix*.148)
 credit="Piano and choir: FluidR3 GM by Frank Wen, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ arranged and mixed. Versilian Studios Chamber Orchestra 2 Community Edition, CC0. github.com/sgossner/VSCO-2-CE"
 tags=['-metadata','title=The Whispering Flames — Main Theme','-metadata','album=The Whispering Flames','-metadata','comment='+credit]
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*tags,'-c:a','pcm_s24le',stem+'.wav',*tags,'-b:a','320k',stem+'.mp3'],input=mix.astype('<f4').tobytes(),check=True)
if __name__=='__main__':
 midi('Overture')
 render('Overture')
