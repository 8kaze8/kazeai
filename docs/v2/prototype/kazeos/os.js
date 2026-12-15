/* KazeOS shell: navigation, windows, D20, loot. */
(function(){
const KOS=window.KOS;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
KOS.still=matchMedia('(prefers-reduced-motion:reduce)').matches;
KOS.small=()=>innerWidth<=760;
KOS.state={loot:new Set(),door:false,autoRoll:false,showLoot:false};
const subs={};KOS.on=(n,f)=>(subs[n]=subs[n]||[]).push(f);KOS.emit=(n,d)=>(subs[n]||[]).forEach(f=>f(d));

/* ── chrome ── */
const NAV=[['quests','Quests'],['about','About'],['cv','CV'],['contact','Contact']];
KOS.chrome=()=>{
 const navBtns=NAV.map(([id,n])=>`<button data-open="${id}">${KOS.pix(id)}<span>${n}</span></button>`).join('');
 const top=document.createElement('header');top.className='topbar';
 top.innerHTML=`<span class="logo">KazeOS</span><nav aria-label="Main">${navBtns}</nav><button class="clock" aria-label="Clock. Switch to hobbit time"></button>`;
 const bot=document.createElement('nav');bot.className='botnav';bot.setAttribute('aria-label','Main');bot.innerHTML=navBtns;
 document.body.prepend(top);document.body.append(bot);
 const crt=document.createElement('div');crt.className='crt';document.body.append(crt);
 const clock=$('.clock',top);let hobbit=false;
 const meal=h=>h<6?'asleep, obviously':h<9?'breakfast':h<11?'second breakfast':h<12?'elevenses':h<15?'luncheon':h<17?'afternoon tea':h<20?'dinner':h<22?'supper':'one last snack';
 const tick=()=>{const d=new Date();clock.textContent=hobbit?meal(d.getHours()):d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})};
 clock.addEventListener('click',()=>{hobbit=!hobbit;tick();KOS.emit('clock')});tick();setInterval(tick,10000);
};

/* ── windows ── */
let z=20,wins=[];
const mark=()=>{const t=wins[wins.length-1],id=t&&(KOS.views[t.dataset.id].quest?'quests':t.dataset.id);
 $$('.topbar nav button,.botnav button').forEach(b=>b.setAttribute('aria-current',b.dataset.open===id))};
const raise=w=>{wins=wins.filter(x=>x!==w);wins.push(w);w.style.zIndex=++z;wins.forEach(x=>x.classList.toggle('top',x===w));mark()};
KOS.topWin=()=>wins[wins.length-1]||null;KOS.wins=()=>wins;
KOS.close=w=>{if(!w||w._bye)return;w._bye=true;wins=wins.filter(x=>x!==w);const t=KOS.topWin();t?raise(t):mark();
 w.classList.add('bye');setTimeout(()=>w.remove(),KOS.still?0:150);
 const o=w._opener;if(o&&o.isConnected&&o.getClientRects().length)o.focus({preventScroll:true});else if(t)$('.win-body',t).focus({preventScroll:true});else{const n=$$('[data-open=quests]').find(b=>b.getClientRects().length);n&&n.focus({preventScroll:true})}
 KOS.emit('close')};
