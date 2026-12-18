# Run with Python 3, numpy, scipy, mido and ffmpeg
import subprocess, sys
from pathlib import Path
# place, title, tonic, eighths per minute, scale, lead, harmony, opening and answering figures, pulse
score="""Aaren|Voices Beyond the Gate|50 144 m horn|05630450|0--4-3 2--1-0 4-5-7- 4----- 5-43-2 3--210 1-2-1- 0-----|D..t..
Turan|The River Opens|55 198 d pipe|03403140|024-56 7-6-4- 3-2102 4----- 765-42 3-4-32 1--2-1 0---24|D.t.Dt
Kemet|The Living Heir|50 160 p reed|01054310|0--1214- 5-4-31-- 2--1-01- 0------- 7-54-3-- 4-3-21-- 1--2101- 0-------|D..t.Dt.
Aksara|The Missing Witness|52 174 m wood|02530410|0-2-4- 7----- --5-42 ------ 2-1-02 5---4- 31-2-1 0-----|D...t.
Alba|An Oath for Hera|53 192 M horn|04305140|0-2-4--- 1-4-6--- 7--654-3 2------- 5-42-0-- 1-35-3-- 4--321-- 0-------|D...D.t.
Suyin|Bells to Mend the Sky|55 150 M bell|05234030|7-42-4 5--20- 24-7-9 7----- 4-5-42 1--4-2 32-1-2 0-----|......
Tala|Between Earth and Sky|48 168 d pipe|03065340|0---4- 5-7--- 4---20 1----- 5--7-9 8-7-54 4--2-1 0-----|D..D.t
Itza|The False Sunrise|51 222 p wood|01061040|01-04-31 0-1-53-- 4-31-010 6---4--- 1-4-51-4 0-64-31- 4--3101- 0-------|D.tD.tD.
Intara|Killa’s First Sky|57 138 m pipe|05263450|7---54 2--024 4-7-98 7----- 3--5-7 6-42-1 2-4-2- 0-----|D.....
Edo|A Basket of Water|53 216 M harp|03150430|02424- 53-235 4-2-10 2---45 7-4240 1-4-64 32-132 0---02|D.t.tD
Gora|Twenty-One Dawns|50 132 d bell|06302310|9--7-4 6--4-2 3-210- 0----- 2-4-7- 5-3-20 1--2-1 0-----|D....t
War|The Eleven Banners|48 260 m brass|00056340|0-00-434 0--2-34- 7-76-54- 2---1--- 6-66-432 3--4-54- 4-321-21 0---0-00|D.DtDDtD
Grief|A Place Left Empty|50 120 m bow|05432540|4---32 0----- 1--210 3----- 2--4-5 4-21-- 1---2- 0-----|......
Celebration|Feast of Lanterns|55 252 M fiddle|03405140|024-54 35-735 646-54 2---10 524-75 31-235 4-3212 0---12|D.ttDt
Intrigue|Behind the Seal|49 168 p harp|01025010|0---12-1 4-31---- --0-2-4- 5------- 3-4-51-- 0---4-31 1-21-010 0-------|..t...t.
Coronation|The First Crown|50 180 M brass|03405240|0--24--- 5-7-9--- 8--764-- 7------- 5---42-- 4-2-1--- 4--654-1 0-------|D...D...
Peace|Embers at Home|53 132 M harp|05231040|0-24-- 5--4-2 1--2-4 3----- 2-1-02 4-5-42 1---2- 0-----|......"""

if __name__ == '__main__':
 music = Path(__file__).resolve().parent
 for script, args in [('cinematic.py', sys.argv[1:]), ('package.py', [])]:
  subprocess.run([sys.executable, music/'production'/script, *args], cwd=music, check=True)
