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
notes={k:[] for k in parts}
rates=[
 76,75,78,79,80,82,80,74,
 84,85,86,86,88,89,87,82,
 92,93,94,95,96,98,96,84,
 78,80,81,82,83,84,81,76,
 86,89,92,94,97,100,102,104,
 106,106,108,109,108,106,99,84,
 76,74,73,71,74,76,78,72,
 90,92,93,94,95,96,94,86,
 82,80,78,76,72,69,62,54]
grid=np.r_[0,np.cumsum(np.repeat(30/np.array(rates),8))]
def sec(u):return np.interp(u,np.arange(len(grid)),grid)
# An anacrusis inside the first bar, a leap to the minor third,
# then a semitone falling into the fifth. Lower-case c is middle C.
A=['a,--def--','e---dc--','d--a,--f, g,','a,----..a,',
   'b,--d-gf-','e--dc-a,-','d---c#-a,-','d-------']
# The answer reverses the semitone and carries the phrase across the bar.
Bside=['d--fg-a-','g--fe-c-','f--ed-a,-','b,----a,g,-',
       'a,--cdf--','g--ab-ag','e--f-e c#-','d-------']
rise=['f--ga-d+-','c+---agf-','g--ac+--g','a----gf-',
      'b--ag-f-','e--dc-g-','a--gf-ec#','d-------']
# Bass, open fifth or octave, inner harmony, upper harmony, crown
ch={'d':(38,45,50,53,57,62),'c':(36,43,48,52,55,60),'b':(34,41,46,50,53,58),
    'a':(33,40,45,49,52,57),'g':(31,38,43,46,50,55),'f':(41,48,53,57,60,65),
    'i':(33,41,45,48,53,57),'s':(33,40,45,50,52,57),'e':(39,46,51,55,58,63)}
harmony=['dcbigcsd','dcbigcsd','dbcfbcad','bcfgifad',
         'dcbagbea','dbcfbcad','dcbigcsa','dcbigcsd','dbcfbsad']
def put(k,u,n,d,v,art=None):
 assert 0<=u and u+d<=576 and 20<n<100,(k,u,n,d)
 # Resolve the suspended fourth together with the tune on beat three.
 bar,offset=divmod(u,8)
 if bar in (6,14,62) and n in (50,62) and k in [Y,J,Z,P,N,C]:
  if offset>=4:n-=1
  elif offset+d>4:
   notes[k].append((u,n,4-offset-.06,v,art or parts[k][2]))
   d-=4-offset
   u=bar*8+4
   n-=1
 notes[k].append((u,n,d,v,art or parts[k][2]))
def line(k,row,g,trans=0,art=None):
 seq=re.findall(r'[a-g]#?[+,]?|[-.]',row)
 assert len(seq)==8,(row,seq)
 for u,x in enumerate(seq):
  if x in '-.':continue
  p=dict(c=60,d=62,e=64,f=65,g=67,a=69,b=70)[x[0]]+('#' in x)+12*(('+' in x)-(',' in x))
  length=1
  while u+length<8 and seq[u+length]=='-':length+=1
  put(k,t+u,p+trans,length-.065,g*(.79 if length==1 else 1),art)
def piano_bass(g):
 bottom=bass-12 if bass>=33 else bass
 put(N,t,bottom,5.6,g)
 put(N,t+.036,bottom+12,3.8,g*.66)
 put(N,t+2,lo,2.4,g*.41)
 put(N,t+4,third,2.7,g*.48)
 put(N,t+4.05,fifth,2.6,g*.36)
def voices(v):
 for p in (third+12,fifth+12):put(Z,t,p,7.88,v)
def strike(v):
 put(B,t,36,2.5,v)
 put(X,t,49,5,v*.38)
def bassline(v):
 put(D,t,bass,7.9,v)
def pulse(v):
 for u,idx in enumerate([2,1,3,2,4,1,2,3]):
  put(C,t+u,q[idx],.74,v*(1 if u in (0,3,6) else .52),'cs')
def harp(v):
 for u,p in enumerate([lo,root,fifth,top,third+12,top,fifth,root]):
  put(P,t+u,p,1.54,v*(1 if u in (0,4) else .73))
def timp(v):
 put(K,t,38 if r%2==0 else 45,1.7,v)
 if r%2:put(K,t+5,45,1.4,v*.69)
def melody(row,v):
 line(H,row,v,-12)
 line(V,row,v*.84,12)
