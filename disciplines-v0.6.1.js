(()=>{'use strict';
const root=document.documentElement,dir=document.body.dataset.direction,nav=document.querySelector('#navigation'),toggle=document.querySelector('.nav-toggle');
function closeNav(){nav.classList.remove('is-open');toggle.setAttribute('aria-expanded','false')}
toggle.addEventListener('click',()=>{let on=nav.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(on))});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeNav()});
const list=document.querySelector('#artist-list'),empty=document.querySelector('#empty-state');
const artists=window.IXAEONProfiles.artists.filter(a=>a.directions?.includes(dir));
function node(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function portrait(a){const img=node('img','artist-photo');if(a.image)img.src=a.image;img.alt=a.name;img.loading='lazy';return img}
artists.forEach((a,i)=>{const card=node('article','artist'),info=node('div','artist-info'),projects=node('div','artist-projects');card.id='card-'+a.id;info.append(node('div','artist-number',String(i+1).padStart(2,'0')+' / ARTIST'),node('h3','',a.name),node('p','artist-role',a.specialization),node('p','artist-description',a.description));projects.append(node('strong','','Проекты'));const related=window.IXAEONProfiles.projectsFor(a.id);if(!related.length)projects.append(node('div','','—'));related.forEach(p=>projects.append(window.IXAEONProfiles.link('project',p.id,p.title,'profile-project-link')));info.append(projects,window.IXAEONProfiles.link('artist',a.id,'Подробнее ↗','artist-more'));card.append(portrait(a),info);list.append(card)});list.hidden=!artists.length;empty.hidden=!!artists.length;
// Image-based artwork: masked edge crops over a continuous atmospheric base.
const art=document.querySelector('.people-art');
const artwork={scene:'scene-people.webp','media-art':'media-art-people.webp',music:'music-people.webp','visual-art':'visual-art-people.webp'}[dir];
let frame=0;
function drawArtwork(){
 const w=art.clientWidth,h=art.clientHeight;if(!w||!h||!artwork)return;
 const mobile=w<=650, ratio=Number(document.body.dataset.artworkRatio)||1672/941, layers=[];
 const tile=Math.min(h,mobile?Math.max(300,w*1.12):Math.max(390,w*.59));
 const n=Math.max(1,Math.ceil(Math.max(0,h-tile)/(tile*.64))+1),step=n>1?(h-tile)/(n-1):0;
 function box(style){const e=document.createElement('div');Object.assign(e.style,{position:'absolute',pointerEvents:'none',...style});return e}
 for(let i=0;i<n;i++){
  const fade=n>1?Math.max(0,(tile-step)/tile*100):0;
  const mask=i?`linear-gradient(to bottom,transparent,#000 ${fade}%)`:'none';
  layers.push(box({inset:`${i*step}px 0 auto`,height:tile+'px',backgroundImage:`url("${artwork}")`,backgroundSize:'cover',backgroundPosition:i%3===0?'center bottom':i%3===1?'center top':'center center',transform:`scale(${i%2?-1:1},1)`,maskImage:mask,webkitMaskImage:mask}));
 }
 // Source rectangles: actual fabric along the bottom, left and right edges.
 const crops=[[0,.70,.53,.30],[.48,.70,.52,.30],[0,.24,.29,.57],[.71,.34,.29,.58],[.09,0,.62,.23],[.55,.02,.45,.43],[0,.60,1,.40]];
 function fabric(idx,cx,cy,width,angle,flipX,flipY,opacity){
  const [x,y,cw,ch]=crops[idx];const height=width*ch/(cw*ratio);
  const mask='radial-gradient(ellipse closest-side at center,#000 0%,#000 40%,rgba(0,0,0,.83) 60%,rgba(0,0,0,.35) 82%,transparent 100%)';
  const outer=box({left:cx+'px',top:cy+'px',width:width+'px',height:height+'px',transform:`translate(-50%,-50%) rotate(${angle}deg) scale(${flipX},${flipY})`,overflow:'hidden',maskImage:mask,webkitMaskImage:mask,mixBlendMode:'screen',opacity:String(opacity*.85)});
  const inner=box({left:(-x/cw*width)+'px',top:(-y/ch*height)+'px',width:(width/cw)+'px',height:(height/ch)+'px',backgroundImage:`url("${artwork}")`,backgroundSize:'100% 100%',backgroundRepeat:'no-repeat'});
  outer.append(inner);layers.push(outer);
 }
 const band=mobile?Math.max(300,w*.93):Math.max(340,w*.37), bands=Math.max(1,Math.ceil(h/band)), dy=h/bands;
 for(let i=0;i<bands;i++){
  const t=(i+.5)*dy, mirror=i%2?-1:1, drift=[0,.10,-.08,.04,-.05][i%5];
  const side=(v)=>w*(mirror===1?v:1-v);
  if(mobile){
   fabric(i%2?1:0,side(.20+drift),t-dy*.27,w*1.35,[-28,24,-13,36,-38][i%5],mirror,1,.94);
   fabric(i%2?0:1,side(.77-drift),t+dy*.19,w*1.27,[22,-35,31,-16,10][i%5],-mirror,i%3?-1:1,.88);
   fabric(i%2?3:2,side(.08),t+dy*.02,w*.65,[-18,28,12,-30][i%4],mirror,1,.65);
   fabric(6,w*.51,t+dy*.41,w*1.3,[8,-14,22,-9][i%4],mirror,i%2?-1:1,.63);
  }else{
   fabric(i%2?1:0,side(.12+drift),t-dy*.14,w*.76,[-24,31,-35,14,-12][i%5],mirror,1,.95);
   fabric(i%2?0:1,side(.83-drift),t+dy*.18,w*.78,[19,-27,34,-13,26][i%5],-mirror,i%3?-1:1,.94);
   fabric(6,w*(.5+drift),t+dy*.36,w*.95,[4,-12,16,-7,11][i%5],mirror,i%2?-1:1,.74);
   fabric(i%2?3:2,side(.04),t+dy*.13,w*.25,[12,-28,20,-16][i%4],mirror,1,.63);
  }
 }
 // Gentle darkening in the reading area, without erasing the peripheral fabric.
 layers.push(box({inset:'0',background:'radial-gradient(ellipse at center,rgba(8,9,13,.17),transparent 72%)'}));
 art.replaceChildren(...layers);
}
function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(drawArtwork)}
new ResizeObserver(schedule).observe(art);drawArtwork();
})();
