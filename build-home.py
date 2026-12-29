#!/usr/bin/env python3
"""Build the deployed self-contained home page and versioned offline worker.
Run after editing fortune.js, fortune.css, records-v13.css or index.template.html.
All visual asset and script content stays in editable source files."""
import base64, hashlib, pathlib,re
from fontTools import subset
root=pathlib.Path(__file__).resolve().parent
def read(name):return (root/name).read_text()
def url(path,mime):
 return 'data:'+mime+';base64,'+base64.b64encode((root/path).read_bytes()).decode()
s=read('index.template.html')
chars=set(''.join(s+read('fortune.js')+(read('records-v13.css') if (root/'records-v13.css').exists() else '')))
css=read('fortune.css')
for weight in ('bold','regular'):
 original='assets/fortune-serif-'+weight+'.woff'
 opt=subset.Options();opt.flavor='woff';opt.recalc_bounds=True
 font=subset.load_font(str(root/original),opt)
 sub=subset.Subsetter(options=opt);sub.populate(text=''.join(sorted(chars)));sub.subset(font)
 fn='assets/fortune-serif-'+weight+'-v13.woff';subset.save_font(font,str(root/fn),opt)
 css=css.replace('url(\"'+original+'\")','url(\"'+url(fn,'font/woff')+'\")')

s=s.replace('<link rel="stylesheet" href="fortune.css?v=1.2.3">','<style>\n'+css+'\n'+(read('records-v13.css') if (root/'records-v13.css').exists() else '')+'\n</style>')
for name in ('sky','sun','seedling','island','basin','fog'):
 s=s.replace('src="assets/'+name+'.webp"','src="'+url('assets/'+name+'-v13.webp','image/webp')+'"')
s=s.replace('src="assets/sun-mark.svg"','src="'+url('assets/sun-mark.svg','image/svg+xml')+'"')
s=s.replace('src="assets/mature.webp"','hidden').replace('src="assets/leaves.webp"','')
# Seedling is visible by default; restore actual saved growth synchronously at end of embedded script.
s=s.replace('alt="初生的银杏树苗" hidden','alt="初生的银杏树苗"')
for script in ('fortune.js','crane.js'):
 s=s.replace('<script src="'+script+'?v=1.2.3"></script>','<script>\n'+read(script).replace('</script','<\\/script')+'\n</script>')
s=s.replace('</body>','<script>\n'+read('scene-loader.js').replace('__MATURE_FALLBACK__',url('assets/mature-lite-v13.webp','image/webp'))+'\n</script></body>')
digest=hashlib.sha256(s.encode()).hexdigest()[:16]
s=s.replace('</head>','<meta name="wealth-release" content="'+digest+'">\n</head>')
(root/'index.html').write_text(s)
(root/'sw.js').write_text(read('sw.template.js').replace('__RELEASE__',digest))
print('Generated release',digest,'HTML bytes',len(s.encode()))
