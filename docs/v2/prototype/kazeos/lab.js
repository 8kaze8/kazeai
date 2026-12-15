/* Research Lab: a pile of posts on a bench, and a window that is made for reading. */
(function(){
const KOS=window.KOS,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),kebab=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

/* ── markdown, as much of it as the posts use ── */
const inline=s=>s.split(/(`[^`]+`)/).map(p=>p[0]==='`'&&p.length>1?`<code>${esc(p.slice(1,-1))}</code>`:esc(p)).join('')
 .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const markdown=src=>{const L=src.split('\n'),secs=[{h:'',id:'',b:[]}];let i=0;const put=h=>secs[secs.length-1].b.push(h);
 while(i<L.length){const l=L[i];let m;
  if(!l.trim()){i++;continue}
  if(m=/^## (.+)/.exec(l)){secs.push({h:m[1],id:kebab(m[1]),b:[]});i++;continue}
  if(m=/^### (.+)/.exec(l)){put(`<h3>${inline(m[1])}</h3>`);i++;continue}
  if(/^```/.test(l)){const c=[];i++;while(i<L.length&&!/^```/.test(L[i]))c.push(L[i++]);i++;put(`<pre tabindex="0"><code>${esc(c.join('\n'))}</code></pre>`);continue}
  if(l[0]==='|'){const r=[];while(i<L.length&&L[i][0]==='|')r.push(L[i++].replace(/^\||\|\s*$/g,'').split('|').map(c=>c.trim()));const[h,,...b]=r;put(`<table><thead><tr>${h.map(c=>`<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.map(r=>`<tr>${r.map((c,j)=>j?`<td>${inline(c)}</td>`:`<th scope="row">${inline(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`);continue}
  if(/^(- |\d+\. )/.test(l)){const ol=/^\d/.test(l),it=[];while(i<L.length&&L[i].trim()){if(/^(- |\d+\. )/.test(L[i]))it.push(L[i].replace(/^(- |\d+\. )/,''));else it[it.length-1]+=' '+L[i].trim();i++;
    if(i<L.length&&!L[i].trim()&&/^(- |\d+\. )/.test(L[i+1]||''))i++}put(`<${ol?'ol':'ul'}>${it.map(t=>`<li>${inline(t)}</li>`).join('')}</${ol?'ol':'ul'}>`);continue}
  const p=[];while(i<L.length&&L[i].trim()&&!/^(## |### |```|\|)/.test(L[i]))p.push(L[i++]);put(`<p>${inline(p.join(' '))}</p>`)}
 return secs.filter(s=>s.h||s.b.length)};
const front=t=>{const m=/^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(t),o={body:m[2]};m[1].split('\n').forEach(l=>{const k=l.indexOf(':'),v=l.slice(k+1).trim();o[l.slice(0,k)]=v[0]==='['?JSON.parse(v):v.replace(/^"(.*)"$/,'$1')});return o};

/* the shelf: finished posts come from content/blog, the three drafts are samples and say so */
const POSTS=KOS.posts=[...(KOS.postSources||[]).map(front).sort((a,b)=>a.date<b.date?1:-1),
 {slug:'talking-to-basil',title:'Talking to Basil: A customized GPT Agent',category:'AI Agents',tags:['#AI','#AGENTS'],sample:true},
 {slug:'hydro-lab-v2',title:'Hydro Lab v2.0: Switching to High-Pressure Aeroponics',category:'Home Lab',tags:['#HARDWARE','#BUILD'],sample:true},
 {slug:'desktop-environment-in-html',title:"Creating a 'Desktop Environment' in HTML/Tailwind",category:'Creative Technology',tags:['#DESIGN','#BUILD'],sample:true}];
const date=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const url=p=>location.href.split('#')[0]+'#lab/'+p.slug;
KOS.loot.push({id:'c8',quest:'scholar',curio:true,icon:'flask',name:'Scholar’s Bookmark',val:'Every chapter. Alba checked.',tier:'Learned',how:'Read a post, all of it',open:'lab'});

/* ── the pile ── */
const uniq=a=>[...new Set(a)];const F={cat:'',tag:''};
KOS.lab=root=>{
 const cats=uniq(POSTS.map(p=>p.category)),tags=uniq(POSTS.flatMap(p=>p.tags));
 root.innerHTML=`<div class="rl-lab">
 <div class="index"><h2>Research Lab</h2><p>Finished work gets a spine. Drafts are still held together with string.</p>
  <div class="by" role="group" aria-label="Filter by category">${['',...cats].map(c=>`<button data-cat="${esc(c)}" aria-pressed="${!c}"><span>${c||'Everything'}</span><b>${POSTS.filter(p=>!c||p.category===c).length}</b></button>`).join('')}</div>
  <div class="rl-tags" role="group" aria-label="Filter by tag">${tags.map(t=>`<button data-tag="${t}" aria-pressed="false">${t}</button>`).join('')}</div>
  <p class="found" role="status"></p></div>
 <div class="rl-bench"><ol class="pile">${POSTS.map((p,i)=>`<li style="--h:${p.sample?104:148}px;--in:${[0,5,1.5,7][i%4]}%;--out:${[0,1.5,6,0][i%4]}%"><button class="${p.sample?'loose':'bound'}" data-open="post-${p.slug}"><span class="tt">${esc(p.title)}</span><span class="mt">${p.sample?`<i>Draft, sample entry</i>`:`<time datetime="${p.date}">${date(p.date)}</time><i>${p.read_time}</i>`}<i>${p.category}</i></span><span class="tg">${p.tags.join(' ')}</span></button></li>`).join('')}</ol>
 <p class="none" hidden>The bench is empty. Alba did not do it. <button class="btn" data-cat="">Put everything back</button></p></div></div>`;
 const items=$$('.pile li',root),found=$('.found',root);
 const apply=()=>{let n=0;POSTS.forEach((p,i)=>{const on=(!F.cat||p.category===F.cat)&&(!F.tag||p.tags.includes(F.tag));if(on)n++;items[i].classList.toggle('off',!on);items[i].inert=!on});
  $$('.by [data-cat]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===F.cat));$$('[data-tag]',root).forEach(b=>b.setAttribute('aria-pressed',b.dataset.tag===F.tag));
  found.textContent=n===POSTS.length?`${n} on the bench, one of them finished.`:`${n} of ${POSTS.length} on the bench.`;$('.none',root).hidden=n>0};
 KOS.labFilter=(cat,tag)=>{F.cat=cat;F.tag=tag;apply()};
 root.addEventListener('click',e=>{const c=e.target.closest('[data-cat]'),t=e.target.closest('[data-tag]');if(c){if(c.classList.contains('btn'))F.tag='';F.cat=c.dataset.cat;apply()}if(t){F.tag=F.tag===t.dataset.tag?'':t.dataset.tag;apply()}});apply();
 /* the far wall: shelves nobody has dusted, drawn small and scaled up */
 const cv=document.createElement('canvas');cv.className='rl-wall';cv.setAttribute('aria-hidden','true');root.before(cv);const x=cv.getContext('2d'),paint=()=>{const r=cv.getBoundingClientRect(),W=cv.width=Math.ceil(r.width/4),H=cv.height=Math.ceil(r.height/4);if(!W||!H)return;let s=77;const R=()=>(s=s*16807%2147483647)/2147483647,g=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim(),
   bk=['--wall-1','--wall-2','--wall-3','--wall-4'].map(g),plank=g('--wall-plank'),jar=['--lilac','--mint','--cyan'].map(g);x.fillStyle=g('--deep');x.fillRect(0,0,W,H);const bot=H-7;
  for(let y=bot-34;y>-34;y-=34){x.fillStyle=plank;x.fillRect(0,y+30,W,3);let c=2;while(c<W){const k=R();
    if(k<.07){const w=10,h=14,q=jar[R()*3|0];x.fillStyle=bk[3];x.fillRect(c+3,y+30-h-3,4,2);x.fillRect(c,y+30-h,w,h);x.globalAlpha=.28;x.fillStyle=q;x.fillRect(c+1,y+30-h+5,w-2,h-6);x.globalAlpha=.6;x.fillRect(c+3,y+30-5-(R()*3|0),1,1);x.fillRect(c+6,y+30-8,1,1);x.globalAlpha=1;c+=w+3}
    else if(k<.16)c+=5+R()*12|0;
    else{const w=3+R()*5|0,h=15+R()*12|0;x.fillStyle=bk[R()*4|0];x.fillRect(c,y+30-h,w,h);x.fillStyle=plank;if(R()<.6)x.fillRect(c,y+30-h+3,w,1);if(R()<.4)x.fillRect(c,y+26,w,1);c+=w+(R()<.2?1:0)}}}
  x.fillStyle=plank;x.fillRect(0,bot,W,1)};
 paint();addEventListener('resize',paint);
 return{top:()=>items.find(i=>!i.classList.contains('off')),pile:$('.pile',root)}};

/* ── reading ── */
const CMD=new Set(['/','neofetch','sl','ls','donut','matrix','fire','pipes','aquarium','figlet hi | lolcat','hackkaze']);
const near=(p,d)=>{const q=POSTS[POSTS.indexOf(p)+d];return q?`<button data-open="post-${q.slug}" class="${d>0?'nx':''}"><small>${d<0?'Previous':'Next'} on the pile${q.sample?', draft':''}</small><b>${esc(q.title)}</b></button>`:'<span></span>'};
const meta=p=>`<p class="r-meta">${p.sample?'<span>Draft</span>':`<time datetime="${p.date}">${date(p.date)}</time><span>${p.read_time} read</span>`}<span>${p.category}</span></p>`;
const tagRow=p=>`<div class="rl-tags">${p.tags.map(t=>`<button data-lab-tag="${t}">${t}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const t=e.target.closest('[data-lab-tag]'),l=e.target.closest('[data-lab]');if(!t&&!l)return;if(t)KOS.labFilter('',t.dataset.labTag);KOS.open('lab')});

POSTS.forEach(p=>{const id='post-'+p.slug;
 if(p.sample){KOS.views[id]={title:p.title,icon:'quests',acc:'lilac',html:()=>`<div class="unbound"><svg viewBox="0 0 96 64" shape-rendering="crispEdges" aria-hidden="true"><path class="p3" d="M10 18h76v42H10z"/><path class="p2" d="M6 12h78v42H6z"/><path class="p1" d="M12 6h74v42H12z"/><path class="st" d="M46 2h4v62h-4zM2 26h92v4H2zM40 20h6v4h-6zM50 20h6v4h-6zM38 22h4v6h-4zM54 22h4v6h-4z"/><path class="pw" d="M66 38h8v5h-8zM64 35h3v3h-3zM68 33h4v3h-4zM73 35h3v3h-3z"/></svg>
  <p class="r-meta"><span>Draft</span><span>${p.category}</span></p><h2 tabindex="-1">${esc(p.title)}</h2><p class="lead">Coming soon. The pages under this string are blank.</p><p>This is a sample entry. It shows how a draft sits on the pile until somebody writes it. No date and no reading time, because there is nothing to read yet.</p>${tagRow(p)}
  <div class="row"><button class="btn main" data-open="post-${POSTS[0].slug}">Read a finished one</button><button class="btn" data-lab>Back to the pile</button></div></div>`};return}
 const secs=markdown(p.body),ch=secs.filter(s=>s.h),mins=parseInt(p.read_time);
 KOS.views[id]={title:p.title,icon:'flask',acc:'amber',read:true,html:()=>`<div class="rl-road"></div><article class="read"><header><h2 tabindex="-1" class="r-title">${esc(p.title)}</h2><p class="r-sub">${esc(p.subtitle)}</p>${meta(p)}${tagRow(p)}</header>
  <nav class="toc" aria-label="Contents"><button class="toc-b" aria-expanded="false"><span class="now">Contents</span></button><ol>${ch.map(s=>`<li><button data-to="${s.id}">${KOS.pix('paw')}<span>${inline(s.h)}</span></button></li>`).join('')}</ol></nav>
  <div class="prose">${secs.map(s=>`<section ${s.h?`id="s-${s.id}" data-sec="${s.id}"`:''}>${s.h?`<h3 tabindex="-1">${inline(s.h)}</h3>`:''}${s.b.join('')}</section>`).join('')}</div>
  <footer class="fin"><div class="sch"><span class="pix">${KOS.pix('flask')}</span><p role="status"></p></div><div class="share"><button class="btn main" data-copy>Copy the link</button><button class="btn" data-lab>Back to the pile</button><p role="status"></p></div><nav class="around" aria-label="Other posts">${near(p,-1)}${near(p,1)}</nav></footer></article>`,
 mount(el){const q=s=>$(s,el),toc=q('.toc'),secE=$$('[data-sec]',el),btn=$$('[data-to]',el),seen=new Set();
  /* commands in the text run in the real terminal */
  $$('.prose code',el).forEach(c=>{if(!CMD.has(c.textContent))return;const b=document.createElement('button');b.className='cmd';b.dataset.run=c.textContent;b.title='Run it in the terminal';b.append(c.cloneNode(true));c.replaceWith(b)});
  /* the bundle table can be looked at as bars */
  $$('.prose table',el).forEach(t=>{const rows=[...t.tBodies[0].rows].map(r=>{const v=r.cells[1].textContent;return{n:r.cells[0].textContent,v,k:parseFloat(v.replace(/[^\d.]/g,'')),add:v[0]==='+',f:r.cells[2].textContent}});if(rows.some(r=>!(r.k>0)))return;
   rows.forEach((r,i)=>r.at=r.add&&i?rows[i-1].k:0);const max=Math.max(...rows.map(r=>r.k+r.at)),f=document.createElement('figure'),bars=document.createElement('div');f.className='tbl';bars.className='bars';bars.hidden=true;
   bars.innerHTML=`<p>gzip size in KB, linear scale</p>`+rows.map(r=>`<div title="${esc(r.f)}"><span>${esc(r.n)}</span><i>${r.at?`<u style="width:${r.at/max*100}%"></u>`:''}<b style="--w:${Math.max(.4,r.k/max*100)}%"></b></i><em>${r.v}</em></div>`).join('');
   const sg=document.createElement('div');sg.className='seg';sg.setAttribute('role','group');sg.setAttribute('aria-label','Show sizes as');sg.innerHTML='<button aria-pressed="true">Table</button><button aria-pressed="false">Bars</button>';t.replaceWith(f);f.append(sg,t,bars);
   [...sg.children].forEach((b,i)=>b.addEventListener('click',()=>{[...sg.children].forEach((c,j)=>c.setAttribute('aria-pressed',i===j));t.hidden=!!i;bars.hidden=!i;bars.classList.remove('go');if(i){void bars.offsetWidth;bars.classList.add('go')}}))});
  /* Alba has an opinion about the second argument */
  const wrap=(txt,coat)=>{const w=document.createTreeWalker(q('.prose'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const i=n.data.indexOf(txt);if(i<0)continue;const r=n.splitText(i);r.splitText(txt.length);const b=document.createElement('span');b.className='coat';b.setAttribute('role','button');b.tabIndex=0;b.dataset.coat=coat;b.title='Show Alba';r.replaceWith(b);b.append(r);return}};
  wrap('"a black cat."','black');wrap('brown tabby with a white chest and a turquoise collar','tabby');let mood=0;
  const coat=k=>{const s=KOS.stage1,c=s&&s.cat;if(!c)return;clearTimeout(mood);const say=t=>s.fx(t,c.x-40,c.y-96*c.U),calm=()=>['sit','loaf','groom','sleep','pet','walk','angry'].includes(c.state);
   if(k==='black'){c.recoat('black');say('who is that?');mood=setTimeout(()=>{c.recoat('tabby');if(calm()&&!KOS.still)c.go('angry',1);say('No.')},2200)}else{c.recoat('tabby');if(calm()){c.petPose='sit';c.go('pet',2)}say('Correct.')}};
  /* contents, time left, chapters actually seen */
  let cur='';const now=q('.now'),status=q('.sch p');
  const tick=()=>{if(!el.clientHeight)return;const top=el.getBoundingClientRect().top,H=el.clientHeight;let c='';secE.forEach(s=>{if(s.getBoundingClientRect().top-top<H*.35)c=s.dataset.sec});if(el.scrollTop+H>el.scrollHeight-4&&secE.length)c=secE[secE.length-1].dataset.sec;
   if(c!==cur){cur=c;btn.forEach(b=>b.setAttribute('aria-current',b.dataset.to===c));now.textContent=c?secE.find(s=>s.dataset.sec===c).querySelector('h3').textContent:'Contents'}
   const pr=q('.prose'),a=pr.offsetTop,d=Math.max(0,Math.min(1,(el.scrollTop+H-a)/pr.offsetHeight)),m=Math.ceil(mins*(1-d));walk(d,m)};
  /* the road above the text. Scrolling walks it, skipping is done by eagle, and only a real reading drops the ring */
  const road=KOS.mordor(q('.rl-road'),{size:'thin',pct:false,name:'Reading progress',onArrive:()=>KOS.grant('scholar')});let far=0;
  const walk=(d,m)=>{if(road.arrived||el._done)return;const r=el.getBoundingClientRect(),miss=secE.some(s=>!seen.has(s.dataset.sec)&&s.getBoundingClientRect().bottom<r.top+60);
   if(d>=1&&seen.size===secE.length){el._done=true;road.set(1,'You made it to Mordor');const s=KOS.stage1;if(s&&!KOS.still)s.fx('You can read!',s.cat.x-60,s.cat.y-96*s.cat.U);return}
   const x=Math.min(.97,d*.97),t=d>=1?(miss?'By eagle. Doesn’t count.':'Nearly there'):`${Math.max(1,m)} min left to Mordor`,skip=miss&&x-far>.16;far=x;skip?road.fly(x,t):road.set(x,t)};
  const tell=()=>{const n=seen.size,N=secE.length;q('.sch').classList.toggle('got',n===N);status.innerHTML=n===N?'<b>Scholar</b>You read every chapter. The bookmark is in your bag.':`<b>${n} of ${N} chapters</b>Alba saw you skip. ${btn.filter(b=>!seen.has(b.dataset.to)).slice(0,1).map(b=>`<button data-to="${b.dataset.to}">Go back to “${b.textContent}”</button>`).join('')}`};
  const iv=setInterval(()=>{if(!el.isConnected)return clearInterval(iv);if(!el.clientHeight||document.hidden)return;const r=el.getBoundingClientRect(),n=seen.size;secE.forEach(s=>{if(seen.has(s.dataset.sec))return;const b=s.getBoundingClientRect();if(b.top<r.bottom-60&&b.bottom>r.top+60){if(s._in)seen.add(s.dataset.sec);s._in=true}else s._in=false});
   if(seen.size!==n){btn.forEach(b=>b.classList.toggle('seen',seen.has(b.dataset.to)));tell();tick()}},450);
  el.addEventListener('scroll',tick,{passive:true});requestAnimationFrame(tick);tell();
  const open=v=>{toc.classList.toggle('open',v);q('.toc-b').setAttribute('aria-expanded',v)};
  el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.coat){e.preventDefault();e.target.click()}});
  el.addEventListener('click',async e=>{const b=e.target.closest('button,[data-coat]');if(!b){if(!e.target.closest('.toc'))open(false);return}
   if(b.classList.contains('toc-b'))open(!toc.classList.contains('open'));
   if(b.dataset.to){open(false);const s=q('#s-'+b.dataset.to);el.scrollTop+=s.getBoundingClientRect().top-el.getBoundingClientRect().top-(innerWidth<=1000?100:56);s.querySelector('h3').focus({preventScroll:true})}
   if(b.dataset.run)KOS.emit('lab-run',b.dataset.run),KOS.runInTerminal(b.dataset.run,id,p.title);
   if(b.dataset.coat)coat(b.dataset.coat);
   if('copy'in b.dataset){const u=url(p),o=q('.share p');let ok=false;try{await navigator.clipboard.writeText(u);ok=true}catch{const t=document.createElement('textarea');t.value=u;t.style.cssText='position:fixed;opacity:0';el.append(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove();b.focus({preventScroll:true})}o.textContent=ok?'Link copied.':u}});
 }}});

/* every post has an address */
const hash=h=>{try{history.replaceState(null,'',h||location.pathname+location.search)}catch{}};
KOS.on('open',id=>{if(id.startsWith('post-'))hash('#lab/'+id.slice(5))});KOS.on('close',()=>{if(location.hash.startsWith('#lab/'))hash('')});
KOS.labStart=go=>{const m=/^#lab(?:\/(.+))?$/.exec(location.hash);if(!m)return;go(3,true);if(m[1]&&KOS.views['post-'+m[1]])KOS.open('post-'+m[1])};
})();
