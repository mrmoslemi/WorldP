from pathlib import Path
import urllib.parse,subprocess,re,json,concurrent.futures
from paths import SAMPLES
cache=SAMPLES/'symph'
cache.mkdir(exist_ok=True,parents=True)
repo='sgossner/VSCO-2-CE'
def fetch(url,p):
 if not p.exists():
  subprocess.run(['curl','-fsSL','--max-time','60','--retry','2',url,'-o',str(p)+'.part'],check=True)
  Path(str(p)+'.part').rename(p)
def gather():
 fetch('https://api.github.com/repos/'+repo+'/git/trees/master?recursive=1',cache/'tree')
 tree=json.loads((cache/'tree').read_text())
 paths={}
 for k in tree['tree']:
  p=k['path']
  if not p.endswith('.wav'):continue
  # The solo violin labels use scientific pitch notation. Keep a separate
  # set of softly bowed samples for the exposed main-title phrases.
  soft=re.search(r'/Arco Vib/LLVln_ArcoVib_([A-G])([345])_p\.wav$',p)
  if soft:
   pitch=12*(int(soft[2])+1)+'C D EF G A B'.index(soft[1])
   if 55<=pitch<=81:paths[f'pv-{pitch}-1.wav']=p
  for key,folder,lo,hi,dyn in [
   ('sv','Solo Violin/Arco Vib',72,96,'1'),('vn','Violin Section/susVib',57,88,'12'),('va','Viola Section/susvib',49,72,'1'),('vc','Cello Section/susvib',38,67,'13'),('cs','Cello Section/spic',38,57,'2'),('vs','Violin Section/Spic',58,81,'2'),('hn','F Horn/sus',45,70,'23'),('tb','Tenor Trombone/sus',38,55,'2'),('ob','Oboe/Vib',60,79,'1'),('fl','Flute/susvib',65,91,'1'),('cl','Clarinet/susLong',53,75,'1'),('hp','Strings/Harp',45,86,'1'),('gl','Percussion/Glock',79,98,'1'),('db','Solo Contrabass/SusNV',28,43,'1'),('tr','Trumpet/sus',60,79,'3')]:
   if folder+'/' not in p:continue
   m=re.search(r'_([A-G])(#?)([0-7])[_\.]',p)
   if not m:continue
   n=24+12*int(m[3])+int(bool(m[2]))+'C D EF G A B'.index(m[1])
   v=re.search('_v(\\d)',p)
   v=v[1] if v else '1'
   if lo<=n<=hi and v in dyn:paths.setdefault(f'{key}-{n}-{v}.wav',p)
  if p.endswith(('BDrumNewhit_v6_rr1_Sum.wav','cymbal-crash1_ff_rr1.wav','Timpani1_Hit_v3_rr1_Sum.wav')):paths[p.split('/')[-1]]=p
 def get(item):
  name,p=item
  fetch('https://raw.githubusercontent.com/'+repo+'/'+tree['sha']+'/'+urllib.parse.quote(p),cache/name)
 print(len(paths),flush=True)
 with concurrent.futures.ThreadPoolExecutor(9) as ex:list(ex.map(get,paths.items()))
if __name__=='__main__':gather()
