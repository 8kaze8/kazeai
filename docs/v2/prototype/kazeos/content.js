/* KazeOS content: every fact on the site lives here. Edit once, all three directions update. */
(function(){
const KOS=window.KOS=window.KOS||{};

/* ── one pixel icon family: # = solid, + = half tone, 12×12 ── */
const PIX={
quests:["............",".##########.",".#........#.","..#.####.#..","..#......#..","..#.###..#..","..#......#..","..#.####.#..","..#......#..",".#.......##.",".##########.","............"],
about:["............","...######...","..#......#..","..#.#..#.#..","..#......#..","..#..##..#..","...######...","..##++++##..",".#++++++++#.",".#++++++++#.",".##########.","............"],
cv:["............","..#######...","..#....###..","..#.##...#..","..#......#..","..#.####.#..","..#......#..","..#.####.#..","..#......#..","..#.##...#..","..########..","............"],
contact:["............","............",".##########.",".##......##.",".#.#....#.#.",".#..#..#..#.",".#...##...#.",".#.+....+.#.",".#+......+#.",".##########.","............","............"],
folder:["............",".####.......",".#..######..",".#.......##.",".##########.",".#++++++++#.",".#++++++++#.",".#+++##+++#.",".#+++##+++#.",".#++++++++#.",".##########.","............"],
forge:["............","......###...",".....#####..","......###...","......#.....","............",".##########.","..########++",".....####...",".....####...","...########.","............"],
dna:["..#......#..","..##....##..","...#++++#...","....#..#....",".....##.....","....#..#....","...#++++#...","..##....##..","..#......#..","..##++++##..","...#....#...","....####...."],
mcp:["....####....","...#....#...","...#.##.#...","...#....#...","....####....","..+..##..+..",".+...##...+.",".###.##.###.",".#.######.#.",".###.##.###.","....####....","............"],
watch:["............","............","...######...","..#......#..",".#..####..#.","#..##++##..#","#..##++##..#",".#..####..#.","..#......#..","...######...","............","............"],
leanbot:["............",".##########.",".#........#.",".#.##..##.#.",".#.##..##.#.",".#........#.",".#..####..#.",".#........#.",".##########.","...##.......","..##........","............"],
mimario:[".....##.....","...######...",".##########.","............","..##.##.##..","..##.##.##..","..##.##.##..","..##.##.##..","..##.##.##..","............",".##########.","############"],
social:["............","..........##","........####","......##.##.","....##..##..","..##...###..","####..#.##..","...###..##..","....#.+.#...","....##.##...","....#...#...","............"],
medi:["............","....####....","....#++#....","....#++#....",".####++####.",".#++++++++#.",".#++++++++#.",".####++####.","....#++#....","....#++#....","....####....","............"],
door:["...######...","..#++++++#..",".#+#++++#+#.",".#++++++++#.",".#++#++#++#.",".#+++##+++#.",".#+++##+++#.",".#++#++#++#.",".#++++++++#.",".#++++++++#.",".##########.","............"],
d20:[".....##.....","...##++##...",".##.#..#.##.",".#..#..#..#.",".#.#....#.#.",".##......##.",".#.######.#.",".#..#..#..#.",".#...##...#.",".##..##..##.","...##++##...",".....##....."],
loot:["............","............","..########..",".#++++++++#.",".#++++++++#.",".####..####.",".#..####..#.",".#...##...#.",".#........#.",".#........#.",".##########.","............"],
x:["............","............","..##....##..","..###..###..","...######...","....####....","....####....","...######...","..###..###..","..##....##..","............","............"],
laser:["............","....+..+....","............",".+..####..+.","...######...","...######...","...######...",".+..####..+.","............","....+..+....","............","............"],
yarn:["............","...#####....","..#.+.+.#...",".#.+.+.+.#..",".#+.+.+.+#..",".#.+.+.+.#..",".#+.+.+.+#..","..#.+.+.#...","...######...",".........##.","..#####...#.","......####.."],
nap:["............",".######.....",".....#......","....#.......","...#........","..#.........",".######.....",".......####.",".........#..","........#...",".......####.","............"]
};
KOS.pix=(n,extra='')=>{const m=PIX[n]||PIX.quests;let a='',b='';m.forEach((r,y)=>[...r].forEach((c,x)=>{const s=`M${x} ${y}h1v1h-1z`;if(c==='#')a+=s;if(c==='+')b+=s}));
  return `<svg class="od-icon ${extra}" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${a}"/><path fill="currentColor" opacity=".45" d="${b}"/></svg>`};

Object.assign(PIX,{
flask:["............","...######...","....#..#....","....#..#....","....#..#....","...#....#...","..#..+...#..","..#++++++#..",".#++++#+++#.",".#++#+++++#.",".##########.","............"],
paw:["............","...##..##...","...##..##...",".##......##.",".##.####.##.","...######...","..########..","..########..","..###..###..","............","............","............"],
bowl:["............","....+.+.....","...+.+.+.+..","..+.+.+.+.+.",".##########.","..########..","..##.##.##..","..########..","...######...","............","............","............"],
terminal:["............",".##########.",".#........#.",".#.#......#.",".#..#.....#.",".#...#....#.",".#..#.....#.",".#.#..###.#.",".#........#.",".##########.","............","............"],
adforge:[".##########.",".#........#.",".#...#....#.",".#..###...#.",".#.#####..#.",".#..###...#.",".#...#..+.#.",".#.....+++#.",".#......+.#.",".#........#.",".##########.","............"],
moon:["............","....####....","..####......",".####.......",".###........",".###........",".###........",".####....#..","..########..","....####....","............","............"],
desk:["............",".##########.",".#........#.",".#........#.",".#........#.",".#........#.",".##########.",".....##.....","...######...","............","............","............"]});
/* ── the only contact details on the site ── */
KOS.links=[
 {name:'Email',text:'hey@kazeai.dev',href:'mailto:hey@kazeai.dev',icon:'contact'},
 {name:'LinkedIn',text:'linkedin.com/in/kadir-zeyrek',href:'https://www.linkedin.com/in/kadir-zeyrek',icon:'about'},
 {name:'GitHub',text:'github.com/8kaze8',href:'https://github.com/8kaze8',icon:'folder'},
 {name:'CV as PDF',text:'cv.pdf',href:'/cv.pdf',icon:'cv'}];
/* ── quests ── */
const Q=KOS.quests=[
 {id:'forge',icon:'forge',name:'The Creative Factory',where:'NativeMinds, kitUP. Active since December 2025',short:'A brief goes in. Finished ads come out.',num:'13 pipelines'},
 {id:'dna',icon:'dna',name:'Creative DNA',where:'NativeMinds',short:'Teaching a machine why an ad works.',num:'1.42M tags'},
 {id:'mcp',icon:'mcp',name:'The Summoning Circle',where:'NativeMinds. Company knowledge over MCP',short:'Five servers, one conversation.',num:'~90K calls a month'},
 {id:'watch',icon:'watch',name:'The Watchtower',where:'NativeMinds. Performance agents',short:'Agents that read the numbers at night.',num:'5.7% to 1.8% errors'},
 {id:'leanbot',icon:'leanbot',name:'LeanBot',where:'OBK Automation, 2025',short:'E-commerce support with several agents.',num:'12 h to 3 s'},
 {id:'mimario',icon:'mimario',name:'Mimario',where:'Project',short:'Ask the building code a question.',num:'RAG'},
 {id:'social',icon:'social',name:'Social Media Agent',where:'Project',short:'A content team you run from Telegram.',num:'Multi-agent'},
 {id:'medi',icon:'medi',name:'Medi AI',where:'Google ideathon',short:'One idea, one weekend, no sleep.',num:'48 hours'}
];
KOS.loot=[
 {id:'l1',quest:'forge',name:'Hammer of Thirteen Pipelines',val:'13 pipelines, written solo',tier:'Epic'},
 {id:'l2',quest:'dna',name:'Codex of 565 Runes',val:'1.42M tags on 50K+ creatives',tier:'Legendary'},
 {id:'l3',quest:'mcp',name:'Horn of Summoning',val:'~90K agent calls a month',tier:'Legendary'},
 {id:'l4',quest:'watch',name:'Boots of Haste',val:'Dashboard: 9 s to 0.7 s',tier:'Rare'},
 {id:'l5',quest:'watch',name:'Ward against Failure',val:'Error rate: 5.7% to 1.8%',tier:'Rare'},
 {id:'l6',quest:'leanbot',name:'Quickened Tongue',val:'Replies: 12 hours to 3 seconds',tier:'Epic'},
 {id:'l7',quest:'mimario',name:'Scroll of Regulations',val:'Building code, in plain answers',tier:'Uncommon'},
 {id:'l8',quest:'social',name:'Paper Plane of Command',val:'A content crew run from Telegram',tier:'Uncommon'},
 {id:'l9',quest:'medi',name:'Hourglass, Two Days',val:'48-hour Google ideathon',tier:'Uncommon'},
 {id:'l10',quest:'friend',name:'Alba’s Trust',val:'Not a metric. Harder to earn.',tier:'Mythic'}
];
KOS.notes=[
 [1,'Critical miss. Alba sat on the keyboard. The workflow resumed from its last checkpoint anyway.'],
 [4,'218 overnight incidents walked into a triage agent. 16 jobs walked out.'],
 [7,'More than 25 n8n workflows run in production. They add up to over 450 nodes.'],
 [10,'“Storyboard to Video” was taught at İzmir’s first official n8n workshop, in May 2026.'],
 [13,'Creative DNA reads a whole video for about $0.07.'],
 [16,'Designers and UA managers produce, upload, analyse and publish ads without leaving the chat.'],
 [19,'134 people registered for the n8n × fal Meetup in İzmir. Kaze was on stage.'],
 [20,'Natural 20. You may now pet the cat. (You always could.)']
];
KOS.noteFor=n=>KOS.notes.find(([m])=>n<=m)[1];

const facts=a=>`<dl class="facts">${a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const back=`<button class="back noprint" data-open="quests">← All quests</button>`;
const roll=`<div class="roll"><canvas width="192" height="192" aria-hidden="true"></canvas><button class="btn" data-roll>Roll for a bonus note</button><p aria-live="polite" class="meta">Nothing is locked behind this die. It just likes being thrown.</p></div>`;
const head=id=>{const q=Q.find(x=>x.id===id);return `${back}<h2 tabindex="-1">${q.name}</h2><p class="meta">${q.where}</p>`};

const STAGES=[
 ['Brief','A designer or a UA manager describes the ad in chat. That conversation is the interface.'],
 ['Create','Pipelines turn the brief into finished video and static ads. fal.ai, Gemini, ElevenLabs, MiniMax and Pixabay each sit behind their own MCP server.'],
 ['Check','Brand rules and compliance are part of the pipeline, so an ad is inside the lines before anyone sees it.'],
 ['Tag','Creative DNA labels the result across 14 layers and 565 possible tags, for about $0.07 a video.'],
 ['Launch','Upload and publish through the Meta, TikTok and Google Ads APIs, still from the same chat.'],
 ['Read','Performance agents read campaign data, pick out winners and catch creative fatigue. Then it is time for the next brief.']
];

const V=KOS.views={
quests:{title:'Quest log',icon:'quests',w:720,html:()=>`<h2 tabindex="-1">Quest log</h2><p class="lead">From ad creative to campaign launch, plus a few side quests.</p>
 <ul class="qlist">${Q.map(q=>`<li><button data-open="${q.id}">${KOS.pix(q.icon)}<span><b>${q.name}</b><small>${q.short}</small></span><span class="num">${q.num}</span></button></li>`).join('')}</ul>`},

forge:{quest:1,title:'The Creative Factory',icon:'forge',w:860,html:()=>`${head('forge')}
 <p class="lead">kitUP has more than 37 million users, and it needs a lot of ads. I build the in-house platform that takes a brief and returns finished video and static creative, around the clock.</p>
 <h3>Run one yourself</h3>
 <ol class="pipe">${STAGES.map((s,i)=>`<li><button data-stage="${i}" aria-pressed="${i===0}"><span class="n">${i+1}</span><span class="nm">${s[0]}</span></button></li>`).join('')}</ol>
 <p class="pipe-say" aria-live="polite">${STAGES[0][1]}</p>
 <p class="pipe-log" role="status">Ready. This is a toy model of the real thing.</p>
 <div class="row" style="margin-top:0"><button class="btn main" data-go>Send a brief</button><button class="btn bad" data-kill disabled>Pull the plug</button></div>
 <h3>What is real</h3>
 ${facts([['13 pipelines','All written by me, from brief to finished ad.'],['24/7','Durable workflows. Crash-safe and resumable, which is why pulling the plug above is not dramatic.'],['3 platforms','Meta, TikTok and Google Ads, through their APIs.'],['25+ workflows','In production on n8n, with over 450 nodes.']])}
 <div class="row"><button class="btn" data-open="dna">Creative DNA</button><button class="btn" data-open="mcp">The MCP layer</button><button class="btn" data-open="watch">Performance agents</button></div>${roll}`,mount:mountPipe},

dna:{quest:1,title:'Creative DNA',icon:'dna',w:760,html:()=>`${head('dna')}
 <p class="lead">“This ad works” is not useful until you can say why. Creative DNA is a taxonomy of 14 layers and 565 tags, and Gemini applies it to every creative.</p>
 <h3>All 565 tags, one square each</h3><canvas class="dots" role="img" aria-label="565 small squares, one for each tag in the taxonomy"></canvas>
 <h3>What does it cost to read an ad library?</h3>
 <div class="slide"><label for="vids">Videos to tag: <b data-n>10,000</b></label><input id="vids" type="range" min="500" max="50000" step="500" value="10000"><output for="vids">≈ $700</output><p class="meta">At about $0.07 a video.</p></div>
 <h3>So far</h3>${facts([['1.42M','Tags applied'],['50K+','Creatives read'],['14 × 565','Layers, and the tags they hold between them']])}${roll}`,mount:mountDna},

mcp:{quest:1,title:'The Summoning Circle',icon:'mcp',w:760,html:()=>`${head('mcp')}
 <p class="lead">The company’s knowledge lives behind MCP, so designers and the UA team can produce, upload, analyse and publish ads without leaving the conversation.</p>
 <h3>How it feels</h3><p class="meta">An illustration, not a transcript.</p>
 <ol class="say" style="margin-top:12px"><li>Make three vertical cuts of this brief.</li><li>Done. All three are inside brand rules. Upload them?</li><li>Yes. And how did last week’s set do?</li><li>One winner, one showing fatigue. Want a new version of the tired one?</li></ol>
 <h3>Five servers answer the call</h3><ul class="inv"><li>fal.ai</li><li>Gemini</li><li>ElevenLabs</li><li>MiniMax</li><li>Pixabay</li></ul>
 <h3>In use</h3>${facts([['~90K','Agent calls a month'],['5','MCP servers'],['0','Extra tabs the team has to open']])}${roll}`},

watch:{quest:1,title:'The Watchtower',icon:'watch',w:760,html:()=>`${head('watch')}
 <p class="lead">Agents read campaign data, spot winners and catch creative fatigue. The tower itself also had to get faster.</p>
 <h3>Dashboard load, at true speed</h3>
 <div class="race"><div style="--c:var(--coral);--d:9s"><span>Before</span><i></i><output>9 s</output></div><div style="--c:var(--cyan);--d:.7s"><span>After</span><i></i><output>0.7 s</output></div></div>
 <div class="row"><button class="btn main" data-race>Race them</button></div>
 <h3>Night shift</h3>${facts([['5.7% → 1.8%','Pipeline error rate'],['218 → 16','Overnight incidents, reduced by a triage agent to jobs worth a human’s morning']])}${roll}`,mount:mountRace},

leanbot:{quest:1,title:'LeanBot',icon:'leanbot',w:700,html:()=>`${head('leanbot')}<p class="lead">A multi-agent support system for e-commerce, built while I was AI Product Manager at OBK Automation. It was one of 11 AI automation projects there.</p><h3>Waiting for an answer</h3>${facts([['Before','12 hours'],['After','3 seconds']])}${roll}`},
mimario:{quest:1,title:'Mimario',icon:'mimario',w:700,html:()=>`${head('mimario')}<p class="lead">Building regulations are long, and the answer is always on another page. Mimario is a RAG assistant: ask in plain language, get the part of the code that applies.</p><h3>Built with</h3><ul class="inv"><li>Retrieval-augmented generation</li><li>LLM assistant</li></ul>${roll}`},
social:{quest:1,title:'Social Media Agent',icon:'social',w:700,html:()=>`${head('social')}<p class="lead">A content system made of several agents, managed entirely from Telegram. You text it like a colleague. It does the rest.</p><h3>Built with</h3><ul class="inv"><li>Multi-agent orchestration</li><li>Telegram</li></ul>${roll}`},
medi:{quest:1,title:'Medi AI',icon:'medi',w:700,html:()=>`${head('medi')}<p class="lead">Built for a Google ideathon with a 48-hour clock. A good reminder that a deadline is also a design tool.</p>${roll}`},

about:{title:'About',icon:'about',w:760,html:()=>`<h2 tabindex="-1">Product Brain, Developer Hands.</h2>
 <p class="lead">Kadir Zeyrek, mostly called Kaze. AI Automation Developer at NativeMinds, where I build the creative factory behind kitUP.</p>
 <p class="quote">I’ve taught agents to write ads, read dashboards and launch campaigns. Writing this About section, I did myself. Mostly.</p>
 <h3>One character, three classes</h3>
 ${facts([['Creative Technologist','You are inside the evidence. The cat has a skeleton and no sprite sheet.'],['MarTech AI Engineer','From ad creative to campaign launch: Meta, TikTok and Google Ads APIs, Creative DNA, performance agents.'],['AI Engineer','Agents, MCP servers, durable workflows, RAG. If it involves AI, I am probably up for it.']])}
 <h3>Inventory</h3><ul class="inv">${['Agentic AI','LLM agents','MCP servers','Durable workflows','RAG','n8n','fal.ai','Gemini','ElevenLabs','MiniMax','Meta Ads API','TikTok Ads API','Google Ads API'].map(s=>`<li>${s}</li>`).join('')}</ul>
 <div class="row"><button class="btn main" data-open="contact">Get in touch</button><button class="btn" data-open="archives">Timeline archives</button></div>`},

archives:{title:'Timeline archives',icon:'cv',w:760,html:()=>`<h2 tabindex="-1">Timeline archives</h2>${timeline()}`},

cv:{title:'Curriculum vitae',icon:'cv',w:820,html:()=>`<h2 tabindex="-1">Kadir Zeyrek (Kaze)</h2><p class="lead">Creative Technologist &amp; MarTech AI Engineer</p><p class="meta">Agentic AI, LLM agents, MCP. AI pipelines from ad creative to campaign launch.</p>
 <div class="row noprint"><a class="btn main" href="/cv.pdf">Download PDF</a><button class="btn" data-print>Print this page</button><button class="btn" data-open="contact">Contact</button></div>
 <p class="meta cvlinks">hey@kazeai.dev · linkedin.com/in/kadir-zeyrek · github.com/8kaze8</p>
 <h3>Experience</h3>${timeline()}
 <h3>Selected results</h3>${facts([['13','AI creative pipelines, brief to finished ad'],['1.42M','Tags on 50K+ creatives, about $0.07 a video'],['~90K','Agent calls a month through MCP'],['5.7% → 1.8%','Pipeline error rate'],['9 s → 0.7 s','Dashboard load'],['25+','Production n8n workflows, 450+ nodes']])}
 <h3>Projects</h3>${facts([['Mimario','RAG assistant for building regulations'],['Social Media Agent','Multi-agent content system run from Telegram'],['Medi AI','48-hour Google ideathon']])}`,
 mount(el){el.querySelector('[data-print]').addEventListener('click',()=>{document.body.classList.add('print-cv');window.print();setTimeout(()=>document.body.classList.remove('print-cv'),500)})}},

contact:{title:'Contact',icon:'contact',w:600,html:()=>`<h2 tabindex="-1">Hire the human.</h2><p class="lead">The cat is not available. She has commitments.</p>
 <div class="reach">${KOS.links.map(l=>`<a href="${l.href}" ${/^http/.test(l.href)?'target="_blank" rel="noopener"':''}>${KOS.pix(l.icon)}<span><b>${l.name}</b><small>${l.text}</small></span></a>`).join('')}</div>
 <div class="row"><button class="btn" data-open="cv">Read the CV here instead</button></div>`},

inventory:{title:'Loot',icon:'loot',w:700,html:()=>{const got=KOS.state.loot;return `<h2 tabindex="-1">Loot</h2><p class="lead">${got.size} of ${KOS.loot.length} found. Every item is a real result. Open a quest to pick it up.</p>
 <ul class="qlist">${KOS.loot.map(l=>{const q=Q.find(q=>q.id===l.quest);return `<li><button data-open="${l.quest}">${KOS.pix(q?q.icon:'door')}<span><b>${got.has(l.id)?l.name:'Not found yet'}</b><small>${got.has(l.id)?l.val:(q?'Somewhere in '+q.name:'Behind a door that likes friends')}</small></span><span class="num">${l.tier}</span></button></li>`}).join('')}</ul>`}},

friend:{title:'A sealed folder',icon:'door',w:600,html:()=>`<div data-sealed><h2 tabindex="-1">Speak, friend, and enter.</h2><p class="lead">The inscription is a riddle. It is also, if you read it slowly, the answer.</p>
 <div class="field"><label for="pw">Password</label><input id="pw" autocomplete="off" autocapitalize="off" spellcheck="false"><p class="err" hidden>The stone does not move. Try the Elvish word for “friend”. It starts with an m.</p></div>
 <div class="row"><button class="btn main" data-speak>Speak</button><button class="btn" data-push>Just push the door</button></div></div>
 <div data-inside hidden><h2 tabindex="-1">Well met.</h2><p class="lead">Behind the door: no treasure, three files and some cat hair.</p>
 <ul class="qlist"><li><button data-open="road">${KOS.pix('watch')}<span><b>progress.bar</b><small>One does not simply finish loading.</small></span></button></li><li><button data-open="404">${KOS.pix('folder')}<span><b>a page that is not here</b><small>It was here a minute ago.</small></span></button></li><li><button data-open="alba">${KOS.pix('about')}<span><b>alba.personnel</b><small>Confidential. She reads it nightly.</small></span></button></li></ul></div>`,
 mount(el){const inp=el.querySelector('#pw'),err=el.querySelector('.err');
  const open=()=>{el.querySelector('[data-sealed]').hidden=true;const i=el.querySelector('[data-inside]');i.hidden=false;i.querySelector('h2').focus();KOS.state.door=true;KOS.grant('friend')};
  const go=()=>/^\s*(mellon|friend)\s*[.!]?\s*$/i.test(inp.value)?open():(err.hidden=false,inp.focus());
  el.querySelector('[data-speak]').addEventListener('click',go);el.querySelector('[data-push]').addEventListener('click',open);
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')go()});if(KOS.state.door)open()}},

alba:{title:'alba.personnel',icon:'about',w:600,html:()=>`<h2 tabindex="-1">Alba</h2><p class="meta">Class: Rogue. Alignment: chaotic, then asleep.</p><h3>Review period: all of them</h3>${facts([['Strengths','Lasers. Yarn. Sitting on whichever window you are reading.'],['To improve','Judging the width of windows.'],['Salary','Second breakfast.']])}`},

road:{title:'progress.bar',icon:'watch',w:700,html:()=>`<h2 tabindex="-1">Walking to Mordor</h2>
 <svg class="mordor" viewBox="0 0 600 130" role="img" aria-label="A small traveller walking toward a volcano"><g shape-rendering="crispEdges"><path fill="#1c3838" d="M0 100h600v30H0z"/><path fill="#2b6a55" d="M0 100h20v-8h16v-8h44v8h16v8z"/><path fill="#102222" d="M44 88h12v12H44z"/><path fill="#ffc061" d="M48 92h4v4h-4z"/><path fill="#0a1717" d="M440 100h12v-12h12V72h12V56h12V40h12V28h32v12h12v16h12v16h12v16h12v12z"/><path fill="#ff7566" d="M500 28h32v6h-32zM508 16h8v12h-8zM520 8h6v20h-6z"/><path stroke="#2f5a57" stroke-width="4" stroke-dasharray="8 8" d="M80 108h400"/><g data-walker><path fill="#25f4f4" d="M-4 78h8v8h-8zM-6 86h12v14H-6z"/><path fill="#ffc061" d="M8 88h4v4H8z"/></g></g></svg>
 <p class="lead" role="status" aria-live="polite" data-step>Leaving the Shire</p><div class="row"><button class="btn main" data-walk>Start walking</button><button class="btn" data-eagle>Take the eagles</button></div>`,
 mount(el){const w=el.querySelector('[data-walker]'),s=el.querySelector('[data-step]');let x=80,id=0;const put=()=>w.setAttribute('transform',`translate(${x} 0)`);put();
  const say=()=>{s.textContent=x<150?'Leaving the Shire':x<230?'Stopping for second breakfast':x<320?'Avoiding the mines. Entering the mines.':x<410?'Nobody brings up the eagles':x<470?'99%. One does not simply finish loading.':'Delivered. Crash-safe and resumable, like everything else here.'};
  el.querySelector('[data-walk]').addEventListener('click',()=>{clearInterval(id);if(x>=470)x=80;id=setInterval(()=>{if(!el.isConnected)return clearInterval(id);x+=x>405&&x<440?.5:3;put();say();if(x>=474)clearInterval(id)},50)});
  el.querySelector('[data-eagle]').addEventListener('click',()=>{clearInterval(id);x=476;put();s.textContent='Oh. That was an option the whole time.'})}},

404:{title:'404',icon:'x',w:600,html:()=>`<h2 tabindex="-1">404. You shall not pass.</h2><p class="lead">The bridge is out, the page is gone, and there is a cat sitting exactly where you wanted to walk.</p><div class="row"><button class="btn main" data-open="quests">Back to the quest log</button><button class="btn" data-close>Turn around</button></div>`}
};

function timeline(){return `<ol class="tl">${[
 ['Dec 2025 – now','AI Automation Developer, NativeMinds (kitUP)','In-house creative factory and growth platform for an app with more than 37M users. Creative pipelines, Creative DNA, MCP servers, performance agents.'],
 ['2025','AI Product Manager, OBK Automation','11 AI automation projects, including LeanBot.'],
 ['2021 – 2025','Co-founder and TPM, TradeWizz','SaaS for Amazon sellers.'],
 ['Earlier quests','Co-founder, Albatros Caravan. Project Director, ADABTE',''],
 ['Oct 2026','Speaker, n8n × fal Meetup İzmir','134 registrations.'],
 ['May 2026','Workshop: “Storyboard to Video”','At the first official n8n workshop in İzmir.']
 ].map(([w,t,d])=>`<li><span class="when">${w}</span><div><b>${t}</b>${d?`<p class="meta">${d}</p>`:''}</div></li>`).join('')}</ol>`}

/* ── quest toys ── */
function mountPipe(el){
 const btn=[...el.querySelectorAll('[data-stage]')],say=el.querySelector('.pipe-say'),log=el.querySelector('.pipe-log'),go=el.querySelector('[data-go]'),kill=el.querySelector('[data-kill]');
 let at=-1,timer=0;const STEP=1100;
 const show=i=>{btn.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));say.textContent=STAGES[i][1]};
 btn.forEach((b,i)=>{b.style.setProperty('--step',STEP+'ms');b.addEventListener('click',()=>show(i))});
 const step=()=>{if(!el.isConnected)return;if(at>=0)btn[at].className='ok';at++;
  if(at>=STAGES.length){at=-1;kill.disabled=true;go.disabled=false;go.textContent='Send another';log.textContent='Finished. Back to the brief.';KOS.emit('ship');return}
  show(at);void btn[at].offsetWidth;btn[at].className='run';log.textContent=`Step ${at+1} of 6: ${STAGES[at][0].toLowerCase()}`;timer=setTimeout(step,STEP)};
 go.addEventListener('click',()=>{btn.forEach(b=>b.className='');at=-1;go.disabled=true;kill.disabled=false;step()});
 kill.addEventListener('click',()=>{clearTimeout(timer);kill.disabled=true;btn[at].className='dead';log.textContent=`Process killed during step ${at+1}.`;
  timer=setTimeout(()=>{if(!el.isConnected)return;log.textContent=at?`Woke up. Steps 1 to ${at} are already saved, so only step ${at+1} runs again.`:'Woke up. Nothing was lost, starting step 1 again.';const b=btn[at];b.className='';void b.offsetWidth;b.className='run';timer=setTimeout(()=>{kill.disabled=false;step()},STEP+900)},1200)});
}
function mountDna(el){
 const c=el.querySelector('.dots'),cols=47,rows=Math.ceil(565/cols),s=10;c.width=cols*s;c.height=rows*s;const x=c.getContext('2d');
 const pal=['#25f4f4','#1c8f8c','#2f5a57','#bda0ff','#ffc061'];const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const t0=performance.now();(function f(t){if(!c.isConnected)return;x.clearRect(0,0,c.width,c.height);const n=still?565:Math.min(565,(t-t0)*.6);
  for(let i=0;i<n;i++){x.fillStyle=pal[(i*7+(i*i%11))%5];x.fillRect(i%cols*s+1,(i/cols|0)*s+1,s-2,s-2)}if(n<565)requestAnimationFrame(f)})(t0);
 const r=el.querySelector('#vids'),o=el.querySelector('.slide output'),n=el.querySelector('[data-n]');
 r.addEventListener('input',()=>{const v=+r.value;n.textContent=v.toLocaleString('en-US');o.textContent='≈ $'+Math.round(v*.07).toLocaleString('en-US')});
}
function mountRace(el){const bars=[...el.querySelectorAll('.race i')];
 el.querySelector('[data-race]').addEventListener('click',()=>bars.forEach(b=>{b.className='';b.style.setProperty('--p',0);void b.offsetWidth;b.className='go';b.style.setProperty('--p',1)}))}
})();
