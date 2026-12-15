/* Terminal art for KazeOS: a character-cell screen and the shows that run on it.
   Every show is real time, stops on any key, and draws one still frame under reduced motion. */
(function(){
const KOS=window.KOS,R=String.raw,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const C={};const ink=()=>{const s=getComputedStyle(document.documentElement);['cyan','ink','dim','line','amber','coral','lilac','mint','rose','sky','lime','night','raised'].forEach(k=>C[k]=s.getPropertyValue('--'+k).trim())};
/* the rainbow is made of house colours */
const BOW=['coral','amber','lime','mint','cyan','sky','lilac','rose'];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));let bowLut=null;
const bow=t=>{if(!bowLut){const p=BOW.map(k=>rgb(C[k]));bowLut=Array.from({length:96},(_,i)=>{const f=i/12,a=p[f|0],b=p[(f|0)+1&7],k=f%1;return`rgb(${a.map((v,j)=>Math.round(v+(b[j]-v)*k))})`})}return bowLut[((t*96|0)%96+96)%96]};

/* ── one thing at a time owns the terminal; any key gives it back ── */
let live=null;const STOP={stop:true};KOS.STOP=STOP;
KOS.session=(host,{cls='',label,foot='any key to stop',ghost=false})=>{
 const el=document.createElement('section');el.className='show '+cls;el.innerHTML=foot?`<button class="show-stop" tabindex="-1"><b>${label}</b><span>${foot}</span></button>`:'';host.append(el);
 let over=false,res;const done=new Promise(r=>res=r),t0=performance.now(),waits=new Set();
 const stop=by=>{if(over)return;over=true;live=null;removeEventListener('keydown',key,true);removeEventListener('pointerdown',tap,true);el.remove();waits.forEach(w=>{clearTimeout(w.id);w.no(STOP)});waits.clear();res({by,secs:(performance.now()-t0)/1000})};
 const key=e=>{if(['Shift','Control','Alt','Meta','AltGraph','CapsLock'].includes(e.key)||e.metaKey)return;if(e.target.closest&&e.target.closest('.panic'))return;e.preventDefault();e.stopPropagation();if(e.repeat||performance.now()-t0<250)return;stop('key')};
 const tap=()=>{if(performance.now()-t0>250)stop('tap')};
 addEventListener('keydown',key,true);addEventListener('pointerdown',tap,true);
 return live={el,stop,done,get over(){return over||!el.isConnected},wait:ms=>new Promise((ok,no)=>{if(over)return no(STOP);const w={no,id:setTimeout(()=>{waits.delete(w);ok()},KOS.still?0:ms)};waits.add(w)})}};
['open','close','panic'].forEach(n=>KOS.on(n,()=>live&&live.stop('away')));

/* ── the screen: a canvas that thinks in characters ── */
class Screen{
 constructor(el,fs,rainbow){this.el=el;this.fs=fs;this.rainbow=rainbow;this.t=0;this.cv=document.createElement('canvas');this.x=this.cv.getContext('2d');el.prepend(this.cv);this.fit()}
 fit(){const r=this.el.getBoundingClientRect(),f=this.el.querySelector('.show-stop'),d=Math.min(2,devicePixelRatio||1);this.w=r.width;this.h=r.height-(f?f.offsetHeight:0);this.cv.width=Math.round(this.w*d);this.cv.height=Math.round(this.h*d);this.cv.style.width=this.w+'px';this.cv.style.height=this.h+'px';this.d=d;this.cw=this.fs*.6;this.ch=this.fs*1.2;this.cols=Math.floor(this.w/this.cw);this.rows=Math.floor(this.h/this.ch);this.ox=(this.w-this.cols*this.cw)/2;this.oy=(this.h-this.rows*this.ch)/2}
 begin(){const x=this.x;x.setTransform(this.d,0,0,this.d,0,0);x.clearRect(0,0,this.w,this.h);x.font=`500 ${this.fs}px "IBM Plex Mono",monospace`;x.textBaseline='alphabetic';x.globalAlpha=1}
 /* fractional positions are allowed, so a train can glide between columns */
 txt(x,y,s,c){if(y<-1||y>this.rows+1)return;const px=this.ox+x*this.cw,py=this.oy+y*this.ch+this.fs*.94,g=this.x;
  if(this.rainbow){for(let i=0;i<s.length;i++)if(s[i]!==' '){g.fillStyle=bow((x+i)/60+y/22-this.t*.35);g.fillText(s[i],px+i*this.cw,py)}return}
  g.fillStyle=C[c]||c;g.fillText(s,px,py)}
 art(x,y,lines,c,paint){lines.forEach((l,j)=>{if(!paint){this.txt(x,y+j,l,c);return}let i=0;while(i<l.length){const k=paint(l[i],i,j)||c;let e=i+1;while(e<l.length&&(paint(l[e],e,j)||c)===k)e++;this.txt(x+i,y+j,l.slice(i,e),k);i=e}})}
 /* a patch of background, so a sprite can pass in front of things */
 mask(x,y,w,h,c='night'){this.x.fillStyle=C[c];this.x.fillRect(this.ox+x*this.cw,this.oy+y*this.ch,w*this.cw,h*this.ch)}
}
const L=s=>s.replace(/^\n/,'').replace(/\n$/,'').split('\n');

