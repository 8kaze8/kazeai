/* Feeding, dice with consequences, loot bag, and a world that wakes up. Shared by both round 2 pages. */
(function(){
const KOS=window.KOS,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
KOS.hooks=KOS.hooks||{};KOS.state.showLoot=true;

/* ── curios: the other half of the bag ── */
KOS.loot.push(
 {id:'c1',quest:'fed',curio:true,icon:'bowl',name:'Licked-Clean Bowl',val:'Alba has eaten. Alba claims otherwise.',tier:'Common',how:'Feed someone'},
 {id:'c2',quest:'made',curio:true,icon:'adforge',name:'Your First Creative',val:'Forged by you, starring a cat.',tier:'Crafted',how:'Use the Ad Forge'},
 {id:'c3',quest:'nat20',curio:true,icon:'d20',name:'Golden Hairball',val:'Natural 20. Please do not touch it.',tier:'Rare',how:'Roll a 20'},
 {id:'c4',quest:'nat1',curio:true,icon:'x',name:'The Reverted PR',val:'Natural 1. It had two approvals.',tier:'Cursed',how:'Roll a 1'},
 {id:'c5',quest:'hacker',curio:true,icon:'terminal',name:'Root Access, Revoked',val:'Alba is the root user.',tier:'Forbidden',how:'Be rude in the terminal'},
 {id:'c6',quest:'rootbadge',curio:true,icon:'terminal',name:'Root Access Badge',val:'You can’t hack Kaze. You can hire him.',tier:'Legendary',how:'An unlisted command. Very cinematic.'},
 {id:'c7',quest:'love',curio:true,icon:'cv',name:'Sheet A-01',val:'REV: forever.',tier:'Priceless',how:'An unlisted command. Four letters.'});
KOS.views.inventory={title:'Loot',icon:'loot',live:true,html:()=>{const got=KOS.state.loot,card=l=>{const q=KOS.quests.find(q=>q.id===l.quest),on=got.has(l.id),ic=l.icon||(q?q.icon:'door'),act=l.open?`data-open="${l.open}"`:{fed:'data-do="feed"',made:'data-open="adforge"',nat20:'data-do="roll"',nat1:'data-do="roll"',hacker:'data-open="terminal"',rootbadge:'data-open="terminal"',love:'data-open="terminal"'}[l.quest]||`data-open="${l.quest}"`;
  return `<li><button class="${on?'got':''}" ${act}>${KOS.pix(ic)}<b>${on?l.name:l.curio?l.how:q?q.name:'A sealed folder'}</b><small>${on?`${l.tier}. ${l.val}`:l.curio?'Curio, not found yet':'Open it to collect the result'}</small></button></li>`};
 const r=KOS.loot.filter(l=>!l.curio),c=KOS.loot.filter(l=>l.curio);
 return `<h2 tabindex="-1">Loot</h2><p class="lead">${got.size} of ${KOS.loot.length} found. The first shelf holds real results from real work. The second shelf does not.</p><h3>Results</h3><ul class="bagx">${r.map(card).join('')}</ul><h3>Curios</h3><ul class="bagx">${c.map(card).join('')}</ul>`}};

/* ── strip ── */
KOS.strip=()=>{const s=document.createElement('footer');s.className='strip';
 s.innerHTML=`<div class="tools" role="toolbar" aria-label="Tools"><button data-do="feed">${KOS.pix('bowl')}<span>Feed<span class="lg"> Alba</span></span></button><button data-do="roll">${KOS.pix('d20')}<span>Roll<span class="lg"> D20</span></span></button><button data-open="adforge">${KOS.pix('adforge')}<span><span class="lg">Ad </span>Forge</span></button><button data-open="terminal">${KOS.pix('terminal')}<span><span class="lg">Terminal</span></span></button><button data-open="inventory">${KOS.pix('loot')}<span>Loot</span><b data-lootn></b></button></div>`;
 const t=$('[data-open=terminal] span',s);t.innerHTML='<span class="lg">Terminal</span><span class="smx">Shell</span>';
 document.body.append(s);const n=()=>$('[data-lootn]').textContent=`${KOS.state.loot.size}/${KOS.loot.length}`;n();KOS.on('loot',n);return s};
document.addEventListener('click',e=>{const d=e.target.closest('[data-do]');if(!d)return;({feed:KOS.feed,roll:()=>KOS.throwDie()})[d.dataset.do]?.()});

/* ── bowl ── */
KOS.makeBowl=()=>{const b=document.createElement('button');b.className='bowl';b.dataset.fill=0;b.dataset.quiet='';b.setAttribute('aria-label','Fill Alba’s bowl');
 b.innerHTML=`<svg viewBox="0 0 42 24" shape-rendering="crispEdges" aria-hidden="true"><g fill="#a5682f"><path class="k k1" d="M8 10h26v2H8z"/><path class="k k2" d="M10 8h4v2h-4zM16 8h5v2h-5zM23 8h4v2h-4zM29 8h4v2h-4z"/></g><g fill="#c98f4c"><path class="k k3" d="M12 6h4v2h-4zM19 6h4v2h-4zM26 6h4v2h-4z"/><path class="k k4" d="M16 3h4v3h-4zM22 4h4v2h-4z"/></g><path class="rim" fill="#8ff6ec" d="M2 11h38v3H2z"/><path fill="#118c86" d="M4 14h34v3h-2v4h-2v2H8v-2H6v-4H4z"/><path fill="#8ff6ec" d="M18 16h2v2h-2zM22 16h2v2h-2zM17 18h8v2h-8z"/></svg>`;
 b.addEventListener('click',()=>KOS.feed());document.body.append(b);return b};
const LINES=['Acceptable.','Same time in five minutes.','This was breakfast. Second breakfast is next.','You may continue hiring him.','Four stars. The portions are small.'];let meals=0;
KOS.feed=()=>{const ok=KOS.stage1&&KOS.stage1.feed();if(ok)KOS.emit('say','Alba heard that.');return ok};
KOS.onFed=()=>{KOS.grant('fed');const c=KOS.stage1.cat,l=LINES[meals++%LINES.length];setTimeout(()=>KOS.stage1.fx(l,c.x-60,c.y-108*c.U),500);KOS.emit('say','Alba: “'+l+'”');KOS.emit('fed',l)};

/* ── dice ── */
let dry=0;KOS.rollN=f=>{if(f)return f;let n=1+Math.floor(Math.random()*20);if(n!==1&&n!==20&&++dry>=5)n=Math.random()<.5?1:20;if(n===1||n===20)dry=0;return n};
let pop=null;
KOS.throwDie=f=>{const own=KOS.hooks.throwDie&&!KOS.topWin()&&KOS.hooks.throwDie(f);if(own)return own;
 if(pop&&pop.busy)return Promise.resolve(0);if(pop)pop.el.remove();const el=document.createElement('div');el.className='dice';el.setAttribute('role','status');el.dataset.quiet='';el.innerHTML=`<canvas width="264" height="264" aria-hidden="true"></canvas><p><span class="n">…</span><span class="tx">The die is in the air.</span></p>`;document.body.append(el);
 const me=pop={el,busy:true};el.addEventListener('click',()=>{if(!me.busy)el.remove()});
 return KOS.die($('canvas',el)).roll(KOS.rollN(f)).then(n=>{me.busy=false;$('.n',el).textContent=n;$('.tx',el).textContent=n===1?'Oh no.':KOS.noteFor(n);KOS.emit('rolled',{n,pop:el});setTimeout(()=>el.remove(),n===1?900:n===20?3600:5200);return n})};
KOS.on('rolled',d=>{const n=typeof d==='object'?d.n:d;if(n===20)win();if(n===1){if(d.pop)d.pop.classList.add('shoved');setTimeout(()=>KOS.panic(),d.pop?650:250)}});
const win=()=>{KOS.grant('nat20');KOS.emit('crit');if(KOS.hooks.success)return KOS.hooks.success();
 const b=document.createElement('div');b.className='banner';b.setAttribute('role','status');b.innerHTML='<p>Critical success<small>Natural 20. Alba would like you to know she can do this.</small></p>';document.body.append(b);setTimeout(()=>b.remove(),KOS.still?2500:1900);KOS.party();const c=KOS.stage1.cat;c.trick()};
KOS.party=(n=150)=>{if(KOS.still)return;const c=document.createElement('canvas');c.id='party';const W=c.width=Math.ceil(innerWidth/4),H=c.height=Math.ceil(innerHeight/4),x=c.getContext('2d');document.body.append(c);const cs=['#25f4f4','#ffc061','#bda0ff','#ff7566','#7ee6a1','#e8f6f3'];
 const p=Array.from({length:n},(_,i)=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.55,a:(Math.random()-.5)*W*1.5,b:-H*(.6+Math.random()*1.2),s:1+Math.random()*3|0,c:cs[i%6]}));let l=performance.now(),e=0;
 const f=t=>{const d=Math.min(.04,(t-l)/1000);l=t;e+=d;x.clearRect(0,0,W,H);p.forEach(q=>{q.b+=H*2.2*d;q.a*=.985;q.x+=q.a*d;q.y+=q.b*d;x.fillStyle=q.c;x.fillRect(q.x|0,q.y|0,q.s,q.s)});e<2.4?requestAnimationFrame(f):c.remove()};requestAnimationFrame(f)};

