from layout import *
from PIL import Image
import numpy as np
files=json.loads(Path('work/sources.json').read_text())
keys={
 3:['DBCADCDCCA ADBCBADCAC ABDDADCBDC BDAABCCDCD BDDBACCCDB','BDABA DAB B CDBCCAD CDADDACD BBBCCCDB CBACACBA','CDCBDACDBA BADBCBBDAC ACDBCBDACA BBDDAABDCD BCDDAAACCC'],
 4:['CBBDCCDDCA BCACBBDCDA CBDDABDCAB BCACCABDCA CDDCABBDCD','ACBCADBC BAABDCDA BC BCCADA DDADACDB ACCADAAD','ADBCDABBAD CBCADACDDD ACDABCDBBA DCDDBADACD CDBCDBAADC'],
 5:['ABACDCBDCB CADABDDCCC DCBABDABCA ACDCBBDACA BDDABCDDAB','DBBAD DDB CAABCBCC BDBC BBAA BACDADDA DDCCDCBB','DBBCAD CAB A BDCCABDBCB BDACDBDACB DDBCABDBAC DCBDBAACBD'],
 6:['DDAACDACBA ACDCCBACBB DDBDACCDDB DCDDDABAAD ADACCB C DAA','','AADBCDDCCB DBBACBAACA BDDCACBDCD CAACABDABC AACCADBADD']}
# Compare against the printed key columns.

qs=[];passages={};debug={}
def tidy(s):
 return re.sub(' +',' ',s.replace('vvas','was').replace('vvith','with').replace('ﬂ','fl').replace('ﬁ','fi').replace('’',"'").replace('“','"').replace('”','"')).strip()
def add(i,p,s,n,stem,opts,group='',script='',key=None):
 orig={3:'One',4:'Three',5:'Two',6:'A',2:'B'}[i]
 id=orig+s+str(n)
 if key is None:
  k=keys[i]['LSR'.index(s)].replace(' ','')
  assert len(k)==(40 if s=='S' else 50),(i,s,k,len(k))
  key=k[n-1]
 src=[[i,p]]
 if i==6:src.append([1,p+(19 if s=='R' else 0)]);src[0][0]=6 if s=='R' else 0
 if i==3 and s=='R':src.append([2,p-1])
 if i==5 and s=='S':src.extend([[1,p+7],[2,p],[7,p-6]])
 q=dict(id=id,sec=s,n=n,stem=tidy(stem),options=list(map(tidy,opts)),key=key,group=group,script=script,sources=src)
 qs.append(q)
 return q
def blocks(lines,threshold=55):
 parts=[];prev=0
 for y,l in lines:
  if y-prev>=threshold or not parts:parts.append([])
  parts[-1].append((y,l));prev=y
 return parts
def clean(s):
 return re.sub(r'^[({\[]?[ABCD0O8][\]\)}.]\s*','',s)
def parse(i,p,s,n,block,g=''):
 # Estimate left margin of answer text with the common 4-label baseline
 lines=[(l[0][0],line(l)) for y,l in block]
 base=lines[0][0]
 start=0
 if s!='L':
  start=next((k for k in range(1,len(block)) if block[k][0]-block[k-1][0]>=40 or re.match('^[({]A',lines[k][1])),len(block)-4)
  start=max(1,min(start,len(block)-4))
  if i==6:start=next((k for k,(x,t) in enumerate(lines) if re.match('^[({]A',t)),start)
 stems=[]
 for k,(y,l) in enumerate(block[:start]):
  if k==0 and re.fullmatch(r'[\dlISLOZKBs]{1,2}[,.;:\-]?',l[0][-1]):l=l[1:]
  if not l:continue
  if s=='S':
   pos=next((j for j in range(1,len(l)) if l[j][0]-l[j-1][0]-l[j-1][2]>44),None)
   if pos:l=l[:pos]+[[0,0,0,0,'____']]+l[pos:]
  stems.append(line(l))
 opts=[];choice=lines[start:]
 for j,(x,t) in enumerate(choice):
  if j==0 and s=='L':t=re.sub(r'^[0-9lIS]{1,2}[\.,\-]?\s*','',t)
  t=clean(t)
  opts.append(t)
 # Rejoin indented continuation lines.
 if len(opts)>4:
  scores=[(x-90*bool(re.match(r'^[({\[]',t)),j) for j,(x,t) in enumerate(choice) if j]
  for _,j in sorted(sorted(scores,reverse=True)[:len(opts)-4],key=lambda a:-a[1]):
   opts[j-1]+=' '+opts.pop(j)
 if s=='L':stems=[]
 join=lambda a:' '.join(a).replace('- ','')
 q=add(i,p,s,n,join(stems),[join([x]) for x in opts],g)
 debug[q['id']]=lines
 return q
def passage(i,p,top,bottom):
 ls=rows(f'{i}-{p}',0,1680,top,bottom)
 out=[]
 for y,l in ls:
  if re.fullmatch(r'Line|\(?[\dIlOSo]{1,2}\)?',l[0][4]):l=l[1:]
  out.append(tidy(line(l)))
 return '\n'.join(out)