const FX=KOS.fx={};
/* ── donut: a lit torus, sampled point by point into a depth buffer ── */
FX.donut={still:1.2,bye:'It was load-bearing.',make(s,o){let a=1,b=.4;const ramp='.,-~:;=!*#$@';let cells;
 return{step(dt){a+=dt*(.9+(o.my-.5)*2.4);b+=dt*(.5+(o.mx-.5)*2.4)},draw(){
  const W=s.cols,H=s.rows,z=new Float32Array(W*H),l=new Int8Array(W*H).fill(-1),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const size=Math.min(W*s.cw,H*s.ch)*1.14,kx=size/s.cw,ky=size/s.ch;
  for(let t=0;t<TAU;t+=.055){const ct=Math.cos(t),st=Math.sin(t),ring=2+ct;for(let p=0;p<TAU;p+=.018){const cp=Math.cos(p),sp=Math.sin(p);
   /* point on the ring, turned about x by a, then about z by b */
   const x0=ring*cp,y0=ring*sp,z0=st,y1=y0*ca-z0*sa,z1=y0*sa+z0*ca,x=x0*cb-y1*sb,y=x0*sb+y1*cb,q=1/(z1+8),X=Math.round(W/2+kx*x*q),Y=Math.round(H/2-ky*y*q);if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;if(q<=z[i])continue;z[i]=q;
   const nx=ct*cp,ny=ct*sp,nz=st,v1=ny*ca-nz*sa,v2=ny*sa+nz*ca,vy=nx*sb+v1*cb;l[i]=clamp(((vy*.72-v2*.7)+.15)*10.5|0,0,11)}}
  const tone=v=>v<2?'line':v<5?'#1f9d9b':v<9?'cyan':v<11?'ink':'amber';
  for(let y=0;y<H;y++){let x=0;while(x<W){const v=l[y*W+x];if(v<0){x++;continue}const c=tone(v);let e=x,str='';while(e<W&&l[y*W+e]>=0&&tone(l[y*W+e])===c)str+=ramp[l[y*W+e++]];s.txt(x,y,str,c);x=e}}}}}};

/* ── fire: heat rises, cools and drifts; the pointer is a match ── */
FX.fire={still:2.5,bye:'Everything is fine. Alba enjoyed the warmth.',make(s,o){const W=s.cols,H=s.rows+2;let h=new Float32Array(W*H),acc=0,n=0;const ramp=' .,:^~*xs%S#@';
 const cool=.95/H;const tick=()=>{n++;const wind=Math.sin(n*.021)*.7;for(let x=0;x<W;x++){const e=Math.min(1,Math.min(x,W-1-x)/(W*.16)),v=.72+.28*Math.sin(x*.23+n*.07)*Math.sin(x*.09-n*.04);h[(H-1)*W+x]=Math.random()<.9?e*v*rnd(.75,1.15):.1}
  if(o.in){const X=o.mx*W|0,Y=o.my*(H-2)|0;for(let k=-2;k<3;k++)if(X+k>=0&&X+k<W)h[Y*W+X+k]=Math.max(h[Y*W+X+k],rnd(.6,1))}
  for(let y=0;y<H-1;y++)for(let x=0;x<W;x++){const d=Math.round(rnd(-1.1,1.1)-wind*.5),a=clamp(x+d,0,W-1),b=(y+1)*W;h[y*W+x]=Math.max(0,(h[b+a]*2+h[b+clamp(a-1,0,W-1)]+h[b+clamp(a+1,0,W-1)])/4-rnd(0,cool*1.5))}};
 return{step(dt){acc+=dt;while(acc>1/36){acc-=1/36;tick()}},draw(){const tone=v=>v<.1?'#6b322c':v<.2?'#b04a3e':v<.38?'coral':v<.66?'amber':'ink';
  for(let y=0;y<s.rows;y++){let x=0;while(x<W){const v=h[y*W+x];if(v<.05){x++;continue}const c=tone(v);let e=x,str='';while(e<W&&h[y*W+e]>=.05&&tone(h[y*W+e])===c)str+=ramp[clamp(h[y*W+e++]*16|0,1,12)];s.txt(x,y,str,c);x=e}}}}}};

