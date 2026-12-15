/* KazeOS windows, round 2. One frame with ears, eyes and tabs. */
(function(){
const KOS=window.KOS,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ACC={forge:'amber',dna:'lilac',mcp:'cyan',watch:'coral',leanbot:'sky',mimario:'mint',social:'rose',medi:'lime',adforge:'amber',terminal:'mint',inventory:'amber',friend:'lilac',404:'coral',about:'cyan',cv:'cyan',contact:'cyan',quests:'cyan',archives:'cyan',alba:'rose',road:'coral'};
KOS.mordorRoad&&KOS.mordorRoad();
const EAR='<path d="M0 28V20H4V12H8V6H12V0H20V4H26V8H32V14H38V20H44V28Z"/><path d="M12 28V20H16V14H22V18H26V22H30V28Z"/>';
let W=null,tabs=[],cur=null,opener=null;
KOS.topWin=()=>W;KOS.wins=()=>W?[W]:[];
const mark=()=>{const id=cur&&(KOS.views[cur.id].quest?'quests':cur.id);$$('.topbar nav button,.botnav button').forEach(b=>b.setAttribute('aria-current',b.dataset.open===id))};
const paws=()=>{if(!W||!cur)return;const p=cur.pane,m=p.scrollHeight-p.clientHeight,n=m<8?14:Math.round(p.scrollTop/m*14);$$('.fr-paws .od-icon',W).forEach((e,i)=>e.classList.toggle('on',i<n))};
KOS.close=w=>{if(!W)return;const e=W;W=null;tabs=[];cur=null;e.classList.add('bye');$$('.pane',e).forEach(p=>p.remove());setTimeout(()=>e.remove(),KOS.still?0:150);mark();
 const o=opener;opener=null;if(o&&o.isConnected&&o.getClientRects().length)o.focus({preventScroll:true});else{const n=$$('[data-open=quests]').find(b=>b.getClientRects().length);n&&n.focus({preventScroll:true})}KOS.emit('close')};
const drop=t=>{const i=tabs.indexOf(t);tabs.splice(i,1);t.tab.remove();t.pane.remove();if(cur===t){cur=null;tabs.length?show(tabs[Math.min(i,tabs.length-1)]):KOS.close(W)}};
const show=(t,focus=true)=>{cur=t;tabs.forEach(x=>{const on=x===t;x.tab.classList.toggle('on',on);const b=$('[role=tab]',x.tab);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;x.pane.hidden=!on});
 W.dataset.id=t.id;W.setAttribute('aria-label',KOS.views[t.id].title);W.style.setProperty('--acc',`var(--${KOS.views[t.id].acc||ACC[t.id]||'cyan'})`);t.tab.scrollIntoView&&(t.tab.parentNode.scrollLeft=t.tab.offsetLeft-40);paws();mark();
 if(focus){const v=KOS.views[t.id];v.focus&&!KOS.small()?v.focus(t.pane):t.pane.focus({preventScroll:true})}};
const build=v=>{W=document.createElement('section');W.className='win top frame';W.setAttribute('role','dialog');
 W.innerHTML=`<svg class="ear l" viewBox="0 0 44 28" aria-hidden="true">${EAR}</svg><svg class="ear r" viewBox="0 0 44 28" aria-hidden="true">${EAR}</svg>
 <div class="fr-top"><div class="tabs" role="tablist" aria-label="Open windows"></div><span class="eyes" aria-hidden="true"><i></i><i></i></span><button class="fr-x" data-close aria-label="Close window">${KOS.pix('x')}</button></div><div class="fr-body"></div><div class="fr-paws" aria-hidden="true">${KOS.pix('paw').repeat(14)}</div>`;
 const w=Math.min(v.read?1000:900,innerWidth-32);W.style.setProperty('--w',w+'px');W.style.left=Math.round((innerWidth-w)*(KOS.winSide??.5))+'px';const tp=v.read?(innerHeight>820?152:innerHeight>700?132:100):innerHeight>820?200:innerHeight>700?150:110;W.style.top=tp+'px';W.style.height=`min(${v.read?980:760}px,calc(100dvh - ${tp+16}px - var(--bot)))`;W.style.zIndex=20;document.body.append(W);
 const bar=$('.fr-top',W);bar.addEventListener('pointerdown',e=>{if(KOS.small()||e.target.closest('button'))return;const f=W,r=f.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;bar.setPointerCapture(e.pointerId);
  const mv=e=>{f.style.left=Math.max(120-r.width,Math.min(innerWidth-120,e.clientX-dx))+'px';f.style.top=Math.max(74,Math.min(innerHeight-120,e.clientY-dy))+'px'};
  const up=()=>['pointermove','pointerup','pointercancel'].forEach((n,i)=>bar.removeEventListener(n,i?up:mv));bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up)});
 $('.tabs',W).addEventListener('click',e=>{const tb=e.target.closest('.tab');const t=tabs.find(t=>t.tab===tb);if(!t)return;e.target.closest('.tx')?drop(t):show(t)});
 $('.tabs',W).addEventListener('keydown',e=>{const i=tabs.indexOf(cur),d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const t=tabs[(i+d+tabs.length)%tabs.length];show(t,false);$('[role=tab]',t.tab).focus()}if(e.key==='Delete'&&cur)drop(cur)});
 KOS.hooks.frame&&KOS.hooks.frame(W)};
