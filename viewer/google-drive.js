// Google Drive access is limited to files explicitly selected in Google Picker.
const $=id=>document.getElementById(id);
const configKey='pixels-drive-config-v1',selectionKey='pixels-drive-selection-v1';
let token='',expires=0,ready=false,tokenClient=null;
let config={},selected=new Set();
try{config=JSON.parse(localStorage.getItem(configKey)||'{}');selected=new Set(JSON.parse(localStorage.getItem(selectionKey)||'[]'));}catch{}
const allowed=()=>new Set((typeof catalog!=='undefined'&&catalog[3]?.files||[]).map(f=>f.id));
const status=s=>{$('google-status').textContent=s;};
for(const [id,key] of [['google-client','client'],['google-key','key'],['google-project','project']])$(id).value=config[key]||'';
function script(url){
 return new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src=url;s.async=true;s.onload=resolve;s.onerror=()=>reject(Error('Falha ao carregar o serviço Google.'));document.head.append(s);
 });
}
async function prepare(){
 if(ready)return;
 await Promise.all([
  window.google?.accounts?.oauth2?Promise.resolve():script('https://accounts.google.com/gsi/client'),
  window.gapi?Promise.resolve():script('https://apis.google.com/js/api.js')
 ]);
 await new Promise((resolve,reject)=>gapi.load('picker',{callback:resolve,onerror:()=>reject(Error('Google Picker indisponível.')),timeout:20000,ontimeout:()=>reject(Error('Tempo esgotado.'))}));
 ready=true;
}
function readConfig(){
 const c={client:$('google-client').value.trim(),key:$('google-key').value.trim(),project:$('google-project').value.trim()};
 if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(c.client)||!c.key||!/^\d+$/.test(c.project))throw Error('Preencha o ID OAuth, a chave de API e o número do projeto.');
 if(c.client!==config.client){selected=new Set();token='';expires=0;try{localStorage.removeItem(selectionKey);}catch{}}
 config=c;try{localStorage.setItem(configKey,JSON.stringify(c));}catch{}
}
$('google-prepare').onclick=async()=>{
 try{readConfig();status('Preparando serviços Google…');await prepare();$('google-connect').disabled=false;$('google-select').disabled=false;status('Pronto. Conecte e selecione os capítulos do acervo.');}
 catch(e){status(e.message);}
};
function validToken(){return Boolean(token&&Date.now()<expires);}
function picker(){
 const view=new google.picker.DocsView(google.picker.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false).setParent('15T4rwsDovMqx5oBHyVcyDQC2JyAAwokY');
 const p=new google.picker.PickerBuilder().addView(view).enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
  .setOAuthToken(token).setDeveloperKey(config.key).setAppId(config.project).setOrigin(location.origin)
  .setCallback(data=>{
    if(data[google.picker.Response.ACTION]===google.picker.Action.PICKED){
      const permitted=allowed(),docs=data[google.picker.Response.DOCUMENTS]||[];let n=0;
      for(const doc of docs){const id=doc[google.picker.Document.ID];if(permitted.has(id)){selected.add(id);n++;}}
      try{localStorage.setItem(selectionKey,JSON.stringify([...selected]));}catch{}
      status(n+' capítulo(s) autorizado(s) nesta seleção. Total lembrado: '+selected.size+'.');
    }else if(data[google.picker.Response.ACTION]===google.picker.Action.CANCEL)status('Seleção cancelada.');
  }).build();p.setVisible(true);
}
function authorize(selectFiles){
 if(!ready){status('Prepare a conexão primeiro.');return;}
 if(validToken()){if(selectFiles)picker();else status('Sessão conectada. '+selected.size+' capítulo(s) selecionado(s).');return;}
 tokenClient=google.accounts.oauth2.initTokenClient({
  client_id:config.client,scope:'https://www.googleapis.com/auth/drive.file',
  callback:r=>{
    if(r.error||!r.access_token){status('A autorização Google não foi concluída.');return;}
    token=r.access_token;expires=Date.now()+Math.max(0,Number(r.expires_in||3600)-60)*1000;
    status('Sessão conectada. '+selected.size+' capítulo(s) selecionado(s).');
    if(selectFiles)picker();
  },
  error_callback:()=>status('A janela de autorização foi fechada ou bloqueada.')
 });
 tokenClient.requestAccessToken({prompt:''});
}
$('google-connect').onclick=()=>authorize(false);
$('google-select').onclick=()=>authorize(true);
window.getPixelsDriveFile=async(id,signal)=>{
 if(!allowed().has(id))throw Error('Arquivo fora do catálogo.');
 if(!validToken())throw Error('Conecte sua conta Google nas configurações do acervo.');
 if(!selected.has(id))throw Error('Selecione este capítulo no Google Picker nas configurações do acervo.');
 const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media',
  {headers:{Authorization:'Bearer '+token},signal,cache:'no-store'});
 if(r.status===401){token='';expires=0;throw Error('Sessão expirada. Conecte novamente.');}
 if(!r.ok)throw Error('O Google Drive não autorizou a leitura deste capítulo ('+r.status+').');
 return r;
};
window.openPixelsGoogleSettings=()=>{
 const box=$('google-settings');box.open=true;box.scrollIntoView({behavior:'smooth',block:'start'});
};
