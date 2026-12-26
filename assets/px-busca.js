(()=>{
'use strict';
const bar=document.querySelector('#pxh-top .pxh-inner');
if(!bar)return;
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const canon=s=>norm(s).replace(/\bplay\s?station\s?/g,'ps').replace(/\bps (\d)/g,'ps$1').replace(/\bgrand theft auto\b/g,'gta').replace(/\b(xbox) 360/g,'xbox360').replace(/\bfoto (ima|card)/g,'foto$1').replace(/\bwi fi\b/g,'wifi').replace(/\baction figures?\b/g,'figure').replace(/\bbroches?\b/g,'botton').replace(/\bimpress(ao|oes)\b/g,'impress');
const btn=document.createElement('button');
btn.id='px-lupa';btn.type='button';btn.title='Buscar no site';
btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-haspopup','dialog');
btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/></svg>';
bar.insertBefore(btn,bar.querySelector('.pxh-menu'));
const mount=document.createElement('div'),root=mount.attachShadow({mode:'open'});
document.body.append(mount);
root.innerHTML=`<style>
*{box-sizing:border-box}
dialog{font:16px/1.45 system-ui,sans-serif;position:fixed;inset:0;margin:6vh auto auto;color:#f3f8ff;border:2px solid #3178bc;border-radius:19px;padding:0;width:min(650px,95vw);max-height:85vh;max-height:85dvh;background:#091831;box-shadow:0 16px 70px #0009}
dialog[open]{display:flex;flex-direction:column}
dialog::backdrop{background:#000d24bf}
header{padding:14px 18px 0;flex:none}
h2{display:flex;align-items:center;justify-content:space-between;font-size:20px;margin:0 0 10px}
button,input,a{font:inherit;color:inherit}
button{cursor:pointer;border:1px solid #4472a9;border-radius:12px;background:#152c51;min-height:42px;padding:8px 13px}
#x{font-size:25px;padding:0;width:42px}
input{background:white;color:#071730;border:0;width:100%;padding:13px;border-radius:10px}
:focus-visible{outline:3px solid #ffb33f;outline-offset:2px}
p{font-size:14px;color:#bed8fb;margin:12px 0}
main{overflow:auto;overscroll-behavior:contain;padding:3px 18px 18px;min-height:0}
a{color:#fff;display:grid;grid-template-columns:1fr auto;gap:2px 12px;text-decoration:none;padding:10px 12px;border-bottom:1px solid #294368;overflow-wrap:anywhere}
a:hover,button:hover,a:focus-visible{background:#18417a}
a:after{content:'›';grid-column:2;grid-row:1/3;align-self:center;font-size:25px}
small{color:#ffba55;font-size:13px;font-weight:700}
main button{margin:3px 6px 6px 0}
@media(max-width:550px),(max-height:520px){dialog{margin:1dvh auto auto;max-height:95dvh}header{padding:8px 12px 0}main{padding:3px 12px 12px}h2{font-size:17px}}
</style><dialog aria-labelledby="ttl"><header><h2 id="ttl">Buscar em toda a Pixels<button id="x" aria-label="Fechar busca">×</button></h2><input type="search" autofocus maxlength="90" aria-label="Buscar em todo o site" placeholder="Produto, jogo, livro ou serviço…" autocomplete="off"><p role="status"></p></header><main></main></dialog>`;
const $=s=>root.querySelector(s),dlg=$('dialog'),input=$('input'),out=$('main'),status=$('p');
let docs=[],loading=false,ready=false,failed=false,limit=16,timer;
function ingest(rows){
 for(const [area,title,url,words] of rows){
  const extra=title==='Placa 3D com QR Code'?words:'';
  const name=canon(title),group=canon(area);
  const aliases=(name.includes('fotoima')?' ima imas magnetico magneticos':'')+(url.startsWith('/catalogo-')&&/PS2|PS4|Xbox|Nintendo/.test(area)?' jogos games':'')+(area==='Papelaria'?' impressao':'')+(area==='Acervo'?' acervo':'');
  docs.push({area,title,url,extra,name,group,full:name+' '+group+' '+canon(words+aliases)});
 }
}
function target(d){
 const link=new URL(d.url,location.origin);
 if(d.area!=='Páginas'&&d.area!=='Acervo'&&(!link.hash||link.hash.startsWith('#album='))){
  link.searchParams.set('pxitem',d.title);
  if(d.extra)link.searchParams.set('pxmedida',d.extra);
 }
 return link.pathname+link.search+link.hash;
}
function button(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;out.append(b)}
function render(){
 const q=canon(input.value),parts=q.split(' ').filter(Boolean);
 const terms=parts.filter(t=>!['de','do','da','para','em'].includes(t));
 if(!terms.length)terms.push(...parts);
 out.replaceChildren();out.scrollTop=0;
 if(!q){
  status.textContent='Experimente buscar por';
  for(const term of ['Fotocards','GTA PS2','Impressão 3D','Quadro A4','Nintendo World','Contato'])
   button(term,()=>{input.value=term;limit=16;render()});
  return;
 }
 if(!ready){status.textContent=failed?'Não foi possível carregar a busca.':'Buscando…';if(failed)button('Tentar novamente',load);return}
 const hits=[];
 for(const d of docs){
  if(!terms.every(t=>(d.full.includes(t)||(t.length>4&&t.endsWith('s')&&d.full.includes(t.slice(0,-1))))))continue;
  let score=(d.name===q?120:d.name.startsWith(q)?65:d.name.includes(q)?40:0)+(d.area==='Páginas'?12:0);
  for(const term of terms)score+=d.name.split(' ').includes(term)?18:d.name.includes(term)?10:d.group.includes(term)?6:0;
  hits.push([score,d]);
 }
 hits.sort((a,b)=>b[0]-a[0]);
 status.textContent=hits.length?hits.length+(hits.length===1?' resultado':' resultados'):'Nenhum resultado. Tente outro nome ou menos palavras.';
 for(const [,d] of hits.slice(0,limit)){
  const a=document.createElement('a'),small=document.createElement('small'),b=document.createElement('b');
  small.textContent=d.area;b.textContent=d.title+(d.extra?' · '+d.extra:'');a.href=target(d);
  a.append(small,b);a.onclick=()=>{dlg.close();if(a.href===location.href)jump()};out.append(a)
 }
 if(hits.length>limit)button('Ver mais resultados',()=>{const n=limit;limit+=20;render();out.children[n].focus()});
}
async function load(){
 if(ready||loading)return;
 loading=true;failed=false;render();
 try{
  const r=await fetch('/assets/px-indice.json?v=20261225');
  if(!r.ok)throw Error();ingest(await r.json());ready=true;
 }catch{failed=true}finally{loading=false;render()}
 if(ready)fetch('/api/px-solucoes').then(r=>r.ok?r.json():[]).then(data=>{
  ingest(data);if(dlg.open&&out.scrollTop===0&&!out.contains(root.activeElement))render()
 }).catch(()=>{});
}
btn.onclick=()=>{
 const menu=bar.querySelector('details');if(menu)menu.open=false;
 dlg.showModal();input.focus();input.select();render();load();
};
$('#x').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)dlg.close()}};
dlg.addEventListener('close',()=>btn.focus({preventScroll:true}));
dlg.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();dlg.close()}});
input.oninput=()=>{limit=16;clearTimeout(timer);timer=setTimeout(render,90)};
input.onkeydown=e=>{if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();clearTimeout(timer);render();out.querySelector('a')?.focus()}};
function jump(){
 const params=new URLSearchParams(location.search),t=params.get('pxitem');
 if(!t||t.length>250||/[<>]/.test(t))return;
 const path=location.pathname.replace(/\.html$/,'');
 const measure=params.get('pxmedida');
 const show=el=>{el.scrollIntoView({block:'center',behavior:'instant'});el.animate([{outline:'4px solid #ffac31'},{outline:'4px solid transparent'}],{duration:2600})};
 if(path==='/papelaria'){
  const el=[...document.querySelectorAll('.line h4,.choice h3,.service h3')].find(x=>norm(x.textContent)===norm(t)&&(!measure||x.parentNode.textContent.includes(measure)));
  if(el)show(el.closest('.line,article')||el);return
 }
 if(path==='/presentes'||path==='/catalogo-3d'||path==='/catalogo-pixels'||path==='/solucoes'||path==='/anuncios-pixels'||path.startsWith('/catalogo-')||['/acervo','/stephen-king','/livros-sud','/harry-potter','/warpzone','/nintendo-world','/old-games','/cavaleiros-do-zodiaco','/senhor-dos-aneis'].includes(path)){
  const field=document.querySelector('input[type=search]:not([hidden])');
  if(field&&field.getClientRects().length){field.value=t;field.dispatchEvent(new Event('input',{bubbles:true}))}
  setTimeout(()=>{
   const h=[...document.querySelectorAll('article h2,article h3,article strong,.card h3,.product h4')].find(x=>x.getClientRects().length&&norm(x.textContent)===norm(t));
   const el=h?.closest('article,.card')||h||field;if(el)show(el)
  },350)
 }
}
if(location.search.includes('pxitem='))window.addEventListener('DOMContentLoaded',()=>setTimeout(jump,120),{once:true});
})();
