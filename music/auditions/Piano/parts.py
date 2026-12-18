"""The Fire Remembers • Refrain. Concert pitch, piano and string quartet."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path('../Guitar').resolve()))
from arrange import plucks,sheets,A,B,tempi,progression
# The violin takes the lead twice. Give each arpeggio's first note to the left hand.
for j,h in enumerate(progression):
 if j//8 in (2,5):
  _,notes,_=sheets[j][4].pop(0)
  sheets[j][5]=[(0,notes,12)]
if __name__=='__main__':
 code=Path('../Refrain/studio_score.py').read_text().split("engrave('Studio/Opening")[0]
 code=code.replace("from score import sheets,tempi","").replace("The Fire Remembers — Refrain","The Fire Remembers — Piano & Strings").replace("if p in [1,2,3,4] and not (p==4 and (24<=b<=27 or b>=52))","if p in [1,2,3]").replace("p==4 and (24<=b<32 or b>=52)","p==4 and b//8 not in (2,5)")
 exec(code)
 engrave('Refrain-Piano',56)
