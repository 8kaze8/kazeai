/* Ad Forge. A small generative ad engine: pick a product, a hook and a format, and code draws the creative.
   Everything is a canvas. Tags are read back from the finished layout, so they are always true. */
(function(){
const KOS=window.KOS,lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>1-Math.pow(1-cl(t),3);
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const P={
 laser:{name:'The Red Dot',cta:'Pounce now',copy:{question:'Bored at 3 a.m.?',secret:'You will never catch it.',proof:'Tested on one very serious cat.',offer:'Buy one dot. Chase it forever.'}},
 yarn:{name:'Endless Yarn',cta:'Unroll it',copy:{question:'Who unrolled the living room?',secret:'It was always about the sofa.',proof:'Nine lives. One ball of yarn.',offer:'One ball. All your furniture.'}},
 bowl:{name:'Second Breakfast',cta:'Refill',copy:{question:'Already had breakfast?',secret:'The bowl was never full.',proof:'Approved by Alba. Twice.',offer:'Two breakfasts. One bowl.'}},
 box:{name:'The Box',cta:'Get in',copy:{question:'Why buy the toy?',secret:'If it fits, she sits.',proof:'Ten out of ten. Sat in it.',offer:'Free toy with every box.'}}};
const HOOKS={question:'Question',secret:'Secret',proof:'Proof',offer:'Offer'};
const PALS=[{name:'Moonlight',bg:'#8ff0e6',alt:'#5cd3cb',ink:'#06201f',pop:'#ff6a58'},{name:'Midnight',bg:'#12302f',alt:'#1c4947',ink:'#f1fffb',pop:'#ffc061'},{name:'Alarm',bg:'#ff7a66',alt:'#ff9c86',ink:'#260602',pop:'#fff3d6'},{name:'Lantern',bg:'#ffc95e',alt:'#ffdc8f',ink:'#241500',pop:'#12807a'},{name:'Yarn',bg:'#c3a8ff',alt:'#d9c8ff',ink:'#1a0b3c',pop:'#ff6a58'},{name:'Catnip',bg:'#8be8a8',alt:'#b4f4c5',ink:'#062411',pop:'#7a4be0'}];
const LAY={loud:'Headline first',still:'Product first',star:'Talent first'},BG=['rays','checks','moon','stripes','dots'];
const F={'9:16':[135,240],'4:5':[135,169],'1:1':[135,135],'16:9':[240,135]};
const POSES=['sit','stand','loaf','stalk','angry','air'];
const spec=(o={})=>{const s=o.seed??(Math.random()*1e9|0),r=rng(s),pk=a=>a[r()*a.length|0];return{seed:s,product:pk(Object.keys(P)),hook:pk(Object.keys(HOOKS)),pal:r()*PALS.length|0,layout:pk(Object.keys(LAY)),bg:pk(BG),pose:pk(POSES),...o,seed:s}};

/* Alba as talent: the same skeleton that walks on the desktop, posing for a still */
const stills={};let model;
const still=(pose,k)=>{const key=pose+k.toFixed(2);if(stills[key])return stills[key];
 if(!model)model=new KOS.Alba({layer:{append(){}},unit:1});const m=model,q=KOS.poses[pose];m.px=1;m.K=k;m.U=k;m.W=Math.ceil(230*k);m.H=Math.ceil(160*k);m.OX=Math.round(115*k);m.OY=Math.round(144*k);m.cv.width=m.W;m.cv.height=m.H;m.M=new Uint8Array(m.W*m.H);
 m.p={...q,eye:pose==='loaf'?.9:1};m.state=pose==='stalk'||pose==='air'?'stalk':pose==='angry'?'angry':'sit';m.surf=pose==='air'?null:{};m.air=pose==='air'?1:0;m.vy=-300;m.flip=m.dir=1;m.sq=0;m.mv=0;m.paw=0;m.lx=.5;m.ly=-.1;m.time=1;m.run=0;m.stride=17;m.vx=0;
 m.tail=m.tail.map((_,i)=>{const u=i/9;return(u<.5?lerp(q.t0,q.t1,u*2):lerp(q.t1,q.t2,u*2-1))*Math.PI/180});m.render();
 const c=document.createElement('canvas');c.width=m.W;c.height=m.H;c.getContext('2d').drawImage(m.cv,0,0);const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let x0=1e9,x1=0,y0=1e9,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 return stills[key]={c,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}};

/* products, drawn as shapes on a 64 grid and hardened to pixels */
const prods={};
const prod=(id,n)=>{n=Math.max(12,Math.round(n));const key=id+n;if(prods[key])return prods[key];const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.scale(n/64,n/64);x.lineJoin='round';
 const e=(a,b,r,s,f,ro=0)=>{x.fillStyle=f;x.beginPath();x.ellipse(a,b,r,s,ro,0,7);x.fill()},r=(a,b,w,h,f)=>{x.fillStyle=f;x.fillRect(a,b,w,h)},poly=(p,f)=>{x.fillStyle=f;x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.fill();x.strokeStyle='#05090a';x.lineWidth=2.4;x.stroke()};
 if(id==='laser'){x.save();x.translate(40,40);x.rotate(.72);r(-26,-9,44,18,'#05090a');r(-24,-7,40,14,'#25a9a3');r(-24,-7,40,5,'#8ff6ec');r(6,-9,5,18,'#05090a');r(-32,-6,8,12,'#05090a');r(-30,-4,6,8,'#c8d6d4');e(-6,-1,4,4,'#ff6a58');x.restore();e(11,12,11,11,'#ff6a5855');e(11,12,7,7,'#ff5a4a');e(11,12,3,3,'#ffffff')}
 if(id==='yarn'){e(32,30,25,25,'#05090a');e(32,30,22.6,22.6,'#bda0ff');x.save();x.beginPath();x.arc(32,30,22.6,0,7);x.clip();x.lineWidth=3;x.strokeStyle='#6f4fc0';for(let i=0;i<5;i++){x.beginPath();x.arc(i*10-14,30,36,-.9,.9);x.stroke()}x.strokeStyle='#eee5ff';for(let i=0;i<3;i++){x.beginPath();x.arc(32,i*12+32,30,-2.4,-.8);x.stroke()}x.restore();x.strokeStyle='#bda0ff';x.lineWidth=3;x.beginPath();x.moveTo(48,47);x.bezierCurveTo(58,58,40,62,60,61);x.stroke()}
 if(id==='bowl'){[[20,22],[30,16],[40,20],[26,27],[36,27],[46,26],[16,28]].forEach(([a,b],i)=>{e(a,b,6.6,5.4,'#05090a');e(a,b,5,3.9,i%2?'#a5682f':'#d09a56')});poly([[6,32],[58,32],[52,54],[12,54]],'#25a9a3');r(3,29,58,7,'#05090a');r(5,31,54,3,'#8ff6ec');e(32,45,5,4,'#eafffb');[[26,39],[32,37.6],[38,39]].forEach(q=>e(q[0],q[1],2,2,'#eafffb'))}
 if(id==='box'){poly([[8,26],[32,32],[32,60],[8,52]],'#b98749');poly([[56,26],[32,32],[32,60],[56,52]],'#96682f');poly([[8,26],[32,20],[56,26],[32,32]],'#2c1a0a');poly([[8,26],[32,20],[26,9],[1,16]],'#dcae70');poly([[56,26],[32,20],[38,9],[63,16]],'#cb9a5a');e(44,45,3.4,3,'#2c1a0a');e(40,40,1.6,1.6,'#2c1a0a');e(44,38.6,1.6,1.6,'#2c1a0a');e(48,40,1.6,1.6,'#2c1a0a')}
 const im=x.getImageData(0,0,n,n);for(let i=3;i<im.data.length;i+=4)im.data[i]=im.data[i]>110?255:im.data[i]>40?110:0;x.putImageData(im,0,0);return prods[key]=c};

/* layout in art pixels, for any format */
const plan=(s,fmt)=>{const[w,h]=F[fmt],m=10,wide=w>h,sq=w===h;let L;
 if(wide)L={head:{x:m,y:14,w:108,h:74},prod:{cx:148,cy:46,s:s.layout==='still'?62:46},cat:{cx:188,by:h-9,k:s.layout==='star'?.95:.8},cta:{x:m,y:h-30,w:64,h:18}};
 else{const t=sq?.36:h<200?.4:.36,H=h*t;
  if(s.layout==='still')L={prod:{cx:w*.5,cy:h*(sq?.27:.25),s:sq?60:h<200?76:96},head:{x:m,y:h*(sq?.5:.49),w:sq?70:w-m*2,h:sq?40:h*.2},cat:{cx:w*.71,by:h-8,k:sq?.6:h<200?.62:.85},cta:{x:m,y:h-27,w:50,h:17}};
  else if(s.layout==='star')L={head:{x:m,y:m+2,w:w-m*2,h:h*(sq?.3:.25)},cat:{cx:w*.62,by:h-8,k:sq?.86:h<200?1.05:1.3},prod:{cx:w*.2,cy:h*(sq?.6:.56),s:sq?30:40},cta:{x:m,y:h-27,w:50,h:17}};
  else L={head:{x:m,y:m+4,w:w-m*2,h:H},prod:{cx:w*.24,cy:h*(sq?.63:.62),s:sq?38:h<200?50:60},cat:{cx:w*.69,by:h-8,k:sq?.66:h<200?.76:1},cta:{x:m,y:h-27,w:50,h:17}}}
 return{w,h,...L}};
const hexN=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=h=>{const[r,g,b]=hexN(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const wrap=(x,t,w)=>{const L=[];let l='';t.split(' ').forEach(k=>{const n=l?l+' '+k:k;if(x.measureText(n).width>w&&l){L.push(l);l=k}else l=n});L.push(l);return L};

/* steps: how much of each layer is there, 0 to 1 */
const FULL={bg:1,prod:1,cat:1,copy:1,cta:1};
const draw=(cv,s,fmt='4:5',S=4,st=FULL)=>{const p=plan(s,fmt),{w,h}=p,pal=PALS[s.pal],pr=P[s.product],r=rng(s.seed);if(cv.width!==w*S||cv.height!==h*S){cv.width=w*S;cv.height=h*S}
 const a=document.createElement('canvas');a.width=w;a.height=h;const g=a.getContext('2d');
 g.fillStyle='#0a1717';g.fillRect(0,0,w,h);g.fillStyle='#173232';for(let y=0;y<h;y+=9)for(let X=0;X<w;X+=9)g.fillRect(X,y,1,1);
 if(st.bg>0){const im=g.getImageData(0,0,w,h),d=im.data,b0=hexN(pal.bg),b1=hexN(pal.alt),cx=p.cat.cx,cy=h*.6,n=10+(r()*8|0),ph=r()*6;
  for(let y=0;y<h;y++)for(let X=0;X<w;X++){const b=B[(y&3)*4+(X&3)];if(st.bg<1&&st.bg*1.4-(1-y/h)*.4<b)continue;let v=0;const dx=X-cx,dy=y-cy,rr=Math.hypot(dx,dy);
   if(s.bg==='rays')v=((Math.atan2(dy,dx)+ph+9)/(Math.PI*2)*n%1<.5)?cl(rr/(h*.5)+.15):0;if(s.bg==='checks')v=((X/15|0)+(y/15|0))%2?cl(y/h*1.1):0;if(s.bg==='moon')v=rr<h*.34?.95:rr<h*.5?.4:0;if(s.bg==='stripes')v=((X+y)/11|0)%2?cl(1.1-y/h):0;if(s.bg==='dots')v=Math.hypot(X%13-6,y%13-6)<1.5+y/h*4.5?1:0;
   const q=v>b?b1:b0,i=(y*w+X)*4;d[i]=q[0];d[i+1]=q[1];d[i+2]=q[2]}
  g.putImageData(im,0,0)}
 if(st.prod>0){const i=prod(s.product,p.prod.s),e=ease(st.prod),sz=i.width;g.drawImage(i,Math.round(p.prod.cx-sz/2),Math.round(lerp(-sz,p.prod.cy-sz/2,e)-Math.sin(e*Math.PI)*4))}
 let cb=null;if(st.cat>0){const c=still(s.pose,p.cat.k),e=ease(st.cat);let X=Math.round(p.cat.cx-c.w/2);X=Math.max(X,3);if(c.w>c.h*1.1)X=w-c.w-4;X=Math.min(X,w-c.w-3);const y=Math.round(p.cat.by-c.h-(s.pose==='air'&&s.layout==='star'?10:0));cb={x:X,y,w:c.w,h:c.h};g.save();g.translate(Math.round(lerp(w-X+8,0,e)),0);
  /* long poses face right, so only a tail ever hides behind the button */
  if(c.w>c.h*1.1)g.drawImage(c.c,c.x,c.y,c.w,c.h,X,y,c.w,c.h);else{g.translate(X+c.w,0);g.scale(-1,1);g.drawImage(c.c,c.x,c.y,c.w,c.h,0,y,c.w,c.h)}g.restore()}
 const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.setTransform(1,0,0,1,0,0);x.drawImage(a,0,0,w*S,h*S);x.setTransform(S,0,0,S,0,0);
 /* headline: largest size that fits its box */
 const txt=pr.copy[s.hook],ff='"Jersey 10",monospace';x.textBaseline='alphabetic';let fs=60,L;for(;fs>9;fs-=1){x.font=`${fs}px ${ff}`;L=wrap(x,txt,p.head.w);if(L.length*fs*.76<=p.head.h&&L.every(l=>x.measureText(l).width<=p.head.w))break}
 const hb={x:p.head.x,y:p.head.y,w:Math.max(...L.map(l=>x.measureText(l).width)),h:L.length*fs*.76};
 if(st.copy>0){let n=Math.ceil(txt.length*cl(st.copy));L.forEach((l,i)=>{const k=l.slice(0,Math.max(0,n));n-=l.length+1;if(!k)return;const X=p.head.x,y=p.head.y+fs*.62+i*fs*.76;x.lineWidth=Math.max(2,fs*.14);x.lineJoin='round';x.strokeStyle=pal.bg;x.strokeText(k,X,y);x.fillStyle=pal.ink;x.fillText(k,X,y)})}
 if(st.cta>0){const c=p.cta,e=ease(st.cta);x.save();x.translate(lerp(-c.w-20,0,e),0);x.font=`13px ${ff}`;c.w=Math.ceil(x.measureText(pr.cta).width)+14;x.fillStyle=pal.ink;x.fillRect(c.x,c.y,c.w,c.h);x.fillStyle=pal.pop;x.fillRect(c.x+1,c.y+1,c.w-2,c.h-4);x.fillStyle=contrast(pal.pop,'#0a0f10')>6?'#0a0f10':'#ffffff';x.textBaseline='middle';x.fillText(pr.cta,c.x+7,c.y+c.h/2-1);x.restore();
  x.font=`9px ${ff}`;x.textBaseline='alphabetic';const ny=c.y-4;x.lineWidth=2.4;x.strokeStyle=pal.bg;x.strokeText(pr.name,c.x,ny);x.fillStyle=pal.ink;x.fillText(pr.name,c.x,ny)}
 x.setTransform(1,0,0,1,0,0);
 return{w,h,txt,head:hb,prod:{x:p.prod.cx-p.prod.s/2,y:p.prod.cy-p.prod.s/2,w:p.prod.s,h:p.prod.s},cat:cb,cta:p.cta,contrast:contrast(pal.ink,pal.bg)}};
const PN={sit:'Sitting',stand:'Strolling',loaf:'Loafing',stalk:'Stalking',angry:'Offended',air:'Mid-leap'};
const tags=(s,fmt,i)=>[['Hook',HOOKS[s.hook],'head'],['Words',i.txt.split(' ').length+' in the headline','head'],['Layout',LAY[s.layout],s.layout==='still'?'prod':s.layout==='star'?'cat':'head'],['Product',P[s.product].name,'prod'],['Talent','Cat',  'cat'],['Pose',PN[s.pose],'cat'],['Palette',PALS[s.pal].name,'all'],['Backdrop',s.bg[0].toUpperCase()+s.bg.slice(1),'all'],['Contrast',i.contrast.toFixed(1)+' : 1','head'],['Button',P[s.product].cta,'cta']].map(([k,v,r])=>({k,v,box:r==='all'?{x:0,y:0,w:i.w,h:i.h}:i[r]}));
KOS.ad={P,HOOKS,PALS,LAY,F,POSES,PN,spec,draw,tags,prod,still,plan,FULL};

/* ── the window ── */
KOS.lastAd=null;
KOS.views.adforge={title:'Ad Forge',icon:'adforge',w:900,html:()=>`<h2 tabindex="-1">Ad Forge</h2><p class="lead">Pick three things. A tiny pipeline draws the ad in front of you, checks it, and tags it. No AI is called: it is all code and one cat.</p>
 <div class="forge"><div>
  <fieldset><legend>Product</legend><div class="picks" data-k="product">${Object.entries(P).map(([k,p],i)=>`<button data-v="${k}" aria-pressed="${!i}"><canvas width="44" height="44"></canvas><span>${p.name}</span></button>`).join('')}</div></fieldset>
  <fieldset><legend>Hook</legend><div class="opt" data-k="hook">${Object.entries(HOOKS).map(([k,n],i)=>`<button data-v="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div><p class="meta" data-copy style="margin-top:8px"></p></fieldset>
  <fieldset><legend>Format</legend><div class="opt" data-k="fmt">${['4:5','9:16','1:1'].map((k,i)=>`<button data-v="${k}" aria-pressed="${!i}">${k}</button>`).join('')}</div></fieldset>
  <button class="btn main" data-forge>Forge it</button></div>
  <div><div class="forge-md" data-md></div><p class="steplog" role="status">The bench is empty.</p><div class="bench"><div class="sheetx"><canvas role="img" aria-label="Your ad appears here"></canvas><span class="hl" hidden></span></div></div></div></div>
 <div data-after hidden><h3>Creative DNA</h3><p class="meta">Read from the finished layout. Tap a tag to see what it is talking about.</p><div class="tags" style="margin-top:12px"></div>
 <h3>Same ad, other homes</h3><div class="variants"></div>
 <div class="row"><button class="btn main" data-moon>Put it on the moon</button><button class="btn" data-take>Another take</button><button class="btn" data-save>Download PNG</button></div></div>`,
 mount(el){const $=q=>el.querySelector(q),cv=$('.bench canvas'),log=$('.steplog'),road=KOS.mordor($('[data-md]'),{camps:6,pct:false,name:'Ad Forge pipeline'}),hl=$('.hl'),go=$('[data-forge]');const pick={product:'laser',hook:'question',fmt:'4:5'};let s=null,info=null,run=0;
  el.querySelectorAll('.picks button').forEach(b=>b.querySelector('canvas').getContext('2d').drawImage(prod(b.dataset.v,44),0,0));
  const copy=()=>$('[data-copy]').textContent='“'+P[pick.product].copy[pick.hook]+'”';copy();
  const blank=()=>draw(cv,spec({seed:1}),pick.fmt,4,{bg:0,prod:0,cat:0,copy:0,cta:0});blank();
  el.querySelectorAll('[data-k]').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;pick[g.dataset.k]=b.dataset.v;[...g.children].forEach(x=>x.setAttribute('aria-pressed',x===b));copy();if(g.dataset.k==='fmt'){if(s&&!go.disabled)fmt(b.dataset.v);else if(!s)blank()}}));
  const show=b=>{hl.hidden=!b;if(!b)return;const k=100/info.w,j=100/info.h,c=v=>Math.max(0,Math.min(100,v));const l=c(b.x*k-1),t=c(b.y*j-1);Object.assign(hl.style,{left:l+'%',top:t+'%',width:Math.min(100-l,b.w*k+2)+'%',height:Math.min(100-t,b.h*j+2)+'%'})};
  const tagUI=()=>{show(null);const T=tags(s,pick.fmt,info);$('.tags').innerHTML=T.map((t,i)=>`<button data-i="${i}" aria-pressed="false" style="--i:${i}"><small>${t.k}</small><b>${t.v}</b></button>`).join('');$('.tags').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;const on=b.getAttribute('aria-pressed')==='true';[...$('.tags').children].forEach(x=>x.setAttribute('aria-pressed',!on&&x===b));show(on?null:T[b.dataset.i].box);if(!on&&KOS.small())cv.scrollIntoView({block:'center',behavior:KOS.still?'auto':'smooth'})};
   $('.variants').innerHTML=Object.keys(F).filter(f=>f!=='16:9').map(f=>`<button data-f="${f}" aria-pressed="${f===pick.fmt}"><canvas></canvas><span>${f}</span></button>`).join('');$('.variants').querySelectorAll('button').forEach(b=>{draw(b.querySelector('canvas'),s,b.dataset.f,2);b.onclick=()=>{fmt(b.dataset.f);cv.scrollIntoView({block:'center',behavior:KOS.still?'auto':'smooth'})}})};
  const fmt=f=>{pick.fmt=f;el.querySelectorAll('[data-k=fmt] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===f));info=draw(cv,s,f,4);tagUI()};
  const forge=async()=>{const me=++run;go.disabled=true;show(null);$('[data-after]').hidden=true;s=spec({product:pick.product,hook:pick.hook});const st={bg:0,prod:0,cat:0,copy:0,cta:0},ALL=3510;let gone=0;road.reset();$('[data-md]').scrollIntoView({block:KOS.small()?'start':'nearest',behavior:KOS.still?'auto':'smooth'});
   const step=(i,msg,k,ms)=>new Promise(ok=>{log.textContent=msg;const t0=performance.now();const f=t=>{if(me!==run||!el.isConnected)return;const p=KOS.still?1:Math.min(1,(t-t0)/ms);road.set((gone+p*ms)/ALL);k.forEach(n=>st[n]=p);if(k.length)info=draw(cv,s,pick.fmt,4,st);p<1?requestAnimationFrame(f):(gone+=ms,ok())};requestAnimationFrame(f)});
   await step(0,`backdrop: ${s.bg}, palette “${PALS[s.pal].name}”`,['bg'],650);await step(1,`product: ${P[s.product].name}`,['prod'],480);await step(2,`talent: one cat, ${PN[s.pose].toLowerCase()}`,['cat'],520);await step(3,'copy: typing…',['copy'],700);await step(4,'button, brand line',['cta'],360);
   const safe=[info.head,info.cta].every(b=>b.x>=6&&b.y>=6&&b.x+b.w<=info.w-6&&b.y+b.h<=info.h-6);show({x:6,y:6,w:info.w-12,h:info.h-12});await step(5,`check: contrast ${info.contrast.toFixed(1)}:1 ${info.contrast>=4.5?'pass':'fail'}, safe area ${safe?'pass':'fail'}`,[],800);
   road.set(1);show(null);go.disabled=false;go.textContent='Forge another';$('[data-after]').hidden=false;tagUI();cv.setAttribute('aria-label',`Generated ad for ${P[s.product].name}. Headline: ${info.txt}`);KOS.lastAd=s;KOS.grant('made');KOS.emit('made')};
  go.addEventListener('click',forge);$('[data-take]').addEventListener('click',forge);
  $('[data-save]').addEventListener('click',()=>{const c=document.createElement('canvas');draw(c,s,pick.fmt,8);c.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`ad-forge-${s.product}-${pick.fmt.replace(':','x')}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})});
  $('[data-moon]').addEventListener('click',()=>{const c=document.createElement('canvas');draw(c,s,'1:1',2);KOS.emit('moon',c);KOS.close()})}};
})();
