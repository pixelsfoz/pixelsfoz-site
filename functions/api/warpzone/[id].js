// Serve apenas os PDFs públicos desta coleção, sem aceitar URLs externas.
const BOOKS = new Set(["1D5VGMba3Z6hLc1usaMtMAm_jlssZAisE","1ulKee4x_kIzTDKRa91aJgo1bCK8XzMFb","1LKYEp0CwVJ2_pMGdVj06wTQEBJx-yPyL","1rrNN0qSpZ_p1kMClcPtFIL71xAOZNN5m","1dkHEa1rukmjgNT85a6CcdMYvEgl7XW_g","1xaiuaqqL6JCQSBCxP_8eFzk-PSdZ0J5R","1xALYour2tvxlQUyYvN8XzdtRY5TZ__qj","1hxHxIUuFjDfyhM-RrPIkQGYIXIPa2Kcq","18TJD1ReUskjm2RJpypoDn5wX8dsHaVc-","1Ib6PUeMKi5Ic2Rz1PKJyDsl04bNbC6cM","19YIQSnBQkpBEtYjwGLv2SK59GbnJygF2","1eS-pp7kjIgo_BtFImozRyi2ILdwPYgXY","1Yn5H8IN7jv69QnJ1pmiTVAW0KYu1VQ1v","1uIZoxRv7vFLM7Dh-_EYwqjRXZ8dJB9Wc","1bkj-ZOtKTE3vtmd7PdGaL8zrg390xEjy","1qdocaAo0phx5D6Q5Rh00gbjzifUVbBai","1njeUWshMlovIKvehg0qcOkWCIiA2U0Qv","18EoeGVij-FPk42KM6g4u4JLb9nnG4JnF","19-7HJiryXP85yn_9mEmrDBIcSr8V6qm7","1-okdNzB3DO4U8oJfc0EX-qyhzGeC4V0p"]);
export async function onRequestGet({request,params}) {
  if (!BOOKS.has(params.id)) return new Response('Edição não encontrada.',{status:404});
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