/* ── pipes ── */
FX.pipes={still:9,bye:'No leaks. First time for everything.',make(s){const G={3:'━',12:'┃',9:'┓',5:'┛',10:'┏',6:'┗'};/* bits: 1 left, 2 right, 4 up, 8 down */
 const D=[[1,0,2,1],[-1,0,1,2],[0,-1,4,8],[0,1,8,4]],cs=['cyan','amber','lilac','coral','mint','sky','rose','lime'];let cells,n,ps,acc=0,fade=0;
 const spawn=i=>({x:rnd(0,s.cols)|0,y:rnd(0,s.rows)|0,d:rnd(0,4)|0,c:cs[(i+(rnd(0,8)|0))%8],len:0});
 const reset=()=>{cells=new Map();n=0;fade=0;ps=Array.from({length:s.cols<60?3:5},(_,i)=>spawn(i))};reset();
 const tick=()=>{ps.forEach((p,i)=>{const was=p.d;if(p.len>1&&Math.random()<.16)p.d=(p.d<2?2:0)+(Math.random()<.5?0:1);const ch=was===p.d?G[was<2?3:12]:G[D[was][3]|D[p.d][2]];cells.set(p.y*1000+p.x,[p.x,p.y,ch||'╋',p.c]);n++;p.len=was===p.d?p.len+1:0;p.x+=D[p.d][0];p.y+=D[p.d][1];
  if(p.x<0||p.y<0||p.x>=s.cols||p.y>=s.rows||Math.random()<.004)ps[i]=spawn(i)})};
 return{step(dt){if(fade){fade+=dt;if(fade>1.4)reset();return}acc+=dt;while(acc>1/34){acc-=1/34;tick()}if(cells.size>s.cols*s.rows*.62)fade=.001},draw(){s.x.globalAlpha=fade?clamp(1.4-fade,0,1):1;cells.forEach(c=>s.txt(...c));ps.forEach(p=>!fade&&s.txt(p.x,p.y,'●','ink'))}}}};

/* ── matrix: words fall too ── */
FX.matrix={still:3,bye:'There is no spoon. There is no bowl either.',make(s){const G='ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾙﾚﾛﾜ0123456789<>=*+:'.split(''),W=['ALBA','KAZE','MEOW','FEEDME','N8N','MCP','PURR','FOLLOWTHEWHITEPAW'];
 const mk=first=>{const len=rnd(8,s.rows*.8)|0,word=Math.random()<.09?pick(W).split(''):null;return{y:first?rnd(-s.rows,s.rows):-rnd(0,s.rows*.4),v:rnd(9,26),len,g:Array.from({length:s.rows+2},(_,i)=>word?word[i%(word.length+3)]||' ':pick(G)),word}};
 const cols=Array.from({length:s.cols},()=>mk(true));let acc=0;
 return{step(dt){cols.forEach((c,i)=>{c.y+=c.v*dt;if(c.y-c.len>s.rows)cols[i]=mk()});acc+=dt;if(acc>.05){acc=0;for(let k=0;k<s.cols/3;k++){const c=pick(cols);if(!c.word)c.g[rnd(0,c.g.length)|0]=pick(G)}}},
  draw(){const tone=['ink','cyan','#1fc4c4','#178f90','#11605f','#0e3f3f'];cols.forEach((c,x)=>{const y0=Math.floor(c.y);for(let k=0;k<c.len;k++){const y=y0-k;if(y<0)break;if(y>=s.rows)continue;s.txt(x,y,c.g[y],k===0?'ink':c.word?(k<c.len*.7?'amber':'#7a6136'):tone[1+(k/c.len*5|0)])}})}}}};

