/* Round 2 quests: longer, and every claim has something to touch. Real numbers only; demos are labelled as demos. */
(function(){
const KOS=window.KOS,V=KOS.views,A=KOS.ad,still=KOS.still;
const facts=a=>`<dl class="facts">${a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const roll=`<div class="roll"><canvas width="192" height="192" aria-hidden="true"></canvas><button class="btn" data-roll>Roll for a bonus note</button><p aria-live="polite" class="meta">Twenties are celebrated. Ones are remembered.</p></div>`;
const head=id=>{const q=KOS.quests.find(x=>x.id===id);return `<button class="back noprint" data-open="quests">← All quests</button><h2 tabindex="-1">${q.name}</h2><p class="meta">${q.where}</p>`};
const Q=el=>s=>el.querySelector(s),QA=(el,s)=>[...el.querySelectorAll(s)];
const anim=(el,ms,f,end)=>{const t0=performance.now();const g=t=>{if(!el.isConnected)return;const p=still?1:Math.min(1,(t-t0)/ms);f(p);p<1?requestAnimationFrame(g):end&&end()};requestAnimationFrame(g)};
const wait=ms=>new Promise(r=>setTimeout(r,still?Math.min(ms,60):ms));

/* ───── The Creative Factory ───── */
const ST=[
 ['Brief','A designer or a UA manager describes the ad in chat. That conversation is the interface.','brief.md saved'],
 ['Create','Pipelines turn the brief into finished video and static ads. fal.ai, Gemini, ElevenLabs, MiniMax and Pixabay each sit behind their own MCP server.','creative rendered'],
 ['Check','Brand rules and compliance are part of the pipeline, so an ad is inside the lines before anyone sees it.','rules passed'],
 ['Tag','Creative DNA labels the result across 14 layers, choosing from 565 tags, for about $0.07 a video.','DNA attached'],
 ['Launch','Upload and publish through the Meta, TikTok and Google Ads APIs, still from the same chat.','three uploads confirmed'],
 ['Read','Performance agents read campaign data, pick out winners and catch creative fatigue. Then it is time for the next brief.','report posted']];
const LIB=[['laser','question',1,'loud','rays','stalk'],['yarn','proof',4,'star','dots','loaf'],['bowl','offer',3,'still','checks','sit'],['box','secret',0,'loud','moon','stand'],['laser','proof',2,'star','stripes','air'],['yarn','question',5,'loud','checks','sit'],['bowl','secret',1,'star','moon','loaf'],['box','offer',4,'still','rays','angry'],['laser','offer',0,'still','dots','sit'],['yarn','secret',2,'loud','moon','stalk'],['bowl','question',5,'star','rays','stand'],['box','proof',3,'loud','stripes','air']].map(([product,hook,pal,layout,bg,pose],i)=>A.spec({seed:i*77+5,product,hook,pal,layout,bg,pose}));
Object.assign(V.forge,{w:900,html:()=>`${head('forge')}
 <p class="lead">kitUP has more than 37 million users, and it needs a lot of ads. I build the in-house platform that takes a brief and returns finished video and static creative, around the clock.</p>
 <h3>Make one, step by step</h3>
 <div class="duo"><div><ol class="pipe" style="margin:0;grid-template-columns:repeat(3,minmax(0,1fr))">${ST.map((s,i)=>`<li style="${i>2?'border-top:2px solid var(--line);':''}${i%3===0?'border-left:0':''}"><button data-stage="${i}" aria-pressed="${!i}"><span class="n">${i+1}</span><span class="nm">${s[0]}</span></button></li>`).join('')}</ol>
  <p class="pipe-say" aria-live="polite">${ST[0][1]}</p><div class="pipe-md" data-md></div><p class="pipe-log" role="status">Ready. A toy model of the real thing.</p>
  <div class="row" style="margin-top:0"><button class="btn main" data-next>Run step 1</button><button class="btn" data-all>Run the rest</button><button class="btn bad" data-kill disabled>Pull the plug</button></div></div>
  <canvas role="img" aria-label="The ad being built by the pipeline"></canvas></div>
 <h3>A library you can question</h3>
 <p>Once every ad has tags, “show me what we have” becomes a filter. These twelve are toys. The real library has more than 50K creatives.</p>
 <div class="lab"><div class="opt" data-filter></div><div class="wall"></div><p class="note" role="status" data-count>12 of 12</p></div>
 <h3>Before and after</h3><p>Tap a number to change the year.</p>
 <div class="swap" style="margin-top:12px"><button data-s="err" aria-pressed="false"></button><button data-s="dash" aria-pressed="false"></button><button data-s="tri" aria-pressed="false"></button></div>
 <h3>Ads get tired</h3><p>People see an ad, then see it again, then stop seeing it. Performance agents watch for that moment.</p>
 <div class="lab"><canvas class="curve" width="800" height="240" role="img" aria-label="Illustrative curve of an ad losing attention over time"></canvas><label for="days">Day <b data-day>1</b></label><input id="days" type="range" min="1" max="30" value="1"><p role="status" data-fat></p><div class="row" style="margin-top:8px"><button class="btn" data-fresh>Swap in a new creative</button></div><p class="note">An illustration of creative fatigue, not campaign data.</p></div>
 <h3>One ad, three front doors</h3><p>Every platform wants its own shape.</p>
 <div class="lab"><div class="opt" data-plat>${['Meta','TikTok','Google Ads'].map((n,i)=>`<button data-v="${i}" aria-pressed="true">${n}</button>`).join('')}</div><div class="homes" style="margin-top:16px"></div></div>
 <h3>What is real</h3>
 ${facts([['13 pipelines','All written by me, from brief to finished ad.'],['24/7','Durable workflows. Crash-safe and resumable, which is why pulling the plug is not dramatic.'],['3 platforms','Meta, TikTok and Google Ads, through their APIs.'],['25+ workflows','In production on n8n, with over 450 nodes.']])}
 <div class="row"><button class="btn main" data-open="adforge">Make your own ad</button><button class="btn" data-open="dna">Creative DNA</button><button class="btn" data-open="mcp">The MCP layer</button><button class="btn" data-open="watch">The Watchtower</button></div>${roll}`,
 mount(el){const $=Q(el);
  /* pipeline */
  const road=KOS.mordor($('[data-md]'),{camps:6,pct:false,name:'Creative pipeline'}),cv=$('.duo canvas'),btn=QA(el,'[data-stage]'),say=$('.pipe-say'),log=$('.pipe-log'),nx=$('[data-next]'),al=$('[data-all]'),kl=$('[data-kill]');let sp=A.spec({pal:1,layout:'loud'}),at=0,busy=false,auto=false,tok=0,st={bg:0,prod:0,cat:0,copy:0,cta:0};
  const x=()=>cv.getContext('2d');const over=(p,i)=>{const c=x(),S=2,f=A.plan(sp,'4:5');c.setTransform(S,0,0,S,0,0);c.font='11px "Jersey 10",monospace';
   if(i===0){c.fillStyle='#25f4f4';const t=['BRIEF','Product: '+A.P[sp.product].name,'Hook: '+A.HOOKS[sp.hook],'Talent: cat','Mood: confident'];let n=Math.ceil(t.join('').length*p);t.forEach((l,k)=>{c.fillText(l.slice(0,Math.max(0,n)),12,26+k*16);n-=l.length})}
   if(i===2){c.strokeStyle='#25f4f4';c.lineWidth=1.5;c.setLineDash([4,3]);c.strokeRect(6,6,f.w-12,f.h-12);c.setLineDash([]);c.fillStyle='#25f4f4';c.fillRect(0,f.h*p,f.w,2)}
   if(i===3){const T=A.tags(sp,'4:5',A.draw(document.createElement('canvas'),sp,'4:5',1));T.slice(0,Math.ceil(p*6)).forEach((t,k)=>{const l=t.v,w=c.measureText(l).width+8;c.fillStyle='#0a1717';c.fillRect(f.w-w-4,10+k*17,w,14);c.fillStyle='#bda0ff';c.fillText(l,f.w-w,20+k*17)})}
   if(i===4){['Meta','TikTok','Google'].forEach((l,k)=>{if(p<(k+1)/3.2)return;c.fillStyle='#0a1717';c.fillRect(8,40+k*20,52,16);c.fillStyle='#7ee6a1';c.fillText('✓ '+l,12,51+k*20)})}
   if(i===5){c.fillStyle='#0a1717e6';c.fillRect(8,f.h*.36,f.w-16,56);c.strokeStyle='#ffc061';c.lineWidth=2;c.beginPath();for(let k=0;k<=30*p;k++){const X=14+k*3.5,y=f.h*.36+46-Math.sin(Math.min(1.6,k/11))*34+Math.max(0,k-18)*1.3;k?c.lineTo(X,y):c.moveTo(X,y)}c.stroke()}
   c.setTransform(1,0,0,1,0,0)};
  const paint=(p,i)=>{if(i===1){st.bg=Math.min(1,p*3);st.prod=Math.max(0,Math.min(1,p*3-.7));st.cat=Math.max(0,Math.min(1,p*3-1.2));st.copy=Math.max(0,Math.min(1,p*2.4-1.3));st.cta=Math.max(0,Math.min(1,p*4-3))}A.draw(cv,sp,'4:5',2,st);over(p,i)};
  const ui=()=>{nx.disabled=al.disabled=busy;kl.disabled=!busy;nx.textContent=at<6?`Run step ${at+1}`:'Start over';al.hidden=at>=5;btn.forEach((b,i)=>b.className=i<at?'ok':'')};
  const sel=i=>{btn.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));say.textContent=ST[i][1]};
  const run=()=>{if(at>=6){at=0;st={bg:0,prod:0,cat:0,copy:0,cta:0};sp=A.spec();road.reset();ui();sel(0);log.textContent='A new brief. Ready.';A.draw(cv,sp,'4:5',2,st);return}
   busy=true;ui();sel(at);const me=++tok,i=at;log.textContent=`Step ${i+1} of 6: ${ST[i][0].toLowerCase()}…`;btn[i].style.setProperty('--step','1300ms');void btn[i].offsetWidth;btn[i].className='run';
   anim(cv,1300,p=>{if(me===tok){paint(p,i);road.set((i+p)/6)}},()=>{if(me!==tok)return;at++;busy=false;ui();log.textContent=`✓ ${ST[i][2]}. Checkpoint ${at} written.`;if(at===6){KOS.emit('ship');auto=false}if(auto)setTimeout(()=>{if(el.isConnected&&!busy&&auto)run()},350)})};
  btn.forEach((b,i)=>b.addEventListener('click',()=>sel(i)));nx.addEventListener('click',()=>{auto=false;run()});al.addEventListener('click',()=>{auto=true;run()});
  kl.addEventListener('click',()=>{tok++;kl.disabled=true;road.down(true);btn[at].className='dead';const c=x();c.fillStyle='#0a1717d9';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#ff7566';c.font='44px "Jersey 10",monospace';c.fillText('no signal',54,170);log.textContent=`Process killed in step ${at+1}.`;
   setTimeout(()=>{if(!el.isConnected)return;busy=false;road.down(false).set(at/6);log.textContent=at?`Awake again. Checkpoint ${at} found, so steps 1 to ${at} are not repeated.`:'Awake again. Nothing was lost.';setTimeout(()=>{if(el.isConnected&&!busy)run()},1300)},1100)});
  A.draw(cv,sp,'4:5',2,st);ui();
  /* filter wall */
  const wall=$('.wall'),fs={};wall.innerHTML=LIB.map((s,i)=>`<button aria-label="Toy ad ${i+1}: ${A.P[s.product].name}, ${A.HOOKS[s.hook]} hook"><canvas></canvas></button>`).join('');QA(wall,'canvas').forEach((c,i)=>A.draw(c,LIB[i],'4:5',1.5));
  const opts=[['hook','question'],['hook','proof'],['hook','offer'],['layout','star'],['layout','loud'],['pose','loaf'],['pose','air'],['product','laser'],['product','box']],nm={hook:A.HOOKS,layout:A.LAY,pose:A.PN,product:Object.fromEntries(Object.entries(A.P).map(([k,v])=>[k,v.name]))};
  const fl=$('[data-filter]');fl.innerHTML=opts.map(([k,v])=>`<button data-k="${k}" data-v="${v}" aria-pressed="false">${nm[k][v]}</button>`).join('');
  const apply=()=>{let n=0;QA(wall,'button').forEach((b,i)=>{const ok=Object.entries(fs).every(([k,v])=>LIB[i][k]===v);b.classList.toggle('off',!ok);n+=ok});$('[data-count]').textContent=n?`${n} of 12`:'0 of 12. Nobody has made that ad yet. That is also an answer.';QA(fl,'button').forEach(b=>b.setAttribute('aria-pressed',fs[b.dataset.k]===b.dataset.v))};
  fl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const{k,v}=b.dataset;fs[k]===v?delete fs[k]:fs[k]=v;apply()});
  wall.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=LIB[[...wall.children].indexOf(b)];const same=['hook','layout','pose','product'].filter(k=>opts.some(o=>o[0]===k&&o[1]===s[k])).slice(0,1);Object.keys(fs).forEach(k=>delete fs[k]);same.forEach(k=>fs[k]=s[k]);apply()});
  /* before / after */
  const sw={err:['Pipeline error rate',['5.7%','1.8%'],['57 of every 1,000 runs failed','18 of every 1,000 runs fail'],[1000,57,18]],dash:['Dashboard load',['9 s','0.7 s'],['Time for a sip of coffee','Time for none']],tri:['Overnight incidents',['218','16'],['Things to read before coffee','Jobs left after the triage agent'],[218,218,16]]};
  const pSw=(b,on)=>{const d=sw[b.dataset.s];b.setAttribute('aria-pressed',on);b.innerHTML=`<span class="w">${d[0]}</span><span class="v">${d[1][+on]}</span><canvas width="200" height="80" aria-hidden="true"></canvas><span class="w">${on?'After':'Before'}. ${d[2][+on]}.</span>`;const c=b.querySelector('canvas').getContext('2d');
   if(b.dataset.s==='dash'){const ms=on?700:9000;anim(b,ms,p=>{if(b.getAttribute('aria-pressed')!==String(on)||!c.canvas.isConnected)return;c.clearRect(0,0,200,80);c.fillStyle='#2f5a57';c.fillRect(0,30,200,20);c.fillStyle=on?'#25f4f4':'#ff7566';c.fillRect(0,30,200*p|0,20)})}
   else{const[n,x0,x1]=d[3],cols=n>500?50:20,s=n>500?4:10,hot=on?x1:x0;for(let i=0;i<(n>500?n:hot);i++){c.fillStyle=n>500?((i*379)%1000<hot?(on?'#ffc061':'#ff7566'):'#2f5a57'):(on?'#25f4f4':'#ff7566');const q=n>500?i:i;c.fillRect(q%cols*s,(q/cols|0)*(n>500?4:7),s-1,n>500?3:5)}}};
  QA(el,'[data-s]').forEach(b=>{pSw(b,false);b.addEventListener('click',()=>pSw(b,b.getAttribute('aria-pressed')!=='true'))});
  /* fatigue */
  const cc=$('.curve'),g=cc.getContext('2d'),day=$('#days');let reset=0;const val=d=>{const k=d-reset;return k<0?val0(d):val0(k+1)};const val0=d=>Math.min(1,.35+d*.16)*Math.exp(-Math.max(0,d-7)*.085);
  const pc=()=>{const d=+day.value;g.clearRect(0,0,800,240);g.strokeStyle='#1c3838';g.lineWidth=2;for(let i=1;i<6;i++){g.beginPath();g.moveTo(0,i*40);g.lineTo(800,i*40);g.stroke()}for(let i=1;i<=30;i++){const v=i<reset?val0(i):val(i),on=i<=d;g.fillStyle=!on?'#173232':v<.45&&(i-(reset||0))>7?'#ff7566':i>=reset&&reset?'#25f4f4':'#ffc061';g.fillRect((i-1)*26.6+3,230-v*200,20,v*200)}$('[data-day]').textContent=d;const v=d<reset?val0(d):val(d),old=d-reset>7;
   $('[data-fat]').textContent=v<.45&&old?'Agent: this one is tired. Time for a new creative.':old?'Agent: past its best, still earning its place.':'Agent: fresh. Leave it alone.'};day.addEventListener('input',()=>{if(+day.value<reset)reset=0;pc()});$('[data-fresh]').addEventListener('click',()=>{reset=+day.value;pc()});pc();
  /* platforms */
  const hm=$('.homes'),hs=LIB[10];hm.innerHTML=[['Meta','4:5'],['TikTok','9:16'],['Google Ads','16:9']].map(([n,f])=>`<figure><canvas data-f="${f}" role="img" aria-label="The same toy ad in ${f}"></canvas><figcaption>${n} <span class="meta">${f}</span></figcaption></figure>`).join('');QA(hm,'canvas').forEach(c=>A.draw(c,hs,c.dataset.f,2));
  $('[data-plat]').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);hm.children[b.dataset.v].classList.toggle('off',!on)});
 }});

/* ───── Creative DNA ───── */
Object.assign(V.dna,{w:900,html:()=>`${head('dna')}
 <p class="lead">“This ad works” is not useful until you can say why. Creative DNA is a taxonomy of 14 layers and 565 tags, and Gemini applies it to every creative.</p>
 <h3>Scan one</h3><div class="duo"><div><p>This toy scanner reads an ad drawn by code, so its tags are easy to verify. Tap a tag to see the evidence.</p><div class="row" style="margin:12px 0"><button class="btn main" data-scan>Scan this ad</button><button class="btn" data-new>Another ad</button></div><div class="tags"></div></div><div style="position:relative;line-height:0" data-box><canvas role="img" aria-label="A toy ad to scan"></canvas><span class="hl" hidden></span></div></div>
 <h3>All 565 tags, one square each</h3><p class="meta">Run a finger over them. They like it.</p><canvas class="dots" role="img" aria-label="565 small squares, one for each tag in the taxonomy"></canvas>
 <h3>What does it cost to read an ad library?</h3>
 <div class="slide"><label for="vids">Videos to tag: <b data-n>10,000</b></label><input id="vids" type="range" min="500" max="50000" step="500" value="10000"><output for="vids">≈ $700</output><p class="meta">At about $0.07 a video.</p></div>
 <h3>So far</h3>${facts([['1.42M','Tags applied'],['50K+','Creatives read'],['14 × 565','Layers, and the tags they hold between them']])}${roll}`,
 mount(el){const $=Q(el),cv=$('.duo canvas'),hl=$('.hl'),tg=$('.tags');let s=A.spec({seed:21,pal:4}),busy=false;
  const show=(b,i)=>{hl.hidden=!b;if(b){const l=Math.max(0,b.x/i.w*100-1),t=Math.max(0,b.y/i.h*100-1);Object.assign(hl.style,{left:l+'%',top:t+'%',width:Math.min(100-l,b.w/i.w*100+2)+'%',height:Math.min(100-t,b.h/i.h*100+2)+'%'})}};
  const put=()=>A.draw(cv,s,'4:5',2);put();tg.innerHTML='<p class="meta">No tags yet.</p>';
  $('[data-new]').addEventListener('click',()=>{if(busy)return;s=A.spec();put();show(null);tg.innerHTML='<p class="meta">No tags yet.</p>'});
  $('[data-scan]').addEventListener('click',()=>{if(busy)return;busy=true;show(null);tg.innerHTML='';const info=put(),T=A.tags(s,'4:5',info);let n=0;anim(cv,1900,p=>{put();const x=cv.getContext('2d'),y=cv.height*p;x.fillStyle='#bda0ff55';x.fillRect(0,y-24,cv.width,24);x.fillStyle='#bda0ff';x.fillRect(0,y,cv.width,4);while(n<Math.floor(p*T.length+.001)){const t=T[n++],b=document.createElement('button');b.setAttribute('aria-pressed','false');b.innerHTML=`<small>${t.k}</small><b>${t.v}</b>`;b.onclick=()=>{const on=b.getAttribute('aria-pressed')==='true';[...tg.children].forEach(c=>c.setAttribute('aria-pressed',!on&&c===b));show(on?null:t.box,info)};tg.append(b)}},()=>{put();busy=false})});
  const c=$('.dots'),cols=47,S=10,rows=Math.ceil(565/cols);c.width=cols*S;c.height=rows*S;const x=c.getContext('2d'),pal=['#25f4f4','#1c8f8c','#2f5a57','#bda0ff','#ffc061'],heat=new Float32Array(565);
  const pd=()=>{x.clearRect(0,0,c.width,c.height);for(let i=0;i<565;i++){const h=heat[i],z=S-2+h*3;x.fillStyle=h>.25?'#f1fffb':pal[(i*7+(i*i%11))%5];x.fillRect(i%cols*S+1-h*1.5,(i/cols|0)*S+1-h*1.5,z,z)}};pd();let live=false;
  const loop=()=>{let any=false;for(let i=0;i<565;i++)if(heat[i]>.02){heat[i]*=.92;any=true}pd();if(any&&c.isConnected)requestAnimationFrame(loop);else live=false};
  c.addEventListener('pointermove',e=>{if(still)return;const r=c.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*cols,y=(e.clientY-r.top)/r.height*rows;for(let i=0;i<565;i++){const d=Math.hypot(i%cols+.5-X,(i/cols|0)+.5-y);if(d<2.6)heat[i]=Math.max(heat[i],1-d/2.6)}if(!live){live=true;loop()}});
  const r=$('#vids');r.addEventListener('input',()=>{$('[data-n]').textContent=(+r.value).toLocaleString('en-US');$('.slide output').textContent='≈ $'+Math.round(r.value*.07).toLocaleString('en-US')})}});

/* ───── MCP ───── */
const SRV=[['fal.ai','Images and video','generate_video → a cat, a moon, four seconds'],['Gemini','Reads what it sees','read_creative → hook, pace, palette, talent'],['ElevenLabs','Voices','speak → “The bowl was never full.”'],['MiniMax','More motion','generate_clip → tail, slow swish'],['Pixabay','Stock footage','search → “kitchen, night, empty bowl”']];
Object.assign(V.mcp,{w:860,html:()=>{const pt=i=>{const a=-Math.PI/2+i/5*Math.PI*2;return[200+Math.cos(a)*142,200+Math.sin(a)*142]};return `${head('mcp')}
 <p class="lead">The company’s knowledge lives behind MCP, so designers and the UA team can produce, upload, analyse and publish ads without leaving the conversation.</p>
 <h3>Summon one. Or all five.</h3><p class="meta">A demonstration. The spells are invented, the servers are not.</p>
 <div class="lab"><svg class="circle" viewBox="0 0 400 400"><g fill="none" stroke="var(--line)" stroke-width="3"><circle cx="200" cy="200" r="142"/><circle cx="200" cy="200" r="186" stroke-dasharray="6 10"/><path d="M${[0,2,4,1,3].map(i=>pt(i).join(' ')).join('L')}Z"/></g>
 <g data-links stroke="var(--amber)" stroke-width="5">${SRV.map((_,i)=>`<path d="M200 200L${pt(i).join(' ')}" opacity="0"/>`).join('')}</g><circle cx="200" cy="200" r="46" fill="var(--deep)" stroke="var(--cyan)" stroke-width="4"/><text x="200" y="210" text-anchor="middle" font-family="'Jersey 10'" font-size="32" fill="var(--cyan)">chat</text>
 ${SRV.map((s,i)=>{const[x,y]=pt(i);return `<g role="button" tabindex="0" data-srv="${i}" aria-label="Call ${s[0]}"><circle cx="${x}" cy="${y}" r="44" fill="var(--surface)" stroke="var(--line)" stroke-width="4"/><text x="${x}" y="${y+7}" text-anchor="middle" font-family="'Jersey 10'" font-size="22" fill="var(--ink)">${s[0]}</text></g>`}).join('')}</svg>
 <div data-md></div><p class="console" role="status">Tap a server.</p><div class="row" style="margin-top:8px"><button class="btn main" data-five>Make a whole ad</button></div></div>
 <h3>In use</h3>${facts([['~90K','Agent calls a month'],['5','MCP servers: fal.ai, Gemini, ElevenLabs, MiniMax, Pixabay'],['1','Conversation. No extra tabs.']])}${roll}`},
 mount(el){const $=Q(el),road=KOS.mordor($('[data-md]'),{camps:5,pct:false,name:'Servers called'}),con=$('.console'),ln=QA(el,'[data-links] path'),sv=QA(el,'[data-srv]');let busy=false;
  const call=async i=>{ln[i].setAttribute('opacity','1');const c=sv[i].querySelector('circle');c.setAttribute('stroke','var(--amber)');if(!still)c.animate([{r:'44px'},{r:'50px'},{r:'44px'}],{duration:280});con.textContent+=`\n${SRV[i][0]}: ${SRV[i][2]}`;await wait(620);ln[i].setAttribute('opacity','.25');c.setAttribute('stroke','var(--cyan)')};
  const one=async i=>{if(busy)return;busy=true;con.textContent=`“${SRV[i][1]}, please.”`;await call(i);con.textContent+='\n✓ done';busy=false};
  sv.forEach((s,i)=>{s.addEventListener('click',()=>one(i));s.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();one(i)}})});
  $('[data-five]').addEventListener('click',async()=>{if(busy)return;busy=true;con.textContent='“An ad for second breakfast. Make it dramatic.”';road.reset();let k=0;for(const i of[4,0,3,2,1]){road.set(++k/5);await call(i)}con.textContent+='\n✓ one ad, five servers, zero tabs';busy=false})}});

/* ───── Watchtower ───── */
const race0=V.watch.mount;
Object.assign(V.watch,{w:860,html:()=>`${head('watch')}
 <p class="lead">Agents read campaign data, spot winners and catch creative fatigue. The tower itself also had to get faster, and quieter.</p>
 <h3>The night shift</h3><p>218 incidents came in overnight. Send the triage agent before you read them yourself.</p>
 <div class="lab"><canvas class="curve" width="840" height="300" role="img" aria-label="218 incidents being sorted into 16 jobs"></canvas><p class="console" role="status" style="min-height:48px">218 unread. 06:58 in the morning.</p><div class="row" style="margin-top:8px"><button class="btn main" data-tri>Send the triage agent</button></div><p class="note">The counts are real. Which dot goes where is not.</p></div>
 <h3>Dashboard load, at true speed</h3>
 <div class="race"><div style="--c:var(--coral);--d:9s"><span>Before</span><i></i><output>9 s</output></div><div style="--c:var(--cyan);--d:.7s"><span>After</span><i></i><output>0.7 s</output></div></div><div class="row"><button class="btn main" data-race>Race them</button></div>
 <h3>On the record</h3>${facts([['5.7% → 1.8%','Pipeline error rate'],['9 s → 0.7 s','Dashboard load'],['218 → 16','Overnight incidents, reduced to jobs worth a human’s morning']])}${roll}`,
 mount(el){race0(el);const $=Q(el),c=$('.curve'),x=c.getContext('2d'),b=$('[data-tri]'),cs=['#25f4f4','#ffc061','#bda0ff','#ff7566','#7ee6a1','#8fc1ff'];const mk=()=>Array.from({length:218},(_,i)=>{const j=i%16;return{x:20+Math.random()*800,y:16+Math.random()*268,tx:70+(j%8)*100,ty:80+(j/8|0)*140,j,d:Math.random()*.35,a:Math.random()*6.3}});let P=mk(),done=false;
  const pt=p=>{x.clearRect(0,0,840,300);P.forEach(q=>{const t=Math.max(0,Math.min(1,(p-q.d)/.6)),e=t*t*(3-2*t);const r=32*e;const X=q.x+(q.tx+Math.cos(q.a)*r-q.x)*e,Y=q.y+(q.ty+Math.sin(q.a)*r-q.y)*e;x.fillStyle=t>0?cs[q.j%6]:'#ff7566';x.fillRect(X-4,Y-4,8,8)});if(p>=1){x.font='30px "Jersey 10",monospace';x.textAlign='center';for(let j=0;j<16;j++){const X=70+(j%8)*100,y=80+(j/8|0)*140;x.fillStyle='#081212';x.fillRect(X-20,y-18,40,36);x.fillStyle=cs[j%6];x.fillText(j+1,X,y+10)}}};pt(0);
  b.addEventListener('click',()=>{if(done){P=mk();done=false;pt(0);b.textContent='Send the triage agent';$('.console').textContent='218 unread. Again.';return}b.disabled=true;$('.console').textContent='Reading, grouping, removing duplicates…';anim(c,2200,pt,()=>{b.disabled=false;done=true;b.textContent='Have another night';$('.console').textContent='16 jobs. Coffee is still warm.'})})}});

/* ───── LeanBot ───── */
Object.assign(V.leanbot,{w:820,html:()=>`${head('leanbot')}<p class="lead">A multi-agent support system for e-commerce, built while I was AI Product Manager at OBK Automation. It was one of 11 AI automation projects there.</p>
 <h3>Ask the same question twice</h3><div class="opt" style="margin-bottom:12px">${['Where is my order?','Can I return it?','Does it come in cat size?'].map(q=>`<button data-q>${q}</button>`).join('')}</div>
 <div class="chats"><div class="chat"><h4>Before</h4><div class="log od-stack"></div><p class="timer">12:00:00</p></div><div class="chat fast"><h4>With LeanBot</h4><div class="log od-stack"></div><p class="timer">3.0 s</p></div></div><p class="meta" style="margin-top:12px" role="status" data-st>Both timers run at true speed. Bring a book for the left one.</p>
 <h3>On the record</h3>${facts([['12 h → 3 s','Response time'],['11','AI automation projects at OBK Automation']])}${roll}`,
 mount(el){const $=Q(el),L=QA(el,'.log'),T=QA(el,'.timer');let id=0;const R={'Where is my order?':'On its way. I checked the carrier, and here is the tracking link.','Can I return it?':'Yes. I have started the return and sent you the label.','Does it come in cat size?':'It comes in a box. In our experience that is cat size.'};
  const bub=(i,t,me)=>{const b=document.createElement('p');b.className='bub'+(me?' me':'');b.textContent=t;L[i].append(b)};
  QA(el,'[data-q]').forEach(b=>b.addEventListener('click',()=>{clearInterval(id);L.forEach(l=>l.replaceChildren());bub(0,b.textContent,1);bub(1,b.textContent,1);const t0=performance.now();let said=false;const f=()=>{if(!el.isConnected)return clearInterval(id);const s=(performance.now()-t0)/1000,r=43200-Math.floor(s);T[0].textContent=[r/3600|0,(r%3600)/60|0,r%60].map(v=>String(v).padStart(2,'0')).join(':')+' left';T[1].textContent=s<3?(3-s).toFixed(1)+' s':'answered';if(s>=3&&!said){said=true;bub(1,R[b.textContent]);$('[data-st]').textContent='Right: answered. Left: you are welcome to wait.'}};f();id=setInterval(f,100)}))}});

/* ───── Mimario ───── */
Object.assign(V.mimario,{w:820,html:()=>`${head('mimario')}<p class="lead">Building regulations are long, and the answer is always on another page. Mimario is a RAG assistant: ask in plain language, get the part of the code that applies.</p>
 <h3>Ask the shelf</h3><div class="opt" style="margin-bottom:12px">${['How wide is this corridor allowed to be?','Do I need a second staircase?','May the cat have a window?'].map((q,i)=>`<button data-q="${i}">${q}</button>`).join('')}</div>
 <div class="lab"><canvas class="book" width="420" height="170" role="img" aria-label="Pages of a rule book being searched"></canvas><p class="console" role="status">Forty pages, no index.</p><p class="note">The pages are drawings. Real answers need the real regulation, so this demo shows how it looks for them and stops there.</p></div>
 <h3>Built with</h3><ul class="inv"><li>Retrieval-augmented generation</li><li>LLM assistant</li></ul>${roll}`,
 mount(el){const $=Q(el),c=$('.book'),x=c.getContext('2d'),con=$('.console');let tok=0;const hits=[[6,17,28],[3,22,31],[11,12,35]];
  const pt=(scan,H=[],pick=-1)=>{x.clearRect(0,0,420,170);for(let i=0;i<40;i++){const X=6+(i%10)*41,y=5+(i/10|0)*41,h=H.includes(i);x.fillStyle=i===pick?'#7ee6a1':h?'#ffc061':i===scan?'#e8f6f3':'#1c3838';x.fillRect(X,y,34,36);x.fillStyle=i===pick||h||i===scan?'#0a1717':'#3c6b66';for(let l=0;l<6;l++)x.fillRect(X+4,y+5+l*5,12+((i*13+l*7)%15),2)}};pt(-1);
  QA(el,'[data-q]').forEach(b=>b.addEventListener('click',async()=>{const me=++tok,H=hits[b.dataset.q],f=[];con.textContent='retrieve: looking for passages that mean the same thing, not just the same words';for(let i=0;i<40;i++){if(me!==tok||!el.isConnected)return;if(H.includes(i))f.push(i);pt(i,f);await wait(34)}pt(-1,H);con.textContent+=`\nfound: pages ${H.map(h=>h+1).join(', ')}`;await wait(650);if(me!==tok)return;pt(-1,H,H[1]);con.textContent+=`\nread: page ${H[1]+1} applies to this question`;await wait(650);if(me!==tok)return;con.textContent+='\nanswer: plain words, with the page number attached so you can check it'}))}});

/* ───── Social Media Agent ───── */
Object.assign(V.social,{w:720,html:()=>`${head('social')}<p class="lead">A content system made of several agents, managed entirely from Telegram. You text it like a colleague. It does the rest.</p>
 <h3>Text it</h3><div class="chat" style="min-height:320px"><h4>Content crew</h4><div class="log od-stack" aria-live="polite"><p class="bub">What are we posting today?</p></div></div><div class="opt" style="margin-top:12px">${['/idea','/draft','/image','/schedule'].map(c=>`<button data-c="${c}">${c}</button>`).join('')}</div><p class="meta" style="margin-top:12px">A toy chat. Its only client is a cat.</p>
 <h3>Built with</h3><ul class="inv"><li>Multi-agent orchestration</li><li>Telegram</li></ul>${roll}`,
 mount(el){const $=Q(el),log=$('.log');let n=0;const I=['“Things I pushed off a table this week.” Eleven slides.','“A day in the life.” Sixteen hours of it are a nap.','“Monday motivation.” The photo is an empty bowl.'];let idea=I[0],busy=false;
  const bub=(t,me)=>{const b=document.createElement(t instanceof Node?'div':'p');b.className='bub'+(me?' me':'');t instanceof Node?b.append(t):b.textContent=t;log.append(b);while(log.children.length>7)log.firstChild.remove();return b};
  QA(el,'[data-c]').forEach(b=>b.addEventListener('click',async()=>{if(busy)return;busy=true;const c=b.dataset.c;bub(c,1);const w=bub('typing…');await wait(650);if(!el.isConnected)return;w.remove();
   if(c==='/idea'){idea=I[n++%3];bub('Idea agent: '+idea)}if(c==='/draft')bub('Writing agent: '+(idea===I[0]?'“It was like that when I got here. A thread.”':idea===I[1]?'“08:00 nap. 12:00 bigger nap. Consistency is everything.”':'“Believe in yourself. Also, refill this.”'));
   if(c==='/image'){const k=document.createElement('canvas');A.draw(k,A.spec({hook:'secret'}),'1:1',2);k.style.cssText='width:200px;max-width:100%;height:auto;display:block;image-rendering:pixelated';k.setAttribute('role','img');k.setAttribute('aria-label','A generated post image');bub(k)}
   if(c==='/schedule')bub('Scheduling agent: Booked for 03:00. The audience is awake. So is she.');busy=false}))}});

/* ───── Medi AI ───── */
const H48=[[0,'Hour 0. A theme, a team and a very clean whiteboard.'],[6,'The whiteboard is no longer clean.'],[12,'First version of the idea. It does too much.'],[20,'Second version. It does one thing.'],[28,'Somebody says “what if we pivot”. Nobody makes eye contact.'],[36,'It works on one laptop. Do not move the laptop.'],[43,'Slides. Suddenly it is all slides.'],[48,'Hour 48. Hands off the keyboard.']];
Object.assign(V.medi,{w:720,html:()=>`${head('medi')}<p class="lead">Built for a Google ideathon with a 48-hour clock. A good reminder that a deadline is also a design tool.</p>
 <h3>Two days, one slider</h3><div class="lab"><canvas class="sky48" width="240" height="90" role="img" aria-label="Sky outside the window, changing with the hour"></canvas><label for="hr">Hour <b data-h>0</b> of 48</label><input id="hr" type="range" min="0" max="48" value="0"><p role="status" data-say style="min-height:3.2em"></p><div class="row" style="margin-top:8px"><button class="btn" data-play>Play the weekend</button></div><p class="note">How 48 hours tend to go, not a transcript.</p></div>${roll}`,
 mount(el){const $=Q(el),c=$('.sky48').getContext('2d'),r=$('#hr');let id=0;const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t|0),day=[143,240,230],ngt=[13,28,28];
  const pt=()=>{const h=+r.value,cl=(h+9)%24,d=Math.max(0,Math.sin((cl-6)/12*Math.PI));const k=mix(ngt,day,d);c.fillStyle=`rgb(${k})`;c.fillRect(0,0,240,90);const a=((cl+18)%24)/12,u=a%1,X=20+u*200,y=60-Math.sin(u*Math.PI)*46;c.fillStyle=a<1?'#ffc061':'#e8f6f3';c.fillRect(X-7|0,y-5|0,14,10);c.fillRect(X-5|0,y-7|0,10,14);c.fillStyle='#0a1717';c.fillRect(0,66,240,24);for(let i=0;i<14;i++){const bh=8+(i*37%22);c.fillRect(i*18,66-bh,15,bh);for(let j=0;j<3;j++)if(d<.35&&(i*5+j*3+(h>>2))%4){c.fillStyle='#ffc061';c.fillRect(i*18+3+j*4,66-bh+4,2,3);c.fillStyle='#0a1717'}}c.fillStyle='#2f5a57';c.fillRect(0,82,240,3);c.fillStyle='#25f4f4';c.fillRect(0,82,h*5,3);$('[data-h]').textContent=h;$('[data-say]').textContent=H48.filter(q=>q[0]<=h).pop()[1]};
  r.addEventListener('input',()=>{clearInterval(id);pt()});$('[data-play]').addEventListener('click',()=>{clearInterval(id);r.value=0;pt();id=setInterval(()=>{if(!el.isConnected)return clearInterval(id);r.value=+r.value+1;pt();if(+r.value>=48)clearInterval(id)},still?20:240)});pt()}});

/* quest log with room for the numbers */
V.quests.html=()=>`<h2 tabindex="-1">Quest log</h2><p class="lead">From ad creative to campaign launch, plus a few side quests. Every one has something to press.</p><ul class="qlist">${KOS.quests.map(q=>`<li><button data-open="${q.id}">${KOS.pix(q.icon)}<span><b>${q.name}</b><small>${q.short}</small></span><span class="num">${q.num}</span></button></li>`).join('')}</ul><div class="row"><button class="btn main" data-open="adforge">Open the Ad Forge</button><button class="btn" data-open="archives">Timeline archives</button></div>`;
})();
