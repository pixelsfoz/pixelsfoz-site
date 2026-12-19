const ALLOWED=new Set(["1NXz12gsjbNJoF6MdprDyg4Hkb-_s2CnA","13LM29L-GfUbc5V3hDDrjsmbRR4CxbxLa","1oycy0a55LTS4roQITKt4fXerbr5OpL20","1iWqSTPuwEOqtJZ3KJaIhID9MEk8tDmru","1zc27z51JQzGpzu67UHiGMkbiLBsXfFEf","19ouUFb-b_uv6Qch65t2Z_MKEeZZRJUZt","1kpCKjRJMwTvAt9WosCXs7QWSBuyUbt3D","1OsInzKqY0Y0K4t2WfQpxCpfjL6CGYcXL","1UzEI1ebDvh1ou6K76Hjw0jkHl8yB8yfx","1zKHH1E0tFlvUdGCkmMf8wA9or6sHAMA8","1coxp4MH-sLw_cKxm1F4_T3jpimdFdoXG","1wVq5zy5gQBhhaJgB8uImUU-G8nad1etz","1BVaPvJhjvQC45HCMel6G6E14lM9i3rbL","1IHWqZDiiPPdQ5uLMwQ1qfuCcBN_kCWR7","1r3790jWAUIsyUaH738DbJmmwWEY0Oddd","1rvb3v0TyXx487gl5sfl5Qdz4sW23-v6g","1BI7I4ILVZaY3rAP8vF9aFsidOZh0fzUa","1pn-Rr7h9wltv_pL97z3qmq46w6R8XoH7","1GZiFTe7dBVc9u7L_bEfJuV5MhZz4qsww","19ZqIdBIOJT3JOOL8NzEVL1RYrmV-iGat","1mi7QOfhHFXO4dSK8QXxNlGXtfZ6gg-dH","1NNYUBi1lLGpdRKW-2QrTDasVYQI6RltF"]);
export async function onRequestGet({request,params}){
 if(!ALLOWED.has(params.id))return new Response('Edição não encontrada.',{status:404});
 const range=request.headers.get('Range');
 if(range&&!/^bytes=\d+-\d*$/.test(range))return new Response(null,{status:416});
 const headers=new Headers();if(range)headers.set('Range',range);
 let upstream;try{upstream=await fetch('https://drive.usercontent.google.com/download?id='+encodeURIComponent(params.id)+'&export=download&confirm=t',{headers,redirect:'follow'});}catch{return new Response('Drive indisponível.',{status:502});}
 if(upstream.status===416)return new Response(null,{status:416});
 const type=(upstream.headers.get('Content-Type')||'').toLowerCase();
 if(!upstream.ok||!(type.includes('application/pdf')||type.includes('application/octet-stream'))){await upstream.body?.cancel();return new Response('PDF indisponível.',{status:502});}
 const out=new Headers({'Content-Type':'application/pdf','Content-Disposition':'inline','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});
 for(const n of ['Content-Range','Accept-Ranges','Content-Length']){const v=upstream.headers.get(n);if(v)out.set(n,v);}
 return new Response(upstream.body,{status:upstream.status,headers:out});
}