/* ── a natural 1 ── */
const OOPS=['You rolled a 1. Your PR was reverted.','You rolled a 1. Alba deployed on a Friday.','You rolled a 1. The bowl was null.','You rolled a 1. Alba pushed the die off the table, and then pushed to main.'];let oi=0;
KOS.panic=(msg)=>{if($('.panic'))return;KOS.grant('nat1');KOS.emit('panic');const back=document.activeElement,el=document.createElement('div');el.className='panic';el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Pretend crash. Press any key to go back.');
 el.innerHTML=`<pre class="cat" aria-hidden="true"> /\\_/\\
( x.x )
 > ^ <</pre><h2>${msg||OOPS[oi++%OOPS.length]}</h2><pre>*** KazeOS KERNEL PANIC ***  critical_failure: 0x01
process   1 (alba)  state: smug
whiskers  0xCAFEBABE   tail 0x000PUFF   paws 4/4 on keyboard
stack     table → edge → floor → nobody saw anything</pre><pre data-c>Collecting hairballs… 0%</pre><pre>Nothing was lost. Everything you opened is still open.</pre><button class="btn">Reboot</button>`;
 document.body.append(el);$('.btn',el).focus();let n=0;const id=setInterval(()=>{n=Math.min(100,n+3+Math.random()*9|0);$('[data-c]',el).textContent=n<100?`Collecting hairballs… ${n}%`:'Collecting hairballs… done. Found 37.'},110);
 const born=performance.now(),out=e=>{if(e&&e.type==='keydown'){if(['Shift','Control','Alt','Meta'].includes(e.key))return;e.preventDefault();e.stopPropagation()}if(performance.now()-born<350)return;clearInterval(id);removeEventListener('keydown',out,true);el.remove();back&&back.isConnected&&back.focus({preventScroll:true});KOS.emit('reboot')};
 el.addEventListener('click',out);addEventListener('keydown',out,true)};

