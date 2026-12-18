(()=>{'use strict';
const artists=window.IXAEON_ARTISTS||[],projects=window.IXAEON_PROJECTS||[];
const lookup=(type,id)=>(type==='artist'?artists:type==='project'?projects:[]).find(x=>x.id===id);
const projectsFor=id=>projects.filter(p=>p.artistIds?.includes(id));
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const hash=(type,id)=>'#'+type+'/'+encodeURIComponent(id);
const link=(type,id,label,cls='profile-link')=>{const a=el('a',cls,label);a.href=hash(type,id);return a};
window.IXAEONProfiles={artists,projects,projectsFor,link};
const dialog=el('dialog','ix-profile');dialog.id='ix-profile';dialog.setAttribute('aria-labelledby','ix-profile-title');
const bar=el('div','profile-bar'),back=el('button','profile-back','← Назад'),close=el('button','profile-close','×'),body=el('div','profile-body');back.type=close.type='button';close.setAttribute('aria-label','Закрыть профиль');bar.append(back,close);const scrollArea=el('div','ix-scroll'),toggleArt=el('button','ix-art-switch','Фоны');
toggleArt.type='button';
toggleArt.setAttribute('aria-label','Анимация и тематические фоны');
bar.insertBefore(toggleArt,close);
scrollArea.append(bar,body);
dialog.append(scrollArea);
const preference='ixaeon.profileBackgrounds';
// The profile switch controls these two reveals independently of page transitions.
const sky=new Image();
sky.src='assets/events-stars.webp';
const skyReady=sky.decode().catch(()=>{});
let enabled=true,revision=0;
try{enabled=localStorage.getItem(preference)!=='off'}catch{}
const artFiles={
 scene:'scene-people.webp',music:'music-people.webp','media-art':'media-art-people.webp','visual-art':'visual-art-people.webp',
 upcoming:'assets/events-upcoming.webp',past:'assets/events-past.webp'
};
// IXÆON — same timing as the approved comparison. Animate the artwork only.
const clamp=n=>Math.min(1,Math.max(0,n));
let frame=0,brushMap;
const W=512,H=448;
function makeMap(){
 const map=new Float32Array(W * H),sin=Math.sin;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/W,v=y/H,k=v+(.098 * sin(4.5 * u+.7)-.085 * u+.062+.024 * sin(u * 7+v * 5)) * 4 * v * (1-v);
  const texture=sin(k * 524) * .023+sin(k * 141) * .03+sin(k * 7830) * .019;
  const edgeNoise=sin(k * 977) * .035+sin(k * 409) * .035;
  let time=2;
  for(let j=0;j<4;j++){
   const q=j%2?1-u:u,edge=Math.abs(k-(j+.5)/4)/.155+edgeNoise;
   const at=j * .204+.31 * q+.055 * edge * edge+sin(k * 2040+j) * .017+texture+.027 * sin(12 * k+3 * q)+.045;
   time=Math.min(time,at+Math.max(0,edge-1) * 1.1);
  }
  map[y * W+x]=clamp(time/1.055);
 }
 return map;
}
function brushReveal(layer,img,key){
 const canvas=document.createElement('canvas'),mask=document.createElement('canvas');
 const ctx=canvas.getContext('2d'),m=mask.getContext('2d');
 if(!ctx||!m)return null;
 mask.width=W;mask.height=H;
 const pixels=m.createImageData(W,H);
 if(!brushMap)brushMap=makeMap();
 canvas.style.cssText='display:block;width:100%;height:100%;position:absolute;inset:0';
 layer.append(canvas);
 img.style.visibility='hidden';
 return t=>{
  const w=layer.clientWidth,h=layer.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const iw=img.naturalWidth * scale,ih=img.naturalHeight * scale;
  for(let i=0;i<brushMap.length;i++)pixels.data[4 * i+3]=255 * clamp((t * 1.04-brushMap[i]) * 28);
  m.putImageData(pixels,0,0);
  ctx.globalCompositeOperation='copy';
  ctx.drawImage(img,(w-iw) * (key==='visual-art' ? .68 : .5),(h-ih)/2,iw,ih);
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(mask,0,0,w,h);
 };
}
function diagonalReveal(layer){
 if(!CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)'))return null;
 const a=[-.18,.245,.535,.821,1.26],b=[-.24,.08,.37,.659,1.1],delay=[.35,.17,0,.51];
 return t=>{
  const points=['0% 0%'];
  for(let j=0;j<4;j++){
   let z=clamp((t-delay[j])/.49);
   if(!z)continue;
   z=z * z * (3-2 * z);
   const lo=j%2?1-z:0,hi=j%2?1:z;
   const pos=(n,v,offset)=>(100 * (a[n]+v * (b[n]-a[n]))+offset)+'% '+(100 * v)+'%';
   const start=pos(j,lo,-.1);
   points.push(start,pos(j+1,lo,.1),pos(j+1,hi,.1),pos(j,hi,-.1),start,'0% 0%');
  }
  layer.style.clipPath=points.length===1?'inset(100%)':'polygon('+points.join(',')+')';
 };
}
function clearArt(){
 cancelAnimationFrame(frame);
 revision++;
 dialog.querySelector('.ix-art-layer')?.remove();
}
function reveal(layer,img,key,token){
 const active=()=>token===revision && dialog.open && layer.isConnected;
 function finish(){
  layer.style.clipPath='';
  img.style.visibility='';
  layer.querySelector('canvas')?.remove();
  layer.style.visibility='';
 }
 let draw;
 try{
  draw=dialog.classList.contains('ix-artist')?brushReveal(layer,img,key):diagonalReveal(layer);
  if(!draw){finish();return}
  draw(0);
 }catch(error){finish();return}
 // Keep the layer hidden until its mask is ready and the stars have painted.
 let previous=null,elapsed=0;
 function step(now){
  if(!active())return;
  if(previous!==null && !document.hidden)elapsed+=Math.min(50,Math.max(0,now-previous));
  previous=now;
  const t=clamp((elapsed-220)/1350);
  if(t===1){finish();return}
  if(t>0){
   try{draw(t)}catch(error){finish();return}
   layer.style.visibility='';
  }
  frame=requestAnimationFrame(step);
 }
 frame=requestAnimationFrame(step);
}
dialog.addEventListener('close',clearArt);
async function paintProfile(){
 clearArt();
 const token=revision;
 toggleArt.setAttribute('aria-pressed',String(enabled));
 toggleArt.title=enabled?'Отключить анимацию и оставить звёздное небо':'Включить тематические фоны и анимацию';
 const key=dialog.dataset.art,src=artFiles[key];
 if(!enabled||!src)return;
 const layer=el('div','ix-art-layer'),img=new Image();
 layer.setAttribute('aria-hidden','true');
 layer.style.visibility='hidden';
 img.alt='';img.src=src;layer.append(img);
 try{await Promise.all([img.decode(),skyReady])}catch{return}
 if(token!==revision||!dialog.open)return;
 dialog.prepend(layer);
 reveal(layer,img,key,token);
}
toggleArt.addEventListener('click',()=>{
 enabled=!enabled;
 try{localStorage.setItem(preference,enabled?'on':'off')}catch{}
 paintProfile();
});
window.addEventListener('storage',e=>{
 if(e.key===preference){enabled=e.newValue!=='off';if(dialog.open)paintProfile()}
});document.body.append(dialog);
// IXÆON Events. Добавляйте записи в IXAEON_PROJECTS (projects.js).
// {id:'event-001',status:'upcoming',title:'Название',date:'2027-05-01',venue:'Площадка',
// format:'Формат',directions:['scene'],summary:'Тезис',description:'Полный текст',
// artistIds:['artist-001'],roles:{'artist-001':'Роль'},image:'assets/photo.webp',
// media:[{src:'assets/photo.webp',alt:'Подпись'},{type:'video',src:'assets/movie.mp4',poster:'assets/poster.webp'}]}
// Для архива смените status на 'past', сохранив id. Адрес #project/event-001.
const isEvent=p=>['past','upcoming'].includes(p?.status);
const people=p=>artists.filter(x=>p.artistIds?.includes(x.id));
const names={'scene':'Scene','music':'Music','media-art':'Media Art','visual-art':'Visual Art'};
const directions=p=>(p.directions||[]).map(x=>names[x]||x).join(', ');
function dateLabel(p){
 if(!p.date)return '';
 if(!/^[0-9]{4}-[0-9][0-9]-[0-9][0-9]$/.test(p.date))return p.date;
 return p.date.split('-').reverse().join('.');
}
function mediaOf(p){
 const m=(p.media||[]).map(x=>typeof x==='string'?{src:x}:x).filter(x=>x?.src);
 if(p.image&&!m.some(x=>x.src===p.image))m.unshift({src:p.image});
 return m;
}
function picture(src,alt=''){const img=el('img');img.src=src;img.alt=alt;return img}
function control(label,text,fn){
 const b=el('button','ev-btn',text);b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;return b
}
function gallery(p){
 const items=mediaOf(p);if(!items.length)return;
 const wrap=el('div','ev-gallery'),stage=el('div','ev-stage'),frame=el('div','ev-frame'),count=el('span','ev-count'),thumbs=el('div','ev-thumbs'),dots=el('div','ev-dots');
 let index=0;
 function show(i){
  index=(i+items.length)%items.length;
  const item=items[index];let content;
  if(item.type==='video'){content=el('video');content.controls=true;content.playsInline=true;content.preload='metadata';content.src=item.src;if(item.poster)content.poster=item.poster;content.setAttribute('aria-label',item.alt||p.title)}
  else content=picture(item.src,item.alt||p.title);
  frame.replaceChildren(content);
  count.textContent=[index+1,items.length].map(n=>String(n).padStart(2,'0')).join(' / ');
  [...thumbs.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)));
  [...dots.children].forEach((dot,n)=>dot.classList.toggle('on',n===index));
  dots.hidden=item.type==='video';
 }
 stage.append(frame,count);wrap.append(stage);
 if(items.length>1){
  stage.append(control('Предыдущий кадр','‹',()=>show(index-1)),control('Следующий кадр','›',()=>show(index+1)),dots);
  items.forEach((m,i)=>{
   const b=control('Открыть '+(m.type==='video'?'видео ':'фото ')+(i+1),'',()=>show(i));
   const src=m.type==='video'?m.poster:m.src;if(src)b.append(picture(src));if(m.type==='video')b.append(el('span','','▶'));
   thumbs.append(b);dots.append(el('i'));
  });wrap.append(thumbs);
 }
 show(0);body.append(wrap)
}
function renderEvent(p,title){

 gallery(p);
 body.append(el('p','ev-meta',[dateLabel(p),p.venue,directions(p)].filter(Boolean).join(' / ')),title);
 if(p.summary)body.append(el('p','',p.summary));
 const grid=el('div','ev-info'),about=el('div'),info=el('div');
 if(p.description)about.append(el('h3','','О проекте'),el('p','profile-description',p.description));
 info.append(el('h3','','Информация'));
 for(const [key,value] of [['Дата проведения',dateLabel(p)],['Площадка',p.venue],['Формат',p.format],['Направление',directions(p)]])if(value)info.append(el('p','',key+' — '+value));
 grid.append(about,info);body.append(grid);
 const team=el('div','ev-team');
 for(const a of people(p)){
  const card=link('artist',a.id,'','ev-person');
  if(a.image)card.append(picture(a.image));
  card.append(el('strong','',a.name),el('span','',p.roles?.[a.id]||a.specialization||''),el('span','','Биография ↗'));team.append(card);
 }
 if(team.children.length)body.append(el('h3','','PEOPLE BEHIND THE ART.'),team);
 body.append(control('Закрыть мероприятие','Закрыть мероприятие ×',closeAll));
}
function renderList(){
 const list=document.getElementById('event-list');if(!list)return;
 const status=document.body.dataset.events;
 const rows=projects.filter(p=>isEvent(p)&&p.status===status).sort((a,b)=>(status==='past'?-1:1) * String(a.date||'').localeCompare(String(b.date||'')));
 if(!rows.length)return;
 list.replaceChildren();
 for(const p of rows){
  const block=el('article','ev-row'),copy=el('div','ev-copy'),media=mediaOf(p),pics=media.filter(m=>m.type!=='video'||m.poster).slice(0,3);
  if(pics.length){
   const mosaic=link('project',p.id,'','ev-mosaic count-'+pics.length);
   mosaic.setAttribute('aria-label','Открыть мероприятие '+p.title);
   for(const m of pics){const box=el('span');box.append(picture(m.type==='video'?m.poster:m.src,m.alt||''));mosaic.append(box)}
   block.append(mosaic);
  }
  const heading=el('h2');heading.append(link('project',p.id,p.title,'ev-title'));
  const left=el('div'),right=el('div');copy.append(left,right);
  left.append(el('div','ev-meta',[dateLabel(p),p.venue].filter(Boolean).join(' / ')),heading,el('p','',p.summary||p.description||''));
  const team=people(p);
  if(team.length){right.append(el('h3','','Участники'));team.forEach(a=>right.append(link('artist',a.id,a.name,'ev-artist')))}
  right.append(link('project',p.id,media.length?'Фото и видеоматериалы ↗':'Подробнее ↗','ev-more'));block.append(copy);list.append(block);
 }
}

