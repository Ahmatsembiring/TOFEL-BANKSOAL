from extract import *
spans=iter(Path('tools/spans.txt').read_text(encoding='utf8').splitlines())
topics='Subject and Verb|Subject-Verb Agreement|Parts of Speech|Singular and Plural|Noun|Pronoun|Adjective|Adverb|Tenses|Passive Voice|Parallel Structure|Gerund and Infinitive|Present and Past Participle|Adjective Clause|Adverb Clause|Noun Clause|Reduced Clause|Comparative and Superlative|Inversion|Preposition|Conjunction|Articles|Word Form'.split('|')
for i,p,n,margin,end in [(3,12,16,308,2010),(3,13,30,256,1690),(4,11,16,288,1990),(4,12,29,280,1710),(5,11,16,289,1980),(5,12,31,270,1470)]:
 sentences=[]
 for y,l in rows(f'{i}-{p}',0,1680,298,end):
  if len(line(l))<6 or '¯' in line(l):continue
  if l[0][0]<margin or i==3 and p==13 and y==1287:
   sentences.append('')
   if l[0][0]<margin:l=l[1:]
  sentences[-1]+=' '+line(l)
 for j,s in enumerate(sentences):
  for a,b in [('3 €500•foot','3,500-foot'),('the uill','the poor will'),('there ane','there are'),('as The building','as the building'),('poodle.','poodle,'),('för the gnov,ing','for the growing'),('SO percent','80 percent'),('workets-','workers.'),('JOhn','John'),('that a notable','that won a notable'),('Reiolution','Revolution'),('cultunes','cultures'),('B.C-','B.C.'),('uinter','winter'),('dailv','daily'),('The of Oz','The Wizard of Oz'),('flowers. leaves.', 'flowers, leaves,')]:s=s.replace(a,b)
  opts=next(spans).split('|')
  q=add(i,p,'S',n+j,s.strip().rstrip(',.')+'.',opts[:4])
  q.update(fix=opts[4],topic=topics[int(opts[5])])
  t=q['stem']
  for o in opts[:4]:
   match=re.search(r'(?<!\w)'+re.escape(o)+r'(?!\w)',t)
   if match:t=t[match.end():]
   else:print('span',q['id'],o,s)
byid={q['id']:q for q in qs}
def change(id,stem='',opts=''):
 q=byid[id]
 if stem:q['stem']=stem
 if opts:q['options']=opts.split('|')
