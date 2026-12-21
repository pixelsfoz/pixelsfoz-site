function pixelsGestures(root, surfaces, bar, step){
 const btn=document.createElement('button');
 btn.type='button';btn.className='quiet px-expand';btn.textContent='Tela cheia';
 btn.title='Toque à direita para avançar, à esquerda para voltar e duas vezes para alternar a tela cheia';
 bar.append(btn);
 const css=document.createElement('style');
 css.textContent=`
 .px-expand{cursor:pointer;min-height:40px;padding:7px 11px;border-radius:8px;background:#172b50;color:white;border:1px solid #739ace;line-height:1.2;font:600 14px system-ui}
 html.px-reading,html.px-reading body{overflow:hidden!important}
 .px-full:not([hidden]){position:fixed!important;inset:0!important;z-index:2147483646!important;margin:0!important;max-width:none!important;max-height:none!important;width:100%!important;height:100dvh!important;box-sizing:border-box!important;background:#060b15!important;overflow:auto!important;padding:0!important;border:0!important;border-radius:0!important}
 .px-full .px-expand{position:fixed;right:max(9px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));z-index:2147483647;opacity:.86}
 .px-full .px-bar{display:contents!important}
 .px-full .px-bar>*:not(.px-expand){display:none!important}
 .px-full>*:not(.px-bar):not(.px-surface):not(.px-keep):not(#reader-error):not(#loading):not(#strip){display:none!important}
 .px-full .px-surface:not([hidden]){width:100%!important;max-width:none!important;height:100dvh!important;max-height:none!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;overflow:auto!important;box-sizing:border-box;scrollbar-width:thin}
 .px-full .px-surface:not(#strip) :is(img,canvas){display:block;margin:auto}
 .px-surface{touch-action:manipulation}
 .px-full .px-keep{height:100dvh!important}
 .px-full #strip:not([hidden]){height:auto!important;overflow:visible!important}
 .px-full #strip>*{scroll-margin-top:0!important}
 .px-full:has(#reader-error:not([hidden])) #reader-error{display:block!important}
 `;document.head.append(css);
 bar.classList.add('px-bar');
 let timer=0,last=null,active=false,native=false,focus;
 function reset(){clearTimeout(timer);last=null}
 function mode(on){
  reset();active=on;root.classList.toggle('px-full',on);
  document.documentElement.classList.toggle('px-reading',on);
  btn.textContent=on?'Sair da tela cheia':'Tela cheia';btn.setAttribute('aria-pressed',String(on));
  if(on)focus=document.activeElement;
  else if(focus?.isConnected)focus.focus({preventScroll:true});
 }
 function leave(){mode(false);if(native&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});native=false}
 function toggle(){
  if(active){leave();return}
  mode(true);
  if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
   native=true;document.documentElement.requestFullscreen().catch(()=>{native=false});
  }
 }
 btn.onclick=toggle;
 document.addEventListener('fullscreenchange',()=>{if(active&&native&&!document.fullscreenElement){native=false;mode(false)}});
 document.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();leave()}},true);
 root.addEventListener('cancel',e=>{if(active){e.preventDefault();leave()}});
 function close(){reset();if(active)leave()}
 root.addEventListener('close',close);
 new MutationObserver(()=>{if(root.hidden||root.matches('dialog:not([open])'))close()}).observe(root,{attributes:true,attributeFilter:['hidden','open']});
 function bind(el,inside=false){
  let start,drag=false;
  el.addEventListener('pointerdown',e=>{if(!e.isPrimary){drag=true;reset();return}drag=false;start=[e.clientX,e.clientY]},{passive:true});
  el.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>12)drag=true},{passive:true});
  el.addEventListener('pointercancel',()=>{drag=true;reset()});
  el.addEventListener('click',e=>{
   if(drag||e.button!==0||e.target.closest?.('a,button,select,input,textarea,label,video')||e.defaultPrevented)return;
   if(!inside&&!el.querySelector('img,canvas,.px-text')&&!el.matches('img,canvas'))return;
   const box=inside?{left:0,width:el.documentElement.clientWidth}:el.getBoundingClientRect();
   const x=e.clientX,y=e.clientY;
   if(last&&Math.hypot(x-last.x,y-last.y)<42){reset();toggle();return}
   reset();last={x,y};timer=setTimeout(()=>{last=null;if(root.isConnected&&!root.hidden&&(!root.matches('dialog')||root.open))step(x<box.left+box.width/2?-1:1,el)},310);
  });
 }
 for(const s of surfaces){s.classList.add('px-surface');if(s.tagName==='IFRAME'){s.addEventListener('load',()=>{try{const d=s.contentDocument;if(d){d.documentElement.style.touchAction='manipulation';bind(d,true)}}catch{}})}else bind(s)}
}

window.pixelsGestures=pixelsGestures;
const root=document.getElementById('reader'),stage=document.getElementById('stage'),bar=document.querySelector('#reader-tools,#tools,#controls');
if(root&&stage&&bar)pixelsGestures(root,[stage],bar,delta=>{document.getElementById(delta===1?'next':'prev').click();stage.scrollTop=0});
