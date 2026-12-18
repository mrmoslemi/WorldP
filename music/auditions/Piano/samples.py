from pathlib import Path
import urllib.parse,json,hashlib,subprocess,concurrent.futures as cf
hall=Path(__file__).resolve().parents[2]/'samples/hall'
hall.mkdir(parents=True,exist_ok=True)
idx=Path('samples.json')
if not idx.exists():
 tree=json.load(open(hall.parent/'SalamanderGrandPiano.tree'))
 jobs={}
 for i in tree['tree']:
  f=i['path']
  for n in range(39,73,3):
   for v in [3,5,7,9]:
    if f=="Samples/"+{0:'C',3:'D#',6:'F#',9:'A'}[n%12]+str(n//12-1)+'v'+str(v)+'.flac':
     jobs[f'pn{v}_{n}.flac']=['https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/'+tree['sha']+'/'+urllib.parse.quote(f),i['sha']]
 idx.write_text(json.dumps(jobs,indent=2))
def fetch(item):
 name,(url,sha)=item
 path=hall/name
 def check(x):return hashlib.sha1(f'blob {len(x)}\0'.encode()+x).hexdigest()==sha
 if path.exists() and check(path.read_bytes()):return
 data=subprocess.run(['curl','-fsSL','--connect-timeout','6','--max-time','15','--retry','1',url],capture_output=True).stdout
 if check(data):path.write_bytes(data); print(name,flush=True)
 else:print('unavailable',name)
with cf.ThreadPoolExecutor(5) as pool:list(pool.map(fetch,json.load(open(idx)).items()))
