// Lê só o bloco de produtos do catálogo, sem transferir os pôsteres ao visitante.
export async function onRequestGet({env,request,waitUntil}) {
 const url=new URL(request.url);
 const cache=caches.default, key=new Request(url.origin+'/api/px-solucoes');
 const hit=await cache.match(key);
 if(hit)return hit;
 const res=await env.ASSETS.fetch(new URL('/solucoes',url).href);
 if(!res.ok||!res.body)return new Response(null,{status:503});
 const reader=res.body.getReader(), decoder=new TextDecoder();
 let text='';
 try{
  while(text.length<1500000){
   const chunk=await reader.read();
   if(chunk.done)break;
   text+=decoder.decode(chunk.value,{stream:true});
   const data=text.match(/<script[^>]*id=["']products-data["'][^>]*>([\s\S]*?)<\/script>/i);
   if(!data)continue;
   const rows=JSON.parse(data[1]).filter(p=>typeof p.name==='string').map(p=>['Soluções',p.name,'/solucoes',[p.brand,p.category,p.type,p.connection,p.keywords].join(' ').slice(0,200)]);
   const out=Response.json(rows,{headers:{'Cache-Control':'public, max-age=1800'}});
   waitUntil(cache.put(key,out.clone()));
   return out;
  }
 }finally{reader.cancel().catch(()=>{})}
 return new Response(null,{status:503});
}