def exam(i):
 off=int(i==3)
 for p,start,stop,split in [(2,300,1980,845),(3,295,1980,845),*([(4,300,1980,835)] if off else []),(4+off,670,1970,825),(6+off,290,{3:1610,4:1550,5:1540}[i],720 if i==4 else 845),(8+off,310,1980,845),(9+off,310,1980,825)]:
  s='L' if p<8 else 'S'
  if p in [2,8+off]:n=1
  for a,b in [(0,split),(split,1680)]:
   rr=rows(f'{i}-{p}',a,b,start,2080 if i==5 and p==2 and a==0 else stop)
   for z in blocks(rr,53):
    if s=='S' and (re.match(r'^[(\{][AB]',line(z[0][1]))):continue
    if s=='S' and len(z)<5:
     if i==3 and p==9 and n in (9,11):z=z+[(z[-1][0]+47,[[0,0,0,0,v]]) for v in (['No','When','That','What'] if n==9 else ['is','higher','increase','should increase'])]
     elif i==4 and n==2:z=z+[(z[-1][0]+47,[[0,0,0,0,v]]) for v in ['is cold weather','does cold weather come','cold weather comes','comes cold weather']]
    if len(z)<3:continue
    q=parse(i,p,s,n,z)
    n+=1
  print(i,p,s,n-1,end='; ')
 print()
 n=1
 for j,(top,count) in enumerate({3:[(889,10),(1061,12),(1020,9),(1046,10),(904,9)],4:[(884,11),(1046,9),(948,10),(874,10),(994,10)],5:[(948,9),(1093,11),(940,10),(872,9),(1038,11)]}[i]):
  p=14+off+j*2
  g=f'{i}-{p}'
  passages[g]=passage(i,p,398 if g=='3-21' else 390,top-38)
  arr=[]
  for pg,t in [(p,top-30),(p+1,298)]:
   split={'3-21':811,'4-17':770,'4-19':825,'4-22':820,'5-18':820,'5-14':810,'5-23':900}.get(f'{i}-{pg}',845)
   for a,b in [(0,split),(split,1680)]:
    z=rows(f'{i}-{pg}',a,b,t,({3:1190,4:1220,5:1460}[i] if j==4 and pg==p+1 else 1980))
    arr.extend([(pg,l) for l in blocks(z,56) if len(l)>3])
  print(g,len(arr),count,end='; ')
  for pg,block in arr:parse(i,pg,'R',n,block,g);n+=1
 print()
def readA():
 n=1
 for j,(pieces,areas) in enumerate([
 ([(2,1500,2220),(3,100,1170)],[(3,1200,2200,815,[1240,1788],[1245,1850]),(4,100,1800,900,[158,544,1038,1423],[174,610,935,1476])]),
 ([(4,1890,2220),(5,90,1430)],[(5,1440,2220,830,[1469],[1477,1857]),(6,90,2220,850,[138,525,908,1238,1624],[142,474,853,1456])]),
 ([(7,205,1330)],[(7,1410,2230,774,[1437,1989],[1606]),(8,95,1340,915,[153,907],[153,482,810])]),
 ([(8,1430,2220),(9,90,1330)],[(9,1340,2230,815,[1374,1757],[1374,1702]),(10,80,1660,910,[115,530,1050,1354],[116,454,834,1216])]),
 ([(10,1740,2220),(11,90,875)],[(11,880,1960,800,[914,1247,1580],[917,1251,1640])])]):
  g=f'6-{pieces[0][0]}'
  passages[g]='\n'.join(passage(6,*piece) for piece in pieces)
  for p,t,b,sp,left,right in areas:
   rr=rows(f'6-{p}',0,sp,t,b)+rows(f'6-{p}',sp,1680,t,b)
   pos=[next(k for k,(yy,l) in enumerate(rr) if abs(yy-y)<27 and (l[0][0]>=sp)==(a==1)) for a,ys in enumerate([left,right]) for y in ys]+[len(rr)]
   for a,c in zip(pos,pos[1:]):
    parse(6,p,'R',n,rr[a:c],g);n+=1
def listen():
 text='';pages=[]
 for p in range(1,14):
  pages.append(len(text))
  text+=Path(f'work/0-{p}.txt').read_text(encoding='utf8')+'\n'
 starts=list(re.finditer(r'(?m)^ *(\d+)\. *\(',text))
 for j,m in enumerate(starts):
  n=int(m[1])
  t=tidy(text[m.end()-1:starts[j+1].start() if j<len(starts)-1 else None].replace('\n',' '))
  t=t.replace('above a C.', 'above a C!')
  parts=re.split(r' *\(?[ABCD][.)] *',t)
  script=re.sub(r'\((Women|Woman|Man|Men|Narator|Narrator)\)\s*:\s*',lambda m:'\n'+('Woman' if m[1][0]=='W' else 'Man' if m[1][0]=='M' else 'Narrator')+': ',parts[0]).strip().replace('above a C!', 'above a C.')
  add(6,sum(a<=m.start() for a in pages),'L',n,'',parts[1:],script=script)
 print('transcript count',len(starts))
def listenB():
 n=1
 for p in range(1,7):
  ar=np.array(Image.open(f'work/2-{p}-key.png').convert('RGB')).astype(float)
  yy,xx=np.where(ar[:,:,0]-ar[:,:,1]>38)
  for bb in blocks(rows(f'2-{p}'),55):
   if len(bb)<3:continue
   scores=[np.sum(abs(yy*1680/950-y)<23) for y,l in bb]
   q=add(2,p,'L',n,'',[clean(re.sub(r'^\d+\.?\s*','',line(l))) if j==0 else clean(line(l)) for j,(y,l) in enumerate(bb)],key='ABCD?'[min(4,int(np.argmax(scores)))] if max(scores)>0 else '?')
   n+=1
 print('B',n-1)
listen();listenB()
for i in [3,4,5]:exam(i)
readA()
Path('work/raw.json').write_text(json.dumps(qs))
Path('work/debug.json').write_text(json.dumps(debug))
Path('work/passages.json').write_text(json.dumps(passages))
for q in qs:
 if len(q['options'])!=4 or '?'==q['key'] or '' in q['options']:print('check',q['id'],q['key'],q['options'])