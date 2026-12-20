// Serve apenas os PDFs públicos desta coleção, sem aceitar URLs externas.
const BOOKS = new Set(["1-rckO9TK8hhp4HBwe1c3SiTz1iU5iVn1","1leKJbP3NxGy-7UmiJ659vz_ui3q6bFy8","19uB8C2ec-yIgCSKYYmGMKY--7yKvTYQk","1n374AtEMRJMKLz3DaNX06_2plCm1bSPW","1th_oExzQDdSHxh08YYPOoUi29_tj9ZZi","1stwFxk74dteJYe-Cot1_y04afQmE8eUX","1rwKZeXNzGkcnVIWFdk5diewFp78nYXXQ","1p9cXHXtWYjmXIXzcOW8z4I-XUFXW7PnF","14S4oPBk7r-xI8MGpVrA_yI4HsaFV_kQO","13v51hG0us78iotEDu0yxl3wlfpPmfLcW","1XUQ3ujUwyLDmGfk6Im_x4t6U21qoKDa9","1oN9jGHwbte1e0xiHfWVSPWxoVuOS3Wr3"]);
export async function onRequestGet({request,params}) {
  if (!BOOKS.has(params.id)) return new Response('Livro não encontrado.',{status:404});
  const range=request.headers.get('Range');
  if (range && !/^bytes=\d+-\d*$/.test(range)) return new Response('Intervalo inválido.',{status:416});
  const headers=new Headers();
  if(range) headers.set('Range',range);
  let upstream;
  try {
    upstream=await fetch('https://drive.usercontent.google.com/download?id='+encodeURIComponent(params.id)+'&export=download&confirm=t',{headers,redirect:'follow'});
  } catch { return new Response('Drive indisponível.',{status:502}); }
  if(upstream.status===416) return new Response(null,{status:416});
  const type=(upstream.headers.get('Content-Type')||'').toLowerCase();
  if(!upstream.ok || !(type.includes('application/pdf')||type.includes('application/octet-stream'))) {
    await upstream.body?.cancel();
    return new Response('Não foi possível obter o PDF público.',{status:502});
  }
  const result=new Headers({'Content-Type':'application/pdf','Content-Disposition':'inline','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'});
  for(const name of ['Content-Range','Accept-Ranges','Content-Length']) {
    const value=upstream.headers.get(name);if(value) result.set(name,value);
  }
  return new Response(upstream.body,{status:upstream.status,headers:result});
}
