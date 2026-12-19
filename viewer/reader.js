import {Archive} from './libarchive.js';
Archive.init({workerUrl: new URL('./worker-bundle.js', import.meta.url)});
const $=id=>document.getElementById(id);
const dialog=$('reader'), stage=$('stage'), status=$('reader-status');
let controller, archive, pdf, entries=[], page=1, total=0, zoom=1, kind='', task, imageURL='', generation=0, drawGeneration=0, resizeTimer;
const images=/\.(jpe?g|png|webp|gif|avif|bmp)$/i;
const natural=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
function clearImage(){if(imageURL){URL.revokeObjectURL(imageURL);imageURL='';}}
async function cleanup(){
  generation++;drawGeneration++;controller?.abort();controller=null;
  try{task?.cancel();}catch{} task=null;
  if(pdf){try{await pdf.destroy();}catch{}pdf=null;}
  if(archive){try{await archive.close();}catch{}archive=null;}
  entries=[];total=0;page=1;zoom=1;kind='';clearImage();stage.replaceChildren();
}
function controls(){
 $('prev').disabled=page<=1;$('next').disabled=page>=total;
 $('page-number').value=total?page:1;$('page-number').max=total||1;
 $('page-total').textContent=' / '+(total||'—');
 $('zoom-label').textContent=Math.round(zoom*100)+'%';
 $('zoom-out').disabled=zoom<=0.75;$('zoom-in').disabled=zoom>=3;
}
function message(s){status.textContent=s;}

function cacheOperation(mode,action){
 return new Promise((resolve,reject)=>{
   if(!('indexedDB' in window)){reject(Error('Armazenamento indisponível.'));return;}
   const request=indexedDB.open('pixels-acervo-local',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('chapters');
   request.onerror=()=>reject(request.error);
   request.onsuccess=()=>{
     const db=request.result;let tx;
     try{tx=db.transaction('chapters',mode);const op=action(tx.objectStore('chapters'));let value;
       op.onsuccess=()=>{value=op.result;};
       tx.oncomplete=()=>{db.close();resolve(value);};
       tx.onerror=()=>{db.close();reject(tx.error);};
       tx.onabort=()=>{db.close();reject(tx.error||Error('Operação cancelada.'));};
     }catch(e){db.close();reject(e);}
   };
 });
}
const savedChapter=id=>cacheOperation('readonly',s=>s.get(id)).catch(()=>null);
const rememberChapter=(id,file)=>cacheOperation('readwrite',s=>s.put(file,id));
const forgetChapter=id=>cacheOperation('readwrite',s=>s.delete(id));


async function openBlob(blob, type, title, gen){
 if(gen!==generation)return;
 if(type==='pdf'){
   const lib=await import('./pdf.mjs');lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href;
   const doc=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
   if(gen!==generation){await doc.destroy();return;}pdf=doc;total=pdf.numPages;kind='pdf';
 }else{
   const f=new File([blob],title,{type:'application/octet-stream'});
   const a=await Promise.race([Archive.open(f),new Promise((_,reject)=>setTimeout(()=>reject(Error('Arquivo não reconhecido ou protegido.')),45000))]);
   if(gen!==generation){await a.close();return;}archive=a;
   const all=await archive.getFilesArray();
   entries=all.filter(x=>images.test(x.file.name)).sort((a,b)=>natural(a.path+a.file.name,b.path+b.file.name));
   if(!entries.length)throw Error('Nenhuma imagem encontrada no arquivo.');
   total=entries.length;kind='comic';
 }
 page=1;zoom=1;$('reader-tools').hidden=false;$('fallback').hidden=true;controls();await draw();
}
async function draw(){
 if(!total)return;
 let gen=++drawGeneration;try{
   if(task){try{task.cancel();}catch{}task=null;}
   message('Carregando página '+page+'…');controls();stage.replaceChildren();clearImage();
   const maxWidth=Math.max(180,stage.clientWidth-24);
   if(kind==='pdf'){
     const p=await pdf.getPage(page);if(gen!==drawGeneration)return;
     let base=p.getViewport({scale:1});let scale=Math.min(maxWidth/base.width,1.8)*zoom;
     let v=p.getViewport({scale});let ratio=Math.min(window.devicePixelRatio||1,2,4096/Math.max(v.width,v.height));
     let canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width*ratio);canvas.height=Math.ceil(v.height*ratio);
     canvas.style.width=v.width+'px';canvas.style.height=v.height+'px';canvas.setAttribute('aria-label','Página '+page);
     stage.append(canvas);task=p.render({canvasContext:canvas.getContext('2d'),viewport:v,transform:ratio===1?null:[ratio,0,0,ratio,0,0]});
     await task.promise;task=null;
   }else{
     const f=await entries[page-1].file.extract();if(gen!==drawGeneration)return;
     imageURL=URL.createObjectURL(f);let img=new Image();img.alt='Página '+page;img.src=imageURL;
     img.style.width=Math.round(maxWidth*zoom)+'px';img.style.maxWidth='none';stage.append(img);await img.decode();
   }
   if(gen!==drawGeneration)return;stage.scrollTop=0;stage.scrollLeft=0;message('Página '+page+' de '+total);
 }catch(e){if(gen===drawGeneration)message('Não foi possível mostrar esta página.');}
}
function go(n){if(!total)return;page=Math.max(1,Math.min(total,Number(n)||1));draw();}
async function open(id,title,type){
 await cleanup();let gen=generation;
 $('forget-local').hidden=true;$('forget-local').dataset.id=id;$('remember-local').checked=false;
 $('reader-title').textContent=title; $('reader-tools').hidden=true;$('fallback').hidden=true;
if(!dialog.open)dialog.showModal();message('Buscando arquivo no Google Drive…');

 $('retry-reader').onclick=()=>open(id,title,type);
 if(type==='pdf'){
   const frame=document.createElement('iframe');
   frame.title='Visualizador de PDF';
   frame.src='https://drive.google.com/file/d/'+encodeURIComponent(id)+'/preview';
   frame.allow='fullscreen';frame.referrerPolicy='strict-origin-when-cross-origin';frame.style.cssText='width:100%;height:calc(100% - 42px);border:0';
   const link=document.createElement('a');link.href='https://drive.google.com/file/d/'+encodeURIComponent(id)+'/view';link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir PDF no Google Drive';link.style.cssText='display:block;padding:8px;color:#85d4ff';
   stage.replaceChildren(frame,link);
   message('Prévia do Google Drive. Se não carregar, use o link abaixo da prévia.');
   return;
 }
 if(type==='comic'){
   const saved=await savedChapter(id);
   if(gen!==generation)return;
   if(saved){
     try{$('forget-local').hidden=false;await openBlob(saved,'comic',title,gen);return;}
     catch(e){message('O CBR salvo neste aparelho não pôde ser aberto.');$('fallback').hidden=false;$('local-cbr').value='';bindLocal(id,title,gen);return;}
   }
 }
 controller=new AbortController();
 try{
   if(!window.getPixelsDriveFile)throw Error('A conexão Google ainda não está disponível.');
   const r=await window.getPixelsDriveFile(id,controller.signal);
   if(!r.ok)throw Error('HTTP '+r.status);
   const blob=await r.blob();const sig=new Uint8Array(await blob.slice(0,8).arrayBuffer());
   const valid=(sig[0]===80&&sig[1]===75)||(sig[0]===82&&sig[1]===97&&sig[2]===114);
   if(!valid)throw Error('O Drive não retornou um arquivo CBR válido.');
   await openBlob(blob,type,title,gen);
 }catch(e){
   if(gen!==generation)return;
   message(e.message||'Não foi possível carregar o CBR.');
   $('fallback').hidden=false;
   $('local-cbr').value='';bindLocal(id,title,gen);
 }

}
function bindLocal(id,title,gen){
 $('local-cbr').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   try{
     message('Abrindo arquivo local…');await openBlob(file,'comic',title,gen);
     if(gen!==generation)return;
     if($('remember-local').checked){
       try{await rememberChapter(id,file);$('forget-local').hidden=false;}
       catch(err){message('Arquivo aberto. Não foi possível guardá-lo neste aparelho.');}
     }
   }catch(err){message('Não foi possível abrir o arquivo selecionado.');}
 };
}
$('forget-local').onclick=async()=>{
 const id=$('forget-local').dataset.id;if(!id)return;
 try{await forgetChapter(id);$('forget-local').hidden=true;message('Cópia local removida.');}
 catch(e){message('Não foi possível remover a cópia local.');}
};
$('close-reader').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{cleanup();});
$('prev').onclick=()=>go(page-1);$('next').onclick=()=>go(page+1);
$('page-number').onchange=e=>go(e.target.value);
$('zoom-in').onclick=()=>{zoom=Math.min(3,zoom+.25);draw();};
$('zoom-out').onclick=()=>{zoom=Math.max(.75,zoom-.25);draw();};
$('fit').onclick=()=>{zoom=1;draw();};
document.addEventListener('keydown',e=>{if(!dialog.open||e.target.tagName==='INPUT')return;if(e.key==='ArrowRight'){e.preventDefault();go(page+1);}if(e.key==='ArrowLeft'){e.preventDefault();go(page-1);}});
window.addEventListener('resize',()=>{if(dialog.open&&total){clearTimeout(resizeTimer);resizeTimer=setTimeout(draw,220);}});
window.openPixelsReader=open;

