import json,re,glob,sys
from pathlib import Path
from statistics import median
def words(file):
 return [i['value'] for i in json.loads(Path('work/'+file+'.json').read_text(encoding='utf8'))]
def rows(file,L=0,R=1680,T=0,B=4000):
 a=[]
 for w in sorted(words(file),key=lambda x:x[1]+x[3]/2):
  x,y,width,h,t=w
  if not (L<=x+width*.45<R and T<=y+h/2<B):continue
  if not a or y+h/2-a[-1][0]>15:a.append([y+h/2,[]])
  a[-1][1].append(w)
  a[-1][0]=median(k[1]+k[3]/2 for k in a[-1][1])
 return [(round(y),sorted(l)) for y,l in a]
def line(l):return ' '.join(w[4] for w in l)
if __name__=='__main__':
 for file in sys.argv[1:]:
  f,*args=file.split(':')
  print(f)
  last=0
  for y,l in rows(f,*map(int,args)):
   print(y,str(y-last).rjust(3),l[0][0],line(l)[:85])
   last=y