import glob,array,subprocess,math
for f in glob.glob('*.ogg'):
 a=array.array('h',subprocess.check_output(['ffmpeg','-loglevel','error','-i',f,'-ar','24000','-ac','1','-f','s16le','-']))
 b=[int(10*math.log10(1+sum(x*x for x in a[i:i+2400])/2400)) for i in range(0,len(a),2400)]
 print(f,len(b)/10,min(b),max(b))
 for j in range(0,min(400,len(b)),100):print(j//10,''.join(' .:-=+*#%@'[max(0,9-(max(b)-x)//4)] for x in b[j:j+100]))
 print(sorted(range(len(b)),key=lambda i:-b[i])[:12])
