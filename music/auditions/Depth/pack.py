from contrast import *
from session import LU,taper,read,finish
from scipy import signal
from urllib.parse import quote
labels=dict(got='Game of Thrones',last='The Last of Us',sails='Dark · Goodbye',ours='Refrain · Guitar',violin='Refrain · Violin',new='Refrain · Depth')
def summ(p):
 return [round(float(100*(p[:,:,:2].sum()/p.sum())),2),round(float(100*p[:,:,3:5].sum()/p.sum()),1),round(float(measures(p)[3]),1)]
def human(x):return [round(float(v),1) for v in x]
def stats(tag):
 x=get(tag);p=powers(x)
 return dict(title=labels[tag],whole=summ(p),intro=summ(p[:97]),r128=loud(music[tag]),duration=len(x)/R)
def clips():
 whole={k:stats(k) for k in music}
 data=[]
 for tag,f,a,d in [windows[-1]]+windows[:3]:
  orig=music[tag]
  paths=[orig,Path(f+'.mp3'),Path(f+'-Bed.mp3')]
  row=dict(offset=a,length=d,stem=f,tag=tag,clips=[])
  for i,path in enumerate(paths):
   offset=a if i==0 else 0
   x=decode(path)[round(offset*R):round((offset+d)*R)]
   power=powers(x)
   level=LU(signal.resample_poly(x,2,1))
   wave=np.array([rms1(k) for k in np.array_split(x,330)])
   tape=[round(float(i)) for i in (wave/wave.max())**.66*100]
   # Band share for the exact listening window uses the integrated energy of all frames.
   row['clips'].append(dict(url=path.as_uri() if path.is_absolute() else str(path),offset=offset,lufs=level,bands=summ(power),wave=tape))
  data.append(row)
 Path('analysis.js').write_text('const data='+json.dumps(data,ensure_ascii=False)+', comparison='+json.dumps(whole,ensure_ascii=False)+';')
 for k in whole:print(k,whole[k])
 for v in data:print(v['tag'],[(z['lufs'],z['bands']) for z in v['clips']])
def rms1(x):return np.sqrt((x*x).mean())
def ab():
 a=read(music['ours']);b=read(music['new'])
 sounds=[]
 for t in (5.483,42.817):
  for j,x in enumerate([a,b]):
   piece=x[round(t*48000):round((t+10.6667)*48000)].copy()
   piece=taper(piece,.025,.18)
   piece*=10**((-18-LU(piece))/20)
   sounds.extend([piece,np.zeros((28800 if j==1 else 14400,2),'f')])
 z=np.vstack(sounds)
 finish(z,'Before-After','Refrain • Original then depth, twice',-18)
music['new']=Path('Refrain-Depth.mp3')
clips()
ab()
