// Eventos agregados apenas na origem da Pixels. Não ler campos, URLs de destino ou arquivos locais para compor rótulos.
(()=>{
 if(window.top!==window.self||navigator.webdriver||document.prerendering)return;
 const path=location.pathname.replace(/\/$/,'').replace(/\.html$/i,'')||'/index';
 if(!["/index","/acervo","/presentes","/catalogo-pixels","/catalogo-ps2","/catalogo-ps4","/catalogo-xbox360","/catalogo-nintendo-switch-pixels","/catalogo-nintendo-wii","/catalogo-nintendo-3ds","/catalogo-3d","/solucoes","/anuncios-pixels","/harry-potter","/warpzone","/central-rifas","/cavaleiros-do-zodiaco","/old-games","/nintendo-world","/playstation-oficial","/playstation-magazine","/heroi","/livros","/senhor-dos-aneis","/stephen-king","/livros-sud","/toy-story","/diarios-de-uma-apotecaria"].includes(path))return;
 const api='/api/px-counts',fmt=n=>n.toLocaleString('pt-BR');
 const collections=["cavaleiros-do-zodiaco","harry-potter","warpzone","old-games","nintendo-world","playstation-oficial","playstation-magazine","heroi","livros","senhor-dos-aneis","stephen-king","livros-sud","toy-story","diarios-de-uma-apotecaria"];
 const current=()=>{
 const a=new URLSearchParams(location.hash.slice(1)).get('album');
 return path==='/acervo'&&collections.includes(a)?'/'+a:path;
 };
 const summary=document.getElementById('px-summary');
 if(!summary)return;
 let page='',counts,disabled=false;
 function send(kind,label=''){
 return fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page,kind,label}),keepalive:true}).then(r=>r.ok?r.json():null).catch(()=>null);
 }
 function identify(el){
 if(el.matches('.album'))return el.querySelector('.album-info strong')?.textContent;
 if(!collections.includes(page.slice(1))||[...el.querySelectorAll('button')].some(b=>b.textContent.includes('Remover deste aparelho')))return;
 const name=el.querySelector('strong')?.textContent;
 if(!name)return;
 if(page==='/livros-sud')return name+el.querySelector('small').textContent.slice(3);
 return el.querySelector('.personal-filename')?.textContent||name;
 }
 function decorate(){
 if(!counts)return;
 for(const card of document.querySelectorAll('article.card,.album')){
 if(card.matches('.album')&&page!=='/acervo')continue;
 const name=identify(card);if(!name)continue;
 const box=card.querySelector('.album-info')||card;
 let n=box.querySelector('[data-px-number]');
 if(!n){
 n=document.createElement('span');n.dataset.pxNumber='';
 n.style.cssText='display:block;color:#9ddcff;font:600 12px/1.45 system-ui;letter-spacing:0';
 box.append(n);
 }
 const total=counts.get(name)||0;
 const label=fmt(total)+(card.matches('.album')?(total===1?' clique':' cliques'):(total===1?' pedido de leitura':' pedidos de leitura'));
 if(n.textContent!==label)n.textContent=label;
 }
 }
 let timer;
 const observer=new MutationObserver(entries=>{
 if(entries.some(e=>[...e.addedNodes].some(n=>n.nodeType===1&&(n.matches('.card,.album')||n.querySelector('.card,.album'))))){
 clearTimeout(timer);timer=setTimeout(decorate,80);
 }
 });
 async function visit(){
 const dest=current();if(page===dest||disabled)return;
 page=dest;counts=null;summary.hidden=true;observer.disconnect();
 const data=await send('view');
 if(dest!==page)return;
 if(!data?.rows){disabled=true;return}
 const view=data.rows.find(r=>r.kind==='view');if(!view)return;
 summary.querySelector('span').textContent='Nesta página · '+fmt(view.today)+' hoje · '+fmt(view.month)+' no mês · '+fmt(view.total)+' no total';
 summary.hidden=false;
 counts=new Map(data.rows.filter(r=>r.kind==='album'||r.kind==='item').map(r=>[r.label,r.total]));
 if(page==='/acervo'||collections.includes(page.slice(1))){
 decorate();observer.observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
 }
 }
 const section=el=>el.closest('.pxh-footer,footer')?'Rodapé':el.closest('.pxh,header')?'Topo':'Conteúdo';
 let lastEl,lastTime=0;
 document.addEventListener('click',e=>{
 if(!e.isTrusted||disabled||!page||e.target.closest('dialog,#px-summary'))return;
 const el=e.target.closest('button,a[href],summary');if(!el)return;
 const card=el.closest('.album,article.card');
 if(card&&(page==='/acervo'||collections.includes(page.slice(1)))){
 const name=identify(card);if(!name||el.disabled||el.textContent.includes('Ver disponibilidade'))return;
 if(lastEl===card&&Date.now()-lastTime<700)return;
 lastEl=card;lastTime=Date.now();
 const saved=counts;
 send(card.matches('.album')?'album':'item',name).then(r=>{
 if(r?.ok&&saved&&saved===counts){saved.set(name,(saved.get(name)||0)+1);decorate()}
 });
 return;
 }
 let action;
 if(el.matches('summary'))action='Menu';
 if(el.matches('a[href]')){
 const dest=new URL(el.href,location.href);
 if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(dest.hostname))action='WhatsApp';
 else if(/(^|\.)instagram\.com$/.test(dest.hostname))action='Instagram';
 else if(dest.origin===location.origin){
 const p=dest.pathname.replace(/\.html$/,'');
 action=dest.hash==='#contato'?'Contato':p==='/acervo'?'Acervo':p==='/'||p==='/index'?'Início':p==='/presentes'?'Presentes':p.startsWith('/catalogo')?'Catálogos':'Outros links internos';
 }else if(dest.hostname.endsWith('.chatgpt.site')&&path==='/acervo'&&["PlayStation Oficial Brasil","PlayStation Magazine","Herói / Herói Gold","Demon Slayer / Kimetsu no Yaiba","Diários de uma Apotecária","Livros variados","Solo Leveling","Toy Story em mangá","Black Clover","Naruto","Cavaleiros do Zodíaco","Harry Potter","WarpZone","Old Games","Nintendo World","O Senhor dos Anéis","Livros SUD","Stephen King"].includes(el.textContent.trim())){send('album',el.textContent.trim());return}
 }
 if(action)send('click',section(el)+' · '+action);
 },true);
 let searchTimer;
 document.addEventListener('input',e=>{
 if(!disabled&&page&&e.isTrusted&&e.target.matches('input[type=search],input#q,input#search')){
 clearTimeout(searchTimer);const origin=page;
 searchTimer=setTimeout(()=>{if(origin===page&&e.target.value.trim().length)send('click','Conteúdo · Busca')},1100);
 }
 });
 addEventListener('hashchange',visit);
 addEventListener('pageshow',e=>{if(e.persisted){page='';visit()}});
 visit();
})();