/* ── sl: the train you get for typing too fast ── */
const LOCO=L(R`
      ___                  _______________
     |___|       __       |  ___________  |
      | |    ___|  |___   | |  /\___/\  | |
   ___|_|___/          \__| | (  o.o  ) | |
  /                       | |  > ^ <    | |
 |  (O)      KazeOS       | |___________| |
 |________________________|_______________|
/|___________________________________ ____|
`),CARS=[['n8n','25+ workflows'],['MCP','5 servers'],['kitUP','13 pipelines'],['KIBBLE','fragile']].map(([a,b])=>{const c=t=>t.padStart(8+Math.ceil(t.length/2)).padEnd(17);return['','',' _________________ ','|                 |','|'+c(a)+'|','|'+c(b)+'|','|_________________|','|_________________|']});
const WHEEL=['(|)','(/)','(-)','(\\)'];
const TRAIN=(()=>{const rows=Array(8).fill('');const add=(a,g)=>{const w=Math.max(...a.map(l=>l.length));for(let j=0;j<8;j++)rows[j]+=(a[j]||'').padEnd(w)+(j===7?'='.repeat(g):' '.repeat(g))};add(LOCO,2);CARS.forEach((c,i)=>add(c,i<3?2:0));return rows})();
const W_AT=[4,9,14,19,29,36];CARS.forEach((_,i)=>{const b=Math.max(...LOCO.map(l=>l.length))+2+i*21;W_AT.push(b+3,b+13)});
/* where the train is solid, so a desktop does not show through it: [column, row, width] */
const LOCO_W=Math.max(...LOCO.map(l=>l.length)),SOLID=TRAIN.flatMap((r,j)=>{if(!j)return[];const out=[],re=j<3?/\S+(?: {1,4}\S+)*/g:/\|[^|].*?\|(?= {2,}\||$|==)|\S.*?\|(?= {2}\||$|==)/g;let m;while(m=re.exec(r)){if(/^[_ ]+$/.test(m[0]))continue;const w=j<3?Math.min(m[0].length,LOCO_W-m.index):m[0].length;if(w>0)out.push([m.index,j,w])}return out}).concat([[2,8,TRAIN[0].length-5]]);
FX.sl={still:0,bye:'You meant ls. The train did not care.',make(s,o){const len=TRAIN[0].length;let x=s.cols+1,puff=[],acc=0,roll=0,said=false;const y=s.rows-10+(o.wide?.6:0)-(o.wide?0:Math.max(0,(s.rows-14)/2|0));if(KOS.still)x=1;
 const col=(c,i,j)=>j>1&&j<5&&i>27&&i<41?(c==='o'?'lilac':'amber'):/[A-Za-z0-9+]/.test(c)&&j>3&&j<6?(i<42?'cyan':'amber'):null;
 return{get over(){return x<-len-4},step(dt){const v=o.wide?52:Math.max(26,s.cols*.46);x-=v*dt;roll+=v*dt/3;acc+=dt;if(acc>.09&&x<s.cols){acc=0;puff.push({x:x+6,y:y-1,a:0,k:rnd(-.5,.5)})}puff.forEach(p=>{p.a+=dt;p.x+=(6+p.k*4)*dt-v*.18*dt;p.y-=(3.4-p.a)*dt*1.4});puff=puff.filter(p=>p.a<2.1);if(o.wide)KOS.emit('train',{x:(x+3)*s.cw,y:y*s.ch})},
  draw(){puff.forEach(p=>{const a=['@@','(@@)','(oOo)','( oo )','( . )'][Math.min(4,p.a*2.6|0)];s.txt(p.x-a.length/2+1,p.y,a,p.a<.7?'ink':p.a<1.4?'dim':'line')});
   if(o.wide)SOLID.forEach(([i,j,w])=>s.mask(x+i+.4,y+j+(j===7?0:.1),w-.8,1.06));
   s.art(x,y,TRAIN,'ink',col);const w=WHEEL[(roll|0)%4];W_AT.forEach(i=>s.txt(x+i,y+8,w,'cyan'));const bob=Math.sin(roll*1.57);s.txt(x+6+bob,y+8,'~~~~~~~~~~~~'.slice(0,12).replace(/~/g,'-'),'coral');
   if(!o.wide)s.txt(0,y+9,'-+'.repeat(s.cols/2+1).slice(0,s.cols),'line')}}}};

