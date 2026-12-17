// Acrescenta o botão no catálogo de Soluções sem modificar o HTML de 25 MB.
export async function onRequestGet(context) {
  const response = await context.next();
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return response;
  let seen = false;
  return new HTMLRewriter()
    .on('header [data-pixels-nav] a', { element(link) {
      const href = link.getAttribute('href') || '';
      if (/(?:^|\/)presentes(?:\.html)?(?:[?#]|$)/i.test(href)) seen = true;
    } })
    .on('header [data-pixels-nav]', { element(nav) {
      nav.onEndTag(tag => {
        if (!seen) tag.before('<li><a href="/presentes.html">PRESENTES</a></li>', { html: true });
      });
    } })
    .transform(response);
}
