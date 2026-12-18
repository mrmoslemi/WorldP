"""Render fingerstyle guitar, with violin, viola and cello from MuseScore's Muse Strings export."""
from arrange import *
import numpy as np,mido,subprocess,re,json
from scipy.signal import butter,sosfilt,resample_poly
from scipy.io.wavfile import read
from scipy.ndimage import uniform_filter1d
from functools import lru_cache
cache=Path('../../samples/guitar')
R=48000
lead=.21
def sec(b,t=0):return lead+(b*6+t)/4.5
N=len(np.load('../Refrain/stems/drums.npy',mmap_mode='r'))
rng=np.random.default_rng(413)
def rms(x):return np.sqrt((x*x).mean()+1e-14)
def filter_audio(x,hz,kind='lowpass'):return sosfilt(butter(2,hz,fs=R,btype=kind,output='sos'),x,axis=0).astype('f')
@lru_cache(None)
def grab(k,n,a):
 f=cache/f'{k}-{n}-{a}.ogg'
 v=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(f),'-t','4','-ar',str(R),'-f','f32le','-ac','1','pipe:']),'<f4').copy()
 v-=v.mean()
 i=max(0,np.argmax(abs(v)>.045*abs(v).max())-220);v=v[i:]
 # Estimate pitch center including strong second harmonics. Keep the attack's natural pitch fall.
 z=v[1000:31500]
 spec=np.abs(np.fft.rfft(z*np.hanning(len(z)),R*4))
 hz=440*2**((n-69)/12)
 freqs=hz*2**(np.arange(-32,33)/1200)
 energy=sum(np.interp(freqs*4*h,np.arange(len(spec)),spec)**1.4/h**.6 for h in range(1,5))
 shift=(np.argmax(energy)-32)*.85
 v=v/max(.095*np.max(np.abs(v)),rms(v[:int(R*.325)]))
 return v,shift
