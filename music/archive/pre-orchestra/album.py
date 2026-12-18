# Run with Python 3, numpy, scipy, mido and ffmpeg
import numpy as np, mido, subprocess, json,sys
from scipy.signal import fftconvolve
from functools import lru_cache
# place, title, tonic, eighths per minute, scale, lead, harmony, opening and answering figures, pulse
score="""Aaren|Voices Beyond the Gate|50 144 m horn|05630450|0--4-3 2--1-0 4-5-7- 4----- 5-43-2 3--210 1-2-1- 0-----|D..t..
Turan|The River Opens|55 198 d pipe|03403140|024-56 7-6-4- 3-2102 4----- 765-42 3-4-32 1--2-1 0---24|D.t.Dt
Kemet|The Living Heir|50 160 p reed|01054310|0--1214- 5-4-31-- 2--1-01- 0------- 7-54-3-- 4-3-21-- 1--2101- 0-------|D..t.Dt.
Aksara|The Missing Witness|52 174 m wood|02530410|0-2-4- 7----- --5-42 ------ 2-1-02 5---4- 31-2-1 0-----|D...t.
Alba|An Oath for Hera|53 192 M horn|04305140|0-2-4--- 1-4-6--- 7--654-3 2------- 5-42-0-- 1-35-3-- 4--321-- 0-------|D...D.t.
Suyin|Bells to Mend the Sky|55 150 M bell|05234030|7-42-4 5--20- 24-7-9 7----- 4-5-42 1--4-2 32-1-2 0-----|......
Tala|Between Earth and Sky|48 168 d pipe|03065340|0---4- 5-7--- 4---20 1----- 5--7-9 8-7-54 4--2-1 0-----|D..D.t
Itza|The False Sunrise|51 222 p wood|01061040|01-04-31 0-1-53-- 4-31-010 6---4--- 1-4-51-4 0-64-31- 4--3101- 0-------|D.tD.tD.
Intara|Killa’s First Sky|57 138 m pipe|05263450|7---54 2--024 4-7-98 7----- 3--5-7 6-42-1 2-4-2- 0-----|D.....
Edo|A Basket of Water|53 216 M harp|03150430|02424- 53-235 4-2-10 2---45 7-4240 1-4-64 32-132 0---02|D.t.tD
Gora|Twenty-One Dawns|50 132 d bell|06302310|9--7-4 6--4-2 3-210- 0----- 2-4-7- 5-3-20 1--2-1 0-----|D....t
War|The Eleven Banners|48 260 m brass|00056340|0-00-434 0--2-34- 7-76-54- 2---1--- 6-66-432 3--4-54- 4-321-21 0---0-00|D.DtDDtD
Grief|A Place Left Empty|50 120 m bow|05432540|4---32 0----- 1--210 3----- 2--4-5 4-21-- 1---2- 0-----|......
Celebration|Feast of Lanterns|55 252 M fiddle|03405140|024-54 35-735 646-54 2---10 524-75 31-235 4-3212 0---12|D.ttDt
Intrigue|Behind the Seal|49 168 p harp|01025010|0---12-1 4-31---- --0-2-4- 5------- 3-4-51-- 0---4-31 1-21-010 0-------|..t...t.
Coronation|The First Crown|50 180 M brass|03405240|0--24--- 5-7-9--- 8--764-- 7------- 5---42-- 4-2-1--- 4--654-1 0-------|D...D...
Peace|Embers at Home|53 132 M harp|05231040|0-24-- 5--4-2 1--2-4 3----- 2-1-02 4-5-42 1---2- 0-----|......"""
R=32000
rng=np.random.default_rng(42)
voices=dict(horn=[1,.72,.36,.19,.09],pipe=[1,.16,.07],reed=[1,.3,.5,.1,.18,.04,.06],bow=[1,.63,.42,.3,.21,.17,.1],fiddle=[1,.55,.44,.28,.2,.13,.09,.07],brass=[1,.89,.76,.58,.41,.29,.21,.12],pad=[1,.38,.16,.08],harp=[1,.53,.27,.15])
@lru_cache(350)
def sample(k,n):
 t=np.arange(R*4,dtype='f')/R
 w=t*6.283185
 f=440*2**((n-69)/12)
 s=np.sin
 if k in ['D','t']:
  return (s(w*(54 if k=='D' else 132)-11*np.exp(-56*t))+.24*rng.normal(size=len(t))*np.exp(-65*t))*np.exp(-(7 if k=='D' else 15)*t)*(1-np.exp(-700*t))
 if k in ['wood','bell']:
  return sum(s(w*f*h)*np.exp(-t*g) *a for h,g,a in [(1,4 if k=='wood' else 1.1,1),(3.01,4,.34),(4.18,7,.14),(1.004,2,.33)])*(1-np.exp(-600*t))
 if k=='harp':return sum(s(w*f*h*(1+.0002*h))*a*np.exp(-t*(1.55+h*.72)) for h,a in enumerate(voices[k],1))*(1-np.exp(-650*t))
 z=w*f+.15*s(w*5.2)*np.minimum(1,t*3)+.55*np.exp(-30*t)
 return sum(a*(s(z*h)+.55*s(z*h*1.003)) for h,a in enumerate(voices[k],1))*(1-np.exp(-t/dict(pad=.37,bow=.14,horn=.09).get(k,.042)))*(.87+.13*s(w*.83))
