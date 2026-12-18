"""The Whispering Flames, in 6/8. Run in music/ with the album dependencies."""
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
notes={k:[] for k in parts}
# Conductor tempo curve, in quarter notes per minute
rates=[[84,84,86,86,88,89,90,88],[92,92,93,94,95,96,94,90],
 [87,88,89,90,90,91,92,86],[91,92,94,94,96,96,90,76],
 [78,79,80,81,82,82,80,76],[84,85,86,88,89,90,91,90],
 [94,96,98,100,102,103,105,106],[108,108,109,110,110,111,112,106],
 [96,94,90,84,75,70,64,58],[89,91,92,93,94,94,95,91],
 [96,97,98,99,100,98,93,81],[75,72,72,70,67,61,55,49]]
rates=sum(rates,[])
grid=np.r_[0,np.cumsum(np.repeat(30/np.array(rates),6))]
def sec(u):return np.interp(u,np.arange(len(grid)),grid)
def put(k,u,n,d,g,art=None):
 if n is None:return
 assert 0<=u and u+d<=576.001,(k,u,n,d)
 notes[k].append((u,n,d,g,art or parts[k][2]))
# D minor. The rising fifth and falling step pass between the two themes.
A=['d--a-g','f--ed-','c-fa--','g---ec','d-fac2-','b--agf','e-fec#-','d-----']
Q=['f--ga-','c2-ab--','a---gf','e-gc2--','b--c2d2-','f2-e2d2c2-','a--gc#-','d-----']
RIVER=['a--gc2-','d2--c2ab','c2--ag-','f---ef','g-bd2--','c2--bag','a--gfe','f-----']
DARK=['d-e-f-','g--fed','c--b,a,-','d---a,-','b,-dc-d','e-f-g-','a-c#2e2--','d2-----']
HIGH=['d2--a2-g2','f2--e2d2-','c2-f2a2--','g2---e2c2','d2-f2a2g2-','f2--e2d2c2','e2-f2e2c#2-','d2-----']
# A comma lowers a register, 2 raises it. Token lengths are eighth notes.
import re
def line(k,row,g,trans=0,delay=0):
 s=re.findall(r'[a-g]#?[2,]?|[-.]',row)
 assert len(s)==6,(row,s)
 for u,x in enumerate(s):
  if x in '-.':continue
  n=dict(c=48,d=50,e=52,f=53,g=55,a=57,b=58)[x[0]]+('#' in x)+(12 if '2' in x else -12 if ',' in x else 0)
  d=1
  while u+d<len(s) and s[u+d]=='-':d+=1
  put(k,t+u+delay,n+trans,d-.045,g*(.85 if d==1 else 1))
chords={'d':[38,45,50,53,57,62],'b':[34,41,46,50,53,58],'f':[41,48,53,57,60,65],
 'c':[36,43,48,52,55,60],'g':[31,38,43,46,50,55],'a':[33,40,45,49,52,57],
 's':[33,40,45,50,52,57],'i':[33,41,45,48,53,57],'e':[39,46,51,55,58,63],
 'm':[38,45,50,54,57,62],'h':[35,41,47,50,53,59]}
harm=['dbfcgbad','dbfcgbad','dbfcgbad','bfbcgbad','fbifgcsf','fbifgcsf','dgcdbgas','decdbcad','gbciesaa','dbfcgbad','dbfcgbad','dbgdsamm']
def roll(k,u,pitches,v,spacing=.17):
 for j,p in enumerate(pitches):put(k,t+u+j*spacing,p,1.3,v*(1+.04*j))
def down(v):
 put(B,t,36,2,v);put(X,t,49,4,v*.44)
