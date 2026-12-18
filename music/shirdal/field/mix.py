import array,math,random,subprocess
random.seed(37)
R=24000
def read(name):
 return array.array('h',subprocess.check_output([
  'ffmpeg','-loglevel','error','-i',name+'.ogg','-ar',str(R),'-ac','1','-f','s16le','-'
 ]))
o,c,e=map(read,['Eurasian_eagle-owl','Sandhill_crane','Bald_eagle'])
L,Rt=[array.array('f',[0])*R*29 for _ in range(2)]
def call(t,side,src,start,end,speed,level,fade=.08):
 a=src[int(start*R):int(end*R)]
 gain=level/max(map(abs,a))
 n=int((len(a)-2)/speed)
 f=min(n*.35,fade*R)
 for i in range(n):
  x=i*speed;j=int(x)
  v=(a[j]+(a[j+1]-a[j])*(x-j))*gain*min(1,i/f,(n-i)/f)
  k=int(t*R)+i
  L[k]+=v*(1-side*.33)
  Rt[k]+=v*(1+side*.33)
for i,t in enumerate([0,5,10,15,20,25]):
 for s in [-1,1]:
  start= [16,28,40,53,68,16][i]+(.32 if s==1 else 0)
  call(t,s,o,start,start+min(6,28-t),1,.044,1)
def bill(t,s,n):
 for i in range(n):
  x=random.uniform(.25,4)
  call(t,s,c,x,x+.019,random.uniform(1,1.42),.29-i*.033,.002)
  call(t+.002,s,c,x,x+.022,.39,.19,.007)
  t+=random.uniform(.069,.129)
A=-1;B=1
bill(1,A,3)
call(1.23,A,o,6.42,7.66,.61,.53)
call(1.63,A,c,.03,.69,.46,.43)
call(3.01,A,e,.89,1.15,.62,.36)
bill(3.88,B,2)
call(4,B,e,.02,.83,.68,.46)
call(4.91,B,c,3.21,4.24,.74,.34)
call(5.96,B,e,1.24,1.57,.79,.41)
call(6.39,A,c,1.17,2.54,.48,.72,.041)
call(6.44,A,o,14.74,15.92,.68,.56)
bill(8.44,A,4)
call(8.58,B,e,.86,1.99,.72,.62)
call(9.92,B,c,4.56,5.27,.69,.42)
bill(12.02,B,2)
call(12.31,B,c,2.64,3.32,.68,.37)
call(13.24,B,e,.12,1.19,.76,.53)
call(14.55,B,o,26,27.23,.91,.32)
call(16.33,A,o,37.97,39.14,.55,.55)
call(16.73,A,c,.06,.47,.49,.42)
bill(18.9,B,2)
call(19.17,B,e,1.18,2.41,.7,.61)
call(20.64,B,c,3.99,5.85,.78,.43)
call(22.91,A,o,51.12,52.46,.63,.54)
bill(23.95,A,3)
call(24.47,A,c,.43,1.83,.444,.56)
call(25.71,A,o,66.27,67.64,.58,.41)
for ch,other in [(L,Rt),(Rt,L)]:
 for delay,g in [(.082,.106),(.171,.078),(.285,.048),(.391,.027),(.567,.019)]:
  d=int((delay+random.uniform(-.009,.009))*R)
  low=0
  for i in range(d,len(ch)):
   low+=.35*(other[i-d]-low);ch[i]+=low*g
raw=array.array('h',(int(26700*math.tanh(1.7*x)) for pair in zip(L,Rt) for x in pair))
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','24000','-ac','2','-i','-','-af','highpass=f=52,afade=t=out:st=27:d=2,loudnorm=I=-18:TP=-1.5:LRA=10','-ar','48000','-metadata','copyright=CC BY-SA 4.0 | Michal Noga, NPS | edited and mixed for Shirdal','../Wild-flight.wav'],input=raw.tobytes(),check=True)