/* ── aquarium: one of them is about to notice the cat ── */
const FISH=[['><>','<><','cyan'],['><((°>','<°))><','amber'],['>=(\'>','<\')=<','mint'],['}><{{{°>','<°}}}><{','coral'],['><)))*>','<*(((><','lilac'],['>-)))°>','<°(((-<','sky'],['><">','<"><','rose']];
const PEEK=L(R`
   /\_______/\
  /           \
 | (@) (@) |
 |     =^=     |
  \___  w  ___/
 (,,)-------(,,)
`);
FX.aquarium={still:3.2,bye:'Nobody was eaten. Alba would like that on record.',make(s,o){let t=0,bub=[],cat={y:0,on:false,next:2.2,x:.78,look:0},acc=0;const top=2,sand=s.rows-2;
 const mk=any=>{const k=pick(FISH),d=Math.random()<.5?1:-1;return{k,d,x:any?rnd(0,s.cols):d>0?-10:s.cols+2,y:rnd(top+2,sand-3),v:rnd(2.5,7),ph:rnd(0,6),run:0,bang:0}};
 let fish=Array.from({length:clamp(s.cols*s.rows/190|0,5,16)},()=>mk(true));const weed=Array.from({length:s.cols/9|0},(_,i)=>({x:i*9+rnd(0,6)|0,h:rnd(3,Math.min(9,s.rows*.4))|0,c:pick(['mint','#2f9c73','line'])}));
 return{step(dt){t+=dt;cat.next-=dt;if(cat.next<0){cat.on=!cat.on;cat.next=cat.on?rnd(3.6,5):rnd(3,5.5);if(cat.on){cat.x=rnd(.12,.8);cat.seen=false}}cat.y+=((cat.on?1:0)-cat.y)*Math.min(1,dt*(cat.on?4:7));
   const cx=cat.x*s.cols;let near=null,nd=1e9;fish.forEach(f=>{const w=f.k[0].length,dx=f.x+w/2-cx-6,dy=(f.y-sand+4)*2,d=Math.hypot(dx,dy);if(d<nd){nd=d;near=f}
     if(o.in){const mx=f.x+w/2-o.mx*s.cols,my=(f.y-o.my*s.rows)*2;if(Math.hypot(mx,my)<8&&f.run<=0){f.d=Math.sign(mx)||1;f.run=1.1;f.bang=.5}}
     f.run-=dt;f.bang-=dt;f.x+=f.d*f.v*(f.run>0?7:1)*dt;f.y=clamp(f.y+Math.sin(t*1.3+f.ph)*dt*.7,top+1,sand-2);if(f.run>0&&Math.random()<dt*16)bub.push({x:f.x+(f.d>0?0:w),y:f.y,v:rnd(2,5)})});
   if(near&&cat.y>.8&&!cat.seen){cat.seen=true;near.d=near.x>cx+6?1:-1;near.bang=1.3;near.wait=.55;near.run=0;near.star=true}
   fish.forEach((f,i)=>{if(f.wait>0){f.wait-=dt;f.x-=f.d*f.v*dt;if(f.wait<=0)f.run=2.4}if(f.x<-12||f.x>s.cols+12)fish[i]=mk()});if(near)cat.look=clamp((near.x-cx)/18,-1,1);
   acc+=dt;if(acc>.35){acc=0;if(bub.length<40){const f=pick(fish);bub.push({x:f.x+(f.d>0?f.k[0].length:0),y:f.y-1,v:rnd(2,4)})}}bub.forEach(b=>{b.y-=b.v*dt;b.x+=Math.sin(t*4+b.y)*dt*1.4});bub=bub.filter(b=>b.y>top+.5)},
  draw(){let w='';for(let i=0;i<s.cols;i++)w+=Math.sin(i*.35+t*2)+Math.sin(i*.13-t)>.5?'^':'~';s.txt(0,top-1,w,'cyan');
   weed.forEach(p=>{for(let k=0;k<p.h;k++)s.txt(p.x+Math.sin(t*1.4+k*.6+p.x)*k*.16,sand-1-k,(k+(t*1.2|0))%2?'(':')',p.c)});
   let sd='';for(let i=0;i<s.cols;i++)sd+='.:.,_.:,'[(i*7+(i*i>>3))%8];s.txt(0,sand,sd,'#8a744c');s.txt(0,sand+1,':'.repeat(s.cols),'#5f5238');
   bub.forEach(b=>s.txt(b.x,b.y,b.v>3.6?'O':b.v>2.8?'o':'°','dim'));
   fish.forEach(f=>{s.txt(f.x,f.y,f.k[f.d>0?0:1],f.k[2]);if(f.bang>0)s.txt(f.x+f.k[0].length/2,f.y-1,'!','ink')});
   if(cat.y>.02){const y=s.rows-PEEK.length*cat.y,x=cat.x*s.cols|0,l=cat.look<-.3?0:cat.look>.3?2:1;s.mask(x+1.5,y+.8,13,PEEK.length);const E=['(@  )','( @ )','(  @)'][l];s.art(x,y,PEEK.map((r,j)=>j===2?` | ${E} ${E} |`:r),'amber',(c,i,j)=>c==='@'?'lilac':j===3&&/[=^]/.test(c)?'rose':null)}}}}};

