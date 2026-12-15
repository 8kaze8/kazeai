/* Alba: a procedurally animated cat.
   Skeleton + springs + inverse kinematics, drawn as vectors into a small canvas every frame,
   then snapped to a fixed palette with a black and cyan outline. Pixel art look, display-rate motion.
   To make her a black cat, set KOS.albaCoat='black' before KOS.stage(). */
(function(){
const KOS=window.KOS;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),D=Math.PI/180;
KOS.coats={
 tabby:{base:'#7b5c34',warm:'#a5682f',stripe:'#1c130c',white:'#f4fbf6',shade:'#1fbfae',far:'#14867a',farLow:'#35d6c4',inner:'#c98f7c',nose:'#e79aa6',line:'#05090a',collar:'#118c86',bell:'#8ff6ec',lilac:'#b18cf0'},
 black:{base:'#1c2329',warm:'#262f37',stripe:'#12171b',white:'#2b353d',shade:'#17514f',far:'#10171b',farLow:'#1a252a',inner:'#6b4a52',nose:'#8a5a66',line:'#030506',collar:'#25a9a3',bell:'#8ff6ec',lilac:'#5a4a86'}
};
const EYE={calm:'#b9a5ff',hunt:'#5ff0d8',angry:'#ff8a4d'};
const RIM={calm:'#25f4f4',angry:'#ff7566'};
/* poses, in cat units. ground is y=0, she faces +x */
const base={hx:-24,hy:-37,hr:12.5,cx:20,cy:-38,cr:12.5,nx:37,ny:-57,hz:0,arch:0,ff:21,hf:-26,hock:0,t0:215,t1:262,t2:285,tx:-10,ty:-6,tuck:0,ear:0,eye:1,pup:.45,pitch:0,fluff:0};
const POSE={
 stand:{},
 run:{hx:-26,hy:-33,cx:24,cy:-33,nx:46,ny:-45,t0:196,t1:184,t2:190,ear:.25,pup:.8},
 sit:{hx:-12,hy:-17,hr:17,cx:8,cy:-42,cr:12.5,nx:15,ny:-66,ff:14,hf:3,hock:1,t0:150,t1:4,t2:-6,tx:-13,ty:8},
 stalk:{hx:-23,hy:-30,hr:13,cx:22,cy:-21,cr:12,nx:42,ny:-28,ff:28,hf:-20,t0:190,t1:178,t2:200,ear:.15,pup:1},
 air:{hx:-27,hy:-32,hr:12,cx:26,cy:-40,cr:12,nx:47,ny:-53,t0:190,t1:180,t2:172,ear:.35,pup:1},
 land:{hx:-21,hy:-27,hr:13.5,cx:21,cy:-21,cr:13,nx:37,ny:-37,t0:210,t1:235,t2:255},
 loaf:{hx:-16,hy:-15.5,hr:16,cx:15,cy:-17,cr:14.5,nx:28,ny:-36,tuck:1,arch:3,t0:150,t1:2,t2:-4,tx:-13,ty:6,hock:1,hf:-8,ff:20,eye:.75},
 sleep:{hx:-13,hy:-17.5,hr:18,cx:11,cy:-16,cr:16.5,nx:25,ny:-15,hz:.28,tuck:1,arch:6,t0:150,t1:4,t2:-8,tx:-14,ty:9,hock:1,hf:-6,ff:16,eye:0},
 stretch:{hx:-24,hy:-39,cx:18,cy:-17,nx:34,ny:-27,hz:-.12,ff:42,hf:-24,arch:-5,t0:235,t1:275,t2:300,eye:.1},
 eat:{hx:-24,hy:-36,cx:19,cy:-27,nx:40,ny:-17,hz:.16,ff:24,hf:-24,t0:205,t1:240,t2:280,eye:.3,pup:.3},
 angry:{arch:15,hx:-18,hy:-38,cx:15,cy:-38,nx:31,ny:-49,ff:17,hf:-17,t0:250,t1:268,t2:272,ear:1,eye:.8,pup:.1,fluff:1}
};
for(const k in POSE)POSE[k]={...base,...POSE[k]};
const KEYS=Object.keys(base);KOS.poses=POSE;
const hexN=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

KOS.Alba=class{
 constructor(o){this.o=o;this.coat=KOS.coats[KOS.albaCoat||'tabby'];this.cv=document.createElement('canvas');this.c=this.cv.getContext('2d',{willReadFrequently:true});o.layer.append(this.cv);
  this.cv.setAttribute('aria-hidden','true');
  this.recoat();
  this.p={...POSE[o.start||'sleep']};this.v={};KEYS.forEach(k=>this.v[k]=0);
  this.tail=Array(10).fill(150*D);this.tv=Array(10).fill(0);
  this.x=0;this.y=0;this.vx=0;this.vy=0;this.dir=1;this.flip=1;this.cycle=0;this.run=0;this.mv=0;this.air=0;this.sq=0;this.sqv=0;this.lx=0;this.ly=0;this.blink=2;this.time=0;this.rage=0;this.pets=0;this.paw=0;this.cool={};this.caught=0;this.alert=0;
  this.surf=null;this.state=o.start||'sleep';this.t=0;this.dur=3;this.resize(o.unit)}
 /* change coats without changing cats */
 recoat(k){if(k)this.coat=KOS.coats[k];
  const pal=[...Object.values(this.coat),...Object.values(EYE),'#ffffff','#05090a'].map(hexN);this.pal=pal;this.lut=new Int32Array(32768).fill(-1);this.near=new Uint32Array(pal.length);pal.forEach((p,i)=>this.near[i]=(255<<24|p[2]<<16|p[1]<<8|p[0])>>>0);}
 resize(u){this.U=u;this.px=u<1.8?1.5:2;this.K=u/this.px;this.W=Math.ceil(230*this.K);this.H=Math.ceil(160*this.K);this.OX=Math.round(115*this.K);this.OY=Math.round(144*this.K);
  this.cv.width=this.W;this.cv.height=this.H;this.cv.style.width=this.W*this.px+'px';this.cv.style.height=this.H*this.px+'px';this.M=new Uint8Array(this.W*this.H)}
 go(s,d=1){this.state=s;this.t=0;this.dur=d}
 cd(k,s){if((this.cool[k]||0)>this.time)return false;this.cool[k]=this.time+s;return true}
 box(){const U=this.U,h=(this.state==='sleep'||this.state==='loaf'?42:80)*U;return{x1:this.x-34*U,x2:this.x+34*U,y1:this.y-h,y2:this.y}}
 place(s,x){this.surf=s;this.x=x;this.y=s.y}

 /* ── touch ── */
 pet(){if(['air','prep','eat','tobowl'].includes(this.state))return;this.pets+=1;this.lastPet=this.time;
  if(this.pets>6){this.pets=0;this.go('angry',1.1);this.o.fx('hss',this.x,this.y-84*this.U);this.o.event('angry');return}
  if(this.state!=='pet')this.petPose=(this.state==='sleep'||this.state==='loaf')?'loaf':'sit';
  this.go('pet',1.8);this.o.fx(Math.random()<.5?'prrr':'mrrp',this.x+this.dir*14*this.U,this.y-(this.petPose==='sit'?86:56)*this.U);this.o.event('pet')}
 wake(){if(this.state==='sleep'){this.go('peek',.6);this.o.event('wake')}}

 /* a backflip, for natural twenties */
 trick(){if(!this.surf||KOS.still)return;const v=1250;this.spinT=2*v/2500;this.surf=null;this.vy=-v;this.vx=0;this.goalKey=null;this.go('air',9)}
 /* ── decisions ── */
 hop(s,x,st='prep'){this.goal=s;this.goalX=clamp(x,s.x1+26*this.U,Math.max(s.x1+26*this.U,s.x2-26*this.U));this.dir=Math.sign(this.goalX-this.x)||this.dir;this.go(st,.17)}
 launch(tx,ty,extra,key){const g=2500,ap=Math.min(this.y,ty)-extra,up=this.y-ap;this.vy=-Math.sqrt(2*g*up);const T=-this.vy/g+Math.sqrt(2*Math.max(0,ty-ap)/g);this.vx=(tx-this.x)/Math.max(.2,T);if(Math.abs(this.vx)>30)this.dir=Math.sign(this.vx);this.goalKey=key||null;this.surf=null;this.sqv=-3;this.go('air',9)}
 think(dt){
  const o=this.o,toy=o.toy(),U=this.U,S=this.surf,dx=toy.x-this.x,ax=Math.abs(dx),hi=this.y-toy.y;
  this.t+=dt;if(this.time-(this.lastPet||0)>2.5)this.pets=0;
  this.toyNow=toy;const on=toy.active&&!KOS.still;
  const face=()=>{if(ax>10*U)this.dir=Math.sign(dx)};
  let wantV=0,acc=2200;
  const idle=['sit','loaf','groom','walk'].includes(this.state);
  /* someone is reading: go and sit on the window, like every cat */
  const perch=o.perch();
  if(S&&!on&&!this.meal&&perch&&perch.key!==S.key&&(idle||this.state==='sleep')&&this.t>.4&&this.cd('perch',1.5)){if(KOS.still){this.place(perch,lerp(perch.x1,perch.x2,.8));this.go('sit',4)}else this.hop(perch,lerp(perch.x1,perch.x2,KOS.small()?rand(.42,.6):rand(.62,.85)))}
  /* food beats everything: walk to the bowl, wherever it is being served */
  if(this.meal&&this.surf&&!['prep','air','land','eat'].includes(this.state)){const m=this.meal,x=m.x(),tg=o.surfaces().find(s=>s.key===m.key());
   if(tg){const off=45*U;let side=this.x<=x?-1:1;if(x+side*off<tg.x1+24*U||x+side*off>tg.x2-24*U)side=-side;const gx=x+side*off;
    if(tg.key!==this.surf.key){if(KOS.still)this.place(tg,gx);else this.hop(tg,gx)}
    else{const d=gx-this.x;if(this.state!=='tobowl')this.go('tobowl');if(Math.abs(d)<6*U||this.t>7||KOS.still){this.x=gx;this.vx=0;this.dir=-side;this.go('eat',3.4)}else{wantV=Math.sign(d)*clamp(Math.abs(d)*5,70*U,240*U);this.dir=Math.sign(d)}}}}
  switch(this.state){
  case'eat':if(!this.meal){this.go('sit',1);break}if(this.cd('nom',.55))o.fx('nom',this.x+this.dir*34*U,this.y-52*U);this.meal.progress(Math.min(1,this.t/this.dur));
   if(this.t>this.dur){const m=this.meal;this.meal=null;m.done();this.petPose='sit';this.go('pet',2.8);o.fx('prrr',this.x+this.dir*14*U,this.y-88*U);o.event('fed')}break;
  case'sleep':
   if(this.t>1.6&&this.cd('z',1.9))o.fx('z',this.x+this.dir*26*U,this.y-44*U);
   if(on){this.alert+=dt*(ax<260*U?1.6:.8);if(this.alert>.45)this.wake()}else this.alert=Math.max(0,this.alert-dt);break;
  case'peek':face();if(this.t>this.dur)this.go('stretch',.75);break;
  case'stretch':if(this.t>this.dur){this.alert=0;this.go('sit',rand(.25,.5))}break;
  case'sit':case'loaf':case'groom':case'walk':{
   if(on){if(this.state==='walk')this.go('sit',.1);face();
    if(this.t>(this.caught>3?2.6:.28)){if(this.caught>3)this.caught=0;
     const under=o.under(toy);
     if(S&&under&&under.key!==S.key&&this.cd('hop',.5)){this.hop(under,toy.x);break}
     if(ax>120*U)this.go('chase');
     else if(hi>95*U){if(this.cd('leap',1.5))this.go('wiggle',.45);else this.state='sit'}
     else if(ax>44*U)this.go(toy.speed<200?'stalk':'chase');
     else if(this.cd('bat',.9))this.go('bat',.75)}break}
   if(this.state==='walk'){const d=this.walkX-this.x;wantV=Math.sign(d)*62*U;this.dir=Math.sign(d)||this.dir;if(Math.abs(d)<8*U||this.t>7)this.go('sit',rand(1.5,4));break}
   if(this.t>this.dur&&!KOS.still){const r=Math.random();
    if(this.state==='loaf'){r<.6?this.go('sleep'):this.go('sit',rand(2,4))}
    else if(r<.34&&S&&!perch){this.walkX=clamp(this.x+rand(-200,200)*U,S.x1+34*U,S.x2-34*U);this.go('walk')}
    else if(r<.62)this.go('groom',rand(1.6,3));else this.go('loaf',rand(4,8))}break}
  case'chase':{
   if(!on){this.go('sit',rand(1,2));break}face();const under=o.under(toy);
   if(S&&under&&under.key!==S.key&&this.t>.12&&this.cd('hop',.45)){this.hop(under,toy.x);break}
   wantV=Math.sign(dx)*clamp(ax*4.5,90*U,330*U);acc=2900;
   if(ax<105*U&&toy.speed<260&&hi<95*U){this.go('stalk');break}
   if(ax<40*U){if(hi>95*U)this.go('sit',.5);else this.go('bat',.7)}break}
  case'stalk':
   if(!on){this.go('sit',1.5);break}face();wantV=ax>76*U?Math.sign(dx)*38*U:0;
   if(ax>190*U||toy.speed>900)this.go('chase');else if(this.t>.35&&ax<=96*U)this.go('wiggle',rand(.4,.75));else if(this.t>1.5)this.go('wiggle',.4);break;
  case'wiggle':face();
   if(this.t>this.dur){const high=hi>60*U;o.event('pounce');
    if(high)this.launch(toy.x,this.y,Math.min(hi-28*U,innerHeight*.55));else this.launch(this.x+clamp(dx,-260*U,260*U),this.y,26*U+ax*.16)}break;
  case'prep':if(this.t>this.dur){const s=o.surfaces().find(s=>s.key===this.goal.key);if(s)this.launch(clamp(this.goalX,s.x1+16*U,s.x2-16*U),s.y,s.y<this.y?30*U:22*U,s.key);else this.go('sit',1)}break;
  case'land':if(this.t>this.dur){if(this.stun){this.stun=0;this.go('dizzy',1.5);break}
    if(on&&ax<50*U&&hi<90*U){this.caught++;o.event('catch');this.go('bat',.9)}else if(on&&this.caught<4)this.go('chase');else this.go('sit',rand(1.5,3))}break;
  case'bat':face();if(this.cd('swat',.24))o.swat(this.x+this.dir*32*U,this.y-12*U,this.dir);if(this.t>this.dur)this.go('sit',rand(.6,1.5));break;
  case'dizzy':if(this.t>this.dur)this.go('groom',1.4);break;
  case'pet':if(this.t>this.dur)this.go(this.petPose,rand(2,4));break;
  case'angry':if(this.t>this.dur)this.go('sit',2);break;
  }
  if(this.surf)this.vx+=clamp(wantV-this.vx,-acc*dt,acc*dt);
 }

 /* ── physics ── */
 move(dt){
  const ss=this.o.surfaces(),U=this.U;
  if(this.surf){const s=ss.find(s=>s.key===this.surf.key);if(!s){this.surf=null;this.vy=0;this.goalKey=null;this.go('air',9)}else{this.x+=s.x1-this.surf.x1;this.y=s.y;this.surf=s}}
  const px=this.x,py=this.y;this.x+=this.vx*dt;
  if(!this.surf){this.vy+=2500*dt;this.y+=this.vy*dt;
   if(this.vy>0){const need=this.goalKey&&ss.some(s=>s.key===this.goalKey);
    const hit=ss.filter(s=>(s.key==='floor'||!need||s.key===this.goalKey)&&py<=s.y+1&&this.y>=s.y&&this.x>s.x1-10*U&&this.x<s.x2+10*U).sort((a,b)=>a.y-b.y)[0];
    if(hit){this.surf=hit;this.y=hit.y;this.sqv=clamp(this.vy/180,2,7);this.vx*=.25;this.vy=0;this.goalKey=null;this.spinT=0;this.go('land',.2);this.o.event('land')}}
   if(this.y>innerHeight+400){const f=ss.find(s=>s.key==='floor');this.y=f.y;this.surf=f;this.vy=0}
  }else{const m=Math.min(22*U,(this.surf.x2-this.surf.x1)/2),a=this.surf.x1+m,b=this.surf.x2-m;if(this.x<a||this.x>b){this.x=clamp(this.x,a,b);this.vx=0}}
  const lo=24*U,hiX=innerWidth-24*U;if(this.x<lo||this.x>hiX){this.x=clamp(this.x,lo,hiX);if(!this.surf&&Math.abs(this.vx)>200)this.bonk(null);this.vx*=-.3}
  /* window edges are solid when you hit them fast enough */
  if(Math.abs(this.vx)>250)for(const s of ss){if(!s.el||s.key===this.goalKey||this.surf&&s.key===this.surf.key)continue;const r=26*U,t=this.y-60*U,b=this.y-14*U;if(b<s.y+6||t>s.y2)continue;
   const was=px+r>s.x1&&px-r<s.x2,now=this.x+r>s.x1&&this.x-r<s.x2;if(!was&&now&&this.cd('bonk',3.5)){this.x=px;this.bonk(s);break}}
  if(Math.hypot(this.vx,this.vy)>180)this.o.knock(this.x,this.y-34*U,30*U,this.vx,this.vy);
 }
 bonk(s){this.vx*=-.35;this.stun=1;this.sqv=-5;this.o.fx('bonk',this.x+this.dir*20*this.U,this.y-70*this.U);this.o.event('bonk');
  if(s&&s.el&&s.el.animate&&!KOS.still)s.el.animate([{translate:'0'},{translate:`${this.dir*10}px 3px`,rotate:this.dir*.6+'deg'},{translate:`${-this.dir*5}px 0`},{translate:'0'}],{duration:280,easing:'ease-out'});
  if(this.surf){this.go('dizzy',1.4);this.stun=0}}

 /* ── animation ── */
 animate(dt){
  this.time+=dt;const st=this.state,U=this.U,sp=Math.abs(this.vx)/U,toy=this.toyNow||{x:0,y:0};
  const map={sleep:'sleep',peek:'sleep',stretch:'stretch',sit:'sit',groom:'sit',dizzy:'sit',bat:'sit',eat:'eat',tobowl:sp>120?'run':'stand',loaf:'loaf',walk:'stand',chase:sp>120?'run':sp>14?'stand':'stalk',stalk:'stalk',wiggle:'stalk',prep:'land',land:'land',air:'air',pet:this.petPose||'sit',angry:'angry'};
  /* not enough sky above this window: lie down instead of sitting up */
  if(this.o.low&&this.o.low()&&!this.meal||this.surf&&this.surf.el&&this.y<84*U)for(const k in map)if(map[k]==='sit')map[k]='loaf';
  const T={...POSE[map[st]]},t=this.time;
  const s1=Math.sin(t*2.1),breathe=st==='sleep'?.9:.5;T.hr+=s1*breathe;T.cr+=Math.sin(t*2.1+.5)*breathe*.7;
  if(st==='peek'){T.eye=.5;T.ny-=3;T.hz=.12}
  if(st==='wiggle'){T.hx+=Math.sin(t*26)*3.2;T.hy+=Math.sin(t*13)*1.5;T.t2+=Math.sin(t*20)*40}
  if(st==='pet'){T.eye=0;T.hz=Math.sin(t*3)*.12+.08;T.ny+=Math.sin(t*3)*1.5;T.t2+=Math.sin(t*4)*30}
  if(st==='dizzy'){T.hz=Math.sin(t*9)*.28;T.ear=.8;T.pup=.1;T.eye=.7}
  if(st==='groom'){T.ny+=9+Math.sin(t*11)*1.6;T.nx+=5;T.hz=.25;T.eye=0}
  if(st==='bat'){T.cx+=4;T.cy+=5;T.nx+=9;T.ny+=12;T.pup=1}
  if(st==='eat'){T.ny+=Math.sin(t*15)*2.2;T.hz+=Math.sin(t*7)*.05}
  if(st==='angry'){T.hy+=Math.sin(t*60)*.6}
  if(st==='air'){T.pitch=clamp(this.vy/1500,-.65,.6)*(Math.abs(this.vx)>60?1:.25);if(this.vy>200){T.ny+=6;T.cy+=4}}
  if((st==='sit'||st==='loaf')&&toy.active){T.hz+=clamp((toy.x-this.x)/900,-.2,.2)*this.dir;T.pup=.85;if(this.caught>2)T.hz+=.3}
  if(st==='sit')T.t2+=Math.sin(t*1.7)*(toy.active?26:10);
  if(st==='stalk'||st==='chase')T.t2+=Math.sin(t*6)*22;
  if(st==='walk')T.t2+=Math.sin(t*2.6)*18;
  /* gait: cadence comes from ground speed, so planted paws do not slide */
  this.run+=(clamp((sp-85)/110,0,1)-this.run)*Math.min(1,dt*8);
  this.mv+=((this.surf&&sp>6?1:0)-this.mv)*Math.min(1,dt*12);
  this.stride=lerp(17,46,this.run)*clamp(sp/46,.6,1.15);const duty=lerp(.62,.42,this.run);this.duty=duty;this.cycle+=sp*dt*duty/this.stride;
  if(this.mv>.05){const c=this.cycle*Math.PI*2;T.hy+=Math.sin(c*(this.run>.5?1:2))*lerp(1,4,this.run)*this.mv;T.cy+=Math.sin(c*(this.run>.5?1:2)+2)*lerp(1,4.5,this.run)*this.mv;T.ny+=Math.sin(c*(this.run>.5?1:2)+2.6)*lerp(1,3,this.run)*this.mv;T.arch+=Math.sin(c+1)*5*this.run}
  this.blink-=dt;if(this.blink<0)this.blink=rand(2,6);if(this.blink<.11&&T.eye>.3)T.eye=0;
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n,p=this.p,v=this.v,tl=this.tail,tv=this.tv;
  const soft=st==='sleep'||st==='loaf'||st==='stretch';
  for(let j=0;j<n;j++){for(const k of KEYS){const K=k==='eye'?900:k==='pitch'||k==='pup'||k==='ear'?260:soft?90:230,C=k==='eye'?60:soft?15:22;v[k]+=((T[k]-p[k])*K-v[k]*C)*h;p[k]+=v[k]*h}
   this.sqv+=(-this.sq*320-this.sqv*20)*h;this.sq+=this.sqv*h;
   for(let i=0;i<10;i++){const u=i/9;let a=(u<.5?lerp(p.t0,p.t1,u*2):lerp(p.t1,p.t2,u*2-1))*D;a+=Math.sin(t*(st==='sleep'?.9:2.2)-u*2.4)*.1*u-clamp(this.vy/U*.0009,-.5,.6)*u;const k=lerp(170,55,u),c=lerp(17,8.5,u);tv[i]+=((a-tl[i])*k-tv[i]*c)*h;tl[i]+=tv[i]*h}}
  this.flip+=(this.dir-this.flip)*Math.min(1,dt*15);
  this.air+=((this.surf?0:1)-this.air)*Math.min(1,dt*16);
  this.paw+=((st==='bat'||st==='groom'?1:0)-this.paw)*Math.min(1,dt*14);
  const look=toy.active||st==='bat',hx=this.x+p.nx*U*this.dir,hy=this.y+p.ny*U,ddx=toy.x-hx,ddy=toy.y-hy,l=Math.hypot(ddx,ddy)||1;
  const wx=look?ddx/l*this.dir:.35+Math.sin(t*.5)*.3,wy=look?ddy/l:.1;this.lx+=(wx-this.lx)*Math.min(1,dt*9);this.ly+=(wy-this.ly)*Math.min(1,dt*9);
  /* reading comes first: on the ground she passes behind open windows, only their top edge is hers */
  const tw=KOS.topWin(),above=!tw||(this.surf?!!this.surf.el:this.y<tw.getBoundingClientRect().top+24);const z=above?1050:15;if(z!==this.zi){this.zi=z;this.o.layer.style.zIndex=z}
  this.render();
  this.cv.style.transform=`translate3d(${Math.round(this.x-this.OX*this.px)}px,${Math.round(this.y-this.OY*this.px)}px,0)`;
 }
 foot(front,near){const p=this.p,off=lerp(front?(near?.25:.75):(near?0:.5),front?(near?.5:.6):(near?0:.1),this.run),ph=(this.cycle+off)%1,d=this.duty||.6;let fx,fy=0;
  if(ph<d)fx=this.stride*(.5-ph/d);else{const u=(ph-d)/(1-d),e=u*u*(3-2*u);fx=this.stride*(e-.5);fy=-Math.sin(Math.PI*u)*lerp(7,12,this.run)}
  let x=(front?p.ff:p.hf)+(near?1:5)*(front?1:.8)+fx*this.mv,y=fy*this.mv;
  const fall=clamp(this.vy/900,-1,1),ax=front?p.cx+lerp(22,12,(fall+1)/2)+(near?0:5):p.hx+lerp(-24,-4,(fall+1)/2)+(near?0:5),ay=front?p.cy+lerp(6,27,(fall+1)/2):p.hy+lerp(22,27,(fall+1)/2);
  x=lerp(x,ax,this.air);y=lerp(y,ay,this.air);
  if(front&&near&&this.paw>.01){const t=this.time;let qx,qy;if(this.state==='groom'){qx=p.nx+6;qy=p.ny+11+Math.sin(t*11)*2}else{qx=p.cx+25+Math.sin(t*17)*7;qy=p.cy+20+Math.cos(t*17)*11}x=lerp(x,qx,this.paw);y=lerp(y,qy,this.paw)}
  return{x,y}}
 render(){
  const c=this.c,K=this.K,p=this.p,q=this.coat,W=this.W,H=this.H;const f=Math.abs(this.flip)<.14?.14*this.dir:this.flip;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.setTransform(K*f*(1+this.sq*.5),0,0,K*(1-this.sq),this.OX,this.OY);
  c.translate(0,-34);c.rotate(p.pitch-(this.spinT&&this.state==='air'?Math.PI*2*Math.min(1,this.t/this.spinT):0));c.translate(0,34);c.lineCap='round';c.lineJoin='round';
  const line=(pts,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach((a,i)=>i?c.lineTo(a[0],a[1]):c.moveTo(a[0],a[1]));c.stroke()};
  const ell=(x,y,a,b,r,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.1,a),Math.max(.1,b),r||0,0,7);c.fill()};
  const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
  const ik=(a,b,l1,l2,dir)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(Math.hypot(dx,dy),Math.abs(l1-l2)+.1),ux=dx/d,uy=dy/d;if(d>=l1+l2)return mix(a,b,l1/(l1+l2));const k=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-k*k));return[a[0]+ux*k-uy*h*dir,a[1]+uy*k+ux*h*dir]};
  const hide=p.tuck>.6;
  /* tail */
  const tail=()=>{let x=p.hx+p.tx,y=p.hy+p.ty;const pts=[[x+4,y+1],[x,y]];for(let i=0;i<10;i++){x+=Math.cos(this.tail[i])*6;y+=Math.sin(this.tail[i])*6;const g=this.surf?-3.6:99;y=Math.min(y,g);pts.push([x,y])}
   const fl=p.fluff*6;line(pts,9.6+fl,q.line);line(pts,7.2+fl,q.base);c.lineCap='butt';for(let i=2;i<pts.length-1;i+=2)line([mix(pts[i],pts[i+1],.1),mix(pts[i],pts[i+1],.75)],7.4+fl,q.stripe);c.lineCap='round';line(pts.slice(-2),6.6+fl,q.stripe)};
  const leg=(front,near)=>{const F=this.foot(front,near),o=near?0:3;const up=near?q.base:q.far,low=near?q.white:q.farLow;
   if(front){const A=[p.cx+3+o,p.cy+5],E=[F.x,F.y-3],J=ik(A,E,17.5,18,1);line([mix(A,J,.55),J,E],9.4,q.line);line([A,J,E],7.2,low);line([A,J,mix(J,E,.12)],8,near?q.warm:up);
    if(near){const m=mix(A,J,.75);line([[m[0]-3.4,m[1]],[m[0]+3,m[1]+1.2]],1.7,q.stripe);line([[J[0]-3,J[1]+2.5],[J[0]+3,J[1]+3.4]],1.7,q.stripe)}
    ell(F.x+1.8,F.y-2.6,5.9,3.8,0,q.line);ell(F.x+1.8,F.y-2.8,4.8,2.8,0,low)}
   else{const A=[p.hx+1+o,p.hy+3],hk=[F.x+lerp(-5,-11,p.hock),F.y+lerp(-10,-3,p.hock)],J=ik(A,hk,16,16,-1);
    line([J,hk,[F.x,F.y-3]],8.6,q.line);line([J,hk,[F.x,F.y-3]],6.4,low);line([J,mix(J,hk,.7)],7,up);
    ell(F.x+1.8,F.y-2.6,5.9,3.8,0,q.line);ell(F.x+1.8,F.y-2.8,4.8,2.8,0,low);
    const m=mix(A,J,.45),r=Math.atan2(J[1]-A[1],J[0]-A[0]),a=12+3.5*p.hock,b=9+5*p.hock;
    if(near){c.strokeStyle=p.hock>.5?q.lilac:q.stripe;c.lineWidth=1.6;c.beginPath();c.ellipse(m[0],m[1],a+.8,b+.8,r,-1.3,1.3);c.stroke()}
    ell(m[0],m[1],a,b,r,up);
    if(near){c.save();c.beginPath();c.ellipse(m[0],m[1],a,b,r,0,7);c.clip();for(let i=-1;i<3;i++){const x=m[0]-9+i*6.5;line([[x-4,m[1]-b],[x+2,m[1]-1],[x,m[1]+5]],2.4,q.stripe)}c.restore()}}};
  const front=p.ty>3&&this.surf;
  if(!front)tail();
  if(!hide){leg(false,false);leg(true,false)}
  /* body: a tube along a bent spine */
  const A=[p.hx,p.hy],C=[p.cx,p.cy],M=[(A[0]+C[0])/2,(A[1]+C[1])/2-p.arch*1.6];
  const at=t=>{const u=1-t,x=u*u*A[0]+2*u*t*M[0]+t*t*C[0],y=u*u*A[1]+2*u*t*M[1]+t*t*C[1],tx=2*u*(M[0]-A[0])+2*t*(C[0]-M[0]),ty=2*u*(M[1]-A[1])+2*t*(C[1]-M[1]),l=Math.hypot(tx,ty)||1;return{x,y,tx:tx/l,ty:ty/l,nx:ty/l,ny:-tx/l,r:lerp(p.hr,p.cr,t)}};
  const pts=[];for(let i=0;i<=12;i++){const a=at(i/12);pts.push([a.x+a.nx*a.r,a.y+a.ny*a.r])}
  const e=at(1),ea=Math.atan2(e.ty,e.tx);for(let i=1;i<8;i++){const a=ea-Math.PI/2+i/8*Math.PI;pts.push([e.x+Math.cos(a)*e.r,e.y+Math.sin(a)*e.r])}
  for(let i=12;i>=0;i--){const a=at(i/12);pts.push([a.x-a.nx*a.r*1.02,a.y-a.ny*a.r*1.02])}
  const s=at(0),sa=Math.atan2(s.ty,s.tx);for(let i=1;i<8;i++){const a=sa+Math.PI/2+i/8*Math.PI;pts.push([s.x+Math.cos(a)*s.r,s.y+Math.sin(a)*s.r])}
  const body=new Path2D();pts.forEach((a,i)=>i?body.lineTo(a[0],a[1]):body.moveTo(a[0],a[1]));body.closePath();
  const N=[p.nx,p.ny],nd=[N[0]-C[0],N[1]-C[1]],nl=Math.hypot(...nd)||1,fx=-nd[1]/nl,fy=nd[0]/nl; /* front side of the neck */
  c.strokeStyle=q.line;c.lineWidth=2.4;c.stroke(body);line([C,N],19,q.line);
  c.fillStyle=q.base;c.fill(body);
  c.save();c.clip(body);
  for(const t of[.5,.68,.86]){const a=at(t);line([[a.x+a.nx*a.r,a.y+a.ny*a.r],[a.x-a.tx*2,a.y]],7,q.warm)}
  line([.1,.35,.6,.8].map(t=>{const a=at(t);return[a.x-a.nx*a.r,a.y-a.ny*a.r]}),5,q.shade);
  [.02,.14,.26,.38,.5,.62,.74,.87].forEach((t,i)=>{const a=at(t),g=i%2?.05:.45;line([[a.x+a.nx*a.r,a.y+a.ny*a.r],[a.x+a.nx*a.r*.35-a.tx*1.5,a.y+a.ny*a.r*.35],[a.x-a.nx*a.r*g-a.tx*5,a.y-a.ny*a.r*g]],2.7,q.stripe)});
  c.restore();
  line([C,N],16.6,q.base);line([mix(C,N,.15),mix(C,N,.5)],12,q.warm);
  const bib=[[C[0]+fx*4+1,C[1]+fy*4+5],[C[0]+fx*6.5+nd[0]*.3,C[1]+fy*6.5+nd[1]*.3],[N[0]+fx*4-nd[0]*.15,N[1]+fy*4-nd[1]*.15]];
  if(!hide||p.nx<27){line(bib,9.5,q.white);line(bib.slice(0,2).map(a=>[a[0]-5,a[1]+4]),2.2,q.shade)}
  if(!hide){leg(false,true);leg(true,true)}
  else{ell(p.hx+10,-5,9,5,0,q.line);ell(p.hx+10,-5.2,7.8,4,0,q.white);ell(p.nx-9,-4.2,8,4.4,0,q.line);ell(p.nx-9,-4.4,6.8,3.4,0,q.white)}
  if(front)tail();
  /* collar and bell */
  const k=mix(C,N,.46),ka=[k[0]-fx*8,k[1]-fy*8],kb=[k[0]+fx*8.6,k[1]+fy*8.6+1];line([ka,kb],4.8,q.line);line([ka,kb],3,q.collar);
  if(!hide){const sw=Math.sin(this.time*9)*clamp(Math.abs(this.vx)/300,0,1)*2;ell(kb[0]+sw,kb[1]+2.4,3.6,3.6,0,q.line);ell(kb[0]+sw,kb[1]+2.2,2.5,2.5,0,q.bell)}
  /* head */
  c.save();c.translate(p.nx,p.ny);c.rotate(p.hz-p.pitch*.6);
  const L=this.lx*2.9,Y=this.ly*1.9,er=clamp(p.ear,0,1);
  for(const s of[-1,1]){const tip=[s*lerp(13,25,er)+L*.3,lerp(-27,-13,er)],a=[s*15.5,-4],b=[s*3.5,-11.5];
   c.beginPath();c.moveTo(...a);c.lineTo(...tip);c.lineTo(...b);c.closePath();c.strokeStyle=q.line;c.lineWidth=2.6;c.stroke();c.fillStyle=q.base;c.fill();
   c.beginPath();c.moveTo(s*13,-7);c.lineTo(tip[0]*.97,tip[1]+5);c.lineTo(s*7,-11);c.closePath();c.fillStyle=q.inner;c.fill();line([[s*13,-8],[tip[0]*.98,tip[1]+6]],1.6,q.shade)}
  ell(0,0,17.6,14.6,0,q.line);ell(0,0,16.4,13.4,0,q.base);
  c.save();c.beginPath();c.ellipse(0,0,16.4,13.4,0,0,7);c.clip();
  for(const s of[-1,1]){ell(s*9+L*.5,4,6,5,0,q.warm);line([[s*3.6+L*.6,-14],[s*4.6+L*.7,-7.6]],2.2,q.stripe);line([[s*8+L*.6,-13],[s*9+L*.7,-7]],2,q.stripe);line([[s*17,0],[s*11.8+L*.5,2]],1.8,q.stripe);line([[s*17,4.5],[s*11.5+L*.5,5.5]],1.8,q.stripe)}
  c.fillStyle=q.white;c.beginPath();c.moveTo(L-.6,-13);c.lineTo(L+.6,-13);c.lineTo(L*1.1+3.2,-1);c.quadraticCurveTo(L+10,4,L+8.5,9);c.quadraticCurveTo(L,17,L-8.5,9);c.quadraticCurveTo(L-10,4,L*1.1-3.2,-1);c.closePath();c.fill();
  ell(0,15.6,13,4.6,0,q.shade);c.restore();
  const eye=this.state==='angry'?EYE.angry:['chase','stalk','wiggle','air','bat'].includes(this.state)?EYE.hunt:EYE.calm,op=clamp(p.eye,0,1.1);
  for(const s of[-1,1]){const x=s*7.4+L,y=-1.2+Y*.8;
   if(op<.22){c.strokeStyle=q.line;c.lineWidth=1.9;c.beginPath();c.moveTo(x-4.2,y);c.quadraticCurveTo(x,y+4,x+4.2,y);c.stroke()}
   else{ell(x,y,5.3,4.9*op+.6,0,q.line);ell(x,y,4.2,4.1*op,0,eye);const pr=lerp(1,3,clamp(p.pup,0,1));ell(x+this.lx*1.1,y+this.ly*.8,pr,Math.min(3.5,3.9*op),0,'#05090a');c.fillStyle='#fff';c.fillRect(x-2.2+this.lx,y-2.8*op,1.6,1.6);
    if(this.state==='angry')line([[x-s*5,y-2.2],[x+s*5,y-5.4]],2.2,q.line)}}
  c.fillStyle=q.nose;c.beginPath();c.moveTo(L*1.25-2.4,4+Y);c.lineTo(L*1.25+2.4,4+Y);c.lineTo(L*1.25,6.8+Y);c.closePath();c.fill();
  const mx=L*1.25,my=7+Y;if(this.state==='angry'||this.state==='dizzy'){ell(mx,my+3,3.4,2.4,0,q.line);ell(mx,my+3.6,2,1.2,0,q.nose)}else{c.strokeStyle=q.line;c.lineWidth=1.2;c.beginPath();c.moveTo(mx-4,my+1.6);c.quadraticCurveTo(mx-1.6,my+3.4,mx,my);c.quadraticCurveTo(mx+1.6,my+3.4,mx+4,my+1.6);c.stroke()}
  const tm=c.getTransform(),wh=[];for(const s of[-1,1])for(const[a,b]of[[4,3],[7,7]]){const u=tm.transformPoint({x:s*12+L,y:a}),v=tm.transformPoint({x:s*(23+L*s*.4),y:b+Math.sin(this.time*5+s)*.4});wh.push([u.x,u.y,v.x,v.y])}
  c.restore();
  /* snap to palette, then ink the outline */
  const im=c.getImageData(0,0,W,H),a=new Uint32Array(im.data.buffer),Mk=this.M,lut=this.lut,pal=this.pal;
  const pack=h=>{const r=hexN(h);return(255<<24|r[2]<<16|r[1]<<8|r[0])>>>0},ink=pack(q.line),rim=pack(this.state==='angry'?RIM.angry:RIM.calm);
  for(let i=0;i<a.length;i++){const v=a[i];if((v>>>24)>120){const r=v&255,g=v>>8&255,b=v>>16&255,k=(r>>3)<<10|(g>>3)<<5|b>>3;let n=lut[k];if(n<0){let m=1e9;for(let j=0;j<pal.length;j++){const e=pal[j],d=(e[0]-r)**2+(e[1]-g)**2+(e[2]-b)**2;if(d<m){m=d;n=j}}lut[k]=n}a[i]=this.near[n];Mk[i]=1}else{a[i]=0;Mk[i]=0}}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!Mk[i]&&(Mk[i-1]===1||Mk[i+1]===1||Mk[i-W]===1||Mk[i+W]===1)){Mk[i]=2;a[i]=ink}}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!Mk[i]&&(Mk[i-1]===2||Mk[i+1]===2||Mk[i-W]===2||Mk[i+W]===2||Mk[i-W-1]===2||Mk[i-W+1]===2||Mk[i+W-1]===2||Mk[i+W+1]===2)){Mk[i]=3;a[i]=rim}}
  for(const[x0,y0,x1,y1]of wh){const n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)));for(let j=0;j<=n;j++){const x=Math.round(lerp(x0,x1,j/(n||1))),y=Math.round(lerp(y0,y1,j/(n||1)));if(x>0&&y>0&&x<W&&y<H){const i=y*W+x;if(Mk[i]!==1)a[i]=rim}}}
  c.setTransform(1,0,0,1,0,0);c.putImageData(im,0,0);
 }
 update(dt){const n=dt>.02?2:1;for(let i=0;i<n;i++){this.think(dt/n);this.move(dt/n)}this.animate(dt)}
};

