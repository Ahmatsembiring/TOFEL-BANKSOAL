from layout import *
from PIL import Image
import numpy as np
for i,p,n,margin,end in [(3,12,16,308,2000),(3,13,30,256,1690),(4,11,16,288,1990),(4,12,29,280,1710),(5,11,16,289,1980),(5,12,31,270,1470)]:
 f=f'{i}-{p}'
 pic=np.array(Image.open(f'work/{f}.png'))<180
 s=''
 for y,l in rows(f,0,1680,298,end):
  if len(line(l))<13 and l[0][0]>margin+60:continue
  if l[0][0]<margin:
   if s:print(s)
   s=str(i)+'-'+str(n)+' ';n+=1;l=l[1:]
  for x,t,w,h,v in l:
   area=pic[y+6:y+21,x+2:x+w-1]
   u=area.size and area.mean(axis=1).max()>.58
   s+=('['+v+']' if u else v)+' '
 print(s)