/* ── nyan, but the pastry is a cardboard box, because cat ── */
const NYAN=[0,1].map(k=>L(R`
 .------------.
 |  .  '  :   |/\_/\
 | :  ALBA  . ( ${k?'^':'o'}.${k?'^':'o'} )
 |   '  .  '  |> w <
 '------------'---'
${k?'   U  U    U  U   ':'    U  U    U  U  '}
`));
FX.nyan={still:2,bye:'',make(s,o){let t=0;const st=Array.from({length:s.cols*s.rows/55|0},()=>({x:rnd(0,s.cols),y:rnd(0,s.rows)|0,v:rnd(8,30),p:rnd(0,4)})),CS=['coral','amber','lime','cyan','sky','lilac'];
 return{step(dt){t+=dt;st.forEach(p=>{p.x-=p.v*dt;p.p+=dt*5;if(p.x<-3){p.x=s.cols+2;p.y=rnd(0,s.rows)|0}})},draw(){st.forEach(p=>s.txt(p.x,p.y,['.','+','*','+'][(p.p|0)%4],p.v>22?'ink':'dim'));
  const k=(t*5|0)%2,x=Math.max(8,s.cols*.5-9|0),y=(s.rows/2-3)+Math.sin(t*6)*.35;for(let i=x+1;i>=0;i--){const w=Math.round(Math.sin(i*.45+t*9)*.5);CS.forEach((c,j)=>s.txt(i,s.rows/2-3+j*.92+w*.5,'=',c))}
  s.mask(x+.6,y+.4,14.4,4.8);s.mask(x+14,y+1.5,6,3.4);s.art(x,y,NYAN[k],'ink',(c,i,j)=>i>13&&j>0&&j<5?'amber':j>0&&j<4&&/[.':]/.test(c)?'rose':/[ALB]/.test(c)&&j===2?'cyan':j===5?'amber':null);
  const m=`Alba has nyaned for ${t.toFixed(1)} seconds`;s.txt((s.cols-m.length)/2|0,s.rows-2,m,'dim')}}}};

/* ── run one ── */
KOS.playFx=async(name,{host,rainbow=false})=>{ink();bowLut=null;const f=FX[name],wide=!!KOS.hooks.wide&&(name==='sl'||name==='matrix')&&!KOS.still;
 await document.fonts.load('500 16px "IBM Plex Mono"','Aa━●');
 const ses=KOS.session(wide?document.body:host,{cls:`fx-${name}${wide?' wide':''}`,label:name,foot:wide&&name==='sl'?'':KOS.small()?'tap to stop':'any key, q or Ctrl+C to stop'});ses.el.setAttribute('role','img');ses.el.setAttribute('aria-label',`${name}, an animated ASCII drawing. Press any key to stop.`);
 const o={mx:.5,my:.5,in:false,wide},s=new Screen(ses.el,wide?20:KOS.small()?12.5:15,rainbow);let run=f.make(s,o);
 const mv=e=>{const r=s.cv.getBoundingClientRect();o.mx=clamp((e.clientX-r.left)/r.width,0,1);o.my=clamp((e.clientY-r.top)/r.height,0,1);o.in=e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom};addEventListener('pointermove',mv,{passive:true});
 const frame=()=>{s.begin();run.draw()};let last=performance.now();
 const rs=()=>{s.fit();run=f.make(s,o);if(KOS.still)warm()};const warm=()=>{for(let t=0;t<f.still;t+=1/30)run.step(1/30);frame()};addEventListener('resize',rs);
 if(KOS.still)warm();else{const loop=t=>{if(ses.over){ses.stop('away');return}const dt=clamp((t-last)/1000,0,.05);last=t;s.t+=dt;run.step(dt);frame();run.over?ses.stop('end'):requestAnimationFrame(loop)};requestAnimationFrame(loop)}
 const r=await ses.done;removeEventListener('pointermove',mv);removeEventListener('resize',rs);return{...r,bye:name==='nyan'?`Nyaned for ${r.secs.toFixed(1)} seconds. A personal best.`:f.bye}};

/* ── figlet: our own five-row letters, with a drafted shadow ── */
const F5={A:' ## /#  #/####/#  #/#  #',B:'### /#  #/### /#  #/### ',C:' ###/#   /#   /#   / ###',D:'### /#  #/#  #/#  #/### ',E:'####/#   /### /#   /####',F:'####/#   /### /#   /#   ',G:' ###/#   /# ##/#  #/ ###',H:'#  #/#  #/####/#  #/#  #',I:'#/#/#/#/#',J:'  ##/   #/   #/#  #/ ## ',K:'#  #/# # /##  /# # /#  #',L:'#   /#   /#   /#   /####',M:'#   #/## ##/# # #/#   #/#   #',N:'#   #/##  #/# # #/#  ##/#   #',O:' ## /#  #/#  #/#  #/ ## ',P:'### /#  #/### /#   /#   ',Q:' ## /#  #/#  #/# ##/ ###',R:'### /#  #/### /# # /#  #',S:' ###/#   / ## /   #/### ',T:'#####/  #  /  #  /  #  /  #  ',U:'#  #/#  #/#  #/#  #/ ## ',V:'#   #/#   #/#   #/ # # /  #  ',W:'#   #/#   #/# # #/## ##/#   #',X:'#   #/ # # /  #  / # # /#   #',Y:'#   #/ # # /  #  /  #  /  #  ',Z:'####/  # / #  /#   /####',
0:' ## /# ##/## #/#  #/ ## ',1:' # /## / # / # /###',2:'### /   #/ ## /#   /####',3:'### /   #/ ## /   #/### ',4:'#  #/#  #/####/   #/   #',5:'####/#   /### /   #/### ',6:' ## /#   /### /#  #/ ## ',7:'####/   #/  # / #  / #  ',8:' ## /#  #/ ## /#  #/ ## ',9:' ## /#  #/ ###/   #/ ## ',
'!':'#/#/#/ /#','?':'### /   #/ ## /    / #  ','.':' / / / /#',',':'  /  /  / #/# ',':':' /#/ /#/ ','-':'   /   /###/   /   ','+':'   / # /###/ # /   ','\'':'#/#/ / / ','/':'    #/   # /  #  / #   /#    ','_':'    /    /    /    /####','@':' ### /#   #/# ###/# #  / ### ','&':' ##  /#  # / ##  /#  # / ## #','#':' # # /#####/ # # /#####/ # # ','(':' #/# /# /# / #',')':'# / #/ #/ #/# ','=':'   /###/   /###/   ','<':'  #/ # /#  / # /  #','>':'#  / # /  #/ # /#  ','♥':' # # /#####/#####/ ### /  #  ',' ':'  /  /  /  /  '};
const up=s=>s.replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
KOS.figlet=(text,cols)=>{const t=[...up(text)].filter(c=>F5[c]);const small=cols<62,sc=small?1:2,g=t.map(c=>F5[c].split('/')),wd=r=>r[0].length*sc+sc*(small?1:.5)+(small?0:1)|0;
 /* wrap on words, then on letters if a single word is too wide */
 const lines=[[]];let w=0,word=[],ww=0;const flush=()=>{if(w&&w+ww>cols){lines.push([]);w=0}word.forEach(r=>{const k=wd(r);if(w+k>cols){lines.push([]);w=0}lines[lines.length-1].push(r);w+=k});word=[];ww=0};
 g.forEach((r,i)=>{if(t[i]===' '){flush();if(w){lines[lines.length-1].push(r);w+=wd(r)}}else{word.push(r);ww+=wd(r)}});flush();
 return lines.filter(l=>l.length).map(line=>{const F=Array.from({length:5},()=>'');line.forEach(r=>{for(let y=0;y<5;y++)F[y]+=[...r[y]].map(c=>c.repeat(sc)).join('')+' '.repeat(wd(r)-r[0].length*sc)});
  const at=(x,y)=>y>=0&&y<5&&F[y][x]==='#';
  if(small)return[0,2,4].map(y=>[...F[0]].map((_,x)=>{const a=at(x,y),b=at(x,y+1);return a&&b?'█':a?'▀':b?'▄':' '}).join('')).join('\n');
  const S=(x,y)=>!at(x,y)&&(at(x-1,y)||at(x,y-1)||at(x-1,y-1)),out=[];
  for(let y=0;y<6;y++){let o='';for(let x=0;x<=F[0].length;x++){if(at(x,y)){o+='█';continue}if(!S(x,y)){o+=' ';continue}const l=S(x-1,y),r=S(x+1,y),u=S(x,y-1),d=S(x,y+1);o+=l&&r?'═':u&&d?'║':l&&d?'╗':u&&l?'╝':u&&r?'╚':d&&r?'╔':d?'╗':r?'╚':'╝'}out.push(o.replace(/\s+$/,''))}return out.join('\n')}).join('\n')};

/* ── albasay ── */
KOS.wrapText=(s,w)=>s.split('\n').flatMap(p=>{const o=[];let l='';p.split(/\s+/).forEach(k=>{while(k.length>w){if(l){o.push(l);l=''}o.push(k.slice(0,w));k=k.slice(w)}if((l+' '+k).trim().length>w){o.push(l);l=k}else l=(l+' '+k).trim()});o.push(l);return o});
const SAYS=L(R`
    \
     \   /\___/\
        (  o.o  )
        (  =^=  )
         )     (   _
        (  | |  ) ( )
        (__|_|__)_/ /
`);
KOS.albasay=(text,cols,face='o.o',raw=false)=>{const ls=raw?text.split('\n'):KOS.wrapText(text,Math.max(12,Math.min(46,cols-6))),w=Math.max(...ls.map(l=>l.length)),n=ls.length-1;
 return[' '+'_'.repeat(w+2),...ls.map((l,i)=>{const[a,b]=!n?'<>':i===0?'/\\':i===n?'\\/':'||';return`${a} ${l.padEnd(w)} ${b}`}),' '+'-'.repeat(w+2),...SAYS].join('\n').replace('o.o  )',face+'  )')};
KOS.catLines=['Your prompt is fine. Your context window is full of fish.','I reviewed the PR. I sat on it.','It is not a hallucination if I also saw the mouse.','Kaze automated everything except breakfast. I filed a ticket.','An agent with no exit condition is just me with the laser.','I have nine lives and zero rollback plans.','Temperature 0 means the radiator is off. Fix it.','Have you tried turning the human off and on again?','RAG: Retrieve A Goldfish.','Human in the loop. Cat on the keyboard.'];
KOS.fortunes=['Not all who wander are lost. Some are waiting on a webhook.','One does not simply ship on a Friday.','You shall not pass. Not without tests, anyway.','Second breakfast is just a retry with backoff.','The road goes ever on. So does the backlog.','Even the smallest model can change the course of the pipeline.','A wizard is never late. His queue is durable.','Keep it secret, keep it safe, keep it out of the repo.','You find a chest. It is a JSON file with no schema. Roll for initiative.','The dungeon master says yes. Product says next quarter.','Never split the party. Split the workflow.','The dragon was a missing semicolon all along.','You may certainly try. (It is a 1 in 20.)','Charisma is a fine dump stat until the stakeholder meeting.','A rogue agent is only a rogue with tool access.','The model is confident. This is not the same as being right.','Attention is all you need. Alba has known this for years.','Every demo works once. Roll with advantage.','If the output surprises you, log it. If it delights you, pin the seed.','Your next token will be a pleasant one.','Beware of cats bearing pull requests.','Some commands are not on any list. Love is one of them.'];

/* ── neofetch logo: Alba's own pixels, read back as characters ── */
KOS.asciiAlba=w=>{const c=KOS.coats[KOS.albaCoat||'tabby'],s=KOS.ad.still('sit',2),d=s.c.getContext('2d').getImageData(s.x,s.y,s.w,s.h).data,kx=s.w/w,ky=kx*2,H=Math.round(s.h/ky),hex=(r,g,b)=>'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
 const T={[c.base]:['%','coat'],[c.warm]:['#','coat2'],[c.stripe]:[':','stripe'],[c.white]:['@','ink'],[c.shade]:['+','cyan'],[c.far]:['=','far'],[c.farLow]:['+','cyan'],[c.inner]:['v','rose'],[c.nose]:['o','rose'],[c.collar]:['$','cyan'],[c.bell]:['O','amber'],[c.lilac]:['*','lilac'],'#b9a5ff':['O','lilac'],'#5ff0d8':['O','cyan'],'#ffffff':['O','ink'],'#25f4f4':['.','cyan'],[c.line]:[' ','']};
 const rows=[];for(let y=0;y<H;y++){const r=[];for(let x=0;x<w;x++){const n={};let a=0,tot=0;for(let j=y*ky|0;j<(y+1)*ky&&j<s.h;j++)for(let i=x*kx|0;i<(x+1)*kx&&i<s.w;i++){tot++;const k=(j*s.w+i)*4;if(!d[k+3])continue;a++;const h=hex(d[k],d[k+1],d[k+2]);n[h]=(n[h]||0)+(h===c.nose?3:h==='#b9a5ff'?1.6:h===c.line?.45:1)}
   const top=Object.entries(n).sort((p,q)=>q[1]-p[1])[0];r.push(a<tot*.3||!top?[' ','']:T[top[0]]||['%','coat'])}rows.push(r)}return rows};
})();