KOS.hooks=KOS.hooks||{};
KOS.open=(id,from)=>{
 if(KOS.hooks.route&&KOS.hooks.route(id,from))return null;
 if(!KOS.views[id])id='404';const v=KOS.views[id];
 if(!W){opener=from&&from.closest&&!from.closest('.win')?from:document.activeElement;build(v)}
 let t=tabs.find(t=>t.id===id);
 if(t&&v.live){t.pane.innerHTML=v.html();v.mount&&v.mount(t.pane)}
 if(!t){const tab=document.createElement('div'),pane=document.createElement('div');tab.className='tab';tab.style.setProperty('--acc',`var(--${v.acc||ACC[id]||'cyan'})`);tab.setAttribute('role','presentation');
  tab.innerHTML=`<button role="tab" id="tab-${id}" aria-controls="pane-${id}">${KOS.pix(v.icon)}<span class="tl-n">${v.title}</span></button><button class="tx" tabindex="-1" aria-label="Close ${v.title}">${KOS.pix('x')}</button>`;
  pane.className=`win-body pane pane-${id}`;pane.id='pane-'+id;pane.tabIndex=-1;pane.setAttribute('role','tabpanel');pane.setAttribute('aria-labelledby','tab-'+id);pane.innerHTML=v.html();pane.addEventListener('scroll',paws,{passive:true});
  $('.tabs',W).append(tab);$('.fr-body',W).append(pane);t={id,tab,pane};tabs.push(t);
  while(tabs.length>(KOS.small()?4:5)){const o=tabs.find(x=>x!==t&&x!==cur);tabs.splice(tabs.indexOf(o),1);o.tab.remove();o.pane.remove()}
  if(v.mount)v.mount(pane);roller(pane)}
 show(t);if(v.quest)KOS.grant(id);KOS.emit('open',id);return W;
};
/* the bonus die at the end of every quest */
function roller(w){const c=$('.roll canvas',w);if(!c)return;const die=KOS.die(c),b=$('[data-roll]',w),p=$('.roll p',w);b.addEventListener('click',()=>{b.disabled=true;p.textContent='Rolling…';die.roll(KOS.rollN()).then(n=>{b.disabled=false;b.textContent='Roll again';p.textContent=`${n}. ${KOS.noteFor(n)}`;KOS.emit('rolled',{n,el:c})})})}
/* eyes follow the pointer */
addEventListener('pointermove',e=>{if(!W)return;const i=$('.eyes',W).getBoundingClientRect(),dx=e.clientX-i.left-i.width/2,dy=e.clientY-i.top-10,l=Math.max(60,Math.hypot(dx,dy));W.style.setProperty('--ex',(dx/l).toFixed(2));W.style.setProperty('--ey',(dy/l).toFixed(2))},{passive:true});
addEventListener('resize',()=>{if(W&&!KOS.small()){const r=W.getBoundingClientRect();W.style.left=Math.max(16,Math.min(r.left,innerWidth-r.width-16))+'px';W.style.top=Math.max(74,Math.min(r.top,innerHeight-200))+'px'}paws()});
})();
