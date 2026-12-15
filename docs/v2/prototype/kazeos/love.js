/* love: a few lines of code, then a drawing. Facts on this sheet: a name, a date, a profession. Nothing else. */
(function(){
const KOS=window.KOS,D0=new Date(2026,10,7);
KOS.daysTogether=(now=new Date())=>Math.max(0,Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-D0)/864e5));
const upt=n=>`uptime: ${n} ${n===1?'day':'days'} together`;
const CODE=[
 [['k','const'],['',' zehra '],['o','='],['k',' new '],['t','Architect'],['o','('],['s','"Zehra"'],['o',');']],
 [['','kaze.'],['f','marry'],['o','('],['','zehra'],['o',', '],['s','"2026-11-07"'],['o',');']],
 [['c','// ✓ build succeeded · 0 warnings · no rollback planned']]];

/* the sheet is laid out in real pixels, so lettering stays readable at any window size */
const sheet=(W,H)=>{
 const small=W<620,m=small?12:20,o=[],T=[];let z=0;
 const s=(d,cls,at,dur)=>o.push(`<path class="dr ${cls}" pathLength="1" style="--d:${at}s;--t:${dur}s" d="${d}"/>`);
 const t=(x,y,txt,cls,at,a='start',rot='')=>T.push(`<text class="lt ${cls}" style="--d:${at}s" x="${x}" y="${y}" text-anchor="${a}" ${rot}>${txt}</text>`);
 /* dash-dot lines slide in from one end */
 const cl=(x1,y1,x2,y2,at)=>{const L=Math.hypot(x2-x1,y2-y1),n=Math.ceil(L/26);o.push(`<line class="cl" style="--d:${at}s;--l:${L.toFixed(1)}px;--o:${(-L).toFixed(1)}px;stroke-dasharray:${'16 4 2 4 '.repeat(n)}0 ${L.toFixed(1)}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`)};
 /* frame */
 s(`M${m} ${m}H${W-m}V${H-m}H${m}Z`,'mid',0,.8);if(!small)s(`M${m-7} ${m-7}H${W-m+7}V${H-m+7}H${m-7}Z`,'thin',.1,.8);
 /* title block */
 const bw=small?W-2*m:Math.min(380,W*.46),bh=small?126:138,bx=W-m-bw,by=H-m-bh,r=bh/3,mid=bx+bw*.54;
 s(`M${bx} ${H-m}V${by}H${W-m}`,'mid',.5,.6);s(`M${bx} ${by+r}H${W-m}`,'thin',.7,.5);s(`M${bx} ${by+2*r}H${W-m}`,'thin',.8,.5);s(`M${mid} ${small?by:by+r}V${H-m}`,'thin',.9,.4);
 [['PROJECT','Home',bx,by],...(small?[['SCALE','1:1',mid,by]]:[]),['ARCHITECT','Zehra',bx,by+r],['ENGINEER','Kaze',mid,by+r],['DATE','2026-11-07',bx,by+2*r],['REV','forever',mid,by+2*r]].forEach(([k,v,x,y],i)=>{t(x+10,y+16,k,'lab',1+i*.12);t(x+10,y+r-7,v,'val',1.06+i*.12)});
 /* heart: a square standing on its corner, and a half circle on each upper side */
 const top=m+(small?50:54),bot=small?by-64:H-m-64,aw=small?W-2*m-84:W-2*m-240,sq=Math.min((bot-top)/1.5607,aw/1.7071,small?1e9:(by-top+70)/1.5607),cx=small?W/2+14:m+(W-2*m)*.43,q=sq/Math.SQRT2,cy=top+sq*.8536+Math.max(0,(bot-top-sq*1.5607)/2),R=sq/2,k=q/2;
 const heart=(g,e=0)=>{const a=R-g,f=1/Math.SQRT2;/* inset copy: arcs shrink, sides move in, notch and tip slide down the centre line */
  const px=k+a*f,py=-k+a*f,ny=-k+k*0-Math.sqrt(Math.max(0,a*a-k*k)),tip=q-g*Math.SQRT2;return`M${cx} ${cy+ny}A${a} ${a} 0 0 1 ${cx+px} ${cy+py}L${cx} ${cy+tip}L${cx-px} ${cy+py}A${a} ${a} 0 0 1 ${cx} ${cy+ny}Z`};
 cl(cx,top-18,cx,cy+q+16,1.2);cl(cx-k-R-14,cy-k,cx+k+R+14,cy-k,1.35);
 s(`M${cx} ${cy-q}L${cx+q} ${cy}L${cx} ${cy+q}L${cx-q} ${cy}Z`,'ghost',1.5,.9);[-1,1].forEach((d,i)=>s(`M${cx+d*k+R} ${cy-k}A${R} ${R} 0 1 1 ${cx+d*k-R} ${cy-k}A${R} ${R} 0 1 1 ${cx+d*k+R} ${cy-k}`,'ghost',1.7+i*.25,.9));
 const H0=2.5,HT=2.6;o.push('<g class="beat">');o.push(`<path class="dr main" id="h0" pathLength="1" d="${heart(0)}"/>`);s(heart(Math.max(7,sq*.04)),'thin',H0+HT-.3,1.4);o.push('</g>');
 /* dimensions, with the slanted ticks architects use */
 const tick=(x,y,at)=>s(`M${x-6} ${y+6}L${x+6} ${y-6}`,'mid',at,.2),xl=cx-k-R,xr=cx+k+R,yt=cy-k-R,yb=cy+q,dy=yt-(small?20:26),dx=xl-(small?22:40),A=5.6;
 s(`M${xl} ${cy-k-8}V${dy-8}`,'thin',A,.4);s(`M${xr} ${cy-k-8}V${dy-8}`,'thin',A+.1,.4);s(`M${xl} ${dy}H${cx-18}M${cx+18} ${dy}H${xr}`,'thin',A+.3,.5);tick(xl,dy,A+.7);tick(xr,dy,A+.7);t(cx,dy+9,'∞','inf',A+.8,'middle');
 s(`M${cx-k-6} ${yt}H${dx-8}`,'thin',A+.2,.4);s(`M${cx-8} ${yb}H${dx-8}`,'thin',A+.3,.4);const my=(yt+yb)/2;s(`M${dx} ${yt}V${my-18}M${dx} ${my+18}V${yb}`,'thin',A+.5,.5);tick(dx,yt,A+.9);tick(dx,yb,A+.9);t(dx,my+9,'∞','inf',A+1,'middle');
 /* material note on a leader */
 if(small){const lx=cx-R*.42,ly=cy+q*.42;s(`M${lx} ${ly}L${lx-34} ${yb-2}H${m+12}`,'thin',A+.9,.5);o.push(`<circle class="dot" style="--d:${A+.9}s" cx="${lx}" cy="${ly}" r="3"/>`);t(m+12,yb+16,'MAT: unconditional','note',A+1.2)}
 else{const lx=cx+k+R*.45,ly=cy-k+R*.2,ex=xr+34;s(`M${lx} ${ly}L${ex} ${ly-46}H${Math.min(W-m-12,ex+168)}`,'thin',A+.9,.5);o.push(`<circle class="dot" style="--d:${A+.9}s" cx="${lx}" cy="${ly}" r="3.5"/>`);t(ex+6,ly-54,'MAT: unconditional','note',A+1.2);t(m+16,H-m-44,'SCALE 1:1','note',A+1.5)}
 t(m+(small?12:16),small?by-16:H-m-18,upt(0),'up',A+1.6);
 return{svg:`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="--cx:${cx}px;--cy:${cy}px">${o.join('')}${T.join('')}<g class="cross"><path d="M-9999 0H9999M0 -9999V9999"/><rect x="-5" y="-5" width="10" height="10"/><text x="12" y="-10"></text></g></svg>`,H0,HT,seat:{x:W-m-(small?46:62),y:by+1,u:W<350?.7:small?.82:1.15}}};

