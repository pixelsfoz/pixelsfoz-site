const DB='pixels-personal-album-v1', STORE='pdfs';
const volumes=[1,2,3,4,5,6,7,10];
function database(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'key'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function stored(action,mode='readonly'){const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode);let result;const req=action(tx.objectStore(STORE));req.onsuccess=()=>result=req.result;tx.oncomplete=()=>{db.close();resolve(result);};tx.onerror=()=>{db.close();reject(tx.error);};tx.onabort=()=>{db.close();reject(tx.error||Error('Armazenamento indisponível'));};});}
function volume(name){const m=name.match(/(?:volume|vol|tomo)[\s._-]*(\d+)/i);return m?Number(m[1]):null;}
async function thumbnail(file){const pdfjs=await import('./pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href;const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;try{const page=await doc.getPage(1);const original=page.getViewport({scale:1});const view=page.getViewport({scale:Math.min(280/original.width,400/original.height)});const canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;return canvas.toDataURL('image/webp',.8);}finally{await doc.destroy();}}
async function openRecord(rec){
 try{
  const reader=await import('./reader.js?v=9');
  const open=reader.openLocalPDF||window.openLocalPixelsReader;
  if(!open||!rec.file)throw Error('PDF indisponível neste aparelho.');
  await open(new File([rec.file],rec.name,{type:'application/pdf'}));
 }catch(e){alert('Não foi possível abrir o PDF salvo. Importe uma cópia válida neste aparelho.');}
}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;}
export async function mountPersonalAlbum(grid,query=''){
 const marker=Symbol();grid._personalMarker=marker;
 let records=[],busy=false,notice='';
 try{records=await stored(s=>s.getAll());}catch{notice='O armazenamento local está indisponível.';}
 function draw(){
  if(grid._personalMarker!==marker||!grid.isConnected)return;
  grid.replaceChildren();
  const intro=el('article','reference-box');
  intro.append(el('h3','', 'Diários de uma Apotecária · Acervo pessoal'),el('p','', 'Acompanhe as aventuras de Maomao na corte imperial. Escolha um volume pela capa para abrir o leitor.'));
  const help=el('p','archive-note','Importe os PDFs deste aparelho para gerar as miniaturas. As cópias ficam apenas neste navegador, sem envio ao site.');
  const input=el('input');input.type='file';input.accept='.pdf,application/pdf';input.multiple=true;input.hidden=true;
  const button=el('button','folder',busy?'Preparando capas…':'Importar PDFs neste aparelho');button.disabled=busy;button.onclick=()=>input.click();
  input.onchange=async()=>{const files=[...input.files];if(!files.length)return;busy=true;notice='';draw();let failed=0;
   for(const file of files){if(!/\.pdf$/i.test(file.name)){failed++;continue;}try{const bytes=await file.arrayBuffer();const sig=new Uint8Array(bytes,0,Math.min(5,bytes.byteLength));if(String.fromCharCode(...sig)!=='%PDF-')throw Error('PDF inválido');const copy=new Blob([bytes],{type:'application/pdf'});let cover='';try{cover=await thumbnail(copy);}catch{}const key=file.name+'|'+file.size+'|'+file.lastModified;const record={key,name:file.name,volume:volume(file.name),cover,file:copy};await stored(s=>s.put(record),'readwrite');records=records.filter(r=>r.key!==key);records.push(record);}catch{failed++;}}
   busy=false;notice=failed?failed+' arquivo(s) não puderam ser importados. Verifique o espaço disponível e se os PDFs abrem.':'Miniaturas prontas.';draw();
  };
  intro.append(help,button,input);if(notice){const msg=el('p','archive-note',notice);msg.setAttribute('role','status');intro.append(msg);}grid.append(intro);
  const q=(document.getElementById('q')?.value||query).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const nums=[...new Set([...volumes,...records.map(r=>r.volume).filter(Boolean)])].sort((a,b)=>a-b);
  for(const n of nums){const matches=records.filter(r=>r.volume===n);const title='Volume '+String(n).padStart(2,'0');
   if(q&&!('diarios de uma apotecaria '+title.toLowerCase()+' '+matches.map(r=>r.name.toLowerCase()).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q))continue;
   if(!matches.length){const card=el('article','card');card.append(el('div','personal-placeholder',String(n).padStart(2,'0')),el('strong','',title),el('small','','Importe o PDF para ver a capa'));grid.append(card);continue;}
   for(const rec of matches){const card=el('article','card');const open=el('button','personal-cover');open.setAttribute('aria-label','Ler '+rec.name);if(rec.cover){const img=el('img');img.src=rec.cover;img.alt='Capa de '+title;open.append(img);}else{open.append(el('span','personal-placeholder',String(n).padStart(2,'0')));}const read=el('button','read','Ler PDF');const action=()=>openRecord(rec);open.onclick=read.onclick=action;card.append(open,el('strong','',title),el('small','personal-filename',rec.name),read);grid.append(card);}
  }
  for(const rec of records.filter(r=>!r.volume)){if(q&&!rec.name.toLowerCase().includes(q))continue;const card=el('article','card');const open=el('button','personal-cover');if(rec.cover){const img=el('img');img.src=rec.cover;img.alt='Capa do PDF';open.append(img);}else open.append(el('span','personal-placeholder','PDF'));open.onclick=()=>openRecord(rec);card.append(open,el('strong','','Volume a identificar'),el('small','personal-filename',rec.name));grid.append(card);}
 }
 draw();
}