change('OneS4','In an internal combustion engine, ____ and air are heated inside a cylinder.',"and gasoline vapor|both gasoline vapor|gasoline vaporizes|besides gasoline vapor")
change('OneS5','In November of 1863, the city of Atlanta ____ during Sherman\'s famous "March to the Sea."','was completely burned|completely burning|it was burned completely|completely burned it')
change('OneS6','The Kentucky Derby ____ every May at Churchill Downs in Louisville, Kentucky.','to be run|run|it may be run|is run')
change('OneS8','Prospectors rushed to Nevada in 1859 ____ was discovered there.')
change('OneS9',"____ heat from the Sun is trapped near the Earth's surface, the greenhouse effect occurs.",'No|When|That|What')
change('OneS10','____, the outer layer of the skin, contains pigments, pores, and ducts.')
change('OneS11','','is|higher|increase|should increase')
change('OneS12',"____ a bee colony gets, the more the queen's egg-laying capability diminishes.",'It is more overcrowded|The more overcrowded|More overcrowded than|More than overcrowded')
change('OneS13','Unlike the Earth, which rotates once every twenty-four hours, ____ once every ten hours.')
change('ThreeS2','Birds head south to warmer climates when ____.','is cold weather|does cold weather come|cold weather comes|comes cold weather')
for id,a,b in [('ThreeS1','health','____ health'),('ThreeS6','about','____ about'),('ThreeS11','prove','prove ____'),('TwoS2','Sitka','Sitka ____'),('TwoS6','each','____ each'),('TwoS8','and of','and ____ of'),('OneS15',"Soelen'","Society")]:byid[id]['stem']=byid[id]['stem'].replace(a,b)
for q in qs:
 id=q['id'];n=q['n'];s=q['sec']
 if s=='S' and n<=15:
  if '____' not in q['stem']:
   q['stem']=q['stem'].rstrip('.')+' ____.' if id in ['OneS3','ThreeS5','ThreeS12','TwoS5'] else '____ '+q['stem']
  q['topic']=topics[next(v for k,v in {'One':[9,13,19,10,9,9,0,14,14,0,0,17,10,15,18],'Two':[0,19,0,19,10,19,19,10,16,19,0,16,13,17,14],'Three':[6,14,10,17,10,0,11,7,9,7,6,12,14,15,16]}.items() if id.startswith(k))[n-1]]
  q['options']=[t.replace(' I foot',' 1 foot').replace('Jupiter*s',"Jupiter's") for t in q['options']]
 if s=='L':
  q['topic']='Short Conversations' if n<=30 or id.startswith('A') else 'Longer Conversations' if n<=38 else 'Short Talks'
  if id=='AL1':
   q['translation']='Perempuan bertanya apakah ujian sudah diperiksa. Pria menjawab bahwa pemeriksaan akan selesai paling lambat tengah hari.'
   q['options']=[v.split(' (')[0] for v in q['options']]
   q['script']='\n'.join(v.split(' ->')[0] for v in q['script'].splitlines())
  if id.startswith('B'):
   q['options']=[re.sub(r'^[^a-zA-Z]*[A-D]?[\)\}]','',v).strip() for v in q['options']]
   k='ABCD'.index(q['key']);v=q['options'][k]
   for a,b in [('JDb',''),('—ICH-Ie','He'),('—(.CY',''),('Pilt','It'),('{Bj ',''),('-4.BT',''),('—.46',''),('JAi',''),('CD) ',''),('SD.) ',''),('—4M ',''),('—GDT',''),('JA+',''),('JEi',''),('..4•BF',''),('-enuring','During'),('-...gr-rwo','Two'),('A+During','During')]:v=v.replace(a,b)
   q['options'][k]=re.sub('^.{0,6}[)}]','',v).strip()
 if s=='R':
  q['topic']=next((t for pat,t in [('main|best title|primar','Main Idea'),('topic|subject','Topic'),('EXCEPT|NOT|not mentioned','Unstated Detail'),('refer','Reference'),('mean|closest|replace','Vocabulary'),('infer|impl|likely|probably','Inference'),('purpose','Author’s Purpose'),('tone','Tone'),('organization|organized','Organization'),('where|which line','Location')] if re.search(pat,q['stem'],0 if 'EXCEPT' in pat else re.I)),'Stated Detail')
  q['stem']=q['stem'].replace('line I ','line 1 ')
 q['level']=('Dasar' if n<=10 else 'Menengah' if n<=30 else 'Lanjut')
 q['verified']=False
 assert len(q['options'])==4 and all(q['options']),q
passages['5-14']=passages['5-14'].replace('paintings ne Dying','paintings The Dying')
assert len(qs)==len(byid)==570
from reading import reconcile
reconcile(passages,byid)
# Explanations are editorial additions. Only mark the checked grammar section.
for prefix,source,size in [('TwoS','grammar-id',40),('AL','listening-id',50)]:
 entries=Path(f'tools/{source}.txt').read_text(encoding='utf8').splitlines()
 assert len(entries)==size
 for j,row in enumerate(entries,1):
  translation,note=row.split('|')
  item=byid[prefix+str(j)]
  item.update(translation=translation,note=note,verified=prefix=='TwoS')
  if prefix=='AL' and j in [4,23,25]:item['disputed']=True
Path('data/seed.json').write_text(json.dumps(dict(files=files,topics=topics,questions=qs,passages=passages),ensure_ascii=False,indent=1),encoding='utf8')
instructions=[]
for p,start,end in [(1,930,1090),(4,404,650),(5,385,630),(7,780,940),(10,440,610),(13,670,910)]:
 text=' '.join(line(l) for _,l in rows('5-'+str(p),0,1680,start,end)).replace('vour test book','your test book').replace(' Here is an example.','')
 instructions.append(dict(page=p,sec='L' if p<7 else 'S' if p<13 else 'R',text=text))
Path('data/directions.json').write_text(json.dumps(instructions,ensure_ascii=False,indent=2),encoding='utf8')