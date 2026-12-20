const $=id=>document.getElementById(id);
const collection=document.querySelector('script[data-collection]').dataset.collection;
const {books}=await import('./'+collection+'-catalog.js?v=5tb-20261220');
let group='Todos',current=null,doc=null,loading=null,controller=null,renderTask=null,page=1,zoom=1,version=0,drawVersion=0,libPromise;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function catalog(){
 const q=norm($('search').value.trim());
 const list=books.filter(b=>(group==='Todos'||b.group===group)&&norm(b.title).includes(q)).sort((a,b)=>a.title.localeCompare(b.title,'pt-BR',{numeric:true}));
 $('grid').replaceChildren();$('count').textContent=list.length+(collection==='nintendo'?' arquivos PDF':' edições');
 for(const b of list){
  const card=document.createElement('article');card.className='card';
  const img=new Image();img.alt='Capa de '+b.title;img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{const fallback=document.createElement('div');fallback.setAttribute('role','img');fallback.setAttribute('aria-label','Capa indisponível: '+b.title);fallback.style.cssText='width:100%;min-height:155px;display:grid;place-items:center;text-align:center;background:#10172d;border-radius:5px;padding:12px';fallback.textContent=b.title;img.replaceWith(fallback);};img.src=b.cover;
  const title=document.createElement('strong');title.textContent=b.title;
  const meta=document.createElement('small');meta.textContent=b.group+' · PDF'+(b.note?' · '+b.note:'');
  const btn=document.createElement('button');btn.textContent='Ler revista';btn.onclick=()=>open(b,true);
  card.append(img,title,meta,btn);$('grid').append(card);
 }
}
for(const g of ['Todos',...new Set(books.map(b=>b.group))]){
 const b=document.createElement('button');b.textContent=g;b.className='quiet';b.setAttribute('aria-pressed',String(g===group));
 b.onclick=()=>{group=g;for(const x of $('filters').children)x.setAttribute('aria-pressed',String(x===b));catalog();};$('filters').append(b);
}
$('search').oninput=catalog;
function cleanup(){
 version++;drawVersion++;controller?.abort();controller=null;
 try{renderTask?.cancel();}catch{}renderTask=null;
 if(loading){loading.destroy().catch(()=>{});loading=null;}doc=null;$('stage').replaceChildren();
}
async function open(b,update){
 cleanup();const v=version;current=b;page=1;zoom=1;
 $('library').hidden=true;$('reader').hidden=false;$('tools').hidden=true;
 $('reader-title').textContent=b.title;$('original').href='https://drive.google.com/file/d/'+b.id+'/view';
 $('status').textContent='Abrindo PDF…';window.scrollTo(0,0);
 if(update){const u=new URL(location.href);u.searchParams.set('edicao',b.id);history.pushState({},'',u);}
 try{
  libPromise??=import('./pdf.mjs');const lib=await libPromise;if(v!==version)return;
  lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href;
  const url='/api/retro/'+encodeURIComponent(b.id);let options;
  if(b.size>65000000){options={url,disableAutoFetch:true,disableStream:true,rangeChunkSize:1048576};}
  else{
   controller=new AbortController();const r=await fetch(url,{signal:controller.signal});
   if(!r.ok)throw new Error('HTTP '+r.status);
   const bytes=new Uint8Array(await r.arrayBuffer());
   if(v!==version)return;
   if(String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')throw new Error('PDF inválido');
   options={data:bytes};
  }
  const task=lib.getDocument(options);loading=task;const result=await task.promise;
  if(v!==version){await result.destroy();return;}doc=result;$('tools').hidden=false;await draw();
 }catch(e){if(v===version){$('status').textContent='Não foi possível abrir o leitor integrado. Use a prévia do Drive ou tente novamente.';$('stage').replaceChildren();}}
}
async function draw(){
 if(!doc)return;const d=doc,v=++drawVersion;try{renderTask?.cancel();}catch{}
 $('page-number').value=page;$('page-number').max=d.numPages;$('total').textContent='/ '+d.numPages;
 $('prev').disabled=page<=1;$('next').disabled=page>=d.numPages;$('zoom-label').textContent=Math.round(zoom*100)+'%';
 try{
  const p=await d.getPage(page);if(v!==drawVersion)return;
  const base=p.getViewport({scale:1}),width=Math.max(220,$('stage').clientWidth-20);
  const scale=width/base.width*zoom,ratio=Math.min(devicePixelRatio||1,2,4096/(base.height*scale),4096/(base.width*scale));
  const vp=p.getViewport({scale:scale*ratio}),c=document.createElement('canvas');
  c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);c.style.width=Math.round(base.width*scale)+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Página '+page);
  renderTask=p.render({canvasContext:c.getContext('2d'),viewport:vp});await renderTask.promise;
  if(v!==drawVersion)return;$('stage').replaceChildren(c);$('status').textContent='Página '+page+' de '+d.numPages;$('stage').scrollTop=0;
 }catch(e){if(v===drawVersion&&e.name!=='RenderingCancelledException')$('status').textContent='Falha ao renderizar. Use a prévia do Drive.';}
}
function go(n){if(!doc)return;const p=Math.max(1,Math.min(doc.numPages,Number(n)||1));if(p!==page){page=p;draw();}}
$('prev').onclick=()=>go(page-1);$('next').onclick=()=>go(page+1);$('page-number').onchange=e=>go(e.target.value);
$('minus').onclick=()=>{zoom=Math.max(.75,zoom-.25);draw();};$('plus').onclick=()=>{zoom=Math.min(2.5,zoom+.25);draw();};$('fit').onclick=()=>{zoom=1;draw();};
$('retry').onclick=()=>{if(current)open(current,false);};
$('preview').onclick=()=>{
 if(!current)return;cleanup();$('tools').hidden=true;
 const frame=document.createElement('iframe');frame.title='Prévia no Google Drive';frame.src='https://drive.google.com/file/d/'+encodeURIComponent(current.id)+'/preview';
 frame.style.cssText='width:100%;height:72dvh;border:0;display:block';frame.allowFullscreen=true;
 $('stage').append(frame);$('status').textContent='Prévia do Google Drive';
};
function home(update){cleanup();current=null;$('reader').hidden=true;$('library').hidden=false;if(update){const u=new URL(location.href);u.searchParams.delete('edicao');history.pushState({},'',u);}window.scrollTo(0,0);}
$('back').onclick=()=>home(true);
function route(){const id=new URL(location.href).searchParams.get('edicao');const b=books.find(x=>x.id===id);if(b)open(b,false);else home(false);}
window.addEventListener('popstate',route);
document.addEventListener('keydown',e=>{if(!doc||e.target.matches('input,button,a,select'))return;if(e.key==='ArrowLeft')go(page-1);if(e.key==='ArrowRight')go(page+1);});
let timer;window.addEventListener('resize',()=>{if(doc){clearTimeout(timer);timer=setTimeout(draw,200);}});
catalog();route();
