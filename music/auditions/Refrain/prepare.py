"""Rebuild sample cache from pinned sources. Run from this directory with Python 3 and FFmpeg.
Requires numpy, scipy and mido. Then run render.py, master.py, export.py in order.
"""
from pathlib import Path
import json,hashlib,subprocess,concurrent.futures as cf
folder=Path(__file__).resolve().parents[2]/'samples'
Path('stems').mkdir(parents=True,exist_ok=True)
def cache(entry):
 name,(url,hashcode)=entry
 path=(folder/'symph' if 'VSCO-2-CE/' in url else folder/'hall')/name
 path.parent.mkdir(parents=True,exist_ok=True)
 def valid(v):return hashlib.sha1(f'blob {len(v)}\0'.encode()+v).hexdigest()==hashcode
 if path.exists() and valid(path.read_bytes()):return
 data=subprocess.check_output(['curl','-fsSL','--max-time','90','--retry','3',url])
 if not valid(data):raise ValueError(name)
 path.write_bytes(data)
with cf.ThreadPoolExecutor(4) as pool:list(pool.map(cache,json.load(open('sources.json')).items()))
