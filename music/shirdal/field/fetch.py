import glob,re,subprocess,concurrent.futures
def get(p):
 m=re.search('//upload[^" ]+?\\.(?:ogg|oga|wav)',open(p).read())
 if not m:return
 u='https:'+m[0].replace('transcoded/','');f=p.split('.')[0]
 open(f+'.url','w').write(u)
 for url,file in [(u,f+'.ogg'),('https://commons.wikimedia.org/wiki/File:'+u.split('/')[-1],f+'.info')]:
  subprocess.run(['curl','-Ls','--max-time','20',url,'-o',file])
with concurrent.futures.ThreadPoolExecutor(8) as t:list(t.map(get,glob.glob('*.html')))
