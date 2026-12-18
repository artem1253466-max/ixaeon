(()=>{'use strict';
const root=document.documentElement,dir=document.body.dataset.direction,nav=document.querySelector('#navigation'),toggle=document.querySelector('.nav-toggle');
function closeNav(){nav.classList.remove('is-open');toggle.setAttribute('aria-expanded','false')}
toggle.addEventListener('click',()=>{let on=nav.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(on))});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeNav()});
const list=document.querySelector('#artist-list'),empty=document.querySelector('#empty-state');
const artists=window.IXAEONProfiles.artists.filter(a=>a.directions?.includes(dir));
function node(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function portrait(a){
const layer=node('span','artist-photo ix-image-zoom');
layer.setAttribute('role','img');layer.setAttribute('aria-label',a.name);
if(a.image)layer.style.setProperty('--zoom-image','url('+JSON.stringify(a.image)+')');
return layer
}
artists.forEach((a,i)=>{const card=node('article','artist'),info=node('div','artist-info'),projects=node('div','artist-projects');card.id='card-'+a.id;info.append(node('div','artist-number',String(i+1).padStart(2,'0')+' / ARTIST'),node('h3','',a.name),node('p','artist-role',a.specialization),node('p','artist-description',a.description));projects.append(node('strong','','Проекты'));const related=window.IXAEONProfiles.projectsFor(a.id);if(!related.length)projects.append(node('div','','—'));related.forEach(p=>projects.append(window.IXAEONProfiles.link('project',p.id,p.title,'profile-project-link')));info.append(projects,window.IXAEONProfiles.link('artist',a.id,'Подробнее ↗','artist-more'));card.append(portrait(a),info);list.append(card)});
const cards = Array.from(list.children);
let previous;
const used = [new Set(),new Set()];
for (let i=0; i+1<cards.length; i+=2) {
const row=i/2, parity=row%2, base=parity ? 46 : 55;
const key='ix-split-v6:'+dir+':'+row;
const seen=used[parity];
if(seen.size>=10) seen.clear();
let offset;
try { offset=JSON.parse(sessionStorage.getItem(key)) } catch {}
if(!Number.isInteger(offset)||Math.abs(offset)>5||seen.has(offset)||base+offset===previous){
const options=Array.from({length:11},(_,n)=>n-5).filter(x=>!seen.has(x)&&base+x!==previous);
offset=options[Math.floor(Math.random()*options.length)];
try {sessionStorage.setItem(key,String(offset))} catch {}
}
seen.add(offset); previous=base+offset;
for(const card of [cards[i],cards[i+1]]) card.style.setProperty('--join',String(base+offset+1));
}
list.hidden=!artists.length;empty.hidden=!!artists.length;
list.addEventListener('click',e=>{
if(e.target.closest('a,button,.artist-more,.profile-project-link')||window.getSelection().toString())return;
e.target.closest('.artist')?.querySelector('.artist-more')?.click()
});
})();
