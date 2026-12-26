// Navegação consistente em todas as páginas HTML do site.
const HEADER="<div class=\"pxh\" id=\"pxh-top\" role=\"banner\"><svg class=\"pxh-sprite\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\"><symbol id=\"pxh-home\" viewBox=\"0 0 16 16\"><path d=\"M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v5H9v-4H7v4H3V9H1z\" fill=\"currentColor\" fill-rule=\"evenodd\"/></symbol><symbol id=\"pxh-paper\" viewBox=\"0 0 16 16\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M2 1h8l4 4v10H2zm2 2v10h8V6H9V3zm1 4h6v2H5zm0 3h5v2H5z\"/></symbol><symbol id=\"pxh-gift\" viewBox=\"0 0 16 16\"><path d=\"M2 7h12v3H2zm1 4h4v4H3zm6 0h4v4H9zM3 3h3l2 3 2-3h3v3H3z\" fill=\"currentColor\" fill-rule=\"evenodd\"/></symbol><symbol id=\"pxh-ads\" viewBox=\"0 0 16 16\"><path fill=\"currentColor\" d=\"M1 6h5V5h2V4h2V3h2V2h2v12h-2v-1h-2v-1H8v-1H6v4H3v-5H1z\"/></symbol><symbol id=\"pxh-menu\" viewBox=\"0 0 16 16\"><path d=\"M2 3h12v2H2zm0 4h12v2H2zm0 4h12v2H2z\" fill=\"currentColor\" fill-rule=\"evenodd\"/></symbol><symbol id=\"pxh-game\" viewBox=\"0 0 16 16\"><path d=\"M3 4h10l2 3v5h-3l-2-3H6l-2 3H1V7zm2 2v2H3v2h2v2h2v-2h2V8H7V6zm6 1h2v2h-2z\" fill=\"currentColor\" fill-rule=\"evenodd\"/></symbol><symbol id=\"pxh-star\" viewBox=\"0 0 16 16\"><path d=\"M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z\" fill=\"currentColor\" fill-rule=\"evenodd\"/></symbol><symbol id=\"pxh-screen\" viewBox=\"0 0 16 16\"><path d=\"M1 2h14v10H1zm2 2v6h10V4zm3 9h4v1h2v1H4v-1h2z\" fill=\"currentColor\" fill-rule=\"evenodd\"/></symbol></svg><div class=\"pxh-inner\"><a class=\"pxh-brand\" href=\"/index.html\"><img src=\"/assets/optimized/pixels-logo-b2952182f7a8e4b6.webp\" alt=\"Pixels Real Acessórios\" width=\"56\" height=\"56\"><span>PIXELS <small>REAL ACESSÓRIOS</small></span></a><nav class=\"pxh-quick\" aria-label=\"Atalhos Pixels\"><a href=\"/index.html\"><svg class=\"pxh-icon\" aria-hidden=\"true\"><use href=\"#pxh-home\"></use></svg><span>Início</span></a><a href=\"/papelaria.html\"><svg class=\"pxh-icon\" aria-hidden=\"true\"><use href=\"#pxh-paper\"></use></svg><span>Papelaria</span></a><a href=\"/presentes.html\"><svg class=\"pxh-icon\" aria-hidden=\"true\"><use href=\"#pxh-gift\"></use></svg><span>Presentes</span></a><a href=\"/anuncios-pixels.html\"><svg class=\"pxh-icon\" aria-hidden=\"true\"><use href=\"#pxh-ads\"></use></svg><span>Anúncios</span></a></nav><details class=\"pxh-menu\"><summary><svg class=\"pxh-icon\" aria-hidden=\"true\"><use href=\"#pxh-menu\"></use></svg> Menu do site</summary><nav aria-label=\"Todas as páginas Pixels\"><section><strong>Pixels</strong><a href=\"/index.html\">Início</a><a href=\"/index.html#sobre\">Sobre</a><a href=\"/index.html#historia\">Nossa história</a><a href=\"/index.html#contato\">Contato</a></section><section><strong>Catálogos</strong><a href=\"/catalogo-pixels.html\">Action Figures</a><a href=\"/catalogo-ps2.html\">Jogos PS2</a><a href=\"/catalogo-ps4.html\">Jogos PS4</a><a href=\"/catalogo-xbox360.html\">Xbox 360</a><a href=\"/catalogo-nintendo-switch-pixels.html\">Nintendo Switch</a><a href=\"/catalogo-nintendo-wii.html\">Nintendo Wii</a><a href=\"/catalogo-nintendo-3ds.html\">Nintendo 3DS</a><a href=\"/catalogo-3d.html\">Impressões 3D</a></section><section><strong>Explore</strong><a href=\"/papelaria.html\">Papelaria</a><a href=\"/solucoes.html\">Soluções</a><a href=\"/presentes.html\">Presentes</a><a href=\"/anuncios-pixels.html\">Anúncios</a><a href=\"/acervo.html\">Revistas, Mangás e Livros</a><a href=\"/harry-potter.html\">Harry Potter</a><a href=\"/warpzone.html\">WarpZone</a><a href=\"/central-rifas.html\">Central de Rifas</a></section></nav></details></div></div>";
const FOOTER="<div class=\"pxh-footer\" role=\"contentinfo\"><div><strong>PIXELS REAL ACESSÓRIOS</strong><span>Games, tecnologia e nostalgia · Foz do Iguaçu</span></div><nav aria-label=\"Contato e atalhos Pixels\"><a href=\"/index.html\">Início</a><a href=\"/acervo.html\">Acervo</a><a href=\"https://instagram.com/pixelsrealacessorios\" target=\"_blank\" rel=\"noopener noreferrer\">Instagram</a><a href=\"https://wa.me/5545991364519\" target=\"_blank\" rel=\"noopener noreferrer\">WhatsApp</a><a href=\"#pxh-top\">Voltar ao topo</a></nav></div>";

