/* Walking to Mordor. The one progress bar KazeOS has.
   const m = KOS.mordor(el, {progress:0, label:'…', size:'full'|'mid'|'thin', camps:6, pct:true, onArrive})
   m.set(0…1, label)   walk there, backwards works too
   m.label(text)       change the words only
   m.reset()           back to the Shire at once
   m.down(true|false)  lantern out / lantern on
   m.fly(0…1, label)   the eagles
   The ring falls once each time the traveller really arrives. Reduced motion: a still picture that stays correct. */
(function(){
const KOS=window.KOS=window.KOS||{},still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const C={c:'#25f4f4',d:'#178f93',i:'#f6dcc0',a:'#ffc061',w:'#a9793f',g:'#2b6a55',G:'#3b8a6c',k:'#102222',r:'#57404a',R:'#775560',s:'#3a2a33',l:'#ff7566',e:'#8fb0ab',E:'#e8f6f3'};
/* pictures are typed, one letter per pixel */
const art=(rows,cls='')=>{const by={},w=Math.max(...rows.map(r=>r.length));rows.forEach((r,y)=>{for(let x=0;x<r.length;){const ch=r[x];let n=1;while(r[x+n]===ch)n++;if(C[ch])(by[ch]=by[ch]||[]).push(`M${x} ${y}h${n}v1h-${n}z`);x+=n}});
 return`<svg class="${cls}" viewBox="0 0 ${w} ${rows.length}" style="--w:${w};--h:${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(by).map(([c,d])=>`<path class="p-${c}" fill="${C[c]}" d="${d.join('')}"/>`).join('')}</svg>`};
const TOP=['.....c.....','....cc.....','...cccc....','.cccccccc..','...iiii.aa.','...iiii.aa.','..cccccc.w.','.dcccccccw.','.dccccc..w.','.dccccc..w.','.ddcccc..w.'],
 LEGS=[['..d..c...w.','..d..c...w.'],['.d....c..w.','.d.....c.w.'],['...dc....w.','...cd....w.']];
const ME=LEGS.map((l,i)=>art([...TOP,...l],'md-f md-f'+i)).join('');
const SHIRE=art(['.......w........','.......w..GG....','....GGGGGGGGG...','..GGgggggggggG..','.Gggkkkggggaggg.','Ggggkakgggaaaggg','gggkkkkkggaaaggg','ggggkkkggggagggg','gggggggggggggggg'],'md-shire');
const DOOM=art(['...........lll.........','..........Rllls........','.........RRllsss.......','.........RrlRrss.......','........RRrlrrsss......','.......RRrrllrrss......','.......RrrrrlrrrssS....','......RRrrrrlrrrsss....','.....RRrrrrrllrrrsss...','.....RrrrrrrrlrrrssSs..','...RRRrrrrrrrrrrrrssss.','..RRrrrrrrrrrrrrrrrsss.','.RRrrrrrrrrrrrrrrrrssss','RRrrrrrrrrrrrrrrrrrrsss'].map(r=>r.replace(/S/g,'s')),'md-hill');
/* the big one: same mountain, seen from closer */
const BIG=(()=>{const W=34,H=21,half=[3,3,4,4,5,5,6,7,7,8,8,9,10,10,11,12,13,14,14,15,17],lava=[[-3,3],[-2,2],[-1,1],[0,1],[0,1],[1,1],[1,2],[2,2],[2,2],[1,2],[1,1],[1,1],[2,2],[2,3],[3,3]],crack=[5,6,6,7];return art(half.map((h,y)=>{let r='';for(let x=0;x<W;x++){const d=x-16,l=lava[y];if(d<-h||d>=h){r+='.';continue}if(l&&d>=l[0]&&d<=l[1]||y>11&&y<16&&d===-crack[y-12]+1){r+='l';continue}const k=Math.floor(h*.45)+(y%3?0:1);r+=d<-h+1+Math.floor(h/4)+(y%4===1?1:0)?'R':d>=h-k?'s':'r'}return r}),'md-hill')})();
const FLAME=art(['...a.....','...a..a..','.a.aa....','...ala.a.','..aalaa..','..alla...'],'md-flame');
const CAMP=art(['..a..','.aaa.','.ala.','wwwww'],'md-fire'),BIRD=['EE.......EE','.EEe...eEE.','..EEeeeEE..','....eee....'],BIRD2=['...........','....eee....','..EEeeeEE..','EEE.....EEE'];
const EAGLE=art(BIRD,'md-b md-b0')+art(BIRD2,'md-b md-b1');

KOS.mordor=(host,o={})=>{
 const camps=o.camps||0,el=document.createElement('div');el.className='md md-'+(o.size||'mid');if(still)el.classList.add('md-still');el.setAttribute('role','progressbar');el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',100);el.setAttribute('aria-label',o.name||'Progress');
 el.innerHTML=`<div class="md-scene" aria-hidden="true"><i class="md-road"></i>${SHIRE}<div class="md-doom">${FLAME}${o.size==='thin'?DOOM:BIG}<b class="md-ring"></b>${'<i class="md-ash"></i>'.repeat(5)}</div><div class="md-trk"><i class="md-done"></i>${Array.from({length:camps},(_,i)=>`<span class="md-camp" style="left:${(i+1)/camps*100}%">${CAMP}</span>`).slice(0,-1).join('')}<div class="md-car"><div class="md-me">${ME}<span class="md-eagle">${EAGLE}</span></div></div></div></div><p class="md-t"><span></span>${o.pct===false?'':'<b></b>'}</p>`;
 host.append(el);
 const $=s=>el.querySelector(s),car=$('.md-car'),me=$('.md-me'),trail=$('.md-done'),txt=$('.md-t span'),num=$('.md-t b'),fires=[...el.querySelectorAll('.md-camp')];
 let v=0,to=0,raf=0,last=0,px=0,walked=0,W=0,U=3,there=false,air=false,vel=0,words=null;
 const say=t=>{if(t==null||t===words)return;words=t;txt.textContent=t;el.classList.toggle('md-mute',!t&&!num)};
 const put=()=>{car.style.transform=`translateX(${(v*100).toFixed(3)}%)`;trail.style.clipPath=`inset(0 ${(100-v*100).toFixed(2)}% 0 0)`;fires.forEach((f,i)=>f.classList.toggle('on',v>=(i+1)/camps-.004));if(num)num.textContent=Math.round(v*100)+'%'};
 const aria=()=>{el.setAttribute('aria-valuenow',Math.round(to*100));el.setAttribute('aria-valuetext',`${Math.round(to*100)}%${words?'. '+words:''}`)};
 const pose=f=>{if(me.dataset.f!==f)me.dataset.f=f};
 const arrive=()=>{if(there||air&&!o.eaglesCount)return;there=true;el.classList.add('md-fin');o.onArrive&&setTimeout(()=>el.isConnected&&o.onArrive(),still?0:620)};
 /* he keeps up with the number on a short lead, and his feet only move when he does */
 const step=t=>{raf=0;if(!el.isConnected)return;const dt=Math.min(.05,(t-last)/1000||.016);last=t;const d=to-v,max=air?.9:1.15,want=Math.max(-max,Math.min(max,d*9));vel+=(want-vel)*Math.min(1,dt*16);const was=v;v+=vel*dt;if(Math.abs(to-v)<.0025||(to-was)*(to-v)<0){v=to;vel=0}
  walked+=Math.abs(v-was)*W;me.classList.toggle('md-back',vel<-.02);const s=Math.floor(walked/(U*3))%4;pose(air?'0':['1','0','2','0'][s]);me.classList.toggle('md-up',!air&&s%2===0&&v!==to);put();
  if(v!==to)raf=requestAnimationFrame(step);else{pose('0');me.classList.remove('md-up','md-back');if(to>=1)arrive();air=false;el.classList.remove('md-air')}};
 const wake=()=>{if(still){v=to;put();if(to>=1)arrive();air=false;return}if(raf)return;W=car.offsetWidth;U=parseFloat(getComputedStyle(el).getPropertyValue('--px'))||3;last=performance.now();raf=requestAnimationFrame(step)};
 const api={el,get progress(){return to},get arrived(){return there},
  set(p,l){p=Math.max(0,Math.min(1,+p||0));say(l);if(p<1&&there){there=false;el.classList.remove('md-fin')}to=p;aria();if(v!==to||to>=1&&!there)wake();return api},
  label(l){say(l);aria();return api},
  fly(p,l){if(p!==to){air=true;if(!still)el.classList.add('md-air')}return api.set(p,l)},
  down(x){el.classList.toggle('md-down',x);return api},
  reset(l){cancelAnimationFrame(raf);raf=0;v=to=vel=walked=0;there=air=false;el.classList.remove('md-fin','md-down','md-air');say(l);pose('0');put();aria();return api}};
 pose('0');say(o.label||'');v=to=Math.max(0,Math.min(1,o.progress||0));put();aria();if(v>=1){there=true;el.classList.add('md-fin')}
 return api};

/* the same road for places that only have letters */
const QUIPS=[[0,'Leaving the Shire. Forgot nothing, probably.'],[.16,'Second breakfast. Build cache is warm.'],[.36,'Avoiding the mines. Entering the mines.'],[.56,'One does not simply ship to prod.'],[.82,'99%. It has been 99% for a while.'],[1,'Delivered. The ring is in, the build is green.']];
KOS.mordor.quip=p=>QUIPS.filter(q=>p>=q[0]).pop()[1];
KOS.mordor.text=(p,n=18)=>{const k=Math.round(Math.max(0,Math.min(1,p))*n);return{on:'‣'.repeat(k),off:'·'.repeat(n-k),pct:Math.round(p*100)+'%'}};
KOS.mordor.plain=(p,n)=>{const t=KOS.mordor.text(p,n);return`[🧙${t.on}${t.off}🌋] ${t.pct}`};
KOS.mordor.html=(p,n)=>{const t=KOS.mordor.text(p,n);return`[<i class="md-e">🧙</i><span class="md-on">${t.on}</span><span class="md-off">${t.off}</span><i class="md-e${p>=1?' md-hot':''}">🌋</i>] ${t.pct.padStart(4)}`};

/* first load: the walk is the real loading. It covers nothing you can click, and any input ends it */
KOS.mordorBoot=total=>{if(/^#lab/.test(location.hash))return;const b=document.createElement('div');b.className='md-boot';document.body.append(b);const m=KOS.mordor(b,{size:'mid',pct:false,name:'Loading KazeOS',label:'Waking the cat'});let n=0,gone=false;const t0=performance.now();
 const off=()=>{if(gone)return;gone=true;removeEventListener('pointerdown',off,true);removeEventListener('keydown',off,true);removeEventListener('wheel',off,true);document.removeEventListener('load',tick,true);b.classList.add('bye');setTimeout(()=>b.remove(),still?0:220)};
 const tick=e=>{if(e.target.tagName==='SCRIPT')m.set(Math.min(.8,++n/total*.8))};document.addEventListener('load',tick,true);['pointerdown','keydown','wheel'].forEach(k=>addEventListener(k,off,{capture:true,passive:true}));
 const fin=()=>{if(gone)return;if(still)return off();m.set(1);setTimeout(off,Math.max(0,1350-(performance.now()-t0)))};
 const f=document.fonts?document.fonts.ready:Promise.resolve();document.addEventListener('DOMContentLoaded',()=>Promise.race([f,new Promise(r=>setTimeout(r,1500))]).then(fin));setTimeout(off,4000)};

/* the original window, now using the component */
KOS.mordorRoad=()=>Object.assign(KOS.views.road,{html:()=>`<h2 tabindex="-1">Walking to Mordor</h2><div data-md></div><p class="lead" role="status" data-step>Leaving the Shire</p><div class="row"><button class="btn main" data-walk>Start walking</button><button class="btn" data-eagle>Take the eagles</button></div>`,
 mount(el){const $=s=>el.querySelector(s),s=$('[data-step]'),go=$('[data-walk]');let id=0,x=0;const m=KOS.mordor($('[data-md]'),{size:'full',camps:5,name:'Walking to Mordor',eaglesCount:true,onArrive:()=>{go.textContent='Walk it again'}});
  const say=t=>{if(s.textContent!==t)s.textContent=t},line=()=>say(x<.16?'Leaving the Shire':x<.36?'Stopping for second breakfast':x<.58?'Avoiding the mines. Entering the mines.':x<.82?'Nobody brings up the eagles':x<1?'99%. One does not simply finish loading.':'Delivered. Crash-safe and resumable, like everything else here.');
  go.addEventListener('click',()=>{clearInterval(id);if(x>=1||m.progress>=1){x=0;m.reset()}go.textContent='Keep walking';id=setInterval(()=>{if(!el.isConnected)return clearInterval(id);x=Math.min(1,x+(x>.84&&x<.9?.0016:.0085));m.set(x);line();if(x>=1)clearInterval(id)},50)});
  $('[data-eagle]').addEventListener('click',()=>{clearInterval(id);if(m.progress>=1)m.reset();x=1;m.fly(1);say('Oh. That was an option the whole time.')})}});
})();