/* ── the world wakes up ── */
KOS.world=({onLevel,onCalm})=>{
 const el=document.createElement('div');el.className='world';el.dataset.quiet='';el.innerHTML=`<span class="pips" aria-hidden="true">${'<i></i>'.repeat(5)}</span><span class="st" role="status"></span><button data-w="all">Open the whole world</button><button data-w="calm" aria-pressed="false">Keep it calm</button>`;
 const names=['The world is asleep','Something stirs','The desk fills up','Lights on the hills','There is a door','Wide awake'];let level=0,calm=false,last=-1e9,wait=0;const did=new Set(),C=$('[data-w=calm]',el);
 const set=n=>{const was=level;level=n;$$('.pips i',el).forEach((p,i)=>p.classList.toggle('on',i<n));$('.st',el).textContent=names[n];$('[data-w=all]',el).hidden=n===5;onLevel(n,was)};
 const bump=k=>{if(calm||level>4||did.has(k))return;did.add(k);const t=performance.now(),go=()=>{last=performance.now();if(!calm&&level<5)set(level+1)};t-last>2200?go():(clearTimeout(wait),wait=setTimeout(go,2200-(t-last)))};
 C.addEventListener('click',()=>{calm=!calm;C.setAttribute('aria-pressed',calm);C.textContent=calm?'Let it wake up':'Keep it calm';did.clear();onCalm(calm);if(calm)set(0)});
 $('[data-w=all]',el).addEventListener('click',()=>{if(calm){calm=false;C.setAttribute('aria-pressed',false);C.textContent='Keep it calm';onCalm(false)}set(5);C.focus({preventScroll:true})});
 KOS.on('open',id=>bump(KOS.views[id].quest?'quest':id));['fed','rolled','made','ship'].forEach(n=>KOS.on(n,()=>bump(n)));
 return{el,set,bump,get level(){return level},get calm(){return calm},wakeAll:()=>$('[data-w=all]',el).click(),calmDown(){if(!calm)C.click()}}};
const COUNT=new Set(['wake','pounce','catch','bonk','pet','topple']);KOS.catEvent=(w,n)=>{if(COUNT.has(n))w.bump(n);if(n==='fed')KOS.onFed()};

/* someone looked away */
const title=document.title;document.addEventListener('visibilitychange',()=>{document.title=document.hidden?'Alba is judging your other tabs':title});
})();
