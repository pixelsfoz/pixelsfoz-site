import { Archive } from './libarchive.js';
import { MOBI } from './foliate/mobi.js';
import { EPUB } from './foliate/epub.js';
import { unzlibSync } from './foliate/fflate.js';

Archive.init({workerUrl:new URL('./worker-bundle.js',import.meta.url)});
const types=['pdf','epub','mobi','cbr','cbz'];
export const formatOf=file=>types.find(t=>file.name.toLowerCase().endsWith('.'+t)) || (file.type==='application/pdf'?'pdf':'');
let dialog, frame, label, prev, next, sizeLabel, bigger, smaller, book, archive, page=0, scale=100, serial=0, urls=[];
function makeUI(){
 if(dialog)return;
 dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Leitor de livros');
 dialog.style.cssText='width:min(1100px,98vw);height:94dvh;max-width:98vw;max-height:94dvh;padding:0;border:1px solid #41618e;border-radius:12px;background:#0e1b3f;color:white;overflow:hidden';
 const panel=document.createElement('div');panel.style.cssText='display:flex;flex-direction:column;height:100%';
 const bar=document.createElement('div');bar.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px';
 label=document.createElement('strong');label.style.cssText='flex:1;min-width:100px;overflow-wrap:anywhere';
 const button=(s,fn)=>{const b=document.createElement('button');b.textContent=s;b.onclick=fn;bar.append(b);return b;};
 bar.append(label);prev=button('←',()=>go(page-1));sizeLabel=document.createElement('span');bar.append(sizeLabel);
 next=button('→',()=>go(page+1));smaller=button('A−',()=>zoom(-10));bigger=button('A+',()=>zoom(10));
 button('Fechar',()=>dialog.close());
 frame=document.createElement('iframe');frame.title='Conteúdo do livro';frame.setAttribute('sandbox','allow-same-origin');frame.style.cssText='width:100%;flex:1;border:0;background:#fff';
 panel.classList.add('px-keep');panel.append(bar,frame);
 window.pixelsGestures?.(dialog,[frame],bar,d=>{
 const sc=frame.contentDocument?.scrollingElement;
 if(sc&&((d>0&&sc.scrollTop+sc.clientHeight<sc.scrollHeight-2)||(d<0&&sc.scrollTop>1)))sc.scrollBy(0,d*sc.clientHeight*.9);
 else (d>0?next:prev).click();
 });dialog.append(panel);document.body.append(dialog);
 dialog.addEventListener('close',()=>{void dispose();});
}
async function dispose(){
 serial++;const oldBook=book,oldArchive=archive;book=null;archive=null;
 if(frame)frame.srcdoc='';
 for(const u of urls)URL.revokeObjectURL(u);urls=[];
 try{await oldBook?.destroy?.();}catch{}
 try{await oldArchive?.close();}catch{}
}
function zoom(delta){scale=Math.max(70,Math.min(200,scale+delta));applyScale();}
function applyScale(){try{if(frame.contentDocument?.body)frame.contentDocument.body.style.setProperty('font-size',scale+'%','important');}catch{}}
function safeHTML(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 doc.querySelectorAll('script,iframe,object,embed,form,base,meta,link[rel="preload"],audio,video').forEach(n=>n.remove());
 for(const n of doc.querySelectorAll('*'))for(const a of [...n.attributes]){
  if(/^on/i.test(a.name)||a.name==='srcdoc'||/^javascript:/i.test(a.value.trim()))n.removeAttribute(a.name);
 }
 const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="default-src 'none'; img-src blob: data:; style-src 'unsafe-inline' blob:; font-src blob: data:;";doc.head.prepend(csp);
 const style=doc.createElement('style');style.textContent='html{background:white;color:#171717}body{margin:0 auto!important;padding:20px!important;max-width:850px;overflow-wrap:break-word}img,svg{max-width:100%!important;height:auto!important}';doc.head.append(style);
 return '<!doctype html>'+doc.documentElement.outerHTML;
}
async function go(n){
 if(!book)return;const token=++serial;
 const sections=book.sections;page=Math.max(0,Math.min(sections.length-1,n));
 prev.disabled=page===0;next.disabled=page===sections.length-1;sizeLabel.textContent=(page+1)+' / '+sections.length;
 try{
  const section=sections[page];
  const src=await section.load();
  if(token!==serial)return;
  const response=await fetch(src);const html=await response.text();
  if(token!==serial)return;
  frame.onload=()=>{applyScale();try{
   const doc=frame.contentDocument;
   doc.addEventListener('click',async e=>{
    const a=e.target.closest?.('a');if(!a)return;e.preventDefault();
    const href=a.getAttribute('href');if(!href)return;
    try{const dest=book?.resolveHref?.(href);if(dest&&dest.index>=0)await go(dest.index);}catch{}
   });
  }catch{}};
  frame.srcdoc=safeHTML(html);
 }catch(e){if(token===serial)frame.srcdoc=safeHTML('<p>Não foi possível abrir esta seção.</p>');}
}
function normalize(path){
 try{return decodeURIComponent(path).replace(/^\.\//,'').replace(/^\//,'');}catch{return path;}
}
async function openText(file,type){
 makeUI();await dispose();const token=++serial;page=0;scale=100;
 label.textContent=file.name;sizeLabel.textContent='Abrindo…';prev.disabled=next.disabled=true;
 frame.srcdoc=safeHTML('<p>Carregando livro…</p>');if(!dialog.open)dialog.showModal();
 try{
  let opened;
  if(type==='mobi'){
   opened=await new MOBI({unzlib:unzlibSync}).open(file);
  }else{
   const a=await Archive.open(file);
   if(token!==serial){await a.close();return;}
   archive=a;const entries=await a.getFilesArray();
   const map=new Map(entries.map(x=>[normalize(x.path+x.file.name),x.file]));
   const loadBlob=async path=>{const entry=map.get(normalize(path));return entry?await entry.extract():null;};
   const loadText=async path=>{const b=await loadBlob(path);return b?await b.text():null;};
   opened=await new EPUB({loadText,loadBlob,getSize:path=>map.get(normalize(path))?.size||0}).init();
  }
  if(token!==serial){try{await opened.destroy?.();}catch{}return;}
  book=opened;if(!book.sections?.length)throw Error('Livro sem seções legíveis.');
  book.transformTarget?.addEventListener('load',e=>{if(e.detail.isScript)e.detail.allow=false;});
  await go(0);
 }catch(e){
  if(token!==serial)return;
  sizeLabel.textContent='';frame.srcdoc=safeHTML('<p>Não foi possível abrir este livro. O arquivo pode estar protegido por DRM, corrompido ou usar uma variante não suportada.</p>');
 }
}
window.openAnyPixelsFile=async file=>{
 if(!file)return;
 const type=formatOf(file);
 if(type==='pdf')return window.openLocalPixelsReader?.(file);
 if(type==='cbr'||type==='cbz')return window.openLocalPixelsComic?.(file);
 if(type==='epub'||type==='mobi')return openText(file,type);
 alert('Selecione um arquivo PDF, EPUB, MOBI, CBR ou CBZ.');
};
