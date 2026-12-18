from pianist import *
def old(n):return np.load('../Refrain/stems/'+n+'.npy',mmap_mode='r')
def time(b,u=0):return round(R*(.21+(b*6+u)/4.5))
bar=4/3
piano=play_piano()
def curve(pts):return slew(piano,[(.21+k*bar,v) for k,v in pts])
q=read(Path('stems/ember-strings.wav'))
q=np.pad(q,((time(0),0),(0,0)))[:N]
q=spread(fx(q,72,'highpass'),1.08)
q*=curve([(0,23),(3.1,21),(4,16),(7,17),(8,18),(14,17),(15.88,19),(16,25),(22,24),(23.9,22),(24,17),(27,20),(31,16),(32,19),(39,18),(40,24),(47,23),(48,19),(51.8,18),(52,14),(55,12)])
m=Mix(N/R,135,.21)
for i,h in enumerate(progression):
 root,lo,mid,hi,inner=chords[h]
 k,r=divmod(i,8)
 t=i*bar
 if i in (0,1,24,25):continue
 amt=[.57,.82,.84,.42,.90,.97,.97][k]
 if i==2:amt=.39
 if i==3:amt=.36
 if 28<=i<=31:amt=.54
 if i>=52:amt=[.44,.34,.28,.21][i-52]
 duration=.73 if i in (7,23,47) else 1.22 if i!=55 else 2.04
 m.inst('Pedal','db',t+.036,root,duration,amt*.84,-.09,710)
 m.low('Below',t+.018,root,duration,amt*1.17)
 if i>=4:
  m.inst('Pedal','vc',t+.057,lo,duration,amt*.265,.38,1520)
 if 4<=i<24 or 26<=i<52:
  force=[.31,.53,.44,.28,.54,.51,.66][k]
  m.knock('Breath',t,.6*force,-.24)
  if r not in (3,7):m.knock('Breath',t+bar*.5,.34*force,.4)
  if r==3:m.knock('Breath',t+bar*5/6,.27*force,.36)
 # A soft horn sings the new phrase in the violin's shadow.
 if k in (2,5):
  for u,ns,d in sheets[i][0]:
   m.inst('Horn','hn',t+u/9,ns[0]-12,d/9,.219 if k==2 else .29,-.25,2420)
 elif 32<=i<40 or 48<=i<52:
  for u,ns,d in sheets[i][4]:
   m.inst('Horn','hn',t+u/9,ns[0]-12 if ns[0]>=56 else ns[0],d/9,.27 if i<40 else .34,-.21,2250)
  m.inst('Horn','hf',t,hi,1.08,.14,.27,1650)
 # An upper octave resonance marks the last note of selected phrases.
 if i in (3,11,27,35,51):
  m.inst('Top','hp',t+bar*.5+.036,72 if i<51 else 84,1.05,.118 if i<30 else .18,.33,3150)
 if i==55:m.inst('Top','hp',t+.072,69,2.4,.077,.32,2100)
bass=room(m.bus('Pedal')+m.bus('Breath'),.26,1.35,21)+m.bus('Below')
bass+=fx(old('foundation'),1600)*curve([(0,0),(7.8,0),(8,.16),(16,.24),(23.75,.2),(24,0),(28,.12),(32,.25),(40,.3),(48,.27),(51.9,.2),(52,0)])
air=room(m.bus('Horn')+m.bus('Top'),.31,1.54,17)
air+=old('voices')*.225+old('rhythm')*curve([(0,0),(31,0),(32,.12),(48,.168),(52,0)])
drums=old('drums')*curve([(0,0),(7,0),(8,.47),(16,.56),(23.78,.42),(24,0),(28,.17),(32,.70),(40,.77),(48,.87),(52,.52),(53,0)])
pulse=np.load('stems/ember-pulse.npy')
# Calibrate the new performance to the preceding piano-and-drums mix.
full=.087*(piano+q+bass*1.095+air+drums)+pulse
# Restore the depth of the preceding mix as the upper strings enter.
full+=signal.sosfiltfilt(signal.butter(2,89,fs=R,output='sos'),full,axis=0).astype('f')*curve([(0,.01),(2,.04),(6,.12),(52,.12),(55,.045)])
for i in range(0,56,2):
 sl=slice(time(i),time(i+2))
 print(i,*[round(float(rms(x[sl])),3) for x in [piano,q,bass,air,pulse,full]],flush=True)
def output(x,fn,title,target=-16.7,wav=True):
 x=fx(x,23,'highpass')
 taper(x,.024,1.02)
 x*=10**((target-LU(x))/20)
 peaks=maximum_filter1d(abs(x).max(1),2101)
 x*=uniform_filter1d(np.minimum(1,.824/(peaks+1e-8)),1600)[:,None]
 x*=10**((target-LU(x))/20)
 print(fn,LU(x),abs(x).max(),flush=True)
 credit=subprocess.check_output(['ffprobe','-v','error','-show_entries','format_tags=comment','-of','default=nw=1:nk=1','../Piano/Refrain-Piano.mp3'],text=True).strip()
 tags=['-metadata','album=The Whispering Flames','-metadata','title='+title,'-metadata','comment='+credit]
 cmd=['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-']+tags+['-b:a','320k',fn+'.mp3']
 if wav:cmd+=tags+['-c:a','pcm_s24le',fn+'.wav']
 subprocess.run(cmd,input=x.astype('<f4').tobytes(),check=True)
 return x
master=output(full,'Ember','The Fire Remembers • Ember')
output(full[:time(8)].copy(),'Opening','The Fire Remembers • First eight bars',-18,False)
peaks=np.array([rms(y) for y in np.array_split(master,320)])
tape={'wave':(peaks/peaks.max()*100).round().astype(int).tolist(),'parts':[[round(time(b)/R-.09,2),n] for b,n in [(0,'Piano call'),(2,'Second answer'),(3.5,'Violin enters'),(8,'Full pulse'),(16,'Violin lead'),(24,'Piano interlude'),(32,'Octave return'),(40,'The climb'),(48,'Final refrain'),(52,'Closing piano')]]}
Path('time.js').write_text('const tape='+json.dumps(tape)+';')
