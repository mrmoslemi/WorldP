import re,base64,subprocess,mido as m,numpy as np,sys
from pathlib import Path
from paths import ALBUM, MASTERS, MUSIC, SAMPLES
from functools import lru_cache
from scipy.signal import fftconvolve,butter,sosfilt
R=44100
keys='acoustic_grand_piano orchestral_harp violin cello string_ensemble_1 string_ensemble_2 french_horn trombone choir_aahs timpani contrabass pizzicato_strings taiko_drum'.split()
program=[0,46,40,42,48,49,60,57,52,47,43,45,116,89,0]
@lru_cache(None)
def bank(k):
 f=(SAMPLES/'fluid')/(keys[k]+'.js')
 f.parent.mkdir(parents=True,exist_ok=True)
 if not f.exists():subprocess.run(['curl','-fsSL','https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/'+keys[k]+'-mp3.js','-o',str(f)],check=True)
 return dict(re.findall(r'"([^"]+)":\s*"data:audio/mp3;base64,([^"]+)"',f.read_text()))
@lru_cache(None)
def sample(k,n):
 key='C Db D Eb E F Gb G Ab A Bb B'.split()[n%12]+str(n//12-1)
 raw=base64.b64decode(bank(k)[key])
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i','pipe:','-ac','1','-ar',str(R),'-f','f32le','-'],input=raw),dtype='f')
 x=x[np.argmax(abs(x)>.006*abs(x).max()):]
 assert np.std(x[:R])>0,(k,n)
 x=x/np.std(x[:R])
 if k in [2,3,4,5,6,7,8,10]:
  a=x[int(.48*R):int(1.38*R)]
  x=x[:int(1.38*R)]
  l=int(.23*R)
  w=np.linspace(0,np.pi/2,l,dtype='f')
  while len(x)<R*5:
   x=np.r_[x[:-l],x[-l:]*np.cos(w)+a[:l]*np.sin(w),a[l:]]
 return x
def add(k,b,n,d,g,pan=None,short=False):
 start=max(0,b*beat+rng.uniform(-.012,.012))
 tick=round(start/beat*480)
 events[k].extend([(tick,n,min(122,int(28+g*84))),(tick+round(d*460),n,0)])
 attack=[.004,.003,.19,.12,.19,.38,.16,.09,.38,.002,.14,.002,.002,.16,.001][k]
 tail=[1.15,.85,.39,.33,.32,.49,.28,.21,.6,.51,.28,.16,.32,.5,.5][k]
 if short:attack=.021;tail=.078
 a=round(start*R)
 l=min(round((d*beat+tail)*R),len(mix)-a)
 t=np.arange(l,dtype='f')/R
 if k==13:
  z=2*np.pi*t*440*2**((n-69)/12)
  x=np.sin(z)+.31*np.sin(z*2.004)+.12*np.sin(z*3.01)
 elif k==14:
  x=(np.sin(2*np.pi*45*t-10*np.exp(-42*t))+.48*np.sin(2*np.pi*77*t-5*np.exp(-76*t)))*np.exp(-3.9*t)*3
  x+=sosfilt(butter(2,3400,fs=R,output='sos'),rng.normal(size=l))*np.exp(-24*t)
 else:
  x=sample(k,n)
  if short and k in [3,4,7]:x=x[int(.064*R):]
  l=min(l,len(x));x=x[:l];t=t[:l]
 env=np.minimum(1,t/attack)*np.minimum(1,(l/R-t)/tail)**1.5
 if not short and k in [2,3,4,5,6,7,8,10,13]:
  env*=.56+.44*np.sin(np.pi*t/(l/R))**1.5
 if pan is None:pan=[.43,.74,.24,.64,.31,.71,.38,.66,.5,.58,.54,.27,.39,.5,.5][k]
 mix[a:a+l]+=(x*env*g*rng.uniform(.94,1.06))[:,None]*np.sqrt([1-pan,pan])
def lift(b,d):
 l=int(d*beat*R)
 a=int(b*beat*R)-l
 t=np.arange(l)/l
 for c in range(2):
  x=sosfilt(butter(2,[380,6700],fs=R,btype='band',output='sos'),rng.normal(size=l))
  mix[a:a+l,c]+=x*t**4*np.minimum(1,(1-t)*80)*.59
# voiced bass, tenor, inner strings, upper strings
ch={'d':[38,50,57,62,65],'b':[34,50,53,58,65],'f':[41,48,53,57,65],'c':[36,48,55,60,64],'g':[31,50,55,58,65],'a':[33,52,57,61,64],'s':[33,52,57,62,64],'e':[39,51,55,58,63],'i':[33,48,53,57,65]}
def phrase(k,b,line,g,shift=0):
 for u,n,d in line:
  add(k,b+u,n+shift,d-.05,g*(.84 if d<1 else 1))
def grief():
 A=[[(0,57,3),(3,60,1)],[(0,62,2.5),(2.5,60,.5),(3,57,1)],[(0,53,3),(3,52,1)],[(0,55,3)],[(0,50,1.5),(1.5,53,.5),(2,57,2)],[(0,58,2),(2,57,1),(3,53,1)],[(0,52,2.5),(2.5,53,.5),(3,52,1)],[(0,50,3)]]
 B=[[(0,65,2),(2,64,1),(3,62,1)],[(0,60,3),(3,57,1)],[(0,55,1),(1,60,1),(2,64,2)],[(0,65,2.5),(2.5,64,.5),(3,62,1)],[(0,58,2),(2,62,1),(3,65,1)],[(0,69,2),(2,67,1),(3,65,1)],[(0,64,3),(3,61,1)],[(0,62,3.8)]]
 for i,c in enumerate('dbfcgbad'+'dbicgbsd'+'bfcdgbad'+'bfcdgbad'+'dbfcgbad'):
  j,r=divmod(i,8); b=i*4; q=ch[c]
  g=[.42,.66,.78,1.06,.48][j]*(.72 if i>=37 else 1)
  if i==39:
   add(0,b,50,2,.38);add(0,b+.1,57,2,.23);add(0,b+.25,64,2,.17);continue
  add(13,b,q[0],3.9,g*.56)
  add(5,b,q[1],3.95,g*.37)
  if j!=4 or r<4:phrase(3,b,A[r] if j!=2 and j!=3 else B[r],g*.93)
  if i>=2:
   add(0,b,q[0]+12,3.2,g*.55)
   add(0,b+.08,q[2]+12,2.2,g*.39)
   if r%2==0:add(0,b+2.5,q[3]+12,1.25,g*.38)
  if j in [1,2,3]:
   for u,h in enumerate([1,2,3,4,3,2,4,3]):
    if j==1 and u%2:continue
    add(1,b+u*.5,q[h]+(12 if u>=4 else 0),1.2,g*.195)
   for h in [2,3,4]:add(5,b,q[h],4,g*.32,.24+.13*h)
   add(10,b,q[0],3.92,g*.39)
   if j>=2:
    phrase(4,b,B[r],g*.76,12)
    add(6,b,q[1],3.8,g*.46)
    add(8,b,q[3],3.95,g*.32)
   if j==3:
    phrase(2,b,B[r],.41,12)
    add(6,b,q[2],3.8,.34)
    if r in [0,4]:add(9,b,38,2,.29)
   if j==1 and r>=4:phrase(4,b,A[r],.36,12)
  if j==4 and r<7:phrase(0,b,A[r],.34,12)
 for b in [64,96]:lift(b,5)
def war():
 calls=[[(0,50,1.5),(1.5,57,.5),(2,57,2)],[(0,58,1),(1,57,.5),(1.5,53,2.5)],[(0,48,1.5),(1.5,55,.5),(2,60,1),(3,58,1)],[(0,57,3)],[(0,55,1),(1,55,.5),(1.5,58,1.5),(3,62,1)],[(0,63,2),(2,62,1),(3,58,1)],[(0,57,1.5),(1.5,52,.5),(2,61,2)],[(0,62,3)]]
 for i,c in enumerate('ddddbedd'+'dbcdgead'*2+'bbggedaa'+'dbcdgead'*2+'ddbedadd'):
  j,r=divmod(i,8);b=i*4;q=ch[c];g=[.66,.81,.94,.65,1,1.08,.83][j]
  if i==55:break
  if i in (31,53):
   for u in range(8):add(12,b+u*.25,48+u%2*4,.31,.21+.06*u)
   continue
  add(13,b,q[0],3.95,g*.78)
  add(10,b,q[0],3.9,g*.46)
  if i==54:
   for k,n in [(14,36),(9,38),(12,44),(7,38),(6,50),(4,62)]:add(k,b,n,2,.92)
   continue
  for u in ([0,3,6] if j in (0,3) else [0,1.5,3,4,5,6,7]):
   n=q[1] if u in [0,3,6] else q[2] if u!=7 else q[3]
   add(3,b+u/2,n,.34,g*(.74 if u in [0,3,6] else .39),.28,True)
   if j>=1:add(11,b+u/2,n,.38,g*.47,.7)
  if j in [2,4,5]:
   for u in range(16):
    add(4,b+u*.25,q[[2,3,2,4,3,2,3,2][u%8]]+12,.17,g*(.31 if u%3==0 else .17),.25,True)
  if j in [1,2,4,5]:
   phrase(6,b,calls[r],g*.78)
   phrase(7,b,calls[r],g*.54,-12)
   if j in [2,5]:phrase(5,b,calls[r],g*.56,12)
   if j>=4:
    add(8,b,q[3],3.94,.39);add(8,b,q[4],3.94,.28)
  elif j==3:
   add(8,b,q[3],3.95,.49);add(5,b,q[4],3.95,.56)
  elif r%2==0:
   for n in [q[0],q[1]]:add(7,b,n,1.46,.65)
  hits=[0,1.5,3] if j!=3 else [0]
  if j in [2,4,5] or r==7:hits+=[2.5,3.5]
  for u in hits:
   add(12,b+u,43 if u==0 else 50,.68,g*.57,.32)
   add(9,b+u+.034,38 if u==0 else 45,.73,g*.42,.68)
   if u==0 or u==3 and j!=0:add(14,b+u,36,1,g*.91)
  if r in [3,7] and j!=3:
   for u in range(4):add(12,b+3+u*.25,55,.25,.23+u*.07,.74)
 for b in [32,64,128,160,216]:lift(b,6)
# Re-orchestrate each original folk tune, retaining its meter and scale.
from ast import parse,literal_eval,Assign
score=next(literal_eval(a.value) for a in parse((MUSIC/'album.py').read_text()).body if isinstance(a,Assign) and a.targets[0].id=='score')
catalog={r.split('|')[0]:r.split('|')[1:] for r in score.splitlines()}
catalog['Trinara']=['The First Fire','50 156 m horn','05263540','0--4-3 2---10 6--2-- 1----- 0-24-7 5--4-3 2-1-0- 0-----','D..t.t']
# opening solo, response, peak, pulse subdivision, bass energy
colors={'Aaren':(3,6,4,2,.77),'Turan':(1,2,4,1,.48),'Kemet':(3,8,6,2,.76),'Aksara':(11,0,3,3,.43),'Alba':(6,4,6,2,.86),'Suyin':(0,1,2,1,0),'Tala':(8,3,4,3,.55),'Itza':(11,3,7,1,1),'Intara':(2,1,4,2,.32),'Edo':(1,11,2,1,.7),'Gora':(0,8,6,3,.33),'Celebration':(2,1,4,1,.84),'Intrigue':(11,0,3,2,.36),'Coronation':(6,8,6,2,1),'Peace':(1,0,2,3,0),'Trinara':(3,1,6,1,.62)}
def realm():
 _,params,harmony,theme,pulse=catalog[name]
 root,_,mode,_=params.split()
 scale=dict(m='023578a',M='024579b',d='023579a',p='013578a')[mode]
 def n(d):return int(root)+int(scale[d%7],16)+12*(d//7)
 solo,response,peak,step,power=colors[name]
 L=len(pulse)
 for i in range(32):
  j,r=divmod(i,8)
  b=i*L/2
  h=int(harmony[r]);h=h-7 if h>4 else h
  g=[.56,.76,1,.65][j]*(.72 if i>=29 else 1)
  if i==31:
   for u,k in enumerate([0,1,5]):add(k,b+.06*u,n([0,4,2][u]),1.62,.24)
   break
  bass=n(h-7)
  add(13,b,bass,L/2-.06,g*.56)
  add(5,b,n(h+2),L/2-.04,g*.35)
  if j or r>=4:add(5,b,n(h+4),L/2-.04,g*.29,.28)
  if j in [1,2]:
   add(10,b,bass,L/2-.06,g*.39)
   add(8,b,n(h+7),L/2-.07,g*(.36 if j==2 else .21))
  lead=[solo,response,peak,solo][j]
  s=theme.split()[r]
  if j==1 and r<4:s=['0--4-3','2--1-0','-24-57','4-----'][r].ljust(L,'-')
  if j==3 and r in [1,3]:s='-'*L
  for u,x in enumerate(s):
   if x=='-':continue
   length=next((v-u for v in range(u+1,L) if s[v]!='-'),L-u)
   p=n(int(x))
   if name=='Trinara' and r==2 and u==0:p-=12
   high=12 if lead in [0,1,2,4,8,11] else 0
   add(lead,b+u/2,p+high,length/2-.045,g*(.99 if lead in [0,1,11] else .79))
   if j==2:add(3 if high else 4,b+u/2,p+12-high,length/2-.04,g*.43)
  for u in range(L):
   if u%step==0 and (j in [1,2] or u in [0,3]):
    k=1 if lead!=1 else 0
    add(k,b+u/2,n(h+[0,4,7,2,4,9,7,4][u]),1.18,g*.29)
   if power and pulse[u]!='.' and (j in [1,2] or u==0 and r%2==0):
    down=pulse[u]=='D'
    add(12 if down else 9,b+u/2,44 if down else 53,.65,g*power*(.64 if down else .43))
    if down and j==2:add(14,b+u/2,36,.94,g*power*.58)
   if j==2 and power>.5:
    add(11,b+u/2,n(h+(4 if u%3 else 0)),.32,g*.37,.24,True)
  if j==2 and peak!=6:add(6,b,n(h),L/2-.1,g*.33)
 if power:lift(8*L,3)
jobs=[(k,int(v[1].split()[1])/2,len(v[-1])*4,v[0],realm) for k,v in catalog.items() if k in colors]
def overture():
 # Each character represents an eighth note. Dashes sustain the previous note.
 pitches=dict(zip('abcdefghijklmno',[45,48,50,52,53,55,57,58,60,61,62,64,65,67,69]))
 first=['c--g---f','e---d-c-','b-e---g-','f----d--','c--e-g-i','h---g-e-','d--e-d--','c-------']
 answer=['k---i-h-','g--e--g-','f-i---l-','m---l-k-','h--k--m-','o---n-m-','l--k-j--','k-------']
 bridge=['h---g-f-','e--g--i-','l---i-g-','k----i--','f--h--k-','m--k--h-','g---f-d-','j-------']
 ending=['k--o---n','m---l-k-','i-m---o-','n----l--','k--m-o-m','k---i-h-','g--e-d--','c-------']
 def sing(k,b,row,g,trans=0):
  for u,x in enumerate(row):
   if x=='-':continue
   length=next((v-u for v in range(u+1,8) if row[v]!='-'),8-u)
   add(k,b+u/2,pitches[x]+trans,length*.5-.045,g*(.86 if length==1 else 1))
 for i,c in enumerate('dbfcgbad'*2+'bfcdgbad'+'bfcdgbsa'+'dbfcgbad'+'bfcdgbad'+'dbfcgbad'+'bfcdgbad'+'dbfcgbad'):
  j,r=divmod(i,8); b=i*4;q=ch[c]
  g=[.42,.59,.79,.52,.9,1,1.14,1.16,.47][j]
  if j==8:g*=1-r*.087
  if i==71:
   for u,n in enumerate([38,50,57,64,65]):add(0,b+u*.117,n,2.4,.32-u*.036)
   break
  add(13,b,q[0],3.98,.61*g)
  if i>=2:add(5,b,q[1],3.95,.37*g)
  if j in [0,8]:
   sing(0,b,first[r],g*1.14,12)
   if r%2==0:add(1,b+3,q[2]+12,.92,.19)
   if j==8 and r<4:sing(3,b,first[r],.36)
   continue
  for h in [2,3]:add(5,b,q[h],3.93,g*.31,.22 if h==2 else .75)
  if j==3:
   sing(2,b,bridge[r],.49)
   add(0,b,q[1],3,.37)
   for u,h in enumerate([2,3,4]):add(1,b+2+u*.5,q[h]+12,1.25,.25)
   continue
  if j in [1,4,6]:
   sing(3,b,first[r],g*.78)
   if j>=4:sing(6,b,first[r],g*.57)
   if j==6:sing(4,b,ending[r],g*.74)
  else:
   sing(4,b,answer[r],g*.76,12 if j==7 else 0)
   sing(6,b,answer[r],g*.62,-12)
   if j>=5:sing(2,b,answer[r],g*.42)
  for u,h in enumerate([1,2,3,2,4,3,2,3]):
   if j==1 and u%2:continue
   add(1,b+u/2,q[h]+12,1.1,g*.19)
   if j>=4:
    add(11,b+u/2,q[1 if u in [0,3,6] else 2],.37,g*.35,.27)
    if j in [5,6,7]:add(4,b+u/2,q[h],.3,.26,.68,True)
  if j>=2:
   add(10,b,q[0],3.94,g*.44)
   add(8,b,q[3],3.89,g*.31)
   if j>=5:
    add(8,b,q[4],3.89,g*.25)
    add(7,b,q[0],1.45,g*.38)
   for u in ([0,3] if j==2 else [0,1.5,3,3.5]):
    if i==63 and u>0:continue
    add(9,b+u,38 if not u else 45,.78,g*(.47 if not u else .31))
    if u==0 or j>=6 and u==3:add(14,b+u,36,1,g*.62)
    if j>=4:add(12,b+u+.032,50,.6,g*.32)
 for b in [64,128,160,192,224]:lift(b,5)
jobs.insert(0,('Overture',84,72,'The Whispering Flames',overture))
for name,bpm,bars,title,fn in jobs+[('Grief',72,40,'A Place Left Empty',grief),('War',132,56,'The Eleven Banners',war)]:
 if sys.argv[1:] and name not in sys.argv[1:]:continue
 if name=='Overture':
  subprocess.run([sys.executable,MUSIC/'production/main_theme.py'],check=True)
  continue
 rng=np.random.default_rng(int(bpm))
 beat=60/bpm
 mix=np.zeros((round(bars*4*beat*R),2),'f')
 events=[[] for _ in program]
 fn()
 if name=="Grief":
  for i,n in enumerate([58,57,55,53,50,53,52,50]):add(4,96+i*4,n,3.8,.33,.2)
 if name=="War":
  for i,n in enumerate([50,46,48,50,43,51,45,50]*2):
   for u in [0,1.5,3]:add(7,128+i*4+u,n,.39,.45,.28,True)
 mid=m.MidiFile()
 for k,ev in enumerate(events):
  if not ev:continue
  tr=mid.add_track((keys+['Sub bass','Deep drum'])[k])
  tr.append(m.MetaMessage('time_signature',numerator=len(catalog[name][-1]) if fn==realm else 8,denominator=8))
  tr.append(m.MetaMessage('set_tempo',tempo=round(beat*1e6)))
  channel=9 if k==14 else k+(k>=9)
  if channel!=9:tr.append(m.Message('program_change',channel=channel,program=program[k]))
  last=0
  for tick,n,v in sorted(ev):
   tr.append(m.Message('note_on',channel=channel,note=n,velocity=v,time=tick-last));last=tick
  tr.append(m.MetaMessage('end_of_track',time=bars*1920-last))
 mid.save(MASTERS/(name+'.mid'))
 for c in range(2):
  t=np.arange(R*4)/R
  ir=sosfilt(butter(2,5400,fs=R,output='sos'),rng.normal(size=len(t)))*np.exp(-(2.15 if name=='Grief' else 3.4)*t)*(t>.037)
  wet=fftconvolve(mix[:,c]*.75+mix[:,1-c]*.25,(ir/np.linalg.norm(ir)).astype('f'))
  mix[:,c]+=wet[:len(mix)]*(.54 if name=='Grief' else .36)
 mix=sosfilt(butter(2,29,fs=R,btype='high',output='sos'),mix,axis=0).astype('f')
 mix[-R*2:]*=np.linspace(1,0,R*2)[:,None]
 mix=np.tanh(mix*(.175/np.std(mix)))*.91
 print(name,[round(float(x.std()),3) for x in np.array_split(mix,bars//4)],flush=True)
 credit='FluidR3 GM by Frank Wen via github.com/gleitz/midi-js-soundfonts, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ — arranged and mixed'
 subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','2','-i','-','-metadata','comment='+credit,MASTERS/(name+'.wav'),'-metadata','comment='+credit,'-metadata','title='+name+' — '+title+' (Cinematic)','-metadata','album=The Whispering Flames','-b:a','256k',ALBUM/(name+'.mp3')],input=mix.tobytes(),check=True)
