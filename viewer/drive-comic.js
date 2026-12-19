// Google OAuth access stays in this browser session. No files are proxied.
let gisPromise, token = '', expires = 0;
function googleIdentity(){
 if(window.google?.accounts?.oauth2)return Promise.resolve(window.google.accounts.oauth2);
 if(!gisPromise)gisPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
  script.onload=()=>window.google?.accounts?.oauth2?resolve(window.google.accounts.oauth2):reject(Error('Google indisponível.'));
  script.onerror=()=>{gisPromise=null;reject(Error('Não foi possível carregar o acesso Google.'));};
  document.head.append(script);
 });
 return gisPromise;
}
function clientId(){try{return localStorage.getItem('pixels-google-oauth-client')||'';}catch{return '';}}
function element(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
export function openDriveComic(item){
 const dialog=element('dialog');dialog.setAttribute('aria-label','Acesso ao capítulo');
 dialog.style.cssText='width:min(92vw,460px);border:1px solid #55b9ff;border-radius:16px;background:#101a39;color:white;padding:22px';
 const heading=element('h2',item.name.replace(/\.[^.]+$/,''));
 const status=element('p','Tentando abrir o capítulo público do Drive…');
 const connect=element('button','Ler com Google');connect.className='read';
 const settings=element('button','Configurar acesso Google');
 const close=element('button','Fechar');close.onclick=()=>dialog.close();
 const form=element('div');form.hidden=true;
 const label=element('label','ID do cliente OAuth para aplicativo da Web');
 const input=element('input');input.type='text';input.value=clientId();input.placeholder='…apps.googleusercontent.com';input.style.cssText='display:block;width:100%;margin:8px 0;padding:8px';
 label.append(input);const save=element('button','Salvar configuração');form.append(label,save);
 save.onclick=()=>{const id=input.value.trim();if(!/^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)){status.textContent='Informe um ID OAuth válido.';return;}
  try{localStorage.setItem('pixels-google-oauth-client',id);}catch{status.textContent='Não foi possível salvar neste navegador.';return;}
  token='';expires=0;form.hidden=true;status.textContent='Configuração salva. Toque em Ler com Google.';
 };
 settings.onclick=()=>{form.hidden=!form.hidden;};
 async function openArchive(blob){
  const sig=new Uint8Array(await blob.slice(0,4).arrayBuffer());
  if(!((sig[0]===80&&sig[1]===75)||(sig[0]===82&&sig[1]===97&&sig[2]===114)))throw Error('O Drive não retornou um arquivo de quadrinhos válido.');
  if(!window.openLocalPixelsComic)throw Error('O leitor ainda não carregou. Atualize a página.');
  if(!dialog.open)return;
  dialog.close();await window.openLocalPixelsComic(new File([blob],item.name,{type:'application/octet-stream'}));
 }
 async function publicRead(){
  connect.disabled=true;
  try{
   const url=new URL('https://drive.usercontent.google.com/download');
   url.search=new URLSearchParams({id:item.id,export:'download',confirm:'t'}).toString();
   const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error('Drive indisponível');
   await openArchive(await response.blob());
  }catch{
   status.textContent='O Google não permitiu a leitura direta neste navegador. Você pode conectar sua conta Google.';
  }finally{connect.disabled=false;}
 }
 async function read(access){
  status.textContent='Carregando o capítulo…';
  const response=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(item.id)+'?alt=media',{headers:{Authorization:'Bearer '+access}});
  if(response.status===401){token='';expires=0;throw Error('A sessão expirou. Conecte novamente.');}
  if(!response.ok)throw Error('O Google não permitiu ler este arquivo (HTTP '+response.status+').');
  const blob=await response.blob();const sig=new Uint8Array(await blob.slice(0,4).arrayBuffer());
  if(sig[0]!==80||sig[1]!==75)throw Error('O arquivo recebido não é um CBZ válido.');
  if(!window.openLocalPixelsComic)throw Error('O leitor ainda não carregou. Atualize a página.');
  if(!dialog.open)return;
  dialog.close();await window.openLocalPixelsComic(new File([blob],item.name,{type:'application/zip'}));
 }
 connect.onclick=async()=>{
  if(!clientId()){form.hidden=false;status.textContent='É necessário configurar o ID OAuth do projeto Google Cloud.';return;}
  connect.disabled=true;
  try{
   if(token&&Date.now()<expires){await read(token);return;}
   const oauth=await googleIdentity();
   const client=oauth.initTokenClient({client_id:clientId(),scope:'https://www.googleapis.com/auth/drive.readonly',
    callback:async result=>{try{if(result.error||!result.access_token)throw Error('O acesso Google não foi autorizado.');
      token=result.access_token;expires=Date.now()+Math.max(0,Number(result.expires_in||0)-60)*1000;
      await read(token);
     }catch(e){status.textContent=e.message;}finally{connect.disabled=false;}},
    error_callback:()=>{status.textContent='A conexão Google foi cancelada ou falhou.';connect.disabled=false;}
   });client.requestAccessToken();
  }catch(e){status.textContent=e.message;connect.disabled=false;}
 };
 dialog.append(heading,status,connect,settings,form,close);document.body.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();void publicRead();
}
