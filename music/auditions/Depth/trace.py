from measure import *
NAMES='C C# D Eb E F F# G Ab A Bb B'.split()
def note(f):
 n=int(np.rint(69+12*np.log2(f/440)));return NAMES[n%12]+str(n//12-1)
def line(tag,t,step,n,win=.29):
 x=get(tag)
 d=np.load(tmp/(tag+'-attack.npy'))
 for j in range(n):
  a=t+j*step
  y=x[int(R*max(0,a+(step-win)/2)):int(R*(a+(step+win)/2))]
  p=np.sqrt((abs(rfft(y*np.hanning(len(y))[:,None],n=R*2,axis=0))**2).sum(1))[:4400]
  peaks=signal.find_peaks(p,distance=14)[0];peaks=peaks[peaks>47];peaks=peaks[np.argsort(-p[peaks])]
  b=d[int(max(0,a-.05)*100):int(100*(a+step-.05))]
  strongest=np.argmax(b)/100+a-.05
  print(f'{a:5.2f} {strongest:6.2f} {b.max()*100:3.0f} {max(p)*4/len(y):4.2f}', ' '.join(f'{note(k/2):3s}{k/2:5.0f} {20*np.log10(p[k]/p.max()):3.0f}' for k in peaks[:7]))
if __name__=='__main__':line(sys.argv[1],*map(float,sys.argv[2:4]),int(sys.argv[4]),*map(float,sys.argv[5:]))