let opener=null, scrollY=0, oldOverflow='', active=false;
const base=()=>location.pathname+location.search;
function route(){const m=location.hash.match(/^#(artist|project)[/](.+)$/);if(!m)return null;try{const id=decodeURIComponent(m[2]);return {type:m[1],id,item:lookup(m[1],id)}}catch{return null}}
function depth(){return history.state?.ixProfile?.base===base()?history.state.ixProfile.depth:0}
function primaryDirection(item){
 return item?.directions?.find(key=>Object.prototype.hasOwnProperty.call(names,key));
}
function setProfileArt(r){
 if(r.type==='project'){
  if(isEvent(r.item))dialog.dataset.art=r.item.status;
  else delete dialog.dataset.art;
  return;
 }
 const inherited=history.state?.ixProfile?.fromProject;
 const project=r.type==='artist' && inherited ? lookup('project',inherited) : null;
 const direction=primaryDirection(r.item)||primaryDirection(project)||document.body.dataset.direction||
   (r.type==='artist' && r.item ? projectsFor(r.id).map(primaryDirection).find(Boolean) : null);
 if(r.item && direction)dialog.dataset.art=direction;
 else delete dialog.dataset.art;
}
function renderArtist(a,title){
 const hero=el('div','ix-intro'),bio=el('div');hero.setAttribute('data-dir',dialog.dataset.art || '');
 if(a.image)hero.append(picture(a.image,a.name));
 bio.append(el('div','profile-kicker','PEOPLE BEHIND THE ART'),title);
 if(a.specialization)bio.append(el('strong','',a.specialization));
 if(a.description)bio.append(el('p','',a.description));
 hero.append(bio);body.append(hero);
 const list=projectsFor(a.id).sort((x,y)=>['upcoming','past',undefined].indexOf(x.status)-['upcoming','past',undefined].indexOf(y.status));
 if(list.length)body.append(el('h3','ix-section','SELECTED PROJECTS'));
 for(const p of list){
  const card=link('project',p.id,'','ix-work'),info=el('div');
  const cover=p.image||mediaOf(p).find(m=>m.type!=='video')?.src;
  if(cover)card.append(picture(cover));
  info.append(el('small','ev-meta',isEvent(p)?p.status.toUpperCase():'PROJECT'),el('h4','',p.title));
  const meta=[p.roles?.[a.id]||a.specialization,dateLabel(p)].filter(Boolean).join(' / ');
  if(meta)info.append(el('p','',meta));
  info.append(el('span','','О проекте ↗'));card.append(info);body.append(card);
 }
 const path=Array.isArray(a.path)?a.path:[];
 if(a.biography||path.length)body.append(el('h3','ix-section','Мой путь'));
 if(a.biography)body.append(el('p','profile-description',a.biography));
 path.forEach((stage,i)=>{
  const row=el('div','ix-step'+(i%2?' ix-reverse':'')),info=el('div');
  if(stage.image)row.append(picture(stage.image));
  info.append(el('small','ev-meta',String(i+1).padStart(2,'0')),el('h4','',stage.title));
  if(stage.summary)info.append(el('p','',stage.summary));
  row.append(info);
  if(!stage.text){body.append(row);return}
  const chapter=el('details','ix-chapter'),summary=el('summary');
  info.append(el('span','ix-expand','Подробнее ↓'),el('span','ix-fold','Свернуть ↑'));
  summary.append(row);chapter.append(summary,el('p','profile-description',stage.text));
  const fold=control('Свернуть главу','Свернуть ↑',()=>{chapter.open=false;summary.focus({preventScroll:true});summary.scrollIntoView({block:'nearest'})});
  chapter.append(fold);body.append(chapter);
 });
 body.append(el('p','ix-end','История продолжается'),control('Закрыть профиль','Закрыть ×',closeAll));
}

function render(){const r=route();if(!r){if(dialog.open)dialog.close();return}if(!active){opener=document.activeElement;scrollY=window.scrollY;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';active=true}body.replaceChildren();setProfileArt(r);const a=r.item;const eventMode=r.type==='project'&&isEvent(a);dialog.classList.toggle('ev-modal',eventMode);const artistMode=!!a&&r.type==='artist';dialog.classList.toggle('ix-artist',artistMode);if(!eventMode&&!artistMode)body.append(el('div','profile-kicker',r.type==='artist'?'ARTIST / IXÆON':'PROJECT / IXÆON'));const title=el('h2','',a?(r.type==='artist'?a.name:a.title):'Профиль пока недоступен');title.id='ix-profile-title';title.tabIndex=-1;if(eventMode)renderEvent(a,title);else if(artistMode)renderArtist(a,title);else {body.append(title);if(a){if(a.image){const img=el('img','profile-image');img.src=a.image;img.alt=r.type==='artist'?a.name:a.title;body.append(img)}if(a.specialization)body.append(el('p','artist-role',a.specialization));body.append(el('p','profile-description',a.biography||a.description||''));const related=r.type==='artist'?projectsFor(a.id):artists.filter(x=>a.artistIds?.includes(x.id));if(related.length){body.append(el('h3','',r.type==='artist'?'Проекты':'Артисты'));const group=el('div','profile-related');related.forEach(x=>group.append(link(r.type==='artist'?'project':'artist',x.id,(x.title||x.name)+' ↗')));body.append(group)}}else body.append(el('p','','Запись с этим идентификатором отсутствует в базе.'));}back.hidden=depth()<2;if(!dialog.open)dialog.showModal();scrollArea.scrollTop=0;paintProfile();title.focus({preventScroll:true})}
function open(type,id){if(location.hash===hash(type,id)&&dialog.open)return;const d=depth();history.pushState({ixProfile:{base:base(),depth:d?d+1:1,fromProject:type==='artist' && route()?.type==='project' ? route().id : null}},'',hash(type,id));render()}
function closeAll(){const d=depth();if(d){history.go(-d)}else{history.replaceState(null,'',base());render()}}
back.addEventListener('click',()=>{if(depth()>1)history.back()});close.addEventListener('click',closeAll);dialog.addEventListener('cancel',e=>{e.preventDefault();closeAll()});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeAll()}});dialog.addEventListener('close',()=>{if(!active)return;body.replaceChildren();active=false;document.body.style.overflow=oldOverflow;window.scrollTo(0,scrollY);if(opener?.isConnected)opener.focus({preventScroll:true})});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#artist/"],a[href^="#project/"]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const m=a.getAttribute('href').match(/^#(artist|project)[/](.+)$/);if(!m)return;let id;try{id=decodeURIComponent(m[2])}catch{return}e.preventDefault();open(m[1],id)});
// Direct entry gets a clean underlying history entry, so close always returns to the page.
if(route()&&!depth()){const h=location.hash;history.replaceState(null,'',base());history.pushState({ixProfile:{base:base(),depth:1}},'',h)}
renderList();window.addEventListener('popstate',render);window.addEventListener('hashchange',()=>{if(route()&&!dialog.open&&!depth()){history.replaceState({ixProfile:{base:base(),depth:1}},'',location.href)}render()});render();
})();
