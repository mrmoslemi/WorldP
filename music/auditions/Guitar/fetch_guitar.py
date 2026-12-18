"""Fetch the selected Meta Nylon Guitar CC0 recordings and verify git hashes."""
import urllib.parse,concurrent.futures as cf,subprocess,re,json,hashlib
from pathlib import Path
out=Path(__file__).resolve().parents[2]/'samples/guitar';out.mkdir(parents=True,exist_ok=True)
manifest=Path('guitar_sources.json')
if not manifest.exists():
 d=json.load(open(out/'tree')); jobs=[]
 for z in d['tree']:
  p=z['path']
  if '/meta-nylon-guitar/ogg/' not in p:continue
  _,s,v,name,_=p.split('/')[-1].split('_')
  n='C D EF G A B'.index(name[0])+12*(int(name[-1])+1)+('s' in name)
  k=['StringLowE','StringA','StringD','StringG','StringB','StringHighE'].index(s)
  fret=n-[40,45,50,55,59,64][k]
  if n%12 not in [0,2,4,5,7,8,9,11] or fret>[5,7,7,5,6,12][k] or v=='Vel03Pick' or (v=='Vel02Pick' and (k<4 or n>74)):continue
  jobs.append(['https://raw.githubusercontent.com/facebookincubator/Meta-open-sound/'+d['sha']+'/'+urllib.parse.quote(p),f'{k}-{n}-{v[4]}.ogg',z['sha']])
 manifest.write_text(json.dumps(jobs,indent=1))
def fetch(item):
 url,name,sha=item
 file=out/name
 if file.exists():return
 data=subprocess.check_output(['curl','-fsSL','--connect-timeout','14','--max-time','38','--retry','2',url])
 assert hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()==sha
 file.write_bytes(data);print(name,flush=True)
with cf.ThreadPoolExecutor(5) as pool:list(pool.map(fetch,json.load(open(manifest))))
