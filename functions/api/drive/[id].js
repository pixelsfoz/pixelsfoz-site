import { driveBooks } from '../../../viewer/drive-catalog.js';

// Only files explicitly included in the public catalogue may be requested.
export async function onRequestGet({params, request}) {
 const id=String(params.id || '');
 if(!/^[A-Za-z0-9_-]{20,100}$/.test(id) || !driveBooks.some(b=>b.id===id))
  return new Response('Arquivo fora do catálogo.',{status:404});
 const headers=new Headers();
 const range=request.headers.get('Range');
 if(range && /^bytes=\d+-\d*$/.test(range))headers.set('Range',range);
 try{
  const url='https://drive.usercontent.google.com/download?id='+encodeURIComponent(id)+'&export=download&confirm=t';
  const upstream=await fetch(url,{headers,redirect:'follow'});
  const type=upstream.headers.get('content-type')||'';
  if(!upstream.ok || /text\/html|application\/json/i.test(type))
   return new Response('O Drive não disponibilizou o arquivo para leitura.',{status:502});
  const out=new Headers({'Content-Type':'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  for(const name of ['Content-Length','Content-Range','Accept-Ranges']) {
   const value=upstream.headers.get(name);if(value)out.set(name,value);
  }
  return new Response(upstream.body,{status:upstream.status,headers:out});
 }catch{
  return new Response('Não foi possível consultar o Drive.',{status:502});
 }
}