KOS.open=(id,opener)=>{
 const v=KOS.views[id];if(!v)return KOS.open('404',opener);
 const had=wins.find(w=>w.dataset.id===id);if(had&&id!=='inventory'){raise(had);$('.win-body',had).focus({preventScroll:true});return had}
 /* opening from inside a window replaces it, so the desktop never fills with clutter */
 const from=opener&&opener.closest&&opener.closest('.win');let pos=null,back=opener;
 if(from){const r=from.getBoundingClientRect();pos={x:r.left,y:r.top};back=from._opener;from._bye=true;wins=wins.filter(x=>x!==from);from.remove()}
 while(wins.length>2){const o=wins.shift();o._bye=true;o.remove()}
 const w=document.createElement('section');w.className='win';w.dataset.id=id;w._opener=back;w.setAttribute('role','dialog');w.setAttribute('aria-label',v.title);
 w.style.setProperty('--w',v.w+'px');
 w.innerHTML=`<div class="win-bar">${KOS.pix(v.icon)}<span class="ttl">${v.title}</span><span class="grip"></span><button class="win-x" data-close aria-label="Close ${v.title}">${KOS.pix('x')}</button></div><div class="win-body" tabindex="-1">${v.html()}</div>`;
 document.body.append(w);
 const top=innerHeight>720?156:104,n=wins.length,W=Math.min(v.w,innerWidth-32);
 const x=pos?Math.min(pos.x,innerWidth-W-16):Math.max(16,(innerWidth-W)*(KOS.winSide??.5)+n*28),y=pos?pos.y:top+n*24;
 w.style.left=Math.max(16,Math.min(x,innerWidth-W-16))+'px';w.style.top=y+'px';w.style.maxHeight=`calc(100dvh - ${Math.round(y)+24}px)`;
 raise(w);drag(w);
 if(v.mount)v.mount($('.win-body',w));
 const c=$('.roll canvas',w);
 if(c){const die=KOS.die(c),b=$('[data-roll]',w),p=$('.roll p',w);
  const go=()=>{b.disabled=true;p.textContent='Rolling…';KOS.emit('roll',c);die.roll().then(n=>{b.disabled=false;b.textContent='Roll again';p.textContent=`${n}. ${KOS.noteFor(n)}`;KOS.emit('rolled',n)})};
  b.addEventListener('click',go);if(KOS.state.autoRoll&&!KOS.still)setTimeout(()=>w.isConnected&&go(),250)}
 $('.win-body',w).focus({preventScroll:true});
 if(v.quest)KOS.grant(id);
 KOS.emit('open',id);return w;
};
function drag(w){const bar=$('.win-bar',w);w.addEventListener('pointerdown',()=>{if(KOS.topWin()!==w&&!w._bye)raise(w)});
 bar.addEventListener('pointerdown',e=>{if(KOS.small()||e.target.closest('button'))return;const r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;bar.setPointerCapture(e.pointerId);
  const mv=e=>{w.style.left=Math.max(80-r.width,Math.min(innerWidth-80,e.clientX-dx))+'px';w.style.top=Math.max(48,Math.min(innerHeight-80,e.clientY-dy))+'px'};
  const up=()=>{bar.removeEventListener('pointermove',mv);bar.removeEventListener('pointerup',up);bar.removeEventListener('pointercancel',up);const y=w.getBoundingClientRect().top;w.style.maxHeight=`calc(100dvh - ${Math.round(Math.min(y,innerHeight-320))+24}px)`};
  bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up)})}
document.addEventListener('click',e=>{const o=e.target.closest('[data-open]');if(o){KOS.open(o.dataset.open,o);return}
 const c=e.target.closest('[data-close]');if(c)KOS.close(c.closest('.win'))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&KOS.topWin())KOS.close(KOS.topWin())});
addEventListener('resize',()=>wins.forEach(w=>{const r=w.getBoundingClientRect();if(!KOS.small())w.style.left=Math.max(16,Math.min(r.left,innerWidth-r.width-16))+'px'}));

/* ── loot ── */
KOS.grant=id=>{const fresh=KOS.loot.filter(l=>l.quest===id&&!KOS.state.loot.has(l.id));if(!fresh.length)return;
 fresh.forEach(l=>KOS.state.loot.add(l.id));KOS.emit('loot',fresh);
 if(KOS.state.showLoot){$$('.toast').forEach(t=>t.remove());const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');
  t.innerHTML=fresh.map(l=>`<b>${l.name}</b>${l.tier} loot. ${l.val}`).join('');document.body.append(t);setTimeout(()=>t.remove(),3600)}};

