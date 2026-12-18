from render import *
from scipy.ndimage import maximum_filter1d,uniform_filter1d
from scipy.signal import resample_poly
import csv
prefix='The-Fire-Remembers'
weights={'theme':1.16,'foundation':.83,'rhythm':.83,'brass':.89,'keys':.94,'voices':.95,'drums':1.24}
mix=np.zeros((frames,2),'f')
for s,g in weights.items():
 x=np.load(work/(s+'.npy'))
 if s=='rhythm':x=filt(x,92,2,'highpass')
 if s=='theme':x=filt(x,135,2,'highpass')
 if s=='brass':x=filt(x,73,2,'highpass')
 if s=='drums':x[:,0]*=1.025
 mix+=x*g
# Keep low frequencies centered and allow natural room tails in the stereo recording.
del x
mix=filt(mix,32,2,'highpass')
sides=filt((mix[:,0]-mix[:,1])*.5,116)
mix[:,0]-=sides;mix[:,1]+=sides
# Slight broad low-mid reduction. No delay or reverb sends.
mix-=.155*filt(mix,[210,460],2,'bandpass')
# Small rides over the 56 bars lift the exposed instruments, preserving the break.
marks=[0,1,3,6,8,12,16,22,23.96,24.3,25.9,28,31,32,40,47,48,51,52,53,54,55,56]
values=[1.29,1.27,1.23,1.12,1.03,1,.95,.93,.91,1.26,1.34,1.16,1.04,.98,.955,.94,.98,1,1.02,1.23,1.28,1.33,1.3]
mix*=np.interp(np.arange(frames),[R*sec(b*6) for b in marks],values).astype('f')[:,None]
# Gentle linked stereo compression and transient ceiling.
loud=np.sqrt(np.maximum(1e-6,uniform_filter1d(np.mean(mix.astype('d')**2,axis=1),int(.24*R))))
mix*=np.minimum(1,(1.05/loud)**.31)[:,None]
mix[-R:]*=np.linspace(1,0,R)[:,None]
def ff(x):
 return ['ffmpeg','-hide_banner','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','2','-i','-']
def measure(x):
 cmd=ff(x);cmd[4]='info'
 p=subprocess.run(cmd+['-af','ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True)
 out=p.stderr.decode()
 return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',out)[-1])
mix*=10**((-16.5-measure(mix))/20)
peak=maximum_filter1d(np.max(abs(mix),axis=1),int(R*.038))
lim=uniform_filter1d(np.minimum(1,.83/(peak+1e-8)),int(R*.028))
print('peak reduction dB',20*np.log10(lim.min()))
mix*=lim[:,None]
print('final',measure(mix),frames/R)
credit='Original arrangement with Sonatina Symphonic Orchestra by Mattias Westlund and contributors (CC Sampling Plus 1.0, https://github.com/peastman/sso), Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0 https://creativecommons.org/licenses/by/3.0/), VSCO 2 CE by Versilian Studios (CC0). Samples edited and mixed.'
tags=['-metadata','album=The Whispering Flames','-metadata','title=The Fire Remembers — Main Titles','-metadata','comment='+credit]
subprocess.run(ff(mix)+tags+['-c:a','pcm_s24le',prefix+'.wav']+tags+['-b:a','320k',prefix+'.mp3'],input=mix.astype('<f4').tobytes(),check=True)
# Waveform columns for the player, with movement cues.
def profile(u):
 return np.array([rms(x) for x in np.array_split(u,320)])
peaks=profile(mix)
tape={'wave':(peaks/peaks.max()*100).round().astype(int).tolist(),'parts':[[round(float(sec(j*6)-.16),2),n] for j,n in [(0,'First call'),(8,'The pulse'),(16,'Horns'),(24,'Piano'),(32,'The return'),(48,'High strings'),(52,'Last ember')]]}
Path('time.js').write_text('const tape='+json.dumps(tape)+';')
for a,b in [(0,2),(2,8),(8,16),(16,24),(24,26),(26,32),(32,40),(40,48),(48,52),(52,56)]:print('bars',a,b,round(sec(a*6),2),round(20*np.log10(rms(mix[int(sec(a*6)*R):int(sec(b*6)*R)])),2))