KOS.love=async host=>{
 const ses=KOS.session(KOS.small()?document.body:host,{cls:'love',label:'love',foot:KOS.small()?'tap to close the drawing':'any key closes the drawing'}),el=ses.el,still=KOS.still;el.setAttribute('role','img');
 /* the loot waits until the drawing is closed; nothing should pop up over it */
 const cleanup=[()=>{if(drawn)KOS.grant('love');document.body.classList.remove('alba-moved')}];let drawn=false;if(KOS.small())document.body.classList.add('alba-moved');ses.done.then(()=>cleanup.forEach(f=>f()));
 try{
  const pre=document.createElement('pre');pre.className='love-code';el.prepend(pre);
  for(const line of CODE){const p=document.createElement('code');pre.append(p);for(const[c,tx]of line){const e=document.createElement('span');e.className='k-'+c;p.append(e);if(still){e.textContent=tx;continue}for(const ch of tx){e.textContent+=ch;await ses.wait(c==='c'?20:ch===' '?58:34+Math.random()*38)}}await ses.wait(420)}
  await ses.wait(900);if(still)pre.remove();else{pre.classList.add('out');el.classList.add('bp');await ses.wait(700);pre.remove()}
  el.classList.add('bp');if(still)el.classList.add('done');
  const box=document.createElement('div');box.className='bp-sheet';el.prepend(box);let born=performance.now(),cat=null,geo;
  const n=KOS.daysTogether();el.setAttribute('aria-label',`An architectural drawing of a heart. Width infinite, height infinite. Material: unconditional. Scale 1 to 1. Project: Home. Architect: Zehra. Engineer: Kaze. Date: 2026-11-07. Revision: forever. ${upt(n)}.`);
  const put=first=>{const r=el.getBoundingClientRect(),f=el.querySelector('.show-stop').offsetHeight;geo=sheet(Math.round(r.width),Math.round(r.height-f));box.innerHTML=geo.svg;if(!first)el.classList.add('done');if(cat){cat.resize(geo.seat.u);box.append(cat.cv);seat()}count()};
  let shown=still?n:0;const count=()=>{const u=box.querySelector('.up');if(u)u.textContent=upt(shown)};
  const seat=()=>{cat.cv.style.left=geo.seat.x-cat.OX*cat.px+'px';cat.cv.style.top=geo.seat.y-cat.OY*cat.px+'px'};
  put(true);const rs=()=>put(false);addEventListener('resize',rs);cleanup.push(()=>removeEventListener('resize',rs));
  /* she takes the corner above the title block */
  const sit=()=>{cat=new KOS.Alba({layer:box,unit:geo.seat.u});document.body.classList.add('alba-moved');drawn=true;const q=KOS.poses.sit;cat.p={...q};cat.state='sit';cat.surf={};cat.dir=cat.flip=-1;cat.lx=.4;cat.ly=0;cat.cv.className='sitter';seat();pose(0)};
  const pose=t=>{const q=KOS.poses.sit,w=Math.sin(t*1.9)*.5+Math.sin(t*.83)*.3;cat.time=t;cat.tail=cat.tail.map((_,i)=>{const u=i/9,b=u<.5?q.t0+(q.t1-q.t0)*u*2:q.t1+(q.t2-q.t1)*(u*2-1);return(b+Math.max(0,u-.35)*(58+w*62))*Math.PI/180});const b=t%4.7;cat.p.eye=b>4.5?.08:1;cat.lx=.5+Math.sin(t*.4)*.25;cat.render()};
  const tell=()=>{shown=KOS.daysTogether();count()};const iv=setInterval(()=>{if(shown)tell()},1000);cleanup.push(()=>clearInterval(iv));
  if(still){sit();await ses.done;return}
  const loop=now=>{if(ses.over)return;const t=(now-born)/1000,h=box.querySelector('#h0'),c=box.querySelector('.cross'),k=(t-geo.H0)/geo.HT;h.style.strokeDashoffset=1-Math.max(-.05,Math.min(1,k));
   if(k>-.2&&k<1.05&&!el.classList.contains('done')){const e=Math.max(0,Math.min(1,k)),p=h.getPointAtLength(h.getTotalLength()*e);c.style.opacity=k<0?(k+.2)*5:k>1?0:1;c.setAttribute('transform',`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);c.querySelector('text').textContent=`${p.x.toFixed(0)}, ${p.y.toFixed(0)}`}else c.style.opacity=0;
   if(t>7.2&&shown<n)shown=Math.min(n,Math.ceil((t-7.2)/1.1*n)),count();
   if(t>8&&!cat)sit();if(cat)pose(t-8);requestAnimationFrame(loop)};requestAnimationFrame(loop);
  await ses.done;
 }catch(e){if(e!==KOS.STOP)throw e}
};
})();