/* ── D20: a real icosahedron, projected by hand, no 3D library ── */
const P=(1+Math.sqrt(5))/2,vs=[[-1,P,0],[1,P,0],[-1,-P,0],[1,-P,0],[0,-1,P],[0,1,P],[0,-1,-P],[0,1,-P],[P,0,-1],[P,0,1],[-P,0,-1],[-P,0,1]].map(v=>v.map(n=>n/Math.hypot(1,P)));
const fs=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const nums=[20,8,14,2,16,10,3,17,12,18,1,7,13,5,19,15,9,11,4,6];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const F=fs.map(f=>{const[a,b,c]=f.map(i=>vs[i]),m=[0,1,2].map(i=>(a[i]+b[i]+c[i])/3),n=unit(m),up=unit(sub(a,m));return{f,m,n,up,right:cross(up,n)}});
const mul=(R,v)=>[dot(R[0],v),dot(R[1],v),dot(R[2],v)];
const rot=(ax,t)=>{const[x,y,z]=ax,c=Math.cos(t),s=Math.sin(t),k=1-c;return[[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]]};
const mm=(A,B)=>{const T=[0,1,2].map(j=>[B[0][j],B[1][j],B[2][j]]);return A.map(r=>T.map(c=>dot(r,c)))};
KOS.die=(canvas,o={})=>{
 const x=canvas.getContext('2d');let busy=false;
 const faceR=i=>[F[i].right,F[i].up,F[i].n];
 const draw=(R,win)=>{const W=canvas.width,S=W*.47,c=W/2;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,W);
  const pt=v=>{const r=mul(R,v);return[c+r[0]*S,c-r[1]*S]};
  F.forEach((q,i)=>{const n=mul(R,q.n);if(n[2]<=.02)return;const l=Math.max(0,n[0]*-.35+n[1]*.5+n[2]*.75);
   x.setTransform(1,0,0,1,0,0);x.beginPath();q.f.forEach((k,j)=>{const p=pt(vs[k]);j?x.lineTo(...p):x.moveTo(...p)});x.closePath();
   const hot=win===i;x.fillStyle=o.face?o.face(l,hot):hot?'#25f4f4':`rgb(${16+l*28|0},${52+l*92|0},${56+l*92|0})`;x.fill();x.strokeStyle=o.line||'#25f4f4';x.lineWidth=W/(o.thin||80);x.lineJoin='round';x.stroke();
   const m=mul(R,q.m),r=mul(R,q.right),u=mul(R,q.up),k=S/100;
   x.setTransform(r[0]*k,-r[1]*k,-u[0]*k,u[1]*k,c+m[0]*S,c-m[1]*S);x.fillStyle=o.num?o.num(hot):hot?'#062020':'#e8f6f3';if(o.hide&&o.hide())return;x.font='44px "Jersey 10",monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(nums[i]===6||nums[i]===9?nums[i]+'.':nums[i],0,2)})};
 const rest=mm(rot([.3,.9,.2].map(v=>v/Math.hypot(.3,.9,.2)),.35),faceR(0));draw(rest);
 document.fonts&&document.fonts.ready.then(()=>busy||draw(rest));
 return{draw,idle(t){if(!busy)draw(mm(rot([0,1,0],Math.sin(t*.23)*.5),mm(rot([1,0,0],Math.sin(t*.17)*.35),rest)))},get busy(){return busy},roll(n){if(busy)return Promise.resolve(20);busy=true;n=n||1+Math.floor(Math.random()*20);const i=nums.indexOf(n),T=faceR(i);
  return new Promise(done=>{if(KOS.still){draw(T,i);busy=false;return done(n)}
   const ax=unit([Math.random()-.5,Math.random()-.2,Math.random()*.4-.2+.01]),t0=performance.now(),D=900;
   const f=t=>{const p=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-p,3);draw(mm(rot(ax,(1-e)*Math.PI*5),T),p===1?i:-1);if(p<1)requestAnimationFrame(f);else{busy=false;done(n)}};requestAnimationFrame(f)})}};
};
})();
