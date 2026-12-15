/* KazeOS terminal: slash palette, highlighted input, pipes, and a few things that are not on the list.
   Everything it can open is also one click away elsewhere. */
(function(){
const KOS=window.KOS,hist=[];let saved=null;
const wait=ms=>new Promise(r=>setTimeout(r,KOS.still?20:ms)),pick=a=>a[Math.random()*a.length|0];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ── the command list. `ask` means it wants an argument, `hide` means you have to find it ── */
const CMD=[
 ['core','help','Show every command. Well, almost.'],['core','whoami','Who you are, and who I am'],['core','about','The short version of Kaze'],['core','ls','List things. Type it carefully.'],['core','quests','The projects, with numbers'],['core','open','Open a quest',{ask:'<quest>'}],['core','cv','Print the CV here'],['core','contact','Email, LinkedIn, GitHub'],['core','loot','What you have found so far'],['core','date','Date, plus the nearest meal'],['core','echo','Say it back. Good with pipes.',{ask:'<text>'}],['core','clear','Clean the screen'],['core','exit','Close the terminal'],
 ['art','neofetch','System info, with a cat'],['art','albasay','Alba says it for you',{ask:'[text]',opt:true}],['art','figlet','Big letters',{ask:'<text>'}],['art','lolcat','Rainbow. Pipe things into it.',{run:'figlet kazeos | lolcat'}],['art','fortune','One sentence of doubtful wisdom'],['art','donut','A donut, in 3D, in text'],['art','matrix','Digital rain. Also cmatrix.'],['art','fire','Warm your cursor'],['art','pipes','Plumbing as a screensaver'],['art','aquarium','Fish. And one spectator.'],['art','nyan','Alba, a box and a rainbow'],['art','walk','To Mordor, by progress bar',{ask:'[percent]',opt:true}],['art','sl','You meant ls'],
 ['play','feed alba','Fill the bowl'],['play','pet alba','Gently'],['play','roll d20','Throw the die'],['play','forge','Make an ad'],['play','laser','Toy: laser'],['play','yarn','Toy: yarn'],['play','nap','Quiet hours'],['play','wake','Open the whole world'],['play','calm','Put it back to sleep'],
 ['secrets','sudo','Ask for more power'],['secrets','rm -rf /','Please do not'],['secrets','vim','Enter. Never leave.'],
 ['secrets','love','Sheet A-01',{hide:'love'}],['secrets','hackkaze','Root access, sort of',{hide:'rootbadge'}],['secrets','speak friend','The sealed folder',{hide:'friend'}]
].map(([cat,name,desc,o={}])=>({cat,name,desc,...o}));
/* other rooms can hand the terminal a command */
KOS.runInTerminal=(c,from)=>{KOS.open('terminal');KOS.termGo(c,from)};
if(KOS.posts)CMD.splice(5,0,{cat:'core',name:'lab',desc:'The Research Lab, where posts live'});
const has=q=>KOS.loot.some(l=>l.quest===q&&KOS.state.loot.has(l.id));
const seen=()=>CMD.filter(c=>!c.hide||has(c.hide));
const ALIAS={cmatrix:'matrix',mordor:'walk',cowsay:'albasay',hack:'hackkaze',adforge:'forge','?':'help',inventory:'loot',':q':'exit',quit:'exit',emacs:'vim',lls:'sl',lsl:'sl',sls:'sl',l:'sl',s:'sl',man:'help'};
const KNOWN=new Set([...CMD.map(c=>c.name.split(' ')[0]),...Object.keys(ALIAS),'cat','cd','mellon','alba','q']);
const SHOWS=['donut','fire','pipes','matrix','aquarium','nyan','sl'];

/* ── highlighting, for the line you type and the lines you typed ── */
const hl=s=>{let first=true;return s.replace(/(\s+)|(\|)|("[^"]*"?|'[^']*'?)|([^\s|"']+)/g,(m,sp,pipe,str,w)=>{
 if(sp)return sp;if(pipe){first=true;return'<span class="y-op">|</span>'}if(str){first=false;return`<span class="y-str">${esc(str)}</span>`}
 if(first){first=false;const sl=w[0]==='/'&&w.length>1||w==='/'?'/':'',n=w.slice(sl.length).toLowerCase(),ok=KNOWN.has(n),may=!n||seen().some(c=>c.name.startsWith(n))||[...KNOWN].some(k=>k.startsWith(n));return(sl?'<span class="y-op">/</span>':'')+`<span class="${ok?'y-cmd':may?'':'y-bad'}">${esc(w.slice(sl.length))}</span>`}
 return`<span class="${/^\d+$/.test(w)?'y-num':/^-/.test(w)?'y-flag':'y-arg'}">${esc(w)}</span>`})};
const PROMPT='<span class="y-user">kaze@kazeos</span> <span class="y-path">~</span> <span class="y-op">%</span> ';
const find=n=>{n=(n||'').toLowerCase().replace(/[^a-z0-9]/g,'');if(!n)return null;const q=KOS.quests.find(q=>q.id===n||q.name.toLowerCase().replace(/[^a-z0-9]/g,'').includes(n));return q?q.id:{quests:'quests',about:'about',cv:'cv',contact:'contact',loot:'inventory',adforge:'adforge',timeline:'archives',mordor:'road',alba:'alba'}[n]||null};
const link=(id,t)=>`<button data-open="${id}">${t}</button>`;
const reach=()=>KOS.links.map(l=>`${(l.name+':').padEnd(11)}<a href="${l.href}" ${/^http/.test(l.href)?'target="_blank" rel="noopener"':''}>${l.text}</a>`).join('\n');
const CHIPS=['neofetch','donut','figlet hi | lolcat','sl','matrix','walk','aquarium','fire','nyan','albasay','pipes','fortune','feed alba','roll d20','help'];

KOS.views.terminal={title:'Terminal',icon:'terminal',focus:p=>p.querySelector('input').focus({preventScroll:true}),html:()=>`<div class="term-view"><div class="term-log" role="log" tabindex="0" aria-label="Terminal output"></div></div><div class="term-keys" role="group" aria-label="Suggested commands"><button data-pal aria-label="Show all commands">/</button>${CHIPS.map(c=>`<button data-c="${c}">${c}</button>`).join('')}</div><div class="term-in"><div class="pal" id="pal" role="listbox" aria-label="Commands" hidden></div><label for="cmd">${PROMPT.trim()}</label><div class="ed"><div class="ed-in" aria-hidden="true"><span class="ed-hl"></span><span class="ed-ghost"></span><i class="ed-cur"></i></div><input id="cmd" role="combobox" aria-expanded="false" aria-controls="pal" aria-autocomplete="list" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="160"></div></div>`,
 mount(el){const $=s=>el.querySelector(s),log=$('.term-log'),view=$('.term-view'),inp=$('input'),pal=$('.pal'),cur=$('.ed-cur'),hlE=$('.ed-hl'),ghost=$('.ed-ghost'),edIn=$('.ed-in');let hi=hist.length,busy=false,opts=[],sel=0,draft='';
  const down=()=>log.scrollTop=log.scrollHeight;
  const out=(h,c='')=>{const p=document.createElement('p');p.className=c;p.innerHTML=h;log.append(p);down();return p};
  /* art never wraps; how many characters fit is measured, not guessed */
  const cols=()=>{const p=out('0'.repeat(20),'art');p.style.display='inline-block';const w=p.getBoundingClientRect().width/20;p.remove();const s=getComputedStyle(log);return Math.floor((log.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight))/w)};
  const art=(t,c='')=>{const p=out('','art '+c);p.textContent=t;down();return p};
  const reveal=async(t,c)=>{const p=art('',c),ls=t.split('\n');p.style.minHeight=ls.length*1.2+'em';for(let i=1;i<=ls.length;i++){p.textContent=ls.slice(0,i).join('\n');down();if(!KOS.still)await wait(34)}p.style.minHeight='';return p};
  if(saved)log.innerHTML=saved;else out(`KazeOS 2.0, kernel: cat.\nType <button data-pal>/</button> for commands, or start with <button data-c="neofetch">neofetch</button>.`,'dim');down();

  /* ── the line editor ── */
  const paint=()=>{const v=inp.value,at=inp.selectionStart??v.length;hlE.innerHTML=hl(v);
   let g='';if(v&&!v.startsWith('/')&&at===v.length){const c=[...hist].reverse().find(h=>h.startsWith(v)&&h!==v)||seen().map(c=>c.name).find(n=>n.startsWith(v.toLowerCase())&&n!==v);if(c)g=c.slice(v.length)}
   const m=/^\/?(\w+) $/.exec(v),c=m&&seen().find(c=>c.name===m[1]&&c.ask);if(c)g=c.ask;ghost.textContent=g;ghost.dataset.hint=c?1:'';
   cur.style.left=at+'ch';edIn.style.transform=`translateX(${-inp.scrollLeft}px)`;cur.style.animation='none';void cur.offsetWidth;cur.style.animation=''};
  const set=v=>{inp.value=v;inp.setSelectionRange(v.length,v.length);palette();paint()};
  /* ── the slash palette ── */
  const close=()=>{pal.hidden=true;opts=[];inp.setAttribute('aria-expanded',false);inp.removeAttribute('aria-activedescendant')};
  const mark=n=>{if(!opts.length)return;sel=(n+opts.length)%opts.length;pal.querySelectorAll('[role=option]').forEach((e,i)=>{e.setAttribute('aria-selected',i===sel);if(i===sel){inp.setAttribute('aria-activedescendant',e.id);const a=e.offsetTop,b=a+e.offsetHeight;if(sel===0)pal.scrollTop=0;else if(a<pal.scrollTop+30)pal.scrollTop=a-30;else if(b>pal.scrollTop+pal.clientHeight)pal.scrollTop=b-pal.clientHeight+4}})};
  const palette=()=>{const v=inp.value;if(v[0]!=='/'||v.includes('|')||/^\/\S+ /.test(v)&&!seen().some(c=>c.name.includes(' ')&&c.name.startsWith(v.slice(1).toLowerCase())))return close();
   const q=v.slice(1).toLowerCase(),all=seen(),by=f=>all.filter(f);opts=q?[...new Set([...by(c=>c.name.startsWith(q)),...by(c=>c.name.includes(q)),...q.length>2?by(c=>c.desc.toLowerCase().includes(q)):[]])]:all;
   let last='';const left=CMD.filter(c=>c.hide&&!has(c.hide)).length;
   pal.innerHTML=(opts.map((c,i)=>{const h=!q&&c.cat!==last?`<div class="pal-h" role="presentation">${last=c.cat}${c.cat==='secrets'&&left?` <span>${left} more, not listed</span>`:''}</div>`:'',n=c.name.indexOf(q);return`${h}<div class="pal-o" role="option" id="po-${i}" data-i="${i}"><b>/${q&&n>=0?esc(c.name.slice(0,n))+'<u>'+esc(c.name.slice(n,n+q.length))+'</u>'+esc(c.name.slice(n+q.length)):esc(c.name)}${c.ask?` <em>${esc(c.ask)}</em>`:''}</b><span>${c.desc}</span></div>`}).join('')||'<div class="pal-h">Nothing on the list by that name. Enter runs it anyway.</div>')+'';
   pal.hidden=false;inp.setAttribute('aria-expanded',true);pal.scrollTop=0;mark(0)};
  const choose=(c,tab)=>{if(tab||c.ask&&!c.opt){set('/'+c.name+(c.ask?' ':''));if(!tab&&!KOS.small()||tab)inp.focus({preventScroll:true});else if(KOS.small())inp.focus();if(tab&&!c.ask)close();return}set('');close();go('/'+(c.run||c.name))};
  pal.addEventListener('pointerdown',e=>e.preventDefault());
  pal.addEventListener('click',e=>{const o=e.target.closest('[data-i]');if(o)choose(opts[o.dataset.i])});
  pal.addEventListener('pointermove',e=>{const o=e.target.closest('[data-i]');if(o&&+o.dataset.i!==sel){sel=+o.dataset.i;pal.querySelectorAll('[role=option]').forEach((x,i)=>x.setAttribute('aria-selected',i===sel))}});

  /* ── commands that are just text, and can therefore be piped ── */
  const TEXT={
   walk:a=>{const p=a===''||isNaN(parseFloat(a))?.62:Math.max(0,Math.min(1,parseFloat(a)/100));return KOS.mordor.plain(p,Math.max(6,Math.min(28,Math.floor(cols()*.93)-14)))+' — "'+KOS.mordor.quip(p)+'"'},
   fortune:()=>pick(KOS.fortunes),echo:(a,i)=>a||i||'',date:()=>new Date().toString().slice(0,24)+'. Roughly second breakfast.',
   whoami:()=>'You: a guest with good taste.\nMe: Kadir Zeyrek (Kaze). Creative Technologist & MarTech AI Engineer.\nProduct Brain, Developer Hands.',
   figlet:(a,i)=>KOS.figlet((a||i||'kazeos').slice(0,24),cols()),albasay:(a,i)=>KOS.albasay(a||i||pick(KOS.catLines),cols(),'o.o',!a&&!!i&&/[█▀▄]/.test(i)),
   ls:()=>'quests/  about  cv  contact  adforge*  loot/  sealed/  alba (in use)',neofetch:()=>INFO().map(([k,v])=>k?`${k}: ${v}`:v).join('\n')};
  const isArt=n=>n==='figlet'||n==='albasay';
  const strip=s=>s.replace(/^(["'])(.*)\1$/,'$2');
  const pipe=async parts=>{const p=parts.map(s=>{s=s.trim().replace(/^\//,'');const i=s.search(/\s|$/),n=s.slice(0,i).toLowerCase();return{n:ALIAS[n]||n,a:strip(s.slice(i).trim())}}),bowed=p[p.length-1].n==='lolcat';if(bowed)p.pop();
   if(p.length===1&&SHOWS.includes(p[0].n))return show(p[0].n,bowed);
   let t=null;for(const c of p){if(c.n==='lolcat')continue;if(!TEXT[c.n]){out(KNOWN.has(c.n)?`That pipe does not fit: ${esc(c.n)} is not a text command. Try “fortune | albasay | lolcat”.`:`${esc(c.n)||'nothing'}: command not found, so the pipe is dry.`,'bad');return}t=TEXT[c.n](c.a,t)}
   if(t===null)return out('lolcat wants something to read. Try “figlet hi | lolcat”.','dim');
   const a=p.some(c=>isArt(c.n)),e=a?await reveal(t,bowed?'bow':'hot'):out(esc(t),bowed?'bow':'');down();return e};

  /* ── shows ── */
  const show=async(n,rainbow)=>{const r=await KOS.playFx(n,{host:view,rainbow});if(r.by!=='end')out('^C','dim');out(r.bye,'dim');focus()};
  const focus=()=>{if(el.isConnected&&!el.hidden&&!KOS.small())inp.focus({preventScroll:true});down()};
  const INFO=()=>[['','kaze@kazeos'],['','-----------'],['OS','KazeOS 2.0'],['Kernel','cat'],['Host','Ankara'],['Shell','Creative Technologist'],['DE','MarTech AI Engineer'],['Uptime','years'],['Packages','n8n, MCP, Claude, fal.ai, Gemini, ElevenLabs'],['WM','Alba (moves windows by hand)'],['Display',`${innerWidth}x${innerHeight}, some glow`],['CPU','Product Brain'],['GPU','Developer Hands'],['Memory','14 layers, 565 tags'],['Cat','Alba']];
  const neofetch=async()=>{const small=cols()<74,logo=KOS.asciiAlba(small?26:34),p=out('','neo'),A=document.createElement('pre'),B=document.createElement('div');A.setAttribute('aria-hidden','true');p.append(A,B);
   /* on a phone, keep the cat in view instead of chasing the last line */
   const follow=()=>{if(small)log.scrollTop=p.offsetTop-log.offsetTop-34;else down()};
   const row=r=>{let h='',c=null,b='';const fl=()=>{if(b)h+=c?`<span class="n-${c}">${b}</span>`:b;b=''};r.forEach(([ch,k])=>{if(k!==c){fl();c=k}b+=ch});fl();return h+'\n'};
   const info=INFO().map(([k,v],i)=>k?`<b>${k}:</b> ${v}`:i?`<span class="dim">${v}</span>`:`<span class="y-user">${v}</span>`);A.style.minHeight=logo.length*1.2+'em';
   for(let i=0;i<Math.max(logo.length,info.length);i++){if(logo[i])A.insertAdjacentHTML('beforeend',row(logo[i]));if(info[i])B.insertAdjacentHTML('beforeend',`<div>${info[i]}</div>`);follow();if(!KOS.still)await wait(38)}
   B.insertAdjacentHTML('beforeend',`<div class="sw">${['line','cyan','mint','lime','amber','coral','rose','lilac','sky','ink'].map(c=>`<i style="background:var(--${c})"></i>`).join('')}</div>`);follow()};
  const albasay=async(a)=>{const t=a||pick(KOS.catLines),w=cols(),p=art(KOS.albasay(t,w),'hot');down();if(KOS.still)return;
   const full=KOS.wrapText(t,Math.max(12,Math.min(46,w-6))),n=full.join('').length;let k=0;const blank=full.map(l=>l.replace(/\S/g,' '));
   for(k=0;k<=n;k+=2){let c=k;const part=full.map(l=>{const o=l.slice(0,Math.max(0,c)).padEnd(l.length);c-=l.length;return o});const f=k%8<4?'o.o':'ooo';const W=Math.max(...full.map(l=>l.length));p.textContent=KOS.albasay(part.map(l=>l.padEnd(W)).join('\n'),w,f,true);await wait(26)}
   p.textContent=KOS.albasay(t,w);(async()=>{for(let i=0;i<2;i++){await wait(900+i*900);p.textContent=KOS.albasay(t,w,'-.-');await wait(130);p.textContent=KOS.albasay(t,w);}if(!busy)saved=log.innerHTML})()};

  /* ── walking to Mordor, in letters ── */
  const walk=async a=>{const n=parseFloat(a),end=isNaN(n)?1:Math.max(0,Math.min(1,n/100)),N=Math.max(6,Math.min(28,Math.floor(cols()*.93)-14)),p=out('','md-line'),T=Math.max(700,end*3400),t0=performance.now();
   const put=f=>{const h=`<span class="md-bar">${KOS.mordor.html(f,N)}</span> <q>— “${KOS.mordor.quip(f)}”</q>`;if(p._h!==h){p.innerHTML=p._h=h;down()}};
   /* he slows down at 99%, as tradition requires */
   if(!KOS.still)for(let k=0;k<1&&el.isConnected;){k=Math.min(1,(performance.now()-t0)/T);put(end*(end<1?1-Math.pow(1-k,2):k<.7?k/.7*.9:k<.92?.9+(k-.7)/.22*.09:k<1?.99:1));await wait(40)}
   put(end);if(end===1)out(`There is a <button data-open="road">scenic route</button> too.`,'dim')};

  /* ── hackkaze. Every value on the screen is invented, and says so ── */
  const PW=['alba_is_root_42','second_breakfast','feed_me_at_0500','hunter2_but_cat','you_shall_not_pw'];
  const hack=async force=>{out('SIMULATION. Every host, port and password below is made up.','dim');
   const s=KOS.session(view,{cls:'hackers',label:'hackkaze',foot:KOS.small()?'tap to abort':'any key to abort'}),box=document.createElement('div');box.className='hk';s.el.prepend(box);
   const ln=(h,c='')=>{const p=document.createElement('p');p.className=c;p.innerHTML=h;box.append(p);while(box.children.length>70)box.firstChild.remove();box.scrollTop=box.scrollHeight;return p};
   const n16=()=>(Math.random()*65536|0).toString(16).padStart(4,'0'),wide=()=>box.clientWidth>560;
   const dump=async n=>{for(let i=0;i<n;i++){const b=Array.from({length:wide()?8:4},n16);ln(`<span class="dim">0x${n16()}</span>  ${b.join(' ')}  <span class="hot">${pick(['..meow..','.kibble.','purr.exe','..n8n...','.box.box','=^.^=...'])}</span>`);await s.wait(34)}};
   const bar=async(t,ms,odd)=>{const p=ln(''),N=wide()?28:14,st=26;for(let i=0;i<=st;i++){const f=odd&&i>18&&i<23?.99:i/st;p.innerHTML=`${t}\n[<span class="cy">${'#'.repeat(Math.round(f*N))}</span>${'.'.repeat(N-Math.round(f*N))}] ${String(Math.round(f*100)).padStart(3)}%`;box.scrollTop=box.scrollHeight;await s.wait(ms/st+(odd&&i>18&&i<23?160:0))}return p};
   let r=0,fail=false;
   try{
    const t=ln('');for(const c of'Initializing exploit...'){t.textContent+=c;await s.wait(30)}await s.wait(260);ln('target: kaze@kazeos <span class="dim">(fictional, like most targets)</span>');await s.wait(300);ln('scanning ports');
    for(const[a,b,c]of[['22/tcp','open','ssh, guarded by cat'],['80/tcp','open','you are standing in it'],['1337/tcp','filtered','treat jar'],['5678/tcp','open','25+ workflows, all awake'],['9999/tcp','closed','litter box. do not scan']]){await s.wait(190);ln(`${a.padEnd(9)} <span class="${b==='open'?'ok':b==='closed'?'bad':'hot'}">${b.padEnd(8)}</span> ${c}`)}
    await s.wait(260);await bar('bypassing firewall',700);await dump(9);await bar('bypassing the purr-wall',900,true);await dump(3);
    const wp=ln(''),wn=wide()?28:14;for(let i=0;i<=wn;i++){wp.innerHTML='walking to the mainframe\n'+KOS.mordor.html(i/wn,wn);box.scrollTop=box.scrollHeight;await s.wait(1100/wn)}await s.wait(220);
    r=force||1+Math.floor(Math.random()*20);const d=ln('stealth check: d20 → ');const b=document.createElement('b');d.append(b);for(let i=0;i<12;i++){b.textContent=1+Math.random()*20|0;await s.wait(45+i*9)}b.textContent=r;b.className=r===1?'bad':'hot';await s.wait(600);
    if(r===1){fail=true;KOS.emit('router');s.el.classList.add('cut');ln('signal lost','bad');await s.wait(350);ln('NO CARRIER','bad');await s.wait(1100)}
    else{
     const pw=pick(PW),A='abcdefghijklmnopqrstuvwxyz0123456789_#$%&@',p=ln('cracking password (dummy)'),g=document.createElement('div');g.className='slots';g.style.setProperty('--n',pw.length);g.innerHTML=[...pw].map(()=>'<i></i>').join('');box.append(g);box.scrollTop=box.scrollHeight;const order=[...pw].map((_,i)=>i).sort(()=>Math.random()-.5),lock=new Set(),c=[...g.children];
     for(let k=0;k<order.length;k++){for(let j=0;j<(k<2?9:5);j++){c.forEach((e,i)=>{if(!lock.has(i))e.textContent=pick(A)});await s.wait(38)}const i=order[k];lock.add(i);c[i].textContent=pw[i];c[i].className='on'}
     c.forEach((e,i)=>e.textContent=pw[i]);p.innerHTML=`password found: <b class="hot">${pw}</b> <span class="dim">(dummy. it opens nothing)</span>`;await s.wait(900);await dump(3);
     const f=document.createElement('pre');f.className='fig';f.textContent=KOS.figlet('access granted',Math.floor(KOS.small()?(box.clientWidth-28)/7.8:(box.clientWidth-40)/8.4));box.append(f);box.scrollTop=box.scrollHeight;await s.wait(1700);
     /* and then somebody walks across the keyboard */
     const k=ln('','cy');s.el.insertAdjacentHTML('beforeend',`<div class="paw">${KOS.pix('paw')}</div>`);await s.wait(380);for(const ch of'asdfghjkl;;;;;;;;;;;;;;;;;;;;'){k.textContent+=ch;box.scrollTop=box.scrollHeight;await s.wait(36)}await s.wait(500)}
    s.stop('end')}catch(e){if(e!==KOS.STOP)throw e}
   const d=await s.done;if(d.by!=='end'){out('^C','dim');out(`Trace cleared. Nobody saw you. There is also a front door: ${link('contact','contact')}.`,'dim');focus();return}
   if(fail){out('d20 → 1. Connection lost.','bad');out('ERROR: Alba unplugged the router.','hot');out('She needed the socket for her heated blanket. <button data-c="hackkaze">Try again</button>');focus();return}
   out(`d20 → ${r}. ACCESS GRANTED`,'ok');const q=out('','hot');for(const c of'...just kidding. You can’t hack Kaze. But you can hire him.'){q.textContent+=c;if(!KOS.still)await wait(26)}
   art(KOS.albasay('That was my keyboard.',cols()),'hot');out(reach());out(`${link('contact','Open contact')}   ${link('cv','Open the CV')}`);KOS.grant('rootbadge');KOS.party&&KOS.party();focus()};

  const run=async raw=>{const s0=raw.trim();out(PROMPT+hl(raw),'in');if(!s0)return;if(hist[hist.length-1]!==s0)hist.push(s0);hi=hist.length;
   const s=s0.replace(/^\/(?=\S)/,'');if(s.includes('|'))return pipe(s.split('|'));
   const i=s.search(/\s|$/),a0=s.slice(0,i).toLowerCase(),a=a0==='s'&&!/^s\s+l$/i.test(s)?'s?':a0==='l'&&!/^l(\s+s)?$/i.test(s)?'l?':ALIAS[a0]||a0,rest=strip(s.slice(i).trim()),arg=rest.toLowerCase();
   if(SHOWS.includes(a)){if(a==='sl')out('ls? No. Train.','dim');return show(a)}
   if(a==='help'){['core','art','play','secrets'].forEach(k=>{const v=seen().filter(c=>c.cat===k);out(`<span class="hot">${k}</span><span>${v.map(c=>`<button data-c="${c.run&&c.name!=='lolcat'?c.run:c.ask&&!c.opt?'':c.name}" ${c.ask&&!c.opt?`data-fill="${c.name} "`:''}>${c.name}</button>`).join(' ')}</span>`,'hp')});const n=CMD.filter(c=>c.hide&&!has(c.hide)).length;out(`Type / for the menu. Tab completes, arrows remember, pipes work: “fortune | albasay | lolcat”.${n?` ${n} command${n>1?'s are':' is'} missing from this list on purpose.`:' You found every secret.'}`,'dim')}
   else if(a==='neofetch')await neofetch();
   else if(a==='albasay')await albasay(rest);
   else if(a==='figlet'){if(!rest)out('figlet needs a word. Using a good one.','dim');if(rest.length>24)out('Alba stopped reading after 24 letters.','dim');const t=TEXT.figlet(rest);t?await reveal(t,'cy'):out('Those letters are not in the box. Try plain ones.','bad')}
   else if(a==='walk')await walk(rest);
   else if(a==='lolcat')await pipe(['figlet kazeos','lolcat']);
   else if(a==='fortune'||a==='echo')out(esc(TEXT[a](rest)),a==='fortune'?'hot':'');
   else if(a==='love')await KOS.love(el),out('// drawing saved. rev: forever','y-com'),focus();
   else if(a==='hackkaze'){if(a0==='hack')out('hack → hackkaze','dim');await hack(+arg>0&&+arg<21?+arg|0:0)}
   else if(a==='whoami')out(`${esc(TEXT.whoami())} ${link('about','More')}`);
   else if(a==='ls'&&arg.startsWith('loot')||a==='loot'){out(`${KOS.state.loot.size} of ${KOS.loot.length} found. ${link('inventory','Open the bag')}`,'ok');KOS.loot.filter(l=>KOS.state.loot.has(l.id)).forEach(l=>out(`${l.name}  <span class="dim">${l.val}</span>`))}
   else if(a==='quests'||a==='ls'&&/quest/.test(arg))out(KOS.quests.map(q=>`${link(q.id,q.id)}${' '.repeat(9-q.id.length)}<span class="dim">${q.name}. ${q.num}</span>`).join('\n'));
   else if(a==='ls')out(`${link('quests','quests/')}  ${link('about','about')}  ${link('cv','cv')}  ${link('contact','contact')}  ${link('adforge','adforge*')}  ${link('inventory','loot/')}  ${link('friend','sealed/')}  <span class="dim">alba (in use)</span>`);
   else if(a==='cv'||a==='cat'&&arg==='cv')out(`KADIR ZEYREK (KAZE)
Dec 2025 – now  AI Automation Developer, NativeMinds (kitUP)
2025            AI Product Manager, OBK Automation
2021 – 2025     Co-founder and TPM, TradeWizz
Earlier         Co-founder, Albatros Caravan. Project Director, ADABTE
Stage           n8n × fal Meetup İzmir, Oct 2026. n8n workshop İzmir, May 2026
${link('cv','Open the full CV')}   <a href="/cv.pdf">cv.pdf</a>`);
   else if(a==='contact'||a==='cat'&&arg==='contact')out(reach());
   else if(a==='about'||a==='cat'&&arg==='about')out(`I’ve taught agents to write ads, read dashboards and launch campaigns. Writing this, I did myself. Mostly. ${link('about','More')}`);
   else if(a==='cat'&&(arg==='alba'||!arg))art(KOS.albasay('You asked for a cat.',cols()),'hot');
   else if(a==='cat'||a==='open'||a==='cd'){const id=find(arg);if(id){out(`Opening ${esc(arg)}…`,'ok');await wait(160);KOS.open(id)}else out(`${a}: ${esc(arg)||'nothing'}: you shall not pass. Try “quests”.`,'bad')}
   else if(a==='feed')out(KOS.feed()?'Kibble away. Look up.':'She is already eating. Give her a second.','ok');
   else if(a==='pet'){KOS.stage1.cat.pet();out('prrr','ok')}
   else if(a==='roll'){const n=+((/^d?20 (\d+)$/.exec(arg)||[])[1]);if(n>=1&&n<=20)out('A loaded die. Noted.','dim');const v=await KOS.throwDie(n>=1&&n<=20?n:0);if(v)out(`d20 → ${v}${v===20?'. Critical success!':v===1?'. Critical failure.':'. '+KOS.noteFor(v)}`,v===20?'hot':v===1?'bad':'ok')}
   else if(a==='wake'){KOS.w.wakeAll();out('The whole world is open. Close this window to look at it.','ok')}
   else if(a==='calm'){KOS.w.calmDown();out('Shh.','ok')}
   else if(['laser','yarn','nap'].includes(a)){KOS.setToy(a);out(a==='nap'?'Quiet hours.':`Toy: ${a}. Alba is interested.`,'ok')}
   else if(a==='forge')KOS.open('adforge');
   else if(a==='lab'&&KOS.posts){out(KOS.posts.map(p=>`${link('post-'+p.slug,esc(p.title))}  <span class="dim">${p.sample?'draft, sample':p.read_time}</span>`).join('\n'));out(link('lab','Go down to the lab'),'dim')}
   else if(a==='date')out(TEXT.date());
   else if(a==='clear')log.replaceChildren();
   else if(a==='exit'){saved=log.innerHTML;KOS.close()}
   else if(a==='q')out('Nothing is running. You are safe.','dim');
   else if(a==='vim')out('We both know you would never get out. Type :q to practise.','dim');
   else if(a==='sudo'){out('Alba is the root user.','hot');out('She has reviewed your request and is now sitting on it.','dim');KOS.grant('hacker')}
   else if(a==='rm'&&/rf/.test(arg)){for(const f of['/usr/share/patience','/etc/plans/2027','/home/kaze/unfinished-side-projects','/var/log/who-did-this']){out(`removed ${f}`,'bad');await wait(260)}KOS.emit('rmrf');await wait(300);out('rm: cannot remove ‘/alba’: device or resource is asleep','hot');await wait(400);out('Rolling back. Durable workflows, remember?','ok');KOS.grant('hacker')}
   else if(a==='speak'||a==='mellon'){if(a==='mellon'||/friend|mellon/.test(arg)){KOS.state.door=true;out('The stone moves.','ok');await wait(350);KOS.open('friend')}else out('Speak what, exactly?')}
   else if(a==='alba')out('mrrp?','hot');
   else out(`${esc(a0)}: command not found. Alba may have eaten it. Try <button data-c="help">help</button>.`,'bad')};
  const go=async c=>{if(busy)return;busy=true;el.classList.add('busy');try{await run(c)}finally{busy=false;el.classList.remove('busy');saved=log.innerHTML}};
  KOS.termGo=(c,from)=>{if(busy)return;if(from)out(`Sent from the Research Lab. ${link(from,'Back to the post')}`,'dim');if(c==='/'){set('/');KOS.small()||inp.focus({preventScroll:true})}else{if(inp.value)set('');go(c)}};
  el.addEventListener('click',e=>{if(e.target.closest('[data-pal]')){if(pal.hidden){set('/');KOS.small()||inp.focus({preventScroll:true})}else{set('')}return}
   const f=e.target.closest('[data-fill]');if(f){set(f.dataset.fill);inp.focus({preventScroll:true});return}
   const b=e.target.closest('[data-c]');if(b){if(inp.value)set('');go(b.dataset.c);return}if(!e.target.closest('.pal,.term-in')&&!pal.hidden)set('')});
  log.addEventListener('click',e=>{if(!KOS.small()&&!e.target.closest('button,a')&&!String(getSelection()))inp.focus({preventScroll:true})});
  ['input','keyup','click','select','focus','scroll'].forEach(n=>inp.addEventListener(n,()=>{if(n==='input')palette();paint()}));
  inp.addEventListener('keydown',e=>{const open=!pal.hidden,k=e.key;
   if(e.isComposing)return;
   if(open&&k==='Escape'){e.preventDefault();e.stopPropagation();close();return}
   if(open&&opts.length&&(k==='ArrowDown'||k==='ArrowUp')){e.preventDefault();mark(sel+(k==='ArrowDown'?1:-1));return}
   if(open&&opts.length&&k==='Tab'&&!e.shiftKey){e.preventDefault();choose(opts[sel],true);return}
   if(k==='Enter'){e.preventDefault();const v=inp.value;if(open&&opts.length){const ex=opts.find(c=>'/'+c.name===v.trim().toLowerCase());choose(ex||opts[sel]);return}close();set('');go(v)}
   else if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();if(hi===hist.length)draft=inp.value;hi=Math.max(0,Math.min(hist.length,hi+(k==='ArrowUp'?-1:1)));inp.value=hist[hi]??draft;inp.setSelectionRange(160,160);close();paint()}
   else if((k==='Tab'&&!e.shiftKey||k==='ArrowRight'&&inp.selectionStart===inp.value.length)&&ghost.textContent&&!ghost.dataset.hint){e.preventDefault();set(inp.value+ghost.textContent)}
   else if(e.ctrlKey&&k==='c'&&inp.selectionStart===inp.selectionEnd){e.preventDefault();out(PROMPT+hl(inp.value)+'^C','in');set('')}
   else if(e.ctrlKey&&k==='l'){e.preventDefault();log.replaceChildren()}});
  document.fonts.ready.then(paint);paint();
 }};
})();