export async function onRequest(context) {
  const response = await context.next();
  if (context.request.method !== 'GET' || !response.ok ||
      !response.headers.get('content-type')?.includes('text/html')) return response;
  const path = new URL(context.request.url).pathname;
  if (path.startsWith('/api/') || path.startsWith('/assets/') || path.startsWith('/viewer/')) return response;
  let inserted = false;
  return new HTMLRewriter()
    .on('head', { element(head) {
      head.append('<link rel="stylesheet" href="/assets/pixels-hub.css?v=20261225"><script src="/assets/pixels-menu.js?v=20261223" defer></script><script src="/assets/px-busca.js?v=20261225" defer></script>', {html:true});
    } })
    .on('header', { element(header) {
      if (inserted) return;
      inserted = true;
      const local = /^\/papelaria(?:\.html)?\/?$/.test(path)
        ? '<section><strong>Papelaria</strong><a href="#precos">Preços</a><a href="#destaques">Kits</a><a href="#rebeca">Bastidores</a><a href="#servicos">Serviços</a><a href="#trabalhos">Trabalhos</a><a href="#ideias">Ideias</a><a href="#como-funciona">Como funciona</a><a href="#duvidas">Dúvidas</a><a href="#orcamento">Orçamento</a></section>' : '';
      header.before(local ? HEADER.replace('</nav></details>', local + '</nav></details>') : HEADER, { html: true });
      // Keep the old elements available to page-specific scripts.
      const style = header.getAttribute('style') || '';
      header.setAttribute('style', style + ';display:none!important');
      header.setAttribute('data-pxh-legacy', '');
      header.setAttribute('aria-hidden', 'true');
    } })
    .on('body', { element(body) {
      body.append("<div id=\"px-summary\" hidden style=\"background:#0c1d3a;text-align:center;padding:14px 10px;border-top:1px solid #244879;color:#d2e6ff;font:600 13px/1.7 system-ui\"><span></span> <a style=\"display:inline-block;color:#ffbf65;margin-inline:10px;text-decoration:underline\" href=\"/estatisticas\">Estatísticas ↗</a></div><script defer src=\"/assets/px-counts.js?v=2\"></script>" + FOOTER, { html: true });
    } })
    .transform(response);
}
