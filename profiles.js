(()=>{'use strict';
const artists=window.IXAEON_ARTISTS||[],projects=window.IXAEON_PROJECTS||[];
const lookup=(type,id)=>(type==='artist'?artists:type==='project'?projects:[]).find(x=>x.id===id);
const projectsFor=id=>projects.filter(p=>p.artistIds?.includes(id));
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const hash=(type,id)=>'#'+type+'/'+encodeURIComponent(id);
const link=(type,id,label,cls='profile-link')=>{const a=el('a',cls,label);a.href=hash(type,id);return a};
window.IXAEONProfiles={artists,projects,projectsFor,link};
const dialog=el('dialog','ix-profile');dialog.id='ix-profile';dialog.setAttribute('aria-labelledby','ix-profile-title');
const bar=el('div','profile-bar'),back=el('button','profile-back','← Назад'),close=el('button','profile-close','×'),body=el('div','profile-body');back.type=close.type='button';close.setAttribute('aria-label','Закрыть профиль');bar.append(back,close);dialog.append(bar,body);document.body.append(dialog);
let opener=null, scrollY=0, oldOverflow='', active=false;
const base=()=>location.pathname+location.search;
function route(){const m=location.hash.match(/^#(artist|project)\/(.+)$/);if(!m)return null;try{const id=decodeURIComponent(m[2]);return {type:m[1],id,item:lookup(m[1],id)}}catch{return null}}
function depth(){return history.state?.ixProfile?.base===base()?history.state.ixProfile.depth:0}
function render(){const r=route();if(!r){if(dialog.open)dialog.close();return}if(!active){opener=document.activeElement;scrollY=window.scrollY;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';active=true}body.replaceChildren();const a=r.item;body.append(el('div','profile-kicker',r.type==='artist'?'ARTIST / IXÆON':'PROJECT / IXÆON'));const title=el('h2','',a?(r.type==='artist'?a.name:a.title):'Профиль пока недоступен');title.id='ix-profile-title';title.tabIndex=-1;body.append(title);if(a){if(a.image){const img=el('img','profile-image');img.src=a.image;img.alt=r.type==='artist'?a.name:a.title;body.append(img)}if(a.specialization)body.append(el('p','artist-role',a.specialization));body.append(el('p','profile-description',a.biography||a.description||''));const related=r.type==='artist'?projectsFor(a.id):artists.filter(x=>a.artistIds?.includes(x.id));if(related.length){body.append(el('h3','',r.type==='artist'?'Проекты':'Артисты'));const group=el('div','profile-related');related.forEach(x=>group.append(link(r.type==='artist'?'project':'artist',x.id,(x.title||x.name)+' ↗')));body.append(group)}}else body.append(el('p','','Запись с этим идентификатором отсутствует в базе.'));back.hidden=depth()<2;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;title.focus({preventScroll:true})}
function open(type,id){if(location.hash===hash(type,id)&&dialog.open)return;const d=depth();history.pushState({ixProfile:{base:base(),depth:d?d+1:route()?1:1}},'',hash(type,id));render()}
function closeAll(){const d=depth();if(d){history.go(-d)}else{history.replaceState(null,'',base());render()}}
back.addEventListener('click',()=>{if(depth()>1)history.back()});close.addEventListener('click',closeAll);dialog.addEventListener('cancel',e=>{e.preventDefault();closeAll()});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeAll()}});dialog.addEventListener('close',()=>{if(!active)return;active=false;document.body.style.overflow=oldOverflow;window.scrollTo(0,scrollY);if(opener?.isConnected)opener.focus({preventScroll:true})});
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#artist/"],a[href^="#project/"]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const m=a.getAttribute('href').match(/^#(artist|project)\/(.+)$/);if(!m)return;let id;try{id=decodeURIComponent(m[2])}catch{return}e.preventDefault();open(m[1],id)});
// Direct entry gets a clean underlying history entry, so close always returns to the page.
if(route()&&!depth()){const h=location.hash;history.replaceState(null,'',base());history.pushState({ixProfile:{base:base(),depth:1}},'',h)}
window.addEventListener('popstate',render);window.addEventListener('hashchange',()=>{if(route()&&!dialog.open&&!depth()){history.replaceState({ixProfile:{base:base(),depth:1}},'',location.href)}render()});render();
})();
