from render import *
a=[np.load(work/(s+'.npy'),mmap_mode='r') for s in sections]
print(sections)
for i in [*range(8),*range(8,24,4),24,26,28,30,32,36,40,44,*range(48,56)]:
 ix=slice(int(sec(i*6)*R),int(sec((i+1)*6)*R))
 print('%2d'%i,*(('%4.2f'%rms(x[ix]))for x in a),f'peak {abs(sum(x[ix] for x in a)).max():.1f}')
print('mono retention')
for s,x in zip(sections,a):print(s,round(rms(x.mean(1))/rms(x),2))
