from measure import *
windows=[('got','Thrones',.28,25.41),('last','Last-of-Us',24.05,27.96),('sails','Goodbye',72.45,27.58),('ours','Refrain-Depth',0,76.726)]
def compare():
 for tag,f,a,d in windows:
  if not Path(f+'.mp3').is_file():continue
  for k,x in [('original',get(tag)[int(a*R):int((a+d)*R)]),('study',decode(f+'.mp3')[:int(R*d)])]:
   p=powers(x)
   print(tag,k,' '.join('%.1f'%n for n in measures(p)))
   print('  ', ' '.join('%.0f/%.0f'%(measures(p[j:j+30])[0],measures(p[j:j+30])[1]) for j in range(0,len(p),30)))
if __name__=='__main__':compare()