window.openLocalPixelsReader=async function(file){
 if(!file||!(/\.pdf$/i.test(file.name)||file.type==='application/pdf')){alert('Selecione um PDF.');return;}
 await cleanup();const gen=generation;
 $('forget-local').hidden=true;$('reader-title').textContent=file.name;
 $('reader-tools').hidden=true;$('fallback').hidden=true;
 if(!dialog.open)dialog.showModal();message('Abrindo PDF neste aparelho…');
 try{await openBlob(file,'pdf',file.name,gen);}
 catch(e){
  if(gen!==generation)return;
  clearImage();stage.replaceChildren();$('reader-tools').hidden=true;
  try{
   imageURL=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));
   const link=document.createElement('a');link.href=imageURL;link.target='_blank';link.rel='noopener';link.textContent='Abrir PDF em nova aba';link.style.cssText='display:block;padding:10px;color:#85d4ff';
   const frame=document.createElement('iframe');frame.title='Visualizador nativo de PDF';frame.src=imageURL;stage.append(link,frame);
   message('O leitor integrado não conseguiu renderizar. Use a prévia nativa ou abra o PDF em outra aba.');
  }catch{message('Não foi possível abrir este PDF. Verifique se o arquivo está íntegro.');}
 }
};



window.openLocalPixelsComic=async function(file){
 if(!file||!/\.(cbr|cbz)$/i.test(file.name)){alert('Selecione um CBR ou CBZ.');return;}
 await cleanup();const gen=generation;
 $('forget-local').hidden=true;$('reader-title').textContent=file.name;
 $('reader-tools').hidden=true;$('fallback').hidden=true;
 if(!dialog.open)dialog.showModal();message('Abrindo quadrinhos neste aparelho…');
 try{await openBlob(file,'comic',file.name,gen);}
 catch(e){if(gen===generation)message('Não foi possível abrir o arquivo. Verifique se está íntegro e sem senha.');}
};
