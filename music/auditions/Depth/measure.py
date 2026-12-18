from pathlib import Path
import numpy as np,subprocess,re,json,csv,sys
from scipy import signal
from scipy.fft import rfft,rfftfreq
tmp=Path(__file__).resolve().parent/'.cache'
tmp.mkdir(exist_ok=True)
dl=Path('recordings')
music={'ours':Path('../Guitar/Refrain-Guitar.mp3'),'violin':Path('../Refrain/Refrain.mp3')}
for tag,name in [('got','Game-of-Thrones.mp3'),('last','The-Last-of-Us.mp3'),('sails','Goodbye.mp3')]:
 if (dl/name).is_file():music[tag]=dl/name
if Path('Refrain-Depth.mp3').exists():music['new']=Path('Refrain-Depth.mp3')
R=24000
def decode(f):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(f),'-vn','-ar',str(R),'-ac','2','-f','f32le','-']),'<f4').reshape(-1,2)
def db(x):return 10*np.log10(x+1e-14)
def get(tag):
 p=tmp/(tag+'.npy')
 if not p.exists() or p.stat().st_mtime < music[tag].stat().st_mtime:np.save(p,decode(music[tag]))
 return np.load(p,mmap_mode='r')
def loud(f):
 out=subprocess.run(['ffmpeg','-hide_banner','-i',str(f),'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True,check=True).stderr.decode()
 return [float(re.findall(k+r':\s+([-\d\.]+)',out)[-1]) for k in ['I','LRA','Peak']]
edges=[20,45,90,160,320,640,1500,3500,10000]
def powers(x):
 # Welch estimate at 2.5 Hz resolution with 75% overlap. Analyze both channels.
 w=9600;h=w//4
 m=(x[:,0]+x[:,1])*.5;s=(x[:,0]-x[:,1])*.5
 def frames(v):return np.lib.stride_tricks.sliding_window_view(v,w)[::h]
 wind=signal.windows.hann(w,sym=False).astype('f')
 p=[]
 for source in [m,s]:
  a=frames(source)
  vals=[]
  for j in range(0,len(a),200):
   z=np.abs(rfft(a[j:j+200]*wind,axis=1))**2/(w*(wind**2).sum()/2)
   vals.append(np.stack([z[:,int(l/2.5):int(r/2.5)].sum(1) for l,r in zip(edges,edges[1:])],axis=1))
  p.append(np.concatenate(vals))
 return np.stack(p,axis=1)
def measures(x):
 p=x.sum(1).mean(0);total=p.sum()
 if total<=1e-14:return [-140.0]+[None]*12
 mid,side=x.sum(2).mean(0)
 return np.round(np.array([db(total),db(p[:2].sum()/total),db(p[:3].sum()/total),db(side/mid),db(x[:,1,:3].sum()/x[:,0,:3].sum()),*db(p/total)],dtype=float),1).tolist()
def onsets(x):
 v=x.mean(1)
 z=np.abs(rfft(np.lib.stride_tricks.sliding_window_view(v,1200)[::240]*np.hanning(1200).astype('f')))
 d=np.maximum(0,np.diff(np.log(1+z*2),axis=0)).mean(1)
 f=np.minimum(d,np.quantile(d,.99));f-=f.mean()
 m=signal.correlate(f,f);m=m[len(f)-1:];m/=m[0]
 pk=signal.find_peaks(m[:520],distance=8)[0];k=sorted([int(i) for i in pk if i>12],key=lambda t:-m[t])[:9]
 return [(i,round(float(m[i]),2)) for i in k],d
def run():
 final={}
 for tag,path in music.items():
  x=get(tag);p=powers(x);l=loud(path);o,d=onsets(x)
  np.save(tmp/(tag+'-powers.npy'),p);np.save(tmp/(tag+'-attack.npy'),d)
  print(tag,round(len(x)/R,3),l,o)
  print('sec  RMS<90<160 S/M S/Mlow 20 45 90 160 320 640 1500 3500')
  print('ALL',measures(p))
  for j in range(0,len(p),100):
   if len(p[j:j+100])>8:print('%3d'%(j//10),' '.join(('%5.1f'%m if m is not None else ' - ') for m in measures(p[j:j+100])))
  final[tag]={'file':str(path),'duration':len(x)/R,'r128':l,'whole':measures(p),'first':measures(p[:97]),'seconds':[measures(p[j:j+10]) for j in range(0,len(p),10)]}
 Path('measurements.json').write_text(json.dumps(final,indent=1))
 with open('Bands.csv','w') as f:
  w=csv.writer(f);w.writerow(['Recording','s','RMS/dBFS','20-90Hz dB rel total','20-160Hz dB rel total','side/mid dB','side/mid dB under 160']+[f'{a}-{b}Hz dB rel total' for a,b in zip(edges,edges[1:])])
  for tag,row in final.items():
   label={'got':'Game of Thrones','sails':'Dark - Goodbye','ours':'Refrain - Guitar','violin':'Refrain - Violin','last':'The Last of Us','new':'Refrain - Depth'}[tag]
   for i,z in enumerate(row['seconds']):w.writerow([label,i,*[round(float(k),1) if k is not None else None for k in z]])
if __name__=='__main__':run()
