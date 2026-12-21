import './format-reader.js?v=21';

let panel, heading, frame, warning, picker;
function setup(){
 if(panel)return;
 panel=document.createElement('dialog');panel.setAttribute('aria-label','Leitura do Drive');
 panel.style.cssText='width:min(1100px,98vw);height:94dvh;max-width:98vw;max-height:94dvh;padding:0;background:#0e1b3f;color:white;border:1px solid #41618e;border-radius:12px;overflow:hidden';
 const box=document.createElement('div');box.style.cssText='display:flex;flex-direction:column;height:100%';
 const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px';
 heading=document.createElement('strong');heading.style.cssText='flex:1;overflow-wrap:anywhere';
 picker=document.createElement('input');picker.type='file';picker.accept='.pdf,.epub,.mobi,.cbr,.cbz';picker.hidden=true;
 const select=document.createElement('button');select.textContent='Selecionar arquivo';select.onclick=()=>picker.click();
 select.textContent='Selecionar arquivo para ler';
 const close=document.createElement('button');close.textContent='Fechar';close.onclick=()=>panel.close();
 bar.append(heading,select,close,picker);
 warning=document.createElement('p');warning.style.cssText='padding:0 14px;color:#f9a232';
 frame=document.createElement('iframe');frame.title='Prévia do Google Drive';frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.style.cssText='width:100%;flex:1;border:0;background:white';
 box.append(bar,warning,frame);panel.append(box);document.body.append(panel);
 picker.onchange=async()=>{const file=picker.files[0];picker.value='';if(!file)return;panel.close();await window.openAnyPixelsFile?.(file);};
 panel.addEventListener('close',()=>{frame.removeAttribute('src');});
}
export async function openDriveBook(item,status){
 if(!/^[A-Za-z0-9_-]{20,100}$/.test(item.id))return;
 if(item.format==='pdf'&&!item.invalidPdf&&window.openPixelsReader)return window.openPixelsReader(item.id,item.title||item.filename,'pdf');
 if(['mobi','epub','cbz','cbr'].includes(item.format)){
  try{status.textContent='Abrindo…';const response=await fetch('/api/acervo/'+encodeURIComponent(item.id));if(!response.ok)throw Error();const file=new File([await response.blob()],item.filename);status.textContent='';await window.openAnyPixelsFile(file);return;}catch{status.textContent='Falha ao abrir o arquivo.'}
 }
 setup();heading.textContent=item.title||item.filename;
 const invalid=!!item.invalidPdf;
 const localOnly=['epub','mobi','cbr','cbz'].includes(item.format);
 warning.hidden=!invalid&&!localOnly;
 warning.textContent=invalid?'O arquivo do Drive está sem estrutura PDF reconhecível. Substitua-o por uma cópia válida ou selecione outra cópia para ler.':localOnly?'O Google Drive pode não exibir este formato. Selecione o arquivo no aparelho ou no Drive, caso ele apareça no seletor, para ler aqui no leitor Pixels.':'';
 frame.hidden=invalid||localOnly;
 if(!invalid&&!localOnly)frame.src='https://drive.google.com/file/d/'+encodeURIComponent(item.id)+'/preview';
 else frame.removeAttribute('src');
 if(status)status.textContent='';
 if(!panel.open)panel.showModal();
}
