// Serve apenas os PDFs públicos desta coleção, sem aceitar URLs externas.
const BOOKS = new Set(["1eNZs89M03LkYT0q2J8JI6GwRBdarux3_","1aa1ko-N54e_RIzzK4bVuw4peVDV7-nKq","1uoqYvWha0PzWZXXpA6u_esD4fI545Muf","1xbQpP5m56_GuBf6bAACJSLL56Bg-upyc","1fdZ9OKuFjZN8n2-BKqTUfuMhpE8YPy-B","1laz0xEkE-kfcAcCf0N85Lcs2faUWu8l8","1uRKSdLAy1COw7qG-PcmQNHfLoQhsie0u","1fmFQh6ub99Q1L5MoRB0UEg75hGGzVjhW","1Z3_CsOvBdvl3gDjLWXF84VY1CLKnv5z9","1xOphn4gS4dKEx6xELqxqp4fiLEMefZuw","1BmDGYMHz_0xuKROVhXvaabu5zpljTweA","1SJplg8p2twTnZZG7XGXLibvg85XlU7Ub"]);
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