for i in range(72):
 t=8*i
 j,r=divmod(i,8)
 q=ch[harmony[j][r]]
 bass,lo,root,third,fifth,top=q
 a=[1,.94,1.02,.87,.96,1.06,1.03,.82][r]
 if j==0:
  # Two unaccompanied bars. The violin keeps the tune when piano enters.
  line(V,A[r],[.94,.83,.87,.79,.78,.8,.82,.72][r]*a,12,'sv')
  if r in (2,3):
   # Low octaves on the downbeat, then an answer in the violin's gaps.
   left,right=([34,46,53],[62,58,53]) if r==2 else ([33,45,53],[60,57,53])
   for u,pitch,g,dur in zip([0,.045,2],left,[.79,.52,.33],[6.8,4.6,2.4]):
    put(N,t+u,pitch,dur,g*(1 if r==2 else .86))
   for u,pitch,g in zip([3.07,5,6.1],right,[.49,.4,.32]):
    put(N,t+u,pitch,1.75,g)
  if r>=4:
   piano_bass(.49)
   line(C,['d--b,-a,g,-','c---b,a,g,-','a,--g,f,e,--','f,-------'][r-4],.53)
   bassline(.39)
   put(Y,t,third+12,7.87,.24)
   if r==4:put(B,t,36,2,.56)
   if r>=6:put(H,t,lo,6.6,.33)
  if r==7:
   for u in range(9):put(K,t+4+u*.415,38,.36,.1+.041*u)
  continue
 elif j in (1,7):
  peak=j==7
  v=a*(1 if peak else .8)
  melody(A[r],v)
  line(W,['f--ed-a,-','g--ef-ge','f---d-c-','c---f-e-','d--b,-d--','c--de-g-','a,--e--g-','f-------'][r],.38*v)
  put(Y,t,third,7.93,.36*v)
  bassline(.59*v)
  pulse(.54*v)
  put(T,t,root,3.78,v*.46)
  put(N,t,bass,3.5,v*.51)
  put(N,t+.034,root+12,2.8,v*.35)
  timp(.48*v)
  if r in (0,4):strike(.89*v)
  if peak:
   voices(.31*v)
   line(U,A[r],v*.39)
   harp(.29*v)
   put(J,t,third,7.74,.39*v)
   if r in (1,3,5,7):line(F,['....gedc','....fagf','....gecd','....a-g-'][r//2],.31,12)
  elif r>=4:voices(.18)
 elif j in (2,5):
  v=a*(.78 if j==2 else .98)
  melody(rise[r],v*.82)
  bassline(.53*v)
  pulse(.52*v)
  for u in range(8):
   put(W,t+u,q[[2,4,3,5,4,2,3,4][u]]+12,.77,v*(.38 if u%3==0 else .19),'vs')
  put(Y,t,third,7.8,v*.34)
  if j==5:
   voices(v*.32)
   put(T,t,root,4.7,v*.55)
   put(U,t,fifth+12,3.55,v*.35)
   if r<7:
    for u in [0,3,6]:put(B,t+u,36,1.36,v*(.72 if not u else .37))
   if r==0:put(X,t,49,5,.31)
  if r<7:timp(v*.49)
  if r==7:line(N,'a,--def--',.46)
 elif j==3:
  line(O if r<4 else F,Bside[r],.53*a,0 if r<4 else 12)
  line(C,['b,---a,f,--','g,--c-e--','a,--c-a,--','g,---d---','f,--a,c---','a,---g,f,--','e,--a,---.','d-------'][r],.41,-12)
  put(Y,t,third+12,7.7,.22)
  harp(.24)
  if r%2==0:put(G,t,top+24,2.8,.084)
  if r>=4:line(V,Bside[r],.43,0,'sv')
 elif j==4:
  bassline(.46)
  pulse(.46)
  for u in range(8):
   put(Y,t+u,q[2 if u%2==0 else 4]+12,.8,.29,'vs')
  put(T,t,root,5.75,.39)
  line(H,['a,--def--','e---dc--','d--f---.','e---c#---','d--g-b--','f---dc--','g--fb,--.','e----...'][r],.65,-12)
  put(W,t,third+12,7.6,.34)
  if r>=4:voices(.22)
  if r in (0,4):strike(.6)
  if r==7:
   for z in range(14):put(K,t+3+z*.34,45,.29,.12+.026*z)
 elif j==6:
  if r<4:
   line(C,A[r],.58,-12)
   put(P,t,lo,4,.21)
   put(P,t+.24,top,3.56,.19)
   if r%2:line(V,['....gedc','....a-gf'][r//2],.32,12,'sv')
  elif r<7:
   line(N,A[r],.64)
   voices(.18)
   bassline(.28)
  else:
   put(N,t,33,3,.44)
   put(H,t,49,4.5,.38)
   for u in range(5):put(K,t+5+u*.42,45,.34,.15+.063*u)
 elif j==8:
  if r<4:
   line(V,rise[r],.66*a,12)
   line(H,rise[r],.58,-12)
   bassline(.43);voices(.22)
   put(C,t,root,7.94,.37)
   harp(.22)
  elif r<7:
   line(N,['d--f-a--','e---d---','c#---....'][r-4],.6)
   line(V,['f---d---','e--fd---','c#---....'][r-4],.47,12,'sv')
   put(C,t,root,5.5,.39)
  else:
   for k,n,v in [(D,38,.41),(C,50,.43),(H,57,.34),(Y,53,.28),(V,74,.32),(W,65,.27),(N,26,.64),(N,38,.42),(N,62,.45),(N,69,.31)]:
    put(k,t,n,4.63,v)
   put(P,t+1,76,1.6,.14)
def midi(stem):
 file=m.MidiFile()
 tr=file.add_track('Conductor')
 tr.append(m.MetaMessage('time_signature',numerator=4,denominator=4))
 tr.append(m.MetaMessage('key_signature',key='Dm'))
 sections=['The vow','Banners','Across the sea','Remembrance','The drums','The fall','One voice','The vow returns','Embers']
 for i,bpm in enumerate(rates):
  tr.append(m.MetaMessage('set_tempo',tempo=round(60e6/bpm),time=1920 if i else 0))
  if not i%8:tr.append(m.MetaMessage('marker',text=sections[i//8]))
 tr.append(m.MetaMessage('end_of_track',time=1920))
 for k,events in notes.items():
  ch,pg,_,pan=parts[k]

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
 files={}
 for f in cache.glob('??-*-*.wav'):
  k,p,v=f.stem.split('-')
  files.setdefault(k,[]).append((int(p)-(12.08 if k=='hp' else 12 if k=='sv' else 0),int(v),f))
 for key,pattern,n in [('ti','Timpani*',41.46),('bd','BDrum*',36),('cy','cymbal*',49)]:
  files[key]=[(n,1,next(cache.glob(pattern+'.wav')))]
 mix=np.zeros((round(grid[-1]*R),2),'f')
 def sound(k,u,n,d,g,s):

  accent=g>.5 or (k in [W,Y] and 54<=u/6<88)
  level=3 if accent else 1
  p,_,f=min(files[s],key=lambda z:abs(z[0]-n)+abs(z[1]-level)*.68)
  r,x=wave(f)
  hit=s in ('pn','gl','hp','bd','cy','ti','vs','cs')
  delay={'vc':.047,'vn':.054,'va':.035,'hn':.026,'fl':.018,'cs':.012,'vs':.012}.get(s,.009)
  start=max(0,sec(u)-delay+rng.normal(0,.003 if s=='pn' else .009))
  dur=sec(u+d)-sec(u)+delay
  rate=r/R*2**((n-p+rng.normal(0,.002 if s=='pn' else .021))/12)
  tail={'pn':(.34 if d<1.6 else .68),'gl':2.8,'hp':1.32,'cy':3.7,'bd':1,'ti':.54,'cs':.12,'vs':.105}.get(s,.18 if d<2 else .32)
  attack=.004 if hit else min(.43 if s=='ah' else .108,dur*.32)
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
  if s=='sv' and u<64:pan=.44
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
 mix[-R*3:]*=np.linspace(1,0,R*3)[:,None]
 print('Duration',grid[-1],flush=True)
 for i in range(0,len(rates),8):
  chunk=mix[int(grid[8*i]*R):int(grid[min(8*(i+8),len(grid)-1)]*R)]
  print(i,round(grid[i*8],2),round(float(chunk.std()),3),round(float(abs(chunk).max()),3))
 # Preserve the wide dynamic range while rounding the loudest transients.
 mix=.91*np.tanh(mix*.146)
 credit="Piano and choir: FluidR3 GM by Frank Wen, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ arranged and mixed. Versilian Studios Chamber Orchestra 2 Community Edition, CC0. github.com/sgossner/VSCO-2-CE"
 tags=['-metadata','title=The Whispering Flames — Main Theme','-metadata','album=The Whispering Flames','-metadata','comment='+credit]
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*tags,'-c:a','pcm_s24le',stem+'.wav',*tags,'-b:a','320k',stem+'.mp3'],input=mix.astype('<f4').tobytes(),check=True)
if __name__=='__main__':
 midi('Overture')
 render('Overture')
