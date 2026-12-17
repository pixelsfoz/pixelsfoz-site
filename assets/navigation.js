(()=>{
  'use strict';
  const button=document.querySelector('header [data-pixels-toggle]');
  const links=document.querySelector('header [data-pixels-nav]');
  if(!button||!links)return;
  // O catálogo de presentes aparece em todos os menus compartilhados.
  if(!Array.from(links.querySelectorAll('a[href]')).some(a=>new URL(a.href,location.href).pathname.replace(/\/$/,'').split('/').pop().replace(/\.html$/,'')==='presentes')){
    const item=document.createElement('li');
    const gift=document.createElement('a');
    gift.href='/presentes.html';
    gift.textContent='PRESENTES';
    item.appendChild(gift);
    const ads=Array.from(links.querySelectorAll('li')).find(li=>li.querySelector('a[href*="anuncios-pixels"]'));
    if(ads)links.insertBefore(item,ads);else links.appendChild(item);
  }
  const header=button.closest('header');
  const mobile=matchMedia('(max-width:1180px)');
  const setOpen=open=>{
    links.classList.remove('open','mobile-open','px-open');
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  };
  header.classList.add('pixels-nav-ready');
  setOpen(false);
  // Capture once, before legacy page-specific menu listeners.
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-pixels-toggle]')!==button)return;
    event.preventDefault();event.stopImmediatePropagation();
    setOpen(button.getAttribute('aria-expanded')!=='true');
  },true);
  links.addEventListener('click',event=>{if(event.target.closest('a'))setOpen(false)});
  document.addEventListener('click',event=>{if(!header.contains(event.target))setOpen(false)});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&button.getAttribute('aria-expanded')==='true'){
      setOpen(false);button.focus();
    }
  });
  header.addEventListener('focusout',event=>{if(!header.contains(event.relatedTarget))setOpen(false)});
  mobile.addEventListener('change',()=>setOpen(false));
  const measure=()=>document.documentElement.style.setProperty('--pixels-header-height',Math.ceil(header.getBoundingClientRect().height)+'px');
  if('ResizeObserver' in window)new ResizeObserver(measure).observe(header);
  measure();
})();

