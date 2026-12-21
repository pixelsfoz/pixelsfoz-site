import {openDriveComic} from './drive-comic.js?v=2';
import {manga} from './manga-catalog.js?v=5tb-20261220';
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
function open(item){
 if(item.id==='1Wxr4k1gj6QhPZeJHQZMtGwHu7qQ77RGb')return window.openPixelsReader(item.id,item.name,'toy');
 if(item.format==='pdf')return window.openPixelsReader(item.id,item.name,'pdf');
 if(item.format==='cbz'||item.format==='cbr'){openDriveComic(item);return;}
 const d=make('dialog');d.setAttribute('aria-label','Leitura do capítulo');
 d.style.cssText='width:min(92vw,460px);border:1px solid #55b9ff;border-radius:16px;background:#101a39;color:white;padding:22px';
 if(item.format==='pdf'&&/^[A-Za-z0-9_-]{20,100}$/.test(item.id||'')){
  d.style.cssText='width:min(1100px,98vw);height:94dvh;max-height:94dvh;padding:0;border:1px solid #55b9ff;border-radius:12px;background:#101a39;color:white;overflow:hidden';
  const box=make('div');box.style.cssText='display:flex;flex-direction:column;height:100%';
  const bar=make('div');bar.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:10px;gap:10px';
  const title=make('strong',item.name.replace(/\.[^.]+$/,'')),close=make('button','Fechar','read');close.onclick=()=>d.close();bar.append(title,close);
  const frame=make('iframe');frame.title='Leitura do capítulo';frame.src='https://drive.google.com/file/d/'+encodeURIComponent(item.id)+'/preview';frame.style.cssText='width:100%;flex:1;border:0;background:white';
  box.append(bar,frame);d.append(box);document.body.append(d);d.onclose=()=>d.remove();d.showModal();return;
 }
 const title=make('h2',item.name.replace(/\.[^.]+$/,''));
 const status=make('p','Este arquivo está no Google Drive em um formato sem prévia integrada. Para leitura direta nesta página, é necessária uma versão PDF com prévia habilitada no Drive.');
 const close=make('button','Fechar','read');close.onclick=()=>d.close();
 d.append(title,status,close);document.body.append(d);d.onclose=()=>d.remove();d.showModal();
}
export function mountManga(grid,key,q=''){
 const data=manga[key];if(!data)return;
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const intro=make('section');intro.style.cssText='display:flex;gap:18px;align-items:center;padding:16px;margin:0 0 16px;border-radius:14px;background:#18264a;grid-column:1/-1';
 if(data.cover){const img=make('img');img.src=data.cover;img.alt='Capa de '+data.title;img.style.cssText='width:90px;max-height:135px;object-fit:cover;border-radius:8px';intro.append(img)}
 const info=make('div');info.append(make('h2',data.title),make('p',data.description));intro.append(info);grid.append(intro);
 if(!data.files.length){const p=make('p','A pasta ainda não contém arquivos para leitura.');p.style.gridColumn='1/-1';grid.append(p);return}
 const results=data.files.filter(f=>norm(data.title+' '+f.name).includes(norm(q)));
 const groups=new Map();
 for(const f of results){
  const card=make('article',null,'card'),cover=make('button',null,'cover');cover.setAttribute('aria-label','Ler '+f.name);
  cover.style.cssText='display:grid;place-items:center;overflow:hidden;background:#18264a;color:white;font-size:32px;font-weight:bold';
  const img=make('img');img.alt='';img.style.cssText='width:100%;height:100%;object-fit:cover';img.loading='lazy';
  if(key==='toy-story'&&data.cover){img.src=data.cover;cover.append(img)}
  else if(Number.isInteger(f.thumbGroup)){
   cover.textContent=String(f.number).padStart(2,'0');
   if(!groups.has(f.thumbGroup))groups.set(f.thumbGroup,import('./manga-thumbs-'+f.thumbGroup+'.js?v=2').then(m=>m.default).catch(()=>({})));
   groups.get(f.thumbGroup).then(thumbs=>{if(thumbs[f.number]){img.src=thumbs[f.number];cover.replaceChildren(img)}});
  }
  const title=make('strong',f.name.replace(/\.[^.]+$/,'')),btn=make('button',['pdf','cbz','cbr','epub'].includes(f.format)?'Ler capítulo':'Ver disponibilidade','read');
  const action=()=>open(f);cover.onclick=action;btn.onclick=action;card.append(cover,title,btn);grid.append(card);
 }
 const count=document.getElementById('count');if(count)count.textContent=results.length+' de '+data.files.length+' arquivos';
}
