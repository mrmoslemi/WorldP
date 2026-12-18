"""Recorded drum strokes for the main title, from the VSCO 2 CE sample tree."""
import json, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from orchestra_samples import cache, fetch, repo

sets = {
 'lo': [f'VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_ff_{i}.wav' for i in [1,2,3]],
 'hi': [f'VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_f_{i}.wav' for i in [1,2,3]],
 'sn': [f'Percussion/Snare2-HitSN_v3_rr{i}_Sum.wav' for i in [1,2]],
 'wd': [f'Percussion/LogDrumLo_MedM_v2_rr{i}_Sum.wav' for i in [1,2]],
 'big': [f'Percussion/BDrumNewhit_v7_rr{i}_Sum.wav' for i in [1,2]],
 'sw': ['Percussion/susCymb1-cresc-Short_v1.wav'],
}
def samples():
 tree=json.loads((cache/'tree').read_text())
 root=f"https://raw.githubusercontent.com/{repo}/{tree['sha']}/"
 def get(p):
  f=cache/p.split('/')[-1]
  fetch(root+urllib.parse.quote(p),f)
  return f
 with ThreadPoolExecutor(6) as pool:
  result={k:list(pool.map(get,paths)) for k,paths in sets.items()}
 return result

if __name__=='__main__':print(samples())