/* ───────── stage: pointer, toys, falling icons, main loop ───────── */
KOS.stage=o=>{
 const fxc=document.createElement('canvas');fxc.id='fx';fxc.setAttribute('aria-hidden','true');const layer=document.createElement('div');layer.id='alba-layer';document.body.append(fxc,layer);
 const g=fxc.getContext('2d');let VW=innerWidth,VH=innerHeight;
 const still=KOS.still,P={x:-999,y:-999,t:-1e9,speed:0,seen:false,quiet:true};let mode=o.mode||'laser',lure=null,now=performance.now();
 const floorY=()=>o.floor?o.floor():VH-(KOS.small()?68:56);
 const surfaces=()=>{const s=[{key:'floor',x1:0,x2:VW,y:floorY()}];
  if(!KOS.small()||!KOS.topWin())(o.surfaces?o.surfaces():[]).forEach(r=>{if(r.y>110&&r.y<floorY()-30)s.push(r)});
  const ws=KOS.small()?[KOS.topWin()].filter(Boolean):KOS.wins();
  ws.forEach(w=>{w._key=w._key||'w'+Math.random();const r=w.getBoundingClientRect();if(r.top>60)s.push({key:w._key,x1:Math.max(0,r.left),x2:Math.min(VW,r.right),y:r.top+1,y2:r.bottom,el:w})});return s};
 const under=t=>surfaces().filter(s=>t.x>=s.x1&&t.x<=s.x2&&s.y>=t.y-8).sort((a,b)=>a.y-b.y)[0];
 const perch=()=>{const w=KOS.topWin();return w?surfaces().find(s=>s.el===w):null};

 /* yarn */
 const R=20,ball={x:VW*.6,y:0,vx:60,vy:0,a:0,t:-1e9,held:false},rope=Array.from({length:30},(_,i)=>({x:ball.x-i*4,y:0,px:ball.x-i*4,py:0}));
 const toy=()=>{if(lure)return{x:lure.x,y:lure.y,speed:lure.speed||120,active:true};
  if(mode==='laser')return{x:P.x,y:P.y,speed:P.speed,active:P.seen&&!P.quiet&&now-P.t<4200};
  if(mode==='yarn')return{x:ball.x,y:ball.y,speed:Math.hypot(ball.vx,ball.vy),active:!KOS.topWin()&&now-ball.t<5200};
  return{x:P.x,y:P.y,speed:0,active:false}};

 /* icons with weight */
 const props=(o.props||[]).map(el=>({el,x:0,y:0,a:0,vx:0,vy:0,va:0,free:0,cool:0,h:null}));
 const layout=()=>props.forEach(q=>{if(q.free>0)return;const t=q.el.style.transform;q.el.style.transform='none';const r=q.el.getBoundingClientRect();q.el.style.transform=t;q.h=r.width?r:null});
 const kick=(q,vx,vy)=>{if(still)return;q.free=1.7;q.cool=2.4;q.vx=clamp(vx,-700,700)*rand(.5,.9);q.vy=-Math.abs(vy)*.3-rand(220,420);q.va=rand(-9,9)+vx*.01;event('topple')};
 const knock=(x,y,r,vx,vy)=>props.forEach(q=>{if(!q.h||q.cool>0)return;const cx=q.h.left+q.h.width/2+q.x,cy=q.h.top+q.h.height/2+q.y;if(Math.abs(cx-x)<r+q.h.width*.35&&Math.abs(cy-y)<r+q.h.height*.35)kick(q,vx,vy)});

 const fx=(txt,x,y)=>{const e=document.createElement('span');e.className='puff';e.textContent=txt;layer.append(e);x=clamp(x,16,VW-70);
  const a=e.animate([{transform:`translate(${x}px,${y}px)`,opacity:0},{transform:`translate(${x}px,${y-14}px)`,opacity:1,offset:.2},{transform:`translate(${x+(txt==='z'?22:0)}px,${y-54}px)`,opacity:0}],{duration:txt==='z'?1900:1100,easing:'ease-out'});a.onfinish=()=>e.remove()};
 const event=n=>{o.onEvent&&o.onEvent(n)};
 const swat=(x,y,dir)=>{if(mode==='yarn'&&!ball.held&&Math.hypot(ball.x-x,ball.y-y)<52*cat.U){ball.vx=dir*rand(260,620);ball.vy=-rand(160,460);ball.t=now}};
 const cat=new KOS.Alba({layer,low:o.low,unit:o.unit(),surfaces,under,toy,perch,knock,fx,event,swat,start:o.start||'sleep'});
 const f=surfaces()[0];cat.place(f,VW*(o.at??.62));cat.dir=o.dir||-1;cat.flip=cat.dir;

 /* pointer: the mouse is the toy, a finger is the mouse */
 const quiet=e=>!!(e.target.closest&&e.target.closest('.win,.topbar,.botnav,[data-quiet]'));
 const point=e=>{const t=performance.now(),d=Math.max(8,t-P.t),s=Math.hypot(e.clientX-P.x,e.clientY-P.y)/d*1000;P.speed=P.seen?P.speed*.6+Math.min(s,4000)*.4:0;P.x=e.clientX;P.y=e.clientY;P.t=t;P.seen=true;P.quiet=quiet(e);if(lure&&lure.demo&&!P.quiet)lure=null};
 addEventListener('pointermove',e=>{point(e);if(ball.held){ball.tx=e.clientX;ball.ty=e.clientY}},{passive:true});
 addEventListener('pointerdown',e=>{point(e);if(P.quiet)return;
  const b=cat.box(),hit=e.target.closest('button,a,input');
  if(!hit&&e.clientX>b.x1&&e.clientX<b.x2&&e.clientY>b.y1&&e.clientY<b.y2){cat.pet();return}
  if(mode==='yarn'&&Math.hypot(e.clientX-ball.x,e.clientY-ball.y)<48){ball.held=true;ball.tx=e.clientX;ball.ty=e.clientY;e.preventDefault();return}
  if(mode==='yarn'&&!hit){const dx=e.clientX-ball.x;ball.vx+=clamp(dx*2,-700,700);ball.vy-=360;ball.t=now}});
 const drop=()=>{ball.held=false};addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
 document.documentElement.addEventListener('mouseleave',()=>{P.quiet=true});

 const ballStep=dt=>{const ss=surfaces();
  if(ball.held){const nx=ball.tx,ny=Math.min(ball.ty,floorY()-R);ball.vx=lerp(ball.vx,clamp((nx-ball.x)/dt,-1600,1600),.35);ball.vy=lerp(ball.vy,clamp((ny-ball.y)/dt,-1600,1600),.35);ball.x=nx;ball.y=ny;ball.t=now}
  else{const py=ball.y;ball.vy+=1900*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
   for(const s of ss)if(ball.vy>0&&py+R<=s.y+2&&ball.y+R>=s.y&&ball.x>s.x1&&ball.x<s.x2||s.key==='floor'&&ball.y+R>s.y){ball.y=s.y-R;ball.vy=ball.vy>90?-ball.vy*.5:0;ball.vx*=1-dt*1.1}
   if(ball.x<R||ball.x>VW-R){ball.x=clamp(ball.x,R,VW-R);ball.vx*=-.6}
   if(Math.hypot(ball.vx,ball.vy)>40)ball.t=now;
   props.forEach(q=>{if(!q.h||q.cool>0)return;const cx=q.h.left+q.h.width/2,cy=q.h.top+q.h.height/2;if(Math.hypot(ball.x-cx,ball.y-cy)<R+30&&Math.hypot(ball.vx,ball.vy)>320){kick(q,ball.vx,ball.vy);ball.vx*=-.4}})}
  ball.a+=ball.vx*dt/R;
  const fl=floorY()-2;rope.forEach((r,i)=>{if(!i)return;const vx=(r.x-r.px)*.97,vy=(r.y-r.py)*.97;r.px=r.x;r.py=r.y;r.x+=vx;r.y+=vy+1500*dt*dt;});
  for(let k=0;k<8;k++){rope[0].x=ball.x;rope[0].y=ball.y+R*.6;for(let i=1;i<rope.length;i++){const a=rope[i-1],b=rope[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=(d-10)/d;if(i===1){b.x-=dx*m;b.y-=dy*m}else{a.x+=dx*m*.5;a.y+=dy*m*.5;b.x-=dx*m*.5;b.y-=dy*m*.5}}
   for(let i=1;i<rope.length;i++){const b=rope[i];if(b.y>fl){b.y=fl;b.px=lerp(b.px,b.x,.4)}
    /* the thread drapes over icons */
    for(const q of props){if(!q.h||q.free>0)continue;const cx=q.h.left+q.h.width/2,cy=q.h.top+26,dx=b.x-cx,dy=b.y-cy,d=Math.hypot(dx,dy);if(d<30&&d>0){b.x=cx+dx/d*30;b.y=cy+dy/d*30}}}}};
 const propStep=dt=>props.forEach(q=>{if(!q.h)return;q.cool-=dt;const active=q.free>0||Math.abs(q.x)+Math.abs(q.y)+Math.abs(q.a)+Math.abs(q.vx)+Math.abs(q.vy)>.2;if(!active){if(q.moved){q.el.style.transform='';q.x=q.y=q.a=q.vx=q.vy=q.va=0;q.moved=false}return}
  q.moved=true;
  if(q.free>0){q.free-=dt;q.vy+=2000*dt;const d=floorY()-q.h.bottom;if(q.y+q.vy*dt>d){q.y=d;q.vy*=-.38;q.vx*=.7;q.va*=.6}if(q.h.left+q.x<0&&q.vx<0||q.h.right+q.x>VW&&q.vx>0)q.vx*=-.6}
  else{const n=Math.round(q.a/(Math.PI*2))*Math.PI*2;q.a-=n;q.vx+=(-q.x*70-q.vx*11)*dt;q.vy+=(-q.y*70-q.vy*11)*dt;q.va+=(-q.a*80-q.va*10)*dt}
  q.x+=q.vx*dt;q.y+=q.vy*dt;q.a+=q.va*dt;q.el.style.transform=`translate(${q.x}px,${q.y}px) rotate(${q.a}rad)`});

 /* the bowl: on the floor by default, served on the window edge while someone is reading */
 const bw={x:0,key:'floor',serve:false,fill:0};const setFill=n=>{bw.fill=n;if(o.bowl)o.bowl.dataset.fill=n};
 const bowlStep=()=>{if(!o.bowl)return;const s=bw.serve&&perch()||surfaces()[0],on=s.key!=='floor',w=o.bowl.offsetWidth;bw.key=s.key;bw.x=on?lerp(s.x1,s.x2,KOS.small()?.3:.68):o.bowlX();
  const show=on||!!cat.meal||!o.bowlShow||o.bowlShow();o.bowl.style.visibility=show?'':'hidden';o.bowl.style.zIndex=on||!KOS.topWin()?1051:14;o.bowl.style.transform=`translate(${Math.round(bw.x-w/2)}px,${Math.round(s.y-o.bowl.offsetHeight+3)}px)`};
 const feed=()=>{if(cat.meal||cat.state==='eat')return false;bw.serve=!!KOS.topWin();lure=null;setFill(4);if(o.bowl&&o.bowl.animate&&!still)[0,1,2,3,4].forEach(i=>setTimeout(()=>fx('•',bw.x-16+i*7,surfaces()[0].y&&(bw.serve&&perch()||surfaces()[0]).y-50),i*70));
  cat.meal={x:()=>bw.x,key:()=>bw.key,progress:p=>setFill(Math.ceil((1-p)*4)),done:()=>{setFill(0);setTimeout(()=>bw.serve=false,2600)}};return true};
 KOS.on('open',()=>{P.quiet=true;if(lure&&lure.demo)lure=null});

 const trail=[];
 const paint=()=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,fxc.width,fxc.height);g.setTransform(.5,0,0,.5,0,0);
  if(mode==='yarn'){g.strokeStyle='#bda0ff';g.lineWidth=3;g.lineJoin='round';g.beginPath();rope.forEach((r,i)=>i?g.lineTo(r.x,r.y):g.moveTo(r.x,r.y));g.stroke();
   g.save();g.translate(ball.x,ball.y);g.rotate(ball.a);g.fillStyle='#05090a';g.beginPath();g.arc(0,0,R+2,0,7);g.fill();g.fillStyle='#bda0ff';g.beginPath();g.arc(0,0,R,0,7);g.fill();g.clip();g.strokeStyle='#6f4fc0';g.lineWidth=3;for(let i=-2;i<3;i++){g.beginPath();g.arc(i*9-30,0,30,-.8,.8);g.stroke()}g.strokeStyle='#e4d8ff';for(let i=-1;i<2;i++){g.beginPath();g.arc(0,i*10+26,26,-2.3,-.8);g.stroke()}g.restore()}
  const l=lure||(mode==='laser'&&P.seen&&!P.quiet?P:null);
  if(l&&!l.hide){trail.push([l.x,l.y]);if(trail.length>9)trail.shift();trail.forEach(([x,y],i)=>{const s=2+i*.7;g.globalAlpha=i/14;g.fillStyle='#ff7566';g.fillRect(x-s,y-s,s*2,s*2)});g.globalAlpha=.28;g.fillRect(l.x-12,l.y-12,24,24);g.globalAlpha=1;g.fillStyle='#ff5a4a';g.fillRect(l.x-6,l.y-6,12,12);g.fillStyle='#fff';g.fillRect(l.x-2,l.y-2,4,4)}else trail.length=0};
 const size=()=>{VW=innerWidth;VH=innerHeight;fxc.width=Math.ceil(VW/2);fxc.height=Math.ceil(VH/2);const u=o.unit();if(u!==cat.U)cat.resize(u);cat.x=clamp(cat.x,30,VW-30);ball.x=clamp(ball.x,R,VW-R);layout()};
 size();addEventListener('resize',size);document.fonts&&document.fonts.ready.then(layout);
 let last=now;const loop=t=>{const dt=clamp((t-last)/1000,.001,.034);last=t;now=performance.now();
  if(!document.hidden){if(now-P.t>90)P.speed*=.8;if(lure){lure.age+=dt;const a=lure.age/lure.dur;if(a>=1)lure=null;else if(lure.path){const[x,y]=lure.path(a);lure.speed=Math.hypot(x-lure.x,y-lure.y)/dt;lure.x=x;lure.y=y}}
   if(mode==='yarn')ballStep(dt);propStep(dt);cat.update(dt);bowlStep();paint()}
  requestAnimationFrame(loop)};requestAnimationFrame(loop);
 return{cat,layout,feed,fx,size,
  kick(el,vx,vy){const q=props.find(q=>q.el===el);if(q&&q.h&&q.free<=0)kick(q,vx,vy)},
  kickAll(f=1){props.forEach(q=>{if(q.h&&!still){q.free=1.9+Math.random()*.8;q.cool=3;q.vx=rand(-320,320)*f;q.vy=-rand(80,520)*f;q.va=rand(-9,9)}})},
  /* arrive in a new place: fall from above, or leap up from below */
  enter(down){lure=null;cat.surf=null;cat.goalKey=null;cat.vx=0;cat.x=clamp(cat.x,60,VW-60);if(still){const f=surfaces()[0];cat.place(f,cat.x);return}if(down){cat.y=-40;cat.vy=200}else{cat.y=VH+60;cat.vy=-Math.sqrt(2*2500*Math.min(VH*.55,420))}cat.go('air',9)},
  mode(m){mode=m;if(m==='yarn'){ball.x=clamp(P.seen?P.x:VW*.4,60,VW-60);ball.y=90;ball.vx=90;ball.vy=0;ball.t=performance.now();rope.forEach((r,i)=>{r.x=r.px=ball.x-i*3;r.y=r.py=90-i*2})}if(m==='nap'){lure=null;if(cat.surf)cat.go('loaf',1.2)}},
  lure(x,y,ms,extra){if(!still)lure={x,y,dur:ms/1000,age:0,...extra}},
  /* self-play: the laser turns itself on, so she also wakes up for people who do not move */
  demo(){if(still)return;const y=floorY()-14,x0=cat.x+cat.dir*Math.min(420,VW*.42),x1=cat.x+cat.dir*Math.min(150,VW*.22);lure={demo:true,x:x0,y:y-60,age:0,dur:5.5,path:a=>[lerp(x0,x1,Math.min(1,a*1.3))+Math.sin(a*21)*34,y-Math.abs(Math.sin(a*13))*26*(1-a)]}}};
};
})();
