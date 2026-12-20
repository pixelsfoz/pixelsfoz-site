import {harryPotterBooks as books} from './harry-potter-catalog.js?v=5tb-20261220';
const $=id=>document.getElementById(id);
const groups=['Todos','Série principal','Peça teatral','Extras','Edição reunida'];
let group='Todos',current=null,doc=null,loading=null,renderTask=null,page=1,zoom=1,version=0,drawVersion=0,libPromise;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function renderCatalog(){
 const q=norm($('search').value.trim());const list=books.filter(b=>(group==='Todos'||b.group===group)&&norm(b.title).includes(q));
 $('grid').replaceChildren();$('count').textContent=list.length+' títulos';
 for(const b of list){
  const card=document.createElement('article');card.className='card';
  const img=new Image();img.src=b.cover;img.alt='Capa de '+b.title;img.loading='lazy';
  const title=document.createElement('strong');title.textContent=b.title;
  const meta=document.createElement('small');meta.textContent=(b.volume?'Volume '+b.volume+' · ':'')+b.group+' · PDF';
  const btn=document.createElement('button');btn.textContent='Ler livro';btn.onclick=()=>open(b,true);
  card.append(img,title,meta,btn);$('grid').append(card);
 }
}
for(const g of groups){
 const b=document.createElement('button');b.textContent=g;b.className='quiet';b.setAttribute('aria-pressed',String(g===group));
 b.onclick=()=>{group=g;for(const x of $('filters').children)x.setAttribute('aria-pressed',String(x===b));renderCatalog();};$('filters').append(b);
}
$('search').oninput=renderCatalog;
function cleanup(){
 version++;drawVersion++;
 try{renderTask?.cancel();}catch{}renderTask=null;
 if(loading){loading.destroy().catch(()=>{});loading=null;}doc=null;
 $('stage').replaceChildren();
}
async function open(b,update){
 cleanup();const v=version;current=b;page=1;zoom=1;
 $('library').hidden=true;$('reader').hidden=false;$('tools').hidden=true;
 $('reader-title').textContent=b.title;$('original').href='https://drive.google.com/file/d/'+b.id+'/view';
 $('status').textContent='Abrindo PDF…';window.scrollTo(0,0);
 if(update){const url=new URL(location.href);url.searchParams.set('livro',b.id);history.pushState({},'',url);}
 try{
  libPromise??=import('./pdf.mjs');const lib=await libPromise;if(v!==version)return;
  lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href;
  const task=lib.getDocument({url:'/api/harry-potter/'+encodeURIComponent(b.id)});
  loading=task;const result=await task.promise;if(v!==version){await result.destroy();return;}doc=result;
  $('tools').hidden=false;await draw();
 }catch(e){if(v===version){$('status').textContent='Não foi possível abrir o PDF integrado. Tente novamente ou abra o original no Drive.';$('stage').replaceChildren();}}
}
async function draw(){
 if(!doc)return;const d=doc,v=++drawVersion;try{renderTask?.cancel();}catch{}
 $('page-number').value=page;$('page-number').max=d.numPages;$('total').textContent='/ '+d.numPages;
 $('prev').disabled=page<=1;$('next').disabled=page>=d.numPages;$('zoom-label').textContent=Math.round(zoom*100)+'%';
 try{
  const p=await d.getPage(page);if(v!==drawVersion)return;
  const base=p.getViewport({scale:1}),width=Math.max(220,$('stage').clientWidth-20),scale=width/base.width*zoom;
  const ratio=Math.min(devicePixelRatio||1,2),vp=p.getViewport({scale:scale*ratio});
  const c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);c.style.width=Math.round(vp.width/ratio)+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Página '+page);
  renderTask=p.render({canvasContext:c.getContext('2d'),viewport:vp});await renderTask.promise;
  if(v!==drawVersion)return;$('stage').replaceChildren(c);$('status').textContent='Página '+page+' de '+d.numPages;$('stage').scrollTop=0;
 }catch(e){if(v===drawVersion&&e.name!=='RenderingCancelledException')$('status').textContent='Falha ao renderizar esta página.';}
}
function go(n){if(!doc)return;const x=Math.max(1,Math.min(doc.numPages,Number(n)||1));if(x!==page){page=x;draw();}}
$('prev').onclick=()=>go(page-1);$('next').onclick=()=>go(page+1);$('page-number').onchange=e=>go(e.target.value);
$('minus').onclick=()=>{zoom=Math.max(.75,zoom-.25);draw();};$('plus').onclick=()=>{zoom=Math.min(2.5,zoom+.25);draw();};$('fit').onclick=()=>{zoom=1;draw();};
$('retry').onclick=()=>{if(current)open(current,false);};
function home(update){cleanup();current=null;$('reader').hidden=true;$('library').hidden=false;if(update){const u=new URL(location.href);u.searchParams.delete('livro');history.pushState({},'',u);}window.scrollTo(0,0);}
$('back').onclick=()=>home(true);
function route(){const id=new URL(location.href).searchParams.get('livro');const b=books.find(x=>x.id===id);if(b)open(b,false);else home(false);}
window.addEventListener('popstate',route);
document.addEventListener('keydown',e=>{if(!doc||e.target.matches('input,button,a,select'))return;if(e.key==='ArrowLeft')go(page-1);if(e.key==='ArrowRight')go(page+1);});
let resizeTimer;window.addEventListener('resize',()=>{if(doc){clearTimeout(resizeTimer);resizeTimer=setTimeout(draw,200);}});
renderCatalog();route();
