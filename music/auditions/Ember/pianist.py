from compose import *
sys.path.insert(0,str(Path('../Depth').resolve()))
from session import *
performance=np.random.default_rng(6927)
N=3682879
def key(out,t,n,length,gain,layer,p,cutoff,release):
 choices=[k for k in ('pn3','pn5','pn7','pn9') if k in orch.banks and min(abs(m-n) for m,f in orch.banks[k])<=max(1,33-n)]
 family=min(choices,key=lambda k:(abs(int(k[2:])-layer),-int(k[2:]) if layer==7 else 0))
 rate,path=orch.obtain(family,n,0)
 r,x=orch.sample(path,family)
 y=playrate(x,r/R/rate,length+release)
 # Preserve hammer noise. Bring the sides slightly inward and keep each note audible in mono.
 c=np.corrcoef(y[:9000].T)[0,1]
 if c<-.14:
  y=y.copy();y[:,1]*=-1
 y=spread(y,.68 if n>54 else .50)
 y=normalize(fx(y,cutoff),.26)
 taper(y,.0018,release)
 st=round(R*(t-.006))
 M=min(len(y),N-st)
 out[st:st+M]+=panning(y[:M],p)*gain
def play_piano():
 g=np.zeros((N,2),'f')
 for i,bar in enumerate(sheets):
  r=i%8;block=i//8;turn=block in (2,5);high=32<=i<52
  amp=[.94,1.10,.88,.86,1.21,.97,1.25][block]
  amp*= [.94,.85,1.02,.91,1.05,.96,.93,.87][r]
  if i>=52:amp=[.91,.86,.80,.71][i-52]
  for staffno in [5,4]:
   lower=staffno==5
   for tick,nn,span in bar[staffno]:
    u=tick/2
    for chordpos,n in enumerate(nn):
     strength=1
     if lower:
      strength=.61 if tick==0 else .44
      if len(nn)>1:strength*=.77 if not chordpos else .69
      if i==0:strength*=.88
      layer=5 if high else 3
      length=min(6-u,span/2+1.18)/4.5
      rel=.28
     elif turn:
      strength=[.79,.52,.56,.78,.47,.42][int(u)]
      layer=7 if high and u in (0,3) else 5
      length=min(6-u,2.4)/4.5;rel=.17
     else:
      strength=(1.03 if tick==0 else 1.09 if tick==6 else .79 if span==2 else .90)
      if r in (0,2) and u==3:strength*=1.04
      if i==55 and chordpos:strength*=.58
      layer=9 if high and u in (0,3) else 7 if high or (block==1 and tick in [0,6]) else 3 if span==2 or i in (24,25,54,55) else 5
      # Keep the fourth and fifth notes distinct. Release the semitone before changing the bass.
      length=span/9 + (.058 if span<=4 else .115)
      rel=.105 if span==2 else .152
      if i in (0,2,8,10,26,32,34,48,50) and u==3:
       length-=.077;rel=.087
      if i in (1,9,33) and u==3:length=.335
     if i==55:length,rel=1.89,1.11
     if i in (23,47) and u==0 and lower:length=.82
     offset=performance.normal(0,.004)+(.014 if u==0 and not lower else 0)+chordpos*.012
     if i in (0,2,24,55) and not lower:offset+=.014
     if i>=52 and not lower:offset+=u*.005
     t=.21+(i*6+u)/4.5+offset
     filter_hz=2100 if lower else 4750 if high else 3720
     key(g,t,n,length,amp*strength*performance.uniform(.97,1.03),layer,(n-56)*.01,filter_hz,rel)
 return room(fx(g,51,'highpass'),.133,.87,18)