def guitar(bars):
 out=np.zeros((N,2),'f')
 used={}
 for b,t,n,d,k,g,voice in reversed(plucks):
  if b>=bars:continue
  # The thumb leads slightly. The repeated note is lighter and shorter.
  start=sec(b,t)+rng.normal(0,.004)+(.011 if voice==4 and not t else 0)+(.004 if t==2 else 0)
  first=int(start*R)
  bridge=b//8 in (2,5)
  strength=([.71,.89,.76,.72,1.08,.85,1.14][b//8] if bars>8 else .86)
  if b>=52:strength=.67 if b<55 else .55
  pick=int((b>=32 and b<52 and not bridge and k>=4 and g>.86) or (b in (9,11,13) and t==0 and k>=4))
  x,detune=grab(k,n,1+pick)
  speed=2**((rng.normal(0,1.15)-detune)/1200)
  dur=d/4.5 + (.19 if voice==5 else .105)
  if bridge:dur=.665
  if t==0 and b%8 in (0,2,4) and not bridge:dur=.416
  if b==bars-1:dur=2.74
  if b==51 and t==3:dur=.63
  limit=used.get(k,N)
  size=min(int(dur*R),limit-first+int(.019*R),int((len(x)-1)/speed),N-first)
  assert size>0
  used[k]=first
  y=np.interp(np.arange(size)*speed,np.arange(len(x)),x)
  q=np.arange(size)/R
  release=min(size/R*.33,.064 if size/R<.45 else .15 if size/R<1 else .52)
  y*=np.sin(np.minimum(q/.0018,1)*np.pi/2)*np.minimum(1,(size/R-q)/release)**1.45
  y=filter_audio(y,4100 if k<=2 else 6300 if pick else 7300)
  gain=g*strength*rng.uniform(.967,1.036)*(.92 if pick else 1)
  if k<=2 and bridge:gain*=.77
  pan=(k-2.5)*.032
  out[first:first+size]+=y[:,None]*gain*np.sqrt([1-pan,1+pan])
 return filter_audio(out,61,'highpass')
def envelope(pts):
 return np.interp(np.arange(N),[sec(b)*R for b,g in pts],[g for b,g in pts]).astype('f')[:,None]
def strings():
 r,x=read(Path('../Guitar/stems/strings.wav'))
 x=resample_poly(x.astype('f'),R//300,r//300,axis=0)
 x=np.pad(x,((int(R*lead),0),(0,0)))[:N]
 x=filter_audio(x,83,'highpass')
 x*=1/rms(x[int(sec(32)*R):int(sec(40)*R)])
 return x*envelope([(4,.53),(7.7,.58),(8,.51),(15.8,.47),(16,.99),(23.65,.96),(24,.36),(28,.57),(32,.54),(39.88,.5),(40,1.05),(47.9,.94),(48,.53),(51.8,.54),(52,.33)])
def save(x,stem,title,target):
 x=x.copy()
 x[-R:]*=np.linspace(1,0,R)[:,None]
 x*=.75/abs(x).max()
 cmd=['ffmpeg','-hide_banner','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-']
 def measure(z):
  p=subprocess.run(cmd+['-af','ebur128=peak=true','-f','null','-'],input=z.astype('<f4').tobytes(),capture_output=True,check=True)
  return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',p.stderr.decode())[-1])
 x*=10**((target-measure(x))/20)
 if abs(x).max()>.81:x=.89*np.tanh(x/.89)
 credit='Meta Open Sound, Meta Nylon Guitar (CC0), fingerpicked and picked samples. '+('Strings from Muse Strings. Additional orchestral sounds from Sonatina Symphonic Orchestra (CC Sampling Plus 1.0, Mattias Westlund and contributors, github.com/peastman/sso), VSCO 2 CE (CC0). Samples edited and mixed.' if stem=='Refrain-Guitar' else '')
 tags=['-metadata','album=The Whispering Flames','-metadata','title='+title,'-metadata','comment='+credit]
 subprocess.run(cmd+['-loglevel','error']+tags+['-c:a','pcm_s24le',stem+'.wav']+tags+['-b:a','320k',stem+'.mp3'],input=x.astype('<f4').tobytes(),check=True)
 print(stem,measure(x),len(x)/R,abs(x).max())
 return x
dry=guitar(8)
save(dry[:int((sec(8)+1.62)*R)],'Guitar-Hook','Refrain • Solo guitar',-18)
g=guitar(56)
st=strings()
mix=g+st
# Keep the solo instrument close. Reinforce only the outer beats and the late orchestral return.
def bed(s):return np.load('../Refrain/stems/'+s+'.npy',mmap_mode='r')[:N]
mix+=bed('drums')*envelope([(0,0),(7,0),(8,.46),(16,.57),(23.9,.53),(24,0),(28,.15),(32,.74),(40,.76),(48,.89),(52,.52),(53,0)])
mix+=bed('foundation')*envelope([(0,0),(7,0),(8,.21),(16,.3),(23.9,.31),(24,0),(28,.1),(32,.29),(40,.39),(48,.33),(51.9,.29),(52,0)])
mix+=bed('brass')*envelope([(0,0),(16,.13),(23.8,.18),(24,0),(32,.17),(40,.25),(47.8,.24),(48,.13),(52,0)])
mix+=bed('voices')*.225
mix+=bed('rhythm')*envelope([(0,0),(31,0),(32,.11),(48,.15),(52,0)])
mix=save(mix,'Refrain-Guitar','Refrain • Guitar and orchestra',-16.5)
print('part levels')
for b in range(0,56,4):
 q=slice(int(sec(b)*R),int(sec(b+4)*R))
 print(b,*[round(float(rms(x[q])),3) for x in [g,st,mix]])
peaks=np.array([rms(x) for x in np.array_split(mix,320)])
tape={'wave':(peaks/peaks.max()*100).round().astype(int).tolist(),'parts':[[round(sec(j)-.1,2),n] for j,n in [(0,'Nylon guitar'),(4,'Low strings'),(8,'The pulse'),(16,'Violin lead'),(24,'Guitar alone'),(32,'The return'),(48,'Full ensemble'),(52,'Closing guitar')]]}
Path('time.js').write_text('const tape='+json.dumps(tape)+';')
