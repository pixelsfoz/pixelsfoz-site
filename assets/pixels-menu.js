(()=>{
  const bar=document.getElementById('pxh-top');
  if(!bar)return;
  const menu=bar.querySelector('.pxh-menu');
  const route=path=>path.replace(/\/$/,'').replace(/\.html$/,'')||'/index';
  for(const a of bar.querySelectorAll('.pxh-quick a')){
    if(route(a.pathname)===route(location.pathname))a.setAttribute('aria-current','page');
  }
  document.addEventListener('click',e=>{
    if(menu.open&&(!menu.contains(e.target)||e.target.closest('a')))menu.open=false;
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}
  });
  const measure=()=>{
    const height=bar.offsetHeight;
    document.documentElement.style.setProperty('--pixels-header-height',height+'px');
    document.documentElement.style.scrollPaddingTop=(height+12)+'px';
  };
  if(window.ResizeObserver)new ResizeObserver(measure).observe(bar);
  measure();
})();