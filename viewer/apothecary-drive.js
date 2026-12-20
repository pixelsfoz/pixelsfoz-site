import {apothecaryCovers} from './apothecary-covers.js?v=5tb-20261220';
import {apothecaryFiles} from './apothecary-catalog.js?v=5tb-20261220';
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;}
export function mountApothecaryDrive(grid,query=''){
 const marker=Symbol();grid._apothecaryMarker=marker;
 function draw(){
  if(!grid.isConnected||grid._apothecaryMarker!==marker)return;
  grid.replaceChildren();
  const intro=el('article','reference-box');
  intro.append(el('h3','','Diários de uma Apotecária'),el('p','','PDFs vinculados ao Google Drive. Escolha o volume e a versão para ler no Acervo Pixels.'));
  grid.append(intro);
  const q=norm((document.getElementById('q')?.value||query).trim());let count=0;
  const volumes=[...new Set(apothecaryFiles.map(f=>f.volume))].sort((a,b)=>a-b);
  for(const volume of volumes){
   const list=apothecaryFiles.filter(f=>f.volume===volume&&(!q||norm(f.name+' volume '+volume+' diarios de uma apotecaria').includes(q)));
   if(!list.length)continue;
   grid.append(el('h3','book-group-heading',volume?'Volume '+String(volume).padStart(2,'0'):'PDF sem volume identificado'));
   list.forEach((f,i)=>{
    count++;const card=el('article','card book-card');const cover=el('button','book-cover');cover.setAttribute('aria-label','Ler '+f.name);
    const img=el('img');img.alt='';img.loading='lazy';img.src=apothecaryCovers[f.id]||'https://drive.google.com/thumbnail?id='+encodeURIComponent(f.id)+'&sz=w400';
    img.onerror=()=>{cover.replaceChildren(el('span','personal-placeholder',volume?String(volume).padStart(2,'0'):'PDF'));};cover.append(img);
    const title=el('strong','',volume?'Volume '+String(volume).padStart(2,'0')+(list.length>1?' · Versão '+(i+1):''):'Diários de uma Apotecária');
    const filename=el('small','personal-filename',f.name);
    const read=el('button','read','Ler PDF');
    const action=async()=>{try{await import('./reader.js?v=10');if(!window.openPixelsReader)throw Error();await window.openPixelsReader(f.id,title.textContent,'pdf');}catch{alert('Não foi possível iniciar o leitor. Atualize a página e tente novamente.');}};
    cover.onclick=read.onclick=action;card.append(cover,title,filename,read);grid.append(card);
   });
  }
  if(!count)grid.append(el('p','archive-note','Nenhum PDF encontrado para esta pesquisa.'));
 }
 draw();
}