def render(i,row):
 name,title,params,harmony,mel,pulse=row.split('|')
 root,tempo,mode,lead=params.split()
 scale=dict(m='023578a',M='024579b',d='023579a',p='013578a')[mode]
 def note(d):return int(root)+int(scale[d%7],16)+12*(d//7)
 beat=60/int(tempo)
 L=len(pulse)
 N=round(32*L*beat*R)
 mix=np.zeros((N,2),'f')
 mid=mido.MidiFile()
 tracks={}
 def add(k,b,n,d,g,p):
  ch=9 if k in 'Dt' else 10 if k=='bell' else list(program).index(k) if k in program else 0
  tracks.setdefault((k,ch),[]).extend([(b,n,int(min(118,35+g*220))),(b+d*.92,n,0)])
  x=sample(k,n)
  dur=min(len(x),round((d*beat+(.64 if k=='pad' else .18))*R))
  y=x[:dur].copy()
  tail=min(dur,round(R*(.72 if k=='pad' else .22)))
  y[-tail:]*=np.linspace(1,0,tail)
  y=y[:,None]*np.sqrt([1-p,p])*g*rng.uniform(.9,1.08)
  a=round((b*beat+rng.uniform(-.009,.009))*R)%N
  l=min(N-a,dur)
  mix[a:a+l]+=y[:l];mix[:dur-l]+=y[l:]
 program=dict(pad=48,harp=46,horn=60,pipe=75,reed=68,bow=42,fiddle=40,brass=61,wood=12,bell=14)
 for bar in range(32):
  section,r=divmod(bar,8)
  b=bar*L
  h=int(harmony[r])
  if h>4:h-=7
  a=[.75,.93,1.13,.77][section]
  for j in [-7,2,4]:
   add('pad',b,note(h+j),L,a*(.19 if j<0 else .071),.5+j*.028)
  for u in range(L):
   if section in [0,3] and u%2:continue
   if name=='War':
    add('bow',b+u,note(h-7+(4 if u%4==3 else 0)),.72,.19,.34)
   elif (u+i)%4!=1:
    add('wood' if name in ['Edo','Itza'] else 'harp',b+u,note(h+[0,4,7,2,4,9,7,4][(u+i*2)%8]),2,.105*a,.24+.46*(u%2))
  for u,k in enumerate(pulse):
   if k!='.' and (section in [1,2] or name=='War' or u==0 and r%2==0):
    add(k,b+u,36 if k=='D' else 41,1,a*(.39 if k=='D' else .21),.5)
  line=mel.split()[r]
  if section==1 and r<4:line=['0--4-3','2--1-0','-24-57','4-----'][r].ljust(L,'-')
  if section==3 and r in [1,3,7]:continue
  for u,x in enumerate(line):
   if x=='-':continue
   d=next((v-u for v in range(u+1,L) if line[v]!='-'),L-u)
   degree=int(x)+(7 if lead not in ['bow','brass','horn'] else 0)
   k=lead if section!=1 else ('pipe' if lead!='pipe' else 'bell')
   add(k,b+u,note(degree),d,.19*a,.59)
   if section==2 and u==0:add('bow' if degree>=7 else 'pipe',b,note(degree+(-7 if degree>=7 else 7)),L*.8,.105,.32)
 for (k,ch),events in tracks.items():
  tr=mid.add_track(k)
  tr.append(mido.MetaMessage('set_tempo',tempo=round(beat*2e6)))
  tr.append(mido.MetaMessage('time_signature',numerator=L,denominator=8))
  if ch!=9:tr.append(mido.Message('program_change',program=program[k],channel=ch))
  last=0
  for b,n,v in sorted(events):
   tick=round(b*240)
   tr.append(mido.Message('note_on',channel=ch,note=n,velocity=v,time=tick-last));last=tick
  tr.append(mido.MetaMessage('end_of_track',time=L*32*240-last))
 mid.save(name+'.mid')
 for j in range(2):
  t=np.arange(3*R)/R
  ir=rng.normal(size=len(t))*np.exp(-2.6*t)*(t>.028)
  wet=fftconvolve(mix[:,j],(.31*ir/np.linalg.norm(ir)).astype('f'))
  mix[:,j]+=wet[:N];mix[:len(wet)-N,j]+=wet[N:]
 mix=np.tanh(mix*(.175/np.sqrt(np.mean(mix**2))))
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','192k','-metadata','album=The Whispering Flames','-metadata','title='+name+' — '+title,'-metadata','track='+str(i+2),name+'.mp3'],input=mix.tobytes(),check=True)
 print(name,round(N/R),flush=True)
rows=score.splitlines()
for i,row in enumerate(rows):
 if not sys.argv[1:] or row.split('|')[0] in sys.argv[1:]:
  if row.startswith(('Grief|','War|')):subprocess.run([sys.executable,'cinematic.py',row.split('|')[0]],check=True)
  else:render(i,row)
