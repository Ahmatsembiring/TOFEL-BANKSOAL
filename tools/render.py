import pymupdf as pdf, json,glob,pathlib
root=pathlib.Path('work')
files=sorted(glob.glob('*.pdf'))
assert len(files)==8
docs=[pdf.open(x) for x in files]
(root/'sources.json').write_text(json.dumps(files))
for i,d in enumerate(docs):
 if i in [1,7]:continue
 for n,page in enumerate(d,1):
  fn=root/f'{i}-{n}'
  if i==0:
   fn.with_suffix('.txt').write_text(page.get_text(),encoding='utf8')
   continue
  if i==2 and n>6:break
  pix=page.get_pixmap(matrix=pdf.Matrix(1680/page.rect.width,1680/page.rect.width),annots=False,colorspace=pdf.csGRAY)
  pix.save(str(fn)+'.png')
  if i==2 or n==len(d):page.get_pixmap(matrix=pdf.Matrix(950/page.rect.width,950/page.rect.width)).save(str(fn)+'-key.png')
