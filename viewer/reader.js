import {Archive} from './libarchive.js';
Archive.init({workerUrl: new URL('./worker-bundle.js', import.meta.url)});
const $=id=>document.getElementById(id);
const dialog=$('reader'), stage=$('stage'), status=$('reader-status');
let controller, archive, pdf, entries=[], page=1, total=0, zoom=1, kind='', task, imageURL='', generation=0, drawGeneration=0, resizeTimer;
const images=/\.(jpe?g|png|webp|gif|avif|bmp)$/i;
const natural=(a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'});
function clearImage(){if(imageURL){URL.revokeObjectURL(imageURL);imageURL='';}}
let loadingPdf,toyFile;
async function cleanup(){
 toyFile=null;loadingPdf?.destroy().catch(()=>{});loadingPdf=null;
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
   if(kind==='toy'){
    const [type,offset,size,compression]=toyPages[page-1];
    let block;
    if(toyFile)block=toyFile.slice(offset,offset+size);
    else{
     const res=await fetch('/api/acervo/1Wxr4k1gj6QhPZeJHQZMtGwHu7qQ77RGb',{headers:{Range:'bytes='+offset+'-'+(offset+size-1)},signal:controller.signal});
     if(!res.ok)throw Error();
     const data=await res.blob();if(gen!==drawGeneration)return;
     if(res.status===200){toyFile=data;block=data.slice(offset,offset+size)}else block=data;
    }
    if(block.size!==size)throw Error();
    if(compression===8)block=await new Response(block.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    if(gen!==drawGeneration)return;
    if(type==='img'){
      let img=new Image();img.alt='Página '+page;img.style.cssText='display:block;margin:auto;max-width:none;width:'+Math.round(Math.min(980,maxWidth)*zoom)+'px;height:auto';
      imageURL=URL.createObjectURL(new Blob([block],{type:'image/jpeg'}));img.src=imageURL;stage.append(img);await img.decode();
    }else{
      const xml=new DOMParser().parseFromString(await block.text(),'application/xml');if(gen!==drawGeneration)return;
      let article=document.createElement('article');article.className='px-text';article.style.cssText='max-width:760px;padding:24px;margin:auto;background:#fff;color:#141923;text-align:left;line-height:1.65;font-size:'+zoom+'rem';
      for(let node of xml.querySelectorAll('body h1, body h2, body p')){let line=document.createElement('p');line.textContent=node.textContent;article.append(line)}
      stage.append(article);
    }
   }else if(kind==='pdf'){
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
 $('forget-local').hidden=true;$('forget-local').dataset.id=id;if($('remember-local'))$('remember-local').checked=false;
 $('reader-title').textContent=title; $('reader-tools').hidden=true;$('fallback').hidden=true;
if(!dialog.open)dialog.showModal();message('Buscando arquivo no Google Drive…');

 $('retry-reader').onclick=()=>open(id,title,type);
 if(type==='toy'){
   controller=new AbortController();kind='toy';page=1;total=toyPages.length;$('reader-tools').hidden=false;await draw();return;
 }
 if(type==='pdf'){
   try{
    const lib=await import('./pdf.mjs');if(gen!==generation)return;
    lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href;
    loadingPdf=lib.getDocument({url:'/api/acervo/'+encodeURIComponent(id),disableStream:true,disableAutoFetch:true,rangeChunkSize:524288});
    const loaded=await loadingPdf.promise;if(gen!==generation){await loaded.destroy();return}
    pdf=loaded;loadingPdf=null;kind='pdf';page=1;total=pdf.numPages;$('reader-tools').hidden=false;await draw();return;
   }catch{if(gen!==generation)return}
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

// ZIP offsets in the verified 5 TB edition, in EPUB spine order. SHA-256 4bbb89f5729a06cd9f49e3041dc64e4025b9933a2d094ebecf01515ae5d30201
const toyPages=[["img",12076,530525,8],["img",542656,207112,8],["text",691,2458,8],["img",50910384,296669,8],["img",53800305,228349,8],["img",56726202,231175,8],["img",59542593,281052,8],["img",62334442,250845,8],["img",65066974,224674,8],["img",67957197,268836,8],["img",749824,281290,8],["img",3748089,252321,8],["img",6603011,218528,8],["img",9587593,251964,8],["img",11810250,275577,8],["img",14878966,254572,8],["img",18025946,282948,8],["img",21271670,247012,8],["img",24504054,287582,8],["img",27515386,257779,8],["img",30675235,228404,8],["img",33602490,256311,8],["img",36967286,272645,8],["img",40153829,250554,8],["img",43611067,246055,8],["img",46948306,274981,8],["img",49733258,269755,8],["img",50183605,249240,8],["img",50432901,275915,8],["img",50708872,201457,8],["img",51207109,241182,8],["img",51448347,245330,8],["img",51693733,279189,8],["img",51972978,287231,8],["img",52260265,264807,8],["img",52525128,256001,8],["img",52781185,255305,8],["img",53036546,267228,8],["img",53303830,259683,8],["img",53563569,236681,8],["img",54028710,297219,8],["img",54325985,270224,8],["img",54596265,272602,8],["img",54868923,270199,8],["img",55139178,296213,8],["img",55435447,258322,8],["img",55693825,252946,8],["img",55946827,220822,8],["img",56167705,251401,8],["img",56419162,306985,8],["img",56957433,287900,8],["img",57245389,256042,8],["img",57501487,252435,8],["img",57753978,270002,8],["img",58024036,247025,8],["img",58271117,273231,8],["img",58544404,221664,8],["img",58766124,237052,8],["img",59003232,259651,8],["img",59262939,279599,8],["img",59823701,268482,8],["img",60092239,299857,8],["img",60392152,252026,8],["img",60644234,265775,8],["img",60910065,225604,8],["img",61135725,253421,8],["img",61389202,223248,8],["img",61612506,229782,8],["img",61842344,230138,8],["img",62072538,261849,8],["img",62585343,255510,8],["img",62840909,261696,8],["img",63102661,240163,8],["img",63342880,230263,8],["img",63573199,253441,8],["img",63826696,246300,8],["img",64073052,219198,8],["img",64292306,245986,8],["img",64538348,255819,8],["img",64794223,272696,8],["img",65291704,260656,8],["img",65552416,267610,8],["img",65820082,271885,8],["img",66092023,248211,8],["img",66340290,244985,8],["img",66585331,276168,8],["img",66861555,248728,8],["img",67110339,267005,8],["img",67377400,301852,8],["img",67679308,277834,8],["img",68226089,273927,8],["img",68500072,239310,8],["img",68739438,179957,8],["img",68919451,262863,8],["img",69182370,263275,8],["img",69445701,224173,8],["img",69669930,286787,8],["img",69956773,293074,8],["img",70249903,259918,8],["img",70509877,260092,8],["img",1031171,246592,8],["img",1277820,255370,8],["img",1533247,262575,8],["img",1795879,264367,8],["img",2060303,270969,8],["img",2331329,241318,8],["img",2572704,282289,8],["img",2855050,292095,8],["img",3147202,312290,8],["img",3459549,288484,8],["img",4000467,280874,8],["img",4281398,294997,8],["img",4576452,252323,8],["img",4828832,267772,8],["img",5096661,255036,8],["img",5351754,276861,8],["img",5628672,220524,8],["img",5849253,246552,8],["img",6095862,225548,8],["img",6321467,281488,8],["img",6821596,357218,8],["img",7178871,261192,8],["img",7440120,255872,8],["img",7696049,238046,8],["img",7934152,258759,8],["img",8192968,253604,8],["img",8446629,269911,8],["img",8716597,259588,8],["img",8976242,288635,8],["img",9264934,322603,8],["img",9839614,240433,8],["img",10080104,37141,8],["img",10117302,285277,8],["img",10402636,216446,8],["img",10619139,314963,8],["img",10934159,289526,8],["img",11223742,280962,8],["img",11504761,305433,8],["img",12085884,305808,8],["img",12391749,285798,8],["img",12677604,231579,8],["img",12909240,300982,8],["img",13210279,284966,8],["img",13495302,308512,8],["img",13803871,265527,8],["img",14069455,270717,8],["img",14340229,287094,8],["img",14627380,251530,8],["img",15133595,296010,8],["img",15429662,270040,8],["img",15699759,309911,8],["img",16009727,304928,8],["img",16314712,275931,8],["img",16590700,294196,8],["img",16884953,207933,8],["img",17092943,285551,8],["img",17378551,339237,8],["img",17717845,308045,8],["img",18308951,305692,8],["img",18614700,301005,8],["img",18915762,300608,8],["img",19216427,301437,8],["img",19517921,325588,8],["img",19843566,300408,8],["img",20144031,290415,8],["img",20434503,317001,8],["img",20751561,234176,8],["img",20985794,285820,8],["img",21518739,278040,8],["img",21796836,298873,8],["img",22095766,290629,8],["img",22386452,261818,8],["img",22648327,318544,8],["img",22966928,309248,8],["img",23276233,301348,8],["img",23577638,285551,8],["img",23863246,311718,8],["img",24175021,328977,8],["img",24791693,331905,8],["img",25123655,278781,8],["img",25402493,279905,8],["img",25682455,269624,8],["img",25952136,241522,8],["img",26193715,263817,8],["img",26457589,294868,8],["img",26752514,270060,8],["img",27022631,284597,8],["img",27307285,208045,8],["img",27773222,248930,8],["img",28022209,292537,8],["img",28314803,247350,8],["img",28562210,285857,8],["img",28848124,285517,8],["img",29133698,313051,8],["img",29446806,272159,8],["img",29719022,333309,8],["img",30052388,314769,8],["img",30367214,307965,8],["img",30903696,288882,8],["img",31192635,285654,8],["img",31478346,284719,8],["img",31763122,243068,8],["img",32006247,220406,8],["img",32226710,308373,8],["img",32535140,260143,8],["img",32795340,261664,8],["img",33057061,272873,8],["img",33329991,272443,8],["img",33858858,280007,8],["img",34138922,314593,8],["img",34453572,309308,8],["img",34762937,317643,8],["img",35080637,325834,8],["img",35406528,300632,8],["img",35707217,305442,8],["img",36012716,302013,8],["img",36314786,327264,8],["img",36642107,325123,8],["img",37239988,299232,8],["img",37539277,318695,8],["img",37858029,310203,8],["img",38168289,285691,8],["img",38454037,276912,8],["img",38731006,314896,8],["img",39045959,199851,8],["img",39245867,269113,8],["img",39515037,317502,8],["img",39832596,321177,8],["img",40404440,293000,8],["img",40697497,323230,8],["img",41020784,282256,8],["img",41303097,325191,8],["img",41628345,340989,8],["img",41969391,351800,8],["img",42321248,333046,8],["img",42654351,338254,8],["img",42992662,307164,8],["img",43299883,311128,8],["img",43857179,295069,8],["img",44152305,350949,8],["img",44503311,315684,8],["img",44819052,354372,8],["img",45173481,287590,8],["img",45461128,288294,8],["img",45749479,335075,8],["img",46084611,321091,8],["img",46405759,275858,8],["img",46681674,266576,8],["img",47223344,297372,8],["img",47520773,191360,8],["img",47712190,258677,8],["img",47970924,291951,8],["img",48262932,195621,8],["img",48458610,238740,8],["img",48697407,258041,8],["img",48955505,259942,8],["img",49215504,239013,8],["img",49454574,278628,8],["img",50003070,38379,8],["text",7457,684,8],["text",10451,1240,8],["img",50041506,11034,8],["img",50052597,130952,8]];
