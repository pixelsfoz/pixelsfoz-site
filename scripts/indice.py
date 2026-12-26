"""Execute python3 scripts/indice.py na raiz após atualizar os catálogos."""
import json,html,re,collections
from pathlib import Path
def read(name):
 p=Path(name)
 return (p if p.exists() else Path(name.replace('/','_'))).read_text(encoding='utf8')
def arr(name,marker):
 s=read(name).split(marker,1)[1]
 return json.JSONDecoder().raw_decode(s[s.index('['):])[0]
def clean(s):return ' '.join(html.unescape(re.sub('<[^>]+>',' ',str(s))).split())
def first(s,pat):
 m=re.search(pat,s,re.S);return clean(m[1]) if m else ''
rows=[]
def add(section,title,url,extra=''):
 if title: rows.append([section,clean(title),url,clean(extra)])
pages={'/':('Início','Pixels Real Acessórios loja Foz do Iguaçu'),'/presentes':('Presentes','brinquedos variedades utilidades natal'),'/papelaria':('Papelaria','impressões fotocards fotos personalizados'),'/anuncios-pixels':('Anúncios','produtos ofertas'),'/solucoes':('Soluções','acessórios tecnologia eletrônicos carregador cabo fone adaptador roteador switch'),'/central-rifas':('Central de rifas','sorteios prêmios'),'/acervo':('Acervo','biblioteca livros mangás revistas quadrinhos'),'/catalogo-pixels':('Action Figures','bonecos personagens colecionáveis'),'/catalogo-3d':('Impressões 3D','peças personalizadas resina PLA'),'/estatisticas':('Estatísticas','cliques visitas acessos')}
for u,(t,k) in pages.items():add('Páginas',t,u,k)
for name,area in [('index','Pixels'),('central-rifas','Rifas')]:
 for key,content in re.findall(r'<section[^>]*? id="([^"]+)"[^>]*>(.*?)</section>',read(name+'.html'),re.S):
  title=first(content,'<h2[^>]*>(.*?)</h2>')
  if key=='contato':title='Contato e endereço'
  add(area,title,('/' if name=='index' else '/'+name)+'#'+key,('telefone whatsapp instagram horário localização ' if key=='contato' else '')+clean(content)[:950])
s=read('papelaria.html')
for a in re.findall('<a class="line .*?</a>',s,re.S):add('Papelaria',first(a,'<h4>(.*?)</h4>'),'/papelaria',first(a,'<p>(.*?)</p>'))
for a in re.findall('<article class="(?:offer|service)".*?</article>',s,re.S):add('Papelaria',first(a,'<h3>(.*?)</h3>'),'/papelaria',first(a,'<p>(.*?)</p>'))
for k,t in [('rebeca','Rebeca e os bastidores'),('trabalhos','Galeria de trabalhos'),('orcamento','Pedir orçamento'),('duvidas','Dúvidas frequentes'),('ideias','Ideias de presentes personalizados')]:add('Papelaria',t,'/papelaria#'+k)
for a in re.findall('<article data-id=.*?</article>',read('presentes.html'),re.S):
 add('Presentes',first(a,'<h3>(.*?)</h3>'),'/presentes',first(a,'<small>(.*?)</small>')+' '+first(a,'class="detail">(.*?)</span>'))
for name,marker,section in [('anuncios-pixels','ADS=[','Anúncios'),('catalogo-pixels','P=[','Action Figures'),('catalogo-3d','id="catalog-data"','Impressões 3D'),('catalogo-ps2','games=[','PS2')]:
 for x in arr(name+'.html',marker.rstrip('[')):
  add(section,x.get('title') or x.get('name'),'/'+name,' '.join(str(x.get(k,'') or '') for k in ['category','sub','keywords','number','description'])[:220])
for name,section in [('ps4','PS4'),('xbox360','Xbox 360'),('nintendo-wii','Nintendo Wii'),('nintendo-3ds','Nintendo 3DS'),('nintendo-switch-pixels','Nintendo Switch')]:
 for game in re.findall('<article class="pxw?-game".*?</article>',read('catalogo-'+name+'.html'),re.S):
  add(section,first(game,'<h3>(.*?)</h3>'),'/catalogo-'+name,first(game,'class="px-edition">(.*?)</p>'))
for sec,u in list(dict.fromkeys((x[0],x[2]) for x in rows if x[2].startswith('/catalogo-') and x[0] not in ('Páginas','Action Figures','Impressões 3D'))):add('Páginas','Jogos '+sec,u,'catálogo videogame')
s=read('acervo.html');keys=re.search("keys=\\[(.*?)\\]",s)[1].replace("'","").split(',')
cats=arr('acervo.html','catalog=')
names=[x['name'] for x in cats]+re.findall("catalog.push\\(\\{name:'([^']+)'",s)
for key,t in zip(keys,names):add('Acervo',t,'/acervo#album='+key,'mangás revistas livros')
for i,x in enumerate(cats[:3]):
 for v in x['files']:add(x['name'],v['name'].rsplit('.',1)[0],'/acervo#album='+keys[i])
for key,source in [('stephen-king','stephen-king.html'),('livros-sud','livros-sud.html'),('harry-potter','viewer/harry-potter-catalog.js'),('warpzone','viewer/warpzone-catalog.js'),('old-games','viewer/oldgames-catalog.js'),('nintendo-world','viewer/nintendo-catalog.js'),('cavaleiros-do-zodiaco','viewer/cdz-catalog.js')]:
 for x in arr(source,'const books=' if source.endswith('html') else '='):
  add(names[keys.index(key)],x.get('title'),'/'+key,' '.join(str(x.get(k,'')) for k in ['section','author','group']))
books=arr('viewer/books-separated.js','const books=')
for x in arr('viewer/drive-catalog.js','driveBooks'):
 if x.get('folder')=='Stephen King' or re.search('harry[ _-]*potter',' '.join(str(x.get(k)) for k in ['group','folder','filename']),re.I):continue
 i=x.get('index');book=books[i] if isinstance(i,int) and 0<=i<len(books) else x
 t=book.get('title') or x.get('filename','').rsplit('.',1)[0]
 author=book.get('author','')
 tol='tolkien' in (str(author)+x.get('group','')+t).lower()
 add('O Senhor dos Anéis' if tol else 'Livros',t,'/senhor-dos-aneis' if tol else '/acervo#album=livros',author)
for c in re.findall('data-category="([^"]+)"',read('solucoes.html')):
 if c!='all':add('Soluções',c,'/solucoes#categories','acessórios eletrônicos')
rows=list({(r[0],r[1],r[2],r[3] if r[1]=='Placa 3D com QR Code' else ''):r for r in reversed(rows)}.values())[::-1]
print(collections.Counter(r[0] for r in rows))
assert len(rows)>2000
Path('assets/px-indice.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf8')
