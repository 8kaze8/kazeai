/* Dithered night wallpaper. Painted once per level, then only stars and water move. */
(function(){
const KOS=window.KOS;
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const noise=(x,s)=>Math.sin(x*.021+s)*.5+Math.sin(x*.053+s*2.3)*.28+Math.sin(x*.13+s*4.1)*.12;
KOS.sky=(canvas,opt={})=>{
 const x=canvas.getContext('2d'),PX=opt.px||4;let W,H,hz,mx,my,mr,cur,old,proj=null,level=opt.level??5,fade=1,stars=[];
 const C={n0:'#0d1c1c',n1:'#102222',n2:'#173232',m0:'#1b4a48',m1:'#2f8c88',m2:'#8ff0e6',h1:'#122b2a',h2:'#0c1b1b',w:'#0f2424',am:'#ffc061',li:'#bda0ff',co:'#ff7566',cy:'#25f4f4'};
 const c=Object.fromEntries(Object.entries(C).map(([k,v])=>[k,hex(v)]));
 const paint=lv=>{const im=x.createImageData(W,H),d=im.data;
  const set=(i,q)=>{d[i]=q[0];d[i+1]=q[1];d[i+2]=q[2];d[i+3]=255};
  for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=(y*W+X)*4,b=B[(y&3)*4+(X&3)];
   let q=y<hz?((y/hz)*.9>b?c.n1:c.n0):c.w;
   const dx=X-mx,dy=y-my,r=Math.hypot(dx,dy);
   if(y<hz){
    if(opt.moon===false&&r<mr)q=lv>0&&.4>b?c.n2:q;
    else if(r<mr&&proj){const u=(dx/mr*.5/.64+.5),v=((dy/mr+.2)*.5/.64+.5);if(u>=0&&v>=0&&u<1&&v<1){const j=((v*proj.height|0)*proj.width+(u*proj.width|0))*4,l=(proj.data[j]*.3+proj.data[j+1]*.59+proj.data[j+2]*.11)/255;q=l>b*.55+.42?c.m2:l>b*.5+.1?c.m1:c.m0}else q=c.m0}
    else if(r<mr){const s=.5+(-dx*.5-dy*.75)/mr*.5;const cr=Math.hypot(dx-mr*.28,dy+mr*.2)<mr*.17||Math.hypot(dx+mr*.3,dy-mr*.28)<mr*.11||Math.hypot(dx+mr*.05,dy+mr*.5)<mr*.08;
     const v=Math.max(0,Math.min(1,s-(cr?.32:0)));q=lv<1?(r>mr-1.5?c.m1:c.n2):v>b*.9+.28?c.m2:v>b*.6?c.m1:c.m0}
    else if(lv>0&&r<mr*1.7&&(1.7-r/mr)*.75>b)q=c.n2;
    const a1=hz-H*.1-noise(X*(400/W),2)*H*.09,a2=hz-H*.035-noise(X*(400/W),7)*H*.045;
    if(y>a1)q=lv>1&&((y-a1)%6<1)?c.n2:c.h1;
    if(y>a2)q=c.h2;
   }else{const k=(y-hz)/(H-hz),near=Math.abs(dx)<mr*(.55+k*.7);if(near&&lv>0&&(1-k*.75)*.62>b&&(y-hz)%3<2)q=c.m1;else if(b<.07)q=c.n2}
   set(i,q)}
  /* lanterns on the hills: the world has people in it now */
  if(lv>2)for(let n=0;n<(lv>3?26:12);n++){const X=((n*97+31)%W),a=hz-H*.035-noise(X*(400/W),7)*H*.045,y=Math.min(hz-2,a+2+(n%4)*2)|0;[[0,0],[1,0],[0,1],[1,1]].forEach(([p,o])=>{const i=((y+o)*W+X+p)*4;if(i<d.length)set(i,n%5?c.am:c.co)})}
  return im};
 const size=()=>{W=canvas.width=Math.ceil(canvas.clientWidth/PX)||1;H=canvas.height=Math.ceil(canvas.clientHeight/PX)||1;hz=Math.round(H*(opt.horizon||.74));mr=Math.min(H*.27,W<H?W*.25:W*.3);mx=W*(W<H?.68:(opt.moonX||.7));my=hz-H*(W<H?(opt.moonUp||.1):.26);
  stars=Array.from({length:Math.round(W*H/420)},()=>({x:Math.random()*W|0,y:Math.random()*hz*.8|0,p:Math.random()*9,s:.4+Math.random()*1.6})).filter(s=>{if(Math.hypot(s.x-mx,s.y-my)<mr*1.15)return false;const r=opt.clear&&opt.clear.getBoundingClientRect();return !r||s.x*PX<r.left-8||s.x*PX>r.right+8||s.y*PX+canvas.offsetTop<r.top-8||s.y*PX+canvas.offsetTop>r.bottom+8});
  cur=paint(level);old=null;fade=1;draw(0)};
 const draw=t=>{if(old&&fade<1){const m=x.createImageData(W,H),a=new Uint32Array(m.data.buffer),o=new Uint32Array(old.data.buffer),n=new Uint32Array(cur.data.buffer);for(let i=0;i<a.length;i++){const X=i%W,y=i/W|0;a[i]=fade>B[(y&3)*4+(X&3)]?n[i]:o[i]}x.putImageData(m,0,0)}else x.putImageData(cur,0,0);
  const k=level<1?.3:1;stars.forEach((s,i)=>{if(i/stars.length>k)return;const v=Math.sin(t*s.s+s.p);if(v>-.3){x.fillStyle=v>.75?C.m2:C.m1;x.fillRect(s.x,s.y,1,1)}});
  if(level>=5){const p=(t*.22)%1.7;if(p<.18)for(let i=0;i<7;i++){x.globalAlpha=1-i/7;x.fillStyle=C.m2;x.fillRect(W*(.95-p*2.6)+i*2|0,H*(.06+p*1.1)-i|0,1,1)}x.globalAlpha=1}
  if(level>0&&opt.moon!==false)for(let i=0;i<14;i++){const y=hz+2+i*((H-hz)/14)|0,w=(mr*(.5+i*.06))*(.5+.5*Math.sin(t*.9+i*1.9)),o=Math.sin(t*.6+i*2.7)*mr*.35;x.fillStyle=C.m2;x.globalAlpha=.5;x.fillRect(mx+o-w/2|0,y,w,1);x.globalAlpha=1}};
 let last=0;const loop=t=>{if(!document.hidden&&(t-last>90||fade<1)){if(fade<1)fade=Math.min(1,fade+(t-last)/900);last=t;draw(t/1000)}requestAnimationFrame(loop)};
 size();addEventListener('resize',size);if(!KOS.still)requestAnimationFrame(t=>{last=t;loop(t)});
 return{
  /* project a picture onto the moon */
  project(src){if(!src)proj=null;else{const k=document.createElement('canvas');k.width=k.height=120;const g=k.getContext('2d'),s=Math.min(src.width,src.height);g.drawImage(src,(src.width-s)/2,(src.height-s)/2,s,s,0,0,120,120);proj=g.getImageData(0,0,120,120)}old=cur;cur=paint(level);if(KOS.still)draw(0);else fade=0},
  level(n){if(n===level)return;old=cur;level=n;cur=paint(n);if(KOS.still)draw(0);else fade=0}};
};
})();