for i in range(96):
 j,r=divmod(i,8);t=i*6
 h=harm[j][r];q=chords[h];bass,low,root,third,fifth,top=q
 a=[.42,.59,.7,.84,.49,.65,.71,.91,.6,.95,1.04,.59][j]*[.96,.89,.92,.87,1,1.05,1.09,.86][r]
 if i==95:continue
 if j==0:
  # Strike the melody in octaves. Keep D in the bass under the first
  # two bars so the passing E resolves over the open fifth.
  floor=[26,26,29,24,31,34,33,26][r]
  for offset,pitch,gain in [(0,floor,.96),(.026,floor+12,.66)]:
   put(N,t+offset,pitch,2.73 if r==0 and offset else 4.7,gain*(1 if r<2 else .72))
  if r<2:
   line(N,A[r],1.03 if not r else .89,12)
   line(N,A[r],.68 if not r else .56,24,.018)
   # Open tenths and fifths leave the treble line clear.
   for u,pitch,vel in ([(.07,53,.42),(1,45,.46),(2,50,.39),(3,38,.51),(3.06,57,.44),(4,50,.29)]
                        if not r else [(.09,57,.39),(1,45,.45),(2,53,.36),(3,50,.45),(5,45,.34)]):
    put(N,t+u,pitch,1.66,vel)
  else:
   # The violin inherits the upper voice and the piano answers below.
   for u,pitch in enumerate([low,low,third,fifth,top,third]):
    if u==0:continue
    put(N,t+u,pitch,1.41,.4 if u==3 else .29)
   line(V,A[r],.8 if r<4 else .87,24)
  if r>=4:
   put(D,t,bass,5.9,.45)
   line(C,['d--f-a','b,--dc-','a,--e--','d-----'][r-4],.52)
   put(Y,t,third+12,5.9,.28)
   if r==4:put(B,t,36,2,.48)
  if r>=6:
   put(H,t,root,5.7,.42)
   for z in range(6):put(W,t+z,[root,third,fifth,root,third,fifth][z]+12,.8,.24,'vs')
  if r==7:
   for z in range(6):put(K,t+3+z*.5,38,.44,.16+.06*z)
  continue
 if j==1:
  line(H,A[r],.83)
  line(V,HIGH[r],.67,12)
  line(W,['f--ed-','d--f--','a--gf-','e-gc2--','g--ab-','d2--c2ba','g--ec#-','f-----'][r],.38,12)
  put(D,t,bass,5.86,.47)
  put(Y,t,third,5.84,.32)
  put(T,t,root,2.64,.38)
  for z in range(6):
   put(C,t+z,[root,low,root,fifth,third,low][z],.8,.49 if z%3==0 else .28,'cs')
  for z in [0,3]:
   put(N,t+z,bass if z==0 else fifth,2.36,.41)
   put(N,t+z,root+12 if z==0 else top+12,2.36,.3)
  put(K,t,38 if not r%2 else 45,1.9,.47)
  if r in [0,4]:down(.81)
  if r in [3,5,7]:line(F,['...gfe','...bag','...def'][[3,5,7].index(r)],.255,24)
  continue
 if j==11:
  if r<4:
   line(O if r<2 else L,A[r],.41,12)
   line(C,['d-----','b,---c-','d---f-','a-----'][r],.36)
   roll(P,0,[bass,low,third,top],.215,.31)
  elif r<6:
   line(H,'a--gf-' if r==4 else 'e--c#--',.31)
   put(D,t,33,5.95,.26)
   put(Y,t,50 if r==4 else 49,5.86,.19)
  else:
   for k,n,v in [(D,38,.22),(C,50,.29),(Y,57,.22),(W,66,.21),(V,74,.18),(H,54,.18)]:put(k,t,n,5.82,v)
   roll(P,0,[38,45,54,62,69,76,81],.18,.32)
   put(G,t+2,86,2,.079)
  continue
 if j==8:
  line([V,V,W,W,O,O,L,H][r],['g--ab-','d2--c2ba','g--ec-','a,--c--','g--fd-','d-----','e---d-','c#--...'][r],.48,12 if r<6 else 0)
  if r<6:
   put(Y,t,third+12,5.8,.24);put(C,t,root,5.92,.37)
   roll(P,3,[third+12,fifth+12,top+12],.16,.41)
  if r==6:put(D,t,33,5.98,.28)
  if r==7:
   for z in range(9):put(K,t+3+z/3,45,.28,.08+.035*z)
  continue
 if j!=4 or r>=4:put(D,t,bass,5.88,a*.47)
 if j in [2,3]:
  line([C,H,V][j-1],A[r] if j<3 else Q[r],a*.97,12 if j==3 else 0)
  if j>=2:
   line(Y,['f-ed--','d--f--','a--gf-','e--gc2-','b-ag--','f--ed-','c#--e--','f-----'][r],a*.39)
   line(W,['..f-ed','..d-fa','..a-gf','..e-fg','..g-ab','..b-ac2','..a-ge','f-----'][r],a*.34,12)
  if j==3:
   line(H,['d--f--','a--gf-','f--d--','c--e--','g---a-','b--agf','e--c#--','d-----'][r],.55)
   if r%2==0:put(K,t,bass+12 if bass<36 else bass,2,.32)
 if j in [4,5]:
  line((O if r<4 else F) if j==4 else V,RIVER[r],a*.9,12)
  line(L if j==4 else Y,['f--a--','b--fd-','c--ea-','a--gf-','d--fg-','e--gc2-','e--c--','c-----'][r],a*.46,0 if j==5 else 12)
  if j==5:
   line(F,['...c2ba','...fga','...eda','..fa--','...gab','..g-ed','..e-gc2','a-----'][r],.28,24)
   put(H,t,third,5.92,.29)
  put(C,t,root,3.8,a*.46)
  put(C,t+4,low,1.89,a*.32)
  if r%2==0:put(G,t,top+24,2.5,.086)
 if j in [6,7]:
  line(H if j==6 else T,DARK[r],a*.77)
  if j==7:
   line(U,DARK[r],a*.36,12)
   line(V,['a--gfe','g--bag','e--gc2-','d2--c2ba','b--d2f2-','e2--d2c2b','a-gfe-','f-----'][r],a*.62,12)
  for u in range(6):
   put(W,t+u,[root,third,fifth,root,top,fifth][u]+12,.8,a*(.34 if u%3==0 else .22),'vs')
   if j==7:put(Y,t+u+.5,[third,fifth,root,third,fifth,top][u],.39,.22,'vs')
 if j in [9,10]:
  line(H,A[r],a*.79)
  line(V,HIGH[r],a*.72,12)
  line(W,['a---gf','d--f-a','a-gf--','e--c--','g--ab-','d2--c2ba','g--ec#-','f-----'][r],a*.48,12)
  line(Y,['f--ed-','d-fa--','c--ac2-','g-ec--','b,--df-','d--f--','e--c#--','d-----'][r],a*.36)
  line(J,['f-----','d-----','f--e--','e-----','b,--d--','f-----','c#--e--','f-----'][r],a*.43)
  if j==10:
   line(U,A[r],a*.36,12)
   line(F,['...agf','...dfe','...cde','...gfe','...gab','...bag','...edc#','d-----'][r],.26,24)
   put(G,t,top+24,2,.106)
  put(T,t,root,3.57,a*.42)
 if j in [2,3,6,7,9,10]:
  for u in ([0,2,3,5] if j in [2,3] else [0,1,2,3,4,5]):
   put(C,t+u,[root,low,root,fifth,third,low][u],.83,a*(.58 if u%3==0 else .32),'cs')
 if j in [1,2,3,4,5,9,10]:
  for u,n in enumerate([low,third,fifth,top,third+12,fifth]):
   if j==1 and u%2:continue
   put(P,t+u,n,1.65,a*.27)
 if j in [6,7,9,10]:
  put(K,t,38 if r%2==0 else 45,2,a*.51)
  if r%2:put(K,t+4.5,45,1.1,a*.32)
  if r%2==0:put(B,t,36,2,a*.56)
 if i in [24,56,72,80]:put(X,t,49,4,.34)
 if i in [23,55,79]:
  for z in range(8):put(K,t+3+z*.375,45,.31,.11+.028*z)
