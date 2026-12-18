import './format-reader.js';
import { driveBooks } from './drive-catalog.js';

export async function openDriveBook(item, status) {
 if(!driveBooks.some(b=>b.id===item.id))return;
 const preview=()=>window.openPixelsReader?.(item.id,item.filename,'pdf');
 if(item.format==='doc'||item.format==='docx'){preview();return;}
 if(status)status.textContent='Carregando do Drive…';
 try{
  const response=await fetch('/api/drive/'+encodeURIComponent(item.id),{signal:AbortSignal.timeout(90000)});
  if(!response.ok)throw Error('Drive indisponível');
  const blob=await response.blob();
  if(!blob.size)throw Error('Arquivo vazio');
  if(item.format==='pdf'){
   const head=await blob.slice(0,1024).text();
   if(!head.includes('%PDF-'))throw Error('PDF não reconhecido');
  }
  if(!window.openAnyPixelsFile)throw Error('Leitor indisponível');
  await window.openAnyPixelsFile(new File([blob],item.filename,{type:blob.type}));
  if(status)status.textContent='';
 }catch{
  if(item.format==='pdf'){
   if(status)status.textContent='Abrindo prévia do Google Drive.';
   preview();
  }else if(status){
   status.textContent='Não foi possível obter o arquivo do Drive. Verifique o acesso de leitura ou tente novamente.';
  }
 }
}
