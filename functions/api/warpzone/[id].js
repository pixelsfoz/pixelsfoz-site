// Serve apenas os PDFs públicos desta coleção, sem aceitar URLs externas.
const BOOKS = new Set(["1P4-tYsFOLFEILKfs4zjm6zfRASFNTooT","1GhR8fLjjg4SZewvohSZkPtOVSb3xGqWq","147IKwe02zTgfq5TkZD1KpioipCv8CaYW","19O_0pej3Yz7ERWbpgMjDs-aizfCHqWoD","13BDcurn74hJRSrZK0EqCM4N2lZ6uRpeN","1J_iOgTAvynqFGGrraQI1_Hgkqbf1eWVw","18y7aBCsdcs9mMULaJq42AwZAjrgocLzr","1O4oHhlULl4fqRgi91bMMFhgQ5TwT4D1E","1_PzndOI2rFX6VrCDisk9GfZUhBRIc10f","14nO9R4SNK0EgzKlR-ghcPA0acmjGY1DV","1C4L6DWNGKmQnbQkktomUXIDfVTPaM1y_","1Kv5srabUa_6pm79J0_9hoJM5F4Yyw9-j","1csqAj0tJSSULS_BCFzQzq8c0ZUrn8vRw","1bNUetimtuGzYUehHst-lXyx7PLa6L3YC","1_u39a5DFWE1T5PkmIIRaxTZxP2VsCH_w","17L8I1FdvmRGZOSJO_hjgvRz3jendb_Po","1MrruAU8QcKHYN2sVjuKu1YyTN7LccHtZ","1YeQZtEJG6D3ofBrxEpYnm5TOm1XrypIe","1iWy5aHd55W2kD3nSkCTSCOk1R-c86OzF","1UFqJNeOzJBu8ykWPScMUzkiIjjhaxnTF"]);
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