def episode():
 global notes,grid,rates,t
 # Preserve the opening. Jump to the final orchestral statement, then close
 # on an original four-bar cadence and a two-bar title sting.
 notes={k:[(u if u<96 else u-384,n,d,g,s) for u,n,d,g,s in ev if u<96 or 480<=u<528] for k,ev in notes.items()}
 rates=rates[:16]+rates[80:88]+[94,94,92,86]
 rates+=[360/(60-sum(180/b for b in rates))]*2
 grid=np.r_[0,np.cumsum(np.repeat(30/np.array(rates),6))]
 for r,h in enumerate('gbsa'):
  t=(24+r)*6
  bass,low,root,third,fifth,top=chords[h]
  line(V,['g--ab-','d2--c2ba','a--gf-','e-fec#-'][r],.79,24)
  line(H,['d--f-g','b--agf','e--d--','c#--...'][r],.85)
  line(W,['d--gf-','f--d--','e--f--','g--...'][r],.42,12)
  put(D,t,bass,5.75 if r<3 else 3.5,.57)
  put(T,t,root,3,.54)
  for z in range(6 if r<3 else 3):
   put(C,t+z,[root,low,root,fifth,third,low][z],.78,.44,'cs')
  put(K,t,38 if not r else 45,1.6,.48)
  if r==3:
   for z in range(6):put(K,t+3+z*.34,45,.29,.15+.064*z)
 t=168
 down(.94)
 for k,n,v in [(D,38,.69),(C,50,.72),(T,50,.68),(H,57,.72),(U,62,.43),(V,86,.48),(W,74,.54),(Y,65,.4),(K,38,.8),(G,86,.13)]:
  put(k,t,n,4.85,v)
 for n,g in [(26,.68),(38,.66),(50,.45),(57,.4),(62,.57),(74,.36)]:put(N,t,n,5,g)
