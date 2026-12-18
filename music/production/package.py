from pathlib import Path
from paths import ALBUM, MASTERS, MUSIC, RELEASES
import numpy as np,mido,json,subprocess,zipfile
rows=[['Overture','The Whispering Flames'],['Trinara','The First Fire']]+[r.split('|')[:2] for r in (MUSIC/'album.py').read_text().split('"""')[1].splitlines()]
total=0
for row in rows:
 name,title=row
 m=mido.MidiFile(MASTERS/(name+'.mid'))
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',ALBUM/(name+'.mp3'),'-ar','44100','-f','f32le','-']),'f')
 t=len(x)/88200
 assert abs(m.length-t)<.1 and np.isfinite(x).all() and np.max(abs(x))<1 and np.std(x)>.06,(name,t,m.length)
 print(name,round(t,1),round(np.max(abs(x)),3))
 total+=t
 row.append(round(t))
print(total)
lists=dict(Master=list(range(len(rows))),Realms=list(range(2,13)),Events=list(range(13,19)),
 Reading=[18,7,10,5,12,1,14],Journey=[0,1,3,8,11,6,2,17],Conflict=[16,4,9,13,14],Festival=[15,11,3,6,17,18])
for label,ids in lists.items():
 (ALBUM/(label+'.m3u8')).write_text('#EXTM3U\n'+''.join(f'#EXTINF:{d},{n} — {t}\n{n}.mp3\n' for n,t,d in (rows[i] for i in ids)))
(MUSIC/'library.js').write_text('window.flamesMusic = '+json.dumps(dict(tracks=rows,lists=lists),ensure_ascii=False,indent=2)+';\n')
(MUSIC/'index.html').write_text(Path(__file__).with_name('player.html.in').read_text().replace('SOURCE_SCRIPT',(MUSIC/'source.js').read_text()).replace('TRACK_DATA',json.dumps(rows)).replace('PLAYLIST_DATA',json.dumps(lists)))
files = [MUSIC/'index.html', *sorted((MUSIC/'covers').glob('*.jpg'))]
files.extend(ALBUM/(label+'.m3u8') for label in lists)
for name, title, duration in rows:
 files.extend([ALBUM/(name+'.mp3'), MASTERS/(name+'.mid')])
RELEASES.mkdir(exist_ok=True)
with zipfile.ZipFile(RELEASES/'Whispering-Flames.zip','w',zipfile.ZIP_DEFLATED) as z:
 for path in files:
  z.write(path, path.relative_to(MUSIC))