def midi(stem):
 file=m.MidiFile()
 tr=file.add_track('Conductor')
 tr.append(m.MetaMessage('time_signature',numerator=6,denominator=8))
 tr.append(m.MetaMessage('key_signature',key='Dm'))
 sections=['A spark','The oath','A gathering','The first court','Over the water','The crossing','Winter','The siege','Ashes','Return','Eleven realms','Afterlight']
 if stem=='Episode':sections=['The call','The court','Eleven realms','Title']
 for i,bpm in enumerate(rates):
  tr.append(m.MetaMessage('set_tempo',tempo=round(60e6/bpm),time=1440 if i else 0))
  if not i%8:tr.append(m.MetaMessage('marker',text=sections[i//8]))
 tr.append(m.MetaMessage('end_of_track',time=1440))
 for k,events in notes.items():
  ch,pg,_,pan=parts[k]
  if k==V:pg=40
  tr=file.add_track(k)
  if ch!=9:
   tr.append(m.Message('program_change',channel=ch,program=pg))
   tr.append(m.Message('control_change',channel=ch,control=10,value=round(pan*127)))
  last=0
  for tick,v,n in sorted(e for u,n,d,g,_ in events for e in [(round(u*240),min(124,round(25+93*g)),n),(round((u+d)*240),0,n)]):
   if k==V and last<48*240<=tick:
    tr.append(m.Message('program_change',channel=ch,program=48,time=48*240-last))
    last=48*240
   tr.append(m.Message('note_on',channel=ch,note=n,velocity=v,time=tick-last))
   last=tick
  tr.append(m.MetaMessage('end_of_track',time=len(rates)*1440-last))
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
def piano():
 import base64,json
 from orchestra_samples import fetch
 bank=cache/'grand.js'
 fetch('https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/acoustic_grand_piano-mp3.js',bank)
 samples=dict(re.findall(r'"([^"]+)":\s*"data:audio/mp3;base64,([^"]+)"',bank.read_text()))
 for n in {e[1] for e in notes[N]}:
  f=cache/f'pn-{n}-1.wav'
  if f.exists():continue
  key='C Db D Eb E F Gb G Ab A Bb B'.split()[n%12]+str(n//12-1)
  subprocess.run(['ffmpeg','-loglevel','error','-i','pipe:','-ac','1',str(f)],input=base64.b64decode(samples[key]),check=True)
def render(stem, wav_dir=MASTERS, mp3_dir=ALBUM):
 piano()
 gather()
 files={}
 for f in cache.glob('??-*-*.wav'):
  k,p,v=f.stem.split('-')
  files.setdefault(k,[]).append((int(p)-(12.08 if k=='hp' else 12 if k=='sv' else 0),int(v),f))
 for key,pattern,n in [('ti','Timpani*',41.46),('bd','BDrum*',36),('cy','cymbal*',49)]:
  files[key]=[(n,1,next(cache.glob(pattern+'.wav')))]
 mix=np.zeros((round(grid[-1]*R),2),'f')
 def sound(k,u,n,d,g,s):
  if k==V and u<48:s='sv'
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
  attack=.004 if hit else min(.108,dur*.32)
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
  chunk=mix[int(grid[6*i]*R):int(grid[min(6*(i+8),len(grid)-1)]*R)]
  print(i,round(grid[i*6],2),round(float(chunk.std()),3),round(float(abs(chunk).max()),3))
 # Preserve the wide dynamic range while rounding the loudest transients.
 if stem=='Episode':
  # Keep the episode print dynamic with headroom for video encoding.
  mix=.84*np.tanh(mix*.134)
 else:
  mix=.93*np.tanh(mix*.154)
 credit="Piano: FluidR3 GM by Frank Wen, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ arranged and mixed. Versilian Studios Chamber Orchestra 2 Community Edition, CC0. github.com/sgossner/VSCO-2-CE"
 tags=['-metadata','title=The Whispering Flames — '+('Episode Titles' if stem=='Episode' else 'Symphonic Overture'),'-metadata','album=The Whispering Flames','-metadata','comment='+credit]
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-',*tags,'-c:a','pcm_s24le',wav_dir/(stem+'.wav'),*tags,'-b:a','320k',mp3_dir/(stem+'.mp3')],input=mix.astype('<f4').tobytes(),check=True)
if __name__=='__main__':
 for stem in ('Overture','Episode'):
  if stem=='Episode':episode()
  rng=np.random.default_rng(411)
  midi(stem)
  render(stem)
