{
const app=$('#app'),stage=$('#stage'),panel=$('#panel'),over=$('#over'),dock=$('#dock'),hero=$('#hero'),mon=$('#mon');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const day=(o=0)=>{const d=new Date();d.setDate(d.getDate()-o);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const local=s=>{const[y,m,d]=s.split('-');return new Date(y,m-1,d)};
/* ---- 種目：k=w(重量) b(自重) h(秒キープ) c(有酸素・分) r(休養)、st=能力の伸び方[ちから,たいりょく,すばやさ] ---- */
const EX=[
['bench','ベンチプレス','w',[.8,.2,0]],['squat','スクワット','w',[.4,.5,.1]],['dead','デッドリフト','w',[.6,.4,0]],['press','ショルダープレス','w',[.8,.2,0]],['curl','アームカール','w',[1,0,0]],['gymw','その他の重量種目','w',[.6,.4,0]],
['push','腕立て伏せ','b',[.7,.3,0],.64],['pull','懸垂','b',[.8,.2,0],1],['air','自重スクワット','b',[.2,.5,.3],.7],['sit','腹筋','b',[.2,.8,0],.35],['plank','プランク','h',[.2,.8,0]],
['walk','ウォーキング','c',[0,.5,.5],3.5],['run','ランニング','c',[0,.4,.6],9],['bike','自転車','c',[.1,.4,.5],6.8],['swim','水泳','c',[.2,.5,.3],7],['hiit','HIIT','c',[.2,.3,.5],8],['yoga','ストレッチ・ヨガ','c',[0,.5,.5],2.5],['rest','休養日','r',[0,1,0]]
].map(([id,n,k,st,m])=>({id,n,k,st,m}));
const exOf=id=>EX.find(e=>e.id===id)||EX[0];
const GROUP=[['w','ウエイト'],['b','自重'],['c','有酸素'],['r','休養']];
const inGroup=(e,g)=>e.k===g||(g==='b'&&e.k==='h');
/* ---- 成長 ---- */
const need=l=>60+(l-1)*35;
const lvOf=xp=>{let l=1;while(xp>=need(l))xp-=need(l++);return{l,into:Math.floor(xp),need:need(l)}};
const statOf=(l,sx)=>({str:5+l+Math.floor(sx[0]/25),vit:5+l+Math.floor(sx[1]/25),agi:5+l+Math.floor(sx[2]/25)});
const power=(st,gear=[0,0,0])=>({atk:(8+st.str*2)*(1+gear[0]*.05),hp:Math.round((40+st.vit*6)*(1+gear[1]*.05)),crit:.09+Math.min(.07,st.agi*.0005)+Math.min(.06,gear[2]*.006),dodge:Math.min(.25,st.agi*.0015)});
const fresh=()=>({v:1,t:0,base:0,uid:'',made:false,name:'勇者',kg:60,goal:2000,pfc:null,days:3,look:{hair:0,skin:0,long:false},xp:0,sx:[0,0,0],en:3,gold:0,gear:[0,0,0],stage:0,kills:{},logs:[],meals:{},done:{},week:'',pr:{},last:{},fx:'full',snd:true});
let S=fresh(),tab='home',grp='w',ex='bench',pick=null,draft={},B=null,busy=false;
const me=()=>{const L=lvOf(S.xp),st=statOf(L.l,S.sx);return{...L,st,...power(st,S.gear)}};
// 敵は「推奨レベルの標準的な自分」を基準に強さを決める
function foe(n){const i=n%MON.length,cyc=Math.floor(n/MON.length),m=MON[i],lv=m.lv+cyc*22;let x=0;for(let l=1;l<lv;l++)x+=need(l);const p=power(statOf(lv,[x/3,x/3,x/3]));
 return{n,i,cyc,lv,boss:m.boss,name:(cyc?['','真・','極・','神・'][Math.min(3,cyc)]:'')+m.n,w:m.w,hp:Math.round(p.atk*(n?6.2:4)*(m.boss?1.5:1)),atk:p.hp/(n?5.6:8),gold:Math.round((20+lv*8)*(m.boss?3:1))}}
/* ---- 保存：手元に即時、サーバーに1件ずつ ---- */
let ref=null,wr=false,dirty=false,tm;
const lsGet=()=>{try{return JSON.parse(localStorage.getItem('kinniku'))}catch{return null}},lsPut=()=>{try{localStorage.setItem('kinniku',JSON.stringify(S))}catch{}};
function save(){S.t=Date.now();lsPut();dirty=true;clearTimeout(tm);tm=setTimeout(flush,500)}
async function flush(){if(!ref||wr||!dirty)return;wr=true;dirty=false;const o=JSON.parse(JSON.stringify(S));o.base=o.t;try{await ref.set(o);S.base=o.t;lsPut()}catch{dirty=true;toast('サーバーに保存できませんでした。この端末には残っています')}wr=false;if(dirty)tm=setTimeout(flush,5000)}
async function load(){const lo=lsGet();let got=null;
 try{const r=await Promise.race([(async()=>{const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!u)return null;const id=await u.id();if(!id)return null;const d=db.doc('data/users/'+id+'/save');const s=await d.get();if(!s.exists&&s.metadata?.fromCache)return null;return{id,d,data:s.exists?s.data():null}})(),new Promise(r=>setTimeout(r,10000,null))]);
  if(r){ref=r.d;got=r}}catch{}
 let mine=lo&&(!got||!lo.uid||lo.uid===got.id)?lo:null,rem=got?.data,use=mine;
 if(rem)use=!mine||!mine.made||mine.t===mine.base?rem:rem.t===mine.base||mine.xp>=rem.xp?mine:rem;
 if(use)S={...fresh(),...JSON.parse(JSON.stringify(use))};
 if(got){S.uid=got.id;S.base=rem?.t||0;if(S.made&&S.t!==S.base){dirty=true;flush()}}lsPut()}
addEventListener('visibilitychange',async()=>{if(document.hidden){flush();return}if(!ref||B||busy||dirty||wr||!over.hidden)return;try{const s=await ref.get();if(s.exists&&s.data().t>S.t&&!dirty&&!B&&!busy&&over.hidden){S={...fresh(),...JSON.parse(JSON.stringify(s.data()))};S.base=S.t;lsPut();draw()}}catch{}});
/* ---- 舞台：部屋・主人公・相手をドットの等倍で並べる ---- */
const frame=(()=>{const c=document.createElement('canvas');c.width=c.height=12;const g=c.getContext('2d'),r=(k,x,y,w,h)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};r('#0e0a14',1,0,10,12);r('#0e0a14',0,1,12,10);r('#f2e6c8',2,1,8,10);r('#f2e6c8',1,2,10,8);r('#a08c7c',2,9,8,1);r('#a08c7c',9,3,1,6);r('#1b1424',3,2,6,8);r('#1b1424',2,3,8,6);r('#1b1424',3,3,6,6);return c.toDataURL()})();
document.documentElement.style.setProperty('--frame',`url(${frame})`);
const ico=(rows,pal)=>{const c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const g=c.getContext('2d');rows.forEach((r,y)=>[...r].forEach((q,x)=>{if(pal[q]){g.fillStyle=pal[q];g.fillRect(x,y,1,1)}}));return c.toDataURL()};
const IEN=ico(['....kkk..','...krrk..','..krok...','.krokkk..','.koooyk..','..kkyk...','..kyk....','.kyk.....','.kk......'],{k:'#0e0a14',r:'#e8462c',o:'#f07828',y:'#ffe070'}),IGD=ico(['..kkkkk..','.kyyyyok.','kywyyyyok','kyykkkyok','kyyk.kyok','kyykkkyok','kyyyyyyok','.koooook.','..kkkkk..'],{k:'#0e0a14',y:'#f4b93c',w:'#fff8d0',o:'#a86818'});
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
const target=()=>foe(pick??S.stage),AR=n=>AREA[n%8];
let feet=0,HS='idle',MA=0,fr=0,curFoe=null,heroKey='';const cache=new Map();
const heroF=(pose=HS,i=0)=>{const m=me(),k=['h',m.l,m.st.str,m.st.vit,m.st.agi,JSON.stringify(S.look),S.gear.map(Boolean),pose,i].join();if(!cache.has(k)){if(cache.size>90)cache.clear();cache.set(k,heroPix(m.l,m.st,S.look,S.gear,pose,i/8))}return cache.get(k)};
const monF=(n,a=0,i=0)=>{const k='m'+n+a+'_'+i;if(!cache.has(k)){if(cache.size>90)cache.clear();cache.set(k,monPix(n,a,i/8))}return cache.get(k)};
const blit=(cv,src)=>{if(cv.width!==src.width)cv.width=src.width;if(cv.height!==src.height)cv.height=src.height;const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(src,0,0)};
const paint=()=>{blit(hero,heroF(HS,HS==='idle'||HS==='flex'||HS==='guard'?fr:0));if(curFoe)blit(mon,monF(curFoe.i,MA,MA?0:fr))};
const pose=(h,a=0)=>{HS=h;MA=a;paint()};
setInterval(()=>{if(document.hidden||!curFoe)return;fr=(fr+1)%8;paint()},150);
function layout(){const W=innerWidth,H=innerHeight,dh=dock.offsetHeight+18,old=PX;PX=Math.max(1,Math.floor(Math.min(W/178,Math.max(130,H-dh-60)/126)));if(PX!==old||!FX.w||FX.w!==Math.ceil(W/PX)||FX.h!==Math.ceil(H/PX))FX.size();
 feet=H-dh-PX*8;const bg=$('#bg'),w=Math.ceil(W/PX),h=Math.ceil(H/PX),f=curFoe||target(),room=roomPix(f.i),fy=Math.round(feet/PX);bg.width=w;bg.height=h;bg.style.width=w*PX+'px';bg.style.height=h*PX+'px';const g=bg.getContext('2d'),ox=Math.round(w/2-RW/2),oy=fy-FLOOR;
 g.drawImage(room,0,RH-1,1,1,0,0,w,h);if(oy>0)g.drawImage(room,0,0,RW,1,ox,0,RW,oy);g.drawImage(room,ox,oy);if(ox>0){g.drawImage(room,0,0,1,RH,0,oy,ox,RH);g.drawImage(room,RW-1,0,1,RH,ox+RW,oy,w,RH)}
 g.fillStyle='#0e0a14';const cx=w>>1,sp=Math.min(w*.24,70);for(const[x,r]of[[cx-sp,26],[cx+sp,f.i===1?22:40]])for(let j=-4;j<=4;j++)for(let i=-r;i<=r;i++)if((i/r)**2+(j/4)**2<.55+bay(i+99,j+99)*.45)g.fillRect(Math.round(x+i),fy+j,1,1);
 for(const[e,sw,b,x]of[[hero,[112,120],9,cx-sp],[mon,[136,136],14,cx+sp]]){e.style.width=sw[0]*PX+'px';e.style.height=sw[1]*PX+'px';e.style.left=(Math.round(x)-sw[0]/2)*PX+'px';e.style.top=(fy-sw[1]+b)*PX+'px'}
 $('#ring').style.left=Math.round(cx-sp)*PX+'px';$('#ring').style.top=(fy-54)*PX+'px'}
addEventListener('resize',()=>{layout();if(tab==='map'&&!B)drawTower()});
const mid=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height*.58]};
/* ---- 画面：コマンド窓と、その上に開く帳面 ---- */
function hud(){const m=me();$('#lv').textContent='Lv'+m.l;$('#nm').textContent=S.name;$('#xpb').style.width=m.into/m.need*100+'%';$('#xpt').textContent=`次まで ${m.need-m.into}`;$('#en').innerHTML=`<img src="${IEN}" alt="気合">${S.en}`;$('#gd').innerHTML=`<img src="${IGD}" alt="銭">${fmt(S.gold)}`}
let ty;function talk(name,text,meta=''){const t=$('#talk');if(!t)return;t.innerHTML=`<span class="meta"></span><b></b><p aria-live="polite"></p>`;t.querySelector('.meta').textContent=meta;t.querySelector('b').textContent=name;const p=t.querySelector('p');clearInterval(ty);let i=0;if(FX.calm){p.textContent=text;return}ty=setInterval(()=>{p.textContent=text.slice(0,++i);if(i%2)SFX.tone(520+Math.random()*60,.03,{v:.015});if(i>=text.length)clearInterval(ty)},38)}
const CMD=[['ex','運動'],['eat','食事'],['map','塔'],['gear','装備'],['log','記録'],['me','設定']];
function homeUI(){return`<div id="talk" class="win"></div><nav id="cmd" class="win" aria-label="コマンド"><button class="fight" data-do="fight" ${S.en?'':'disabled'}>${S.en?`${pick!=null&&pick!==S.stage?'もう一度戦う':'戦う'}<small>気合を1つ使う</small>`:'気合がない。運動するとたまる'}</button>${CMD.map(([k,n])=>`<button data-tab="${k}">${n}</button>`).join('')}</nav>`}
const PAGE={ex:['運動の記録',()=>exUI()],eat:['食事の記録',()=>eatUI()],map:['なまけの塔',()=>mapUI()],gear:['からだと装備',()=>gearUI()],log:['これまでの記録',()=>logUI()],me:['設定',()=>meUI()]};
let shown='';
function draw(msg){hud();FX.calm=S.fx==='calm'||matchMedia('(prefers-reduced-motion:reduce)').matches;FX.sound=S.snd;const f=B?.f||target();curFoe=f;$('#bars').hidden=!B;$('#status').hidden=!!B;
 const key=B?'b':'h'+f.n+S.en+(msg?.[1]||'');if(key!==shown||!$('#cmd')&&!B){shown=key;dock.innerHTML=B?battleUI():homeUI();if(!B)msg?talk(...msg):talk(f.name,f.w,`${f.n+1}階　推奨Lv${f.lv}`)}
 const pg=!B&&PAGE[tab];panel.hidden=$('#veil').hidden=!pg;if(pg){const y=$('#body')?.dataset.p===tab?$('#body').scrollTop:0;panel.innerHTML=`<header><h1>${pg[0]}</h1><button data-tab="home">もどる</button></header><div id="body" data-p="${tab}" class="${tab==='map'?'flush':''}">${pg[1]()}</div>`;for(const e of panel.querySelectorAll('input[id]'))if(draft[e.id]!=null)e.value=draft[e.id];if(tab==='ex')est();gsum();$('#body').scrollTop=y;if(tab==='map')drawTower();preview()}
 layout();paint()}
const preview=()=>{for(const c of document.querySelectorAll('canvas.pv')){const s=heroF(c.dataset.p||'idle');c.width=78;c.height=108;c.getContext('2d').drawImage(s,-17,-9);c.style.width='156px'}};
const GEAR=[['鉄のグローブ','攻撃力'],['革のプロテクター','HP'],['風のシューズ','会心の幅']],gcost=n=>Math.round(60*1.45**n);
const totalXp=lv=>{let x=0;for(let l=1;l<lv;l++)x+=need(l);return x};
function gearUI(){const m=me();return`<div class="bodyv"><canvas class="pv" data-p="flex"></canvas><div><em></em>${[['ちから','str','攻撃力'],['たいりょく','vit','HP'],['すばやさ','agi','会心と回避']].map(([n,k,d])=>`<p><span>${n}</span><b>${m.st[k]}</b><small>${d}</small></p>`).join('')}</div></div><p class="note" style="margin-top:10px">${RANKS[rankOf(m.l)][1]}。${rankOf(m.l)<4?`Lv${RANKS[rankOf(m.l)+1][0]}で「${RANKS[rankOf(m.l)+1][1]}」の姿になる。`:''}腕はちから、胸と背中はたいりょく、脚はすばやさで太くなる。</p>
 <h2>装備をきたえる</h2>${GEAR.map(([n,d],i)=>`<div class="row"><span>${n}${S.gear[i]?` <em>+${S.gear[i]}</em>`:''}<small>${S.gear[i]?`${d}が上がる`:`${d}が上がる。身につけた姿になる`}</small></span><button class="btn" data-gear="${i}" ${S.gold<gcost(S.gear[i])||S.gear[i]>=20?'disabled':''}>${S.gear[i]>=20?'最大':fmt(gcost(S.gear[i]))+' 銭'}</button></div>`).join('')}`}
/* 塔：上が最上階。各階に、その部屋と住人をそのまま描く */
function floors(){const cyc=Math.floor(S.stage/8);return[...Array(9)].map((_,i)=>foe(cyc*8+i)).reverse()}
function mapUI(){return floors().map(f=>{const past=f.n<S.stage,now=f.n===S.stage,left=totalXp(f.lv)-S.xp;return`<button class="floor ${now?'now':past?'':'far'}" data-pick="${f.n}" ${past||now?'':'disabled'}><canvas data-n="${f.n}"></canvas><span class="tag"><small class="fl">${f.n+1}階　${AR(f.n)}</small><b>${f.name}</b><small>${f.boss?'塔のぬし　':''}推奨Lv${f.lv}</small><small>賞金 ${fmt(f.gold)}銭</small><small class="st">${past?`撃破 ${S.kills[f.i]||1}回　再戦できる`:now?'いまここ':left>0?`推奨Lvまで ${fmt(left)} XP`:'いまのLvで挑める'}</small></span></button>`}).join('')}
function drawTower(){const W=$('#body').clientWidth,w=Math.round(W/2);for(const c of panel.querySelectorAll('.floor canvas')){const f=foe(+c.dataset.n),far=f.n>S.stage,h=f.boss?122:104;c.width=w;c.height=h;const g=c.getContext('2d'),fy=h-13,mx=w-62;g.drawImage(roomPix(f.i),Math.max(0,Math.round(220-w/2)),FLOOR-fy,w,h,0,0,w,h);if(far){g.fillStyle='#0e0a14a8';g.fillRect(0,0,w,h)}g.drawImage(monPix(f.i),mx-68,fy-122);if(f.n<S.stage){g.drawImage(logo('撃破',16,['#ff9070'],{f:'DotGothic16'}),w-42,2)}}
 const n=panel.querySelector('.floor.now'),b=$('#body');if(n&&!b.scrollTop)b.scrollTop=n.offsetTop-b.clientHeight/2+n.offsetHeight/2-40}
const field=(id,l,v,min,max,st=1)=>`<div class="num"><label for="${id}">${l}</label><span><button type="button" data-step="${-st}" data-for="${id}" aria-label="${l}を減らす">−</button><input id="${id}" type="number" inputmode="decimal" value="${v}" min="${min}" max="${max}" step="any"><button type="button" data-step="${st}" data-for="${id}" aria-label="${l}を増やす">＋</button></span></div>`;
function exUI(){const e=exOf(ex),l=S.last[ex]||{};
 return`<div class="list g4">${GROUP.map(([g,n])=>`<button data-grp="${g}" aria-pressed="${g===grp}">${n}</button>`).join('')}</div>
 ${grp==='r'?'<p>休むのも鍛錬のうち。1日1回、気合が1つ戻る。</p>':`<div class="list">${EX.filter(q=>inGroup(q,grp)).map(q=>`<button data-ex="${q.id}" aria-pressed="${q.id===ex}">${q.n}</button>`).join('')}</div>`}
 <form id="fex">${e.k==='r'?'':e.k==='c'?field('xm','時間（分）',l.m??30,1,300,5):(e.k==='w'?field('xw','重さ（kg）',l.w??40,1,400,2.5):'')+field('xr',e.k==='h'?'秒数':'回数',l.r??(e.k==='h'?45:10),1,e.k==='h'?600:100,e.k==='h'?5:1)+field('xs','セット',l.s??3,1,20)}
 <p class="est" id="est"></p><button class="go">記録して強くなる</button></form>
 <h2>きょうの記録</h2>${logs(S.logs.filter(q=>q.d===day()))||'<p>まだない。1セットでも経験値になる。</p>'}
 <p class="note" style="margin-top:14px">1日300 XPを超えた分は伸びがゆるやかになる。痛みや体調不良があるときは休むこと。</p>`}
const num=(id,d)=>{const e=$('#'+id);if(!e)return d;const v=+e.value;return e.value!==''&&isFinite(v)?clamp(v,+e.min,+e.max):0};
function calc(){const e=exOf(ex),o={id:ex,w:num('xw',0),r:num('xr',0),s:num('xs',0),m:num('xm',0)};let raw=0,kcal=0;
 if(e.k==='c'){kcal=e.m*S.kg*o.m/60*1.05;raw=kcal*.28}else if(e.k==='r')raw=15;else{kcal=o.s*2.5/60*5*S.kg*1.05*(o.r?1:0);raw=e.k==='h'?o.r*o.s*.2:o.r*o.s*1.3*(e.k==='w'?Math.min(3,o.w/S.kg):e.m)}
 const score=e.k==='w'?o.w*(1+o.r/30):e.k==='c'?o.m:o.r,had=S.pr[ex],pr=e.k!=='r'&&raw>0&&had&&score>had.v;if(pr)raw*=1.5;
 let used=S.logs.filter(q=>q.d===day()).reduce((a,q)=>a+q.raw,0),left=raw,xp=0;for(const[cap,rate]of[[300,1],[500,.5],[1e9,.2]]){const t=clamp(cap-used,0,left);xp+=t*rate;used+=t;left-=t}
 return{...o,raw:Math.round(raw),xp:raw>0?Math.max(1,Math.round(xp)):0,kcal:Math.round(kcal),pr,score}}
function est(){const c=calc(),e=$('#est');if(e)e.textContent=c.xp?`+${c.xp} XP${c.kcal?`　消費 約${c.kcal} kcal`:''}${c.pr?'　自己ベスト更新！':''}`:'数字を入れてください'}
const desc=q=>{const e=exOf(q.id);return e.k==='c'?q.m+'分':e.k==='r'?'しっかり休んだ':(e.k==='w'?q.w+'kg × ':'')+q.r+(e.k==='h'?'秒':'回')+' × '+q.s+'セット'};
const logs=a=>a.slice().reverse().map(q=>`<div class="row"><span>${exOf(q.id).n}${q.pr?' <em>自己ベスト</em>':''}<small>${q.d===day()?'':local(q.d).toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})+'　'}${desc(q)}　+${q.xp} XP</small></span><button class="btn" data-del="${q.t}">消す</button></div>`).join('');
/* ---- 食事：カロリー40点＋PFC各20点。目標の±10%以内なら満点、±50%で0点 ---- */
const KC=[4,9,4],MAC=['たんぱく質','脂質','炭水化物'],BAL=[['バランス',[.2,.25,.55]],['高たんぱく',[.3,.25,.45]],['ローファット',[.3,.15,.55]],['糖質ひかえめ',[.3,.4,.3]]];
const grams=(k,b)=>b.map((q,i)=>Math.round(k*q/KC[i]));
const pfc=()=>S.pfc||grams(S.goal,BAL[0][1]);
const kcalOf=a=>Math.round(a.reduce((t,g,i)=>t+g*KC[i],0));
const eaten=(d=day())=>(S.meals[d]||[]).reduce((a,q)=>[a[0]+q.k,a[1]+(q.p||0),a[2]+(q.f||0),a[3]+(q.c||0)],[0,0,0,0]);
const near=(v,g)=>g>0?clamp(1-(Math.abs(v/g-1)-.1)/.4,0,1):0;
const judge=d=>{const e=eaten(d),g=[S.goal,...pfc()],pt=Math.round(e.reduce((t,v,i)=>t+near(v,g[i])*(i?20:40),0));return{pt,xp:10+Math.round(pt*.6),en:pt>=90?2:pt>=60?1:0}};
const FOOD=[['おにぎり',180,3,1,39],['プロテイン',120,24,1.5,3],['サラダチキン',115,24,1.5,1],['ゆで卵',75,6.5,5,.2],['定食',750,30,22,105],['ラーメン',800,30,28,105]].map(([n,k,p,f,c])=>({n,k,p,f,c}));
const quick=()=>{const o=[],seen=new Set();for(const d of Object.keys(S.meals).sort().reverse())for(const q of S.meals[d].slice().reverse())if(q.n!=='食事'&&!seen.has(q.n)&&o.length<6){seen.add(q.n);o.push(q)}return[...o,...FOOD.filter(q=>!seen.has(q.n))]};
const g1=n=>(Math.round(n*10)/10).toLocaleString('ja-JP');
const goalForm=()=>`<form id="fgo">${field('pg','カロリー（kcal）',S.goal,1200,6000,50)}${pfc().map((g,i)=>field('g'+i,MAC[i]+'（g）',g,1,900,5)).join('')}<p class="note" id="gsum"></p>
 <p style="margin:12px 0 0">割合からPFCを決める</p><div class="list">${BAL.map(([n,b],i)=>`<button type="button" data-bal="${i}">${n}<br><small>${b.map(q=>Math.round(q*100)).join(' : ')}</small></button>`).join('')}</div><button type="button" class="btn" data-do="fit">カロリーをPFCの合計に合わせる</button><button class="go">目標を保存する</button></form>`;
function gsum(){const e=$('#gsum');if(!e)return;const t=kcalOf([0,1,2].map(i=>num('g'+i,0))),k=num('pg',0);e.textContent=`PFCの合計は ${fmt(t)} kcal。`+(k&&Math.abs(t/k-1)>.05?`カロリーの目標と${fmt(Math.abs(t-k))} kcalずれている。`:'カロリーの目標と合っている。')}
function eatUI(){const e=eaten(),g=[S.goal,...pfc()],done=S.done[day()],j=judge(),list=S.meals[day()]||[],burn=S.logs.filter(q=>q.d===day()).reduce((a,q)=>a+(q.kcal||0),0),y=day(1),old=S.meals[y]?.length&&!S.done[y];
 return`${old?`<div class="row" style="margin-bottom:14px"><span>きのうの分が未確定<small>${judge(y).pt}点　+${judge(y).xp} XP</small></span><button class="btn" data-do="mealY">確定する</button></div>`:''}
 ${['カロリー',...MAC].map((n,i)=>{const u=i?'g':'kcal',d=g[i]-e[i],ok=near(e[i],g[i])===1;return`<div class="mac"><span>${n}</span><span><b>${g1(e[i])}</b> / ${fmt(g[i])} ${u}</span><small class="${ok?'ok':''}">${ok?'目標どおり':d>0?`あと${g1(d)}`:`${g1(-d)} 超過`}</small><div class="aimg ${ok?'ok':''}"><i style="width:${Math.min(100,e[i]/g[i]/1.5*100)}%"></i><u></u></div></div>`}).join('')}
 <p class="score">${done?`<b>${esc(done.r)}</b>　確定ずみ　+${done.xp} XP`:list.length?`いま確定すると <b>${j.pt}</b>点<br>+${j.xp} XP${j.en?`　気合+${j.en}`:''}`:'食べたものを足すと点数が出る。'}</p>
 ${done||!list.length?'':'<button class="go" data-do="meal">1日の食事を確定する</button>'}
 <details id="dgo" ${draft.dgo?'open':''}><summary>目標のカロリーとPFCを変える</summary>${goalForm()}</details>
 ${done?'':`<h2>食べたものを足す</h2><div class="list">${quick().map((q,i)=>`<button data-meal="${i}">${esc(q.n)}<br><small>${fmt(q.k)} kcal</small></button>`).join('')}</div><form id="fme"><div class="txt"><label for="mn">名前</label><input id="mn" maxlength="30" placeholder="昼ごはん" autocomplete="off"></div>${field('mk','カロリー（kcal）','',0,5000,50)}${MAC.map((n,i)=>field('m'+i,n+'（g）','',0,500,1)).join('')}<p class="note">PFCだけ入れれば、カロリーは自動で計算する。</p><button class="btn">足す</button></form>`}
 ${list.length?'<h2>きょう食べたもの</h2>':''}${list.map((q,i)=>`<div class="row"><span>${esc(q.n)}<small>${q.p==null?'PFCは未入力':`P ${g1(q.p)}　F ${g1(q.f)}　C ${g1(q.c)}`}</small></span>${fmt(q.k)} kcal ${done?'':`<button class="btn" data-mdel="${i}">消す</button>`}</div>`).join('')}
 <p class="note" style="margin-top:20px">白い枠（目標の±10%）に入ると満点。離れるほど下がり、少なすぎても減点。配点はカロリー40点、PFCが20点ずつ。候補の数値は目安。運動での消費は約${fmt(burn)} kcal。</p>`}
const weekDays=()=>{const w=(new Date().getDay()+6)%7;return[...Array(7)].map((_,i)=>day(w-i))};
const active=d=>S.logs.some(q=>q.d===d&&q.id!=='rest');
function logUI(){const w=weekDays(),n=w.filter(active).length,h=[...Array(14)].map((_,i)=>S.logs.filter(q=>q.d===day(13-i)).reduce((a,q)=>a+q.xp,0)),mx=Math.max(1,...h),pr=Object.entries(S.pr);
 return`<p>今週は${n}日運動した。${n>=S.days?'週の目標を達成！':`目標の週${S.days}日まで、あと${S.days-n}日。達成で気合3つと200銭。`}</p><div class="week">${w.map((d,i)=>`<div class="${active(d)?'on':''} ${d===day()?'now':''}">${'月火水木金土日'[i]}</div>`).join('')}</div>
 <h2>14日間の経験値</h2><div class="hist" role="img" aria-label="14日間の合計${h.reduce((a,b)=>a+b)}XP">${h.map(v=>`<i style="height:${v/mx*100}%"></i>`).join('')}</div><div class="hx"><span>2週間前</span><span>最高 ${Math.max(...h)} XP</span><span>きょう</span></div>
 ${pr.length?`<h2>自己ベスト</h2>${pr.map(([id,p])=>`<div class="row"><span>${exOf(id).n}</span>${desc({...p,id})}</div>`).join('')}`:''}
 <h2>これまでの運動</h2>${logs(S.logs.slice(-60))||'<p>運動を記録すると、ここに並ぶ。</p>'}`}
const profile=first=>`<div class="bodyv"><canvas class="pv"></canvas><div><div>髪</div><div class="list" style="grid-template-columns:1fr 1fr;margin:0">${['黒','赤茶','金','青緑'].map((n,i)=>`<button type="button" data-look="hair|${i}" aria-pressed="${S.look.hair===i}">${n}</button>`).join('')}<button type="button" data-look="long|${S.look.long?'':1}" aria-pressed="${S.look.long}">束ねる</button></div><div>肌</div><div class="list" style="grid-template-columns:1fr 1fr;margin:0">${['明るい','小麦','濃い'].map((n,i)=>`<button type="button" data-look="skin|${i}" aria-pressed="${S.look.skin===i}">${n}</button>`).join('')}</div></div></div>
 <div class="txt"><label for="pn">名前</label><input id="pn" maxlength="10" value="${esc(S.name)}" autocomplete="off"></div>${field('pk','体重（kg）',S.kg,30,250,.5)}${first?field('pg','食べる目標（kcal/日）',S.goal,1200,6000,50):''}${field('pd','週に運動する日数',S.days,1,7)}`;
function meUI(){return`<form id="fpr">${profile()}<button class="go">保存する</button></form>
 <h2>1日の目標</h2>${goalForm()}
 <h2>演出を試す</h2><p class="note">記録には影響しない。</p><div class="list"><button data-do="demoLv">レベルアップ</button><button data-do="demoRank">進化</button><button data-do="demoKill">撃破</button><button data-do="demoBoss">ぬしを撃破</button></div>
 <h2>音と演出</h2><div class="list"><button data-do="snd" aria-pressed="${S.snd}">効果音 ${S.snd?'入':'切'}</button><button data-do="fx" aria-pressed="${S.fx==='full'}">光と揺れ ${S.fx==='full'?'入':'控えめ'}</button></div>
 <h2>データ</h2><p>${ref?'記録は自分のアカウントに保存され、別の端末でも続きから遊べる。':'いまは、この端末のブラウザにだけ保存している。'}</p><button class="btn" data-do="reset">最初からやり直す</button>
 <p class="note" style="margin-top:20px">消費カロリーは体重と運動強度からの目安。目標カロリーに迷う場合や持病がある場合は、医師や管理栄養士に相談を。</p>`}
let tt;function toast(m,act){const t=$('#toast');t.textContent=m;if(act){const b=document.createElement('button');b.textContent='元に戻す';b.onclick=()=>{act();t.classList.remove('on')};t.append(b)}t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),act?6000:2600)}
/* ---- 成長の反映。帳面を閉じて、本人の姿で見せる ---- */
async function gain(fn,msg){const o=me(),x0=S.xp;fn();const n=me();save();tab='home';draw(msg);
 if(n.l>o.l)return levelUp(o,n);const[x,y]=mid(hero);pose('flex');FX.burst(x,y,46,{k:'star',v:420,g:-200,s:4});FX.ring(x,y,160,'#f4b93c');SFX.coin();SFX.coin(2);pop('+'+(S.xp-x0)+' XP','me',1.1,'crit');hero.animate([{transform:'translateY(0)'},{transform:`translateY(${-6*PX}px)`},{transform:'none'}],{duration:300,easing:'steps(5)'});await sleep(1300);if(!B&&!busy)pose('idle')}
function addEx(){const c=calc();if(!c.xp)return toast('数字を入れてください');if(ex==='rest'&&S.logs.some(q=>q.d===day()&&q.id==='rest'))return toast('きょうの休養はもう記録した');
 const e=exOf(ex),en=ex==='rest'?1:clamp(Math.ceil(c.xp/30),1,3);draft={};
 const q={t:Date.now(),d:day(),id:ex,w:c.w,r:c.r,s:c.s,m:c.m,xp:c.xp,raw:c.raw,kcal:c.kcal,pr:c.pr,en,v:c.score};
 const bonus=ex!=='rest'&&S.week!==weekDays()[0]&&weekDays().filter(d=>active(d)||d===day()).length>=S.days;
 gain(()=>{S.logs.push(q);if(S.logs.length>400)S.logs.shift();S.xp+=c.xp;e.st.forEach((k,i)=>S.sx[i]+=c.xp*k);S.en=Math.min(15,S.en+en+(bonus?3:0));if(bonus){S.gold+=200;S.week=weekDays()[0]}S.last[ex]={w:c.w,r:c.r,s:c.s,m:c.m};if(ex!=='rest'&&(!S.pr[ex]||c.score>S.pr[ex].v))S.pr[ex]={v:c.score,w:c.w,r:c.r,s:c.s,m:c.m}},
 [e.n+(c.pr?'　自己ベスト更新！':''),bonus?`週${S.days}日の目標達成！ 気合が${en+3}つ、200銭もらった。`:`${desc(q)}。気合が${en}つたまった。`,`+${c.xp} XP`])}
function delEx(t){const i=S.logs.findIndex(q=>q.t===t);if(i<0)return;const back=JSON.stringify(S),q=S.logs[i],e=exOf(q.id);S.logs.splice(i,1);S.xp=Math.max(0,S.xp-q.xp);e.st.forEach((k,j)=>S.sx[j]=Math.max(0,S.sx[j]-q.xp*k));S.en=Math.max(0,S.en-(q.en||0));
 delete S.pr[q.id];for(const x of S.logs)if(x.id===q.id&&x.id!=='rest'&&(!S.pr[x.id]||x.v>S.pr[x.id].v))S.pr[x.id]={v:x.v,w:x.w,r:x.r,s:x.s,m:x.m};
 save();draw();const at=S.t;toast('記録を消しました',()=>{if(S.t!==at)return toast('そのあとに記録が変わったため戻せません');S={...JSON.parse(back),base:S.base};save();draw()})}
/* ---- 演出：レベルアップ ---- */
const open=(h,c='')=>{over.className=c;over.innerHTML=h;over.hidden=false;over.scrollTop=0},close=()=>{over.hidden=true;over.innerHTML='';over.className='';fast=false};
const ST='steps(1)',an=(e,k,d,o={})=>e.animate(k,{duration:fast?1:d,fill:'forwards',...o});
const fit=(c,k)=>{c.style.width=c.width*k+'px';return c};
async function levelUp(o,n){if(busy)return;busy=true;app.inert=true;fast=false;const up=rankOf(n.l)>rankOf(o.l),big=up?1.6:1,hk=Math.max(2,Math.floor(Math.min(innerHeight*.36/110,innerWidth/130)));
 open(`<canvas id="rays"></canvas><div class="lv"><canvas class="lvh sil"></canvas><div class="word" aria-label="${up?'進化':'レベルアップ'}"></div><div class="lvn" aria-label="レベル${n.l}"></div><div class="lvs win">${up?`<span class="rank">${RANKS[rankOf(n.l)][1]}の姿になった</span>`:''}${[['ちから','str'],['たいりょく','vit'],['すばやさ','agi']].map(([a,k])=>`<p><span>${a}</span><span>${o.st[k]} → <b>${n.st[k]}</b></span></p>`).join('')}<button class="go" id="lvok">もっと強くなる</button></div></div>`,'lvup');
 over.onpointerdown=e=>{if(e.target.id!=='lvok')skip()};
 const h=$('.lvh'),box=over.querySelector('.lv'),shot=(q,p)=>fit((blit(h,heroPix(q.l,q.st,S.look,S.gear,p)),h),hk);shot(o,'guard');
 const word=$('.word'),room=Math.min(innerWidth-24,760)/PX;let sz=Math.min(up?56:34,Math.floor(innerHeight*(up?.13:.1)/PX)),ls;do ls=[...(up?'進化':'LEVELUP')].map(c=>logo(c,sz));while(ls.reduce((a,c)=>a+c.width-5,8)>room&&sz-->12);ls.forEach((c,i)=>{c.style.margin=`0 ${-2*PX}px 0 ${(i===5?6:-2)*PX}px`;word.append(c)});$('.lvn').append(logo(`Lv${o.l}→${n.l}`,Math.min(24,Math.floor(innerHeight*.065/PX)),['#ffffff','#fff0a0','#f8c030']));
 const[x,y]=center(h),rc=$('#rays');rc.width=Math.ceil(innerWidth/PX);rc.height=Math.ceil(innerHeight/PX);rc.style.width=rc.width*PX+'px';let ph=0,rad=0,want=0;const R=Math.hypot(rc.width,rc.height),spin=setInterval(()=>{rad+=(want-rad)*.4;ph+=FX.calm?0:.05;FX.rays(rc,x/PX,y/PX,rad,ph,want<60?'#e8462c':'#e8682c',want<60?null:'#b82c20')},80);
 const T=1000*big;SFX.rise(T/1000+.1);want=46;FX.gather(x,y,90*big,T/1000+.2);FX.shake(8,T,box);FX.vib([20,60,20,60,40,40,60]);const bl=setInterval(()=>h.classList.toggle('sil'),110);await sleep(T);clearInterval(bl);
 FX.flash(520,1);SFX.boom();FX.vib(300);want=R*1.7;h.classList.remove('sil');shot(n,'flex');an(h,[{transform:`translateY(${-hk*14}px)`},{transform:`translateY(${-hk*14}px)`,offset:.5},{transform:'none'}],420,{easing:'steps(7)'});
 FX.shake(28,650,box);FX.burst(x,y,190*big,{v:1300,s:7,l:1.3});for(let i=0;i<3+up*2;i++)setTimeout(()=>FX.ring(x,y,300+i*170,['#fff','#f8c030','#fff'][i%3],34),i*110);
 await sleep(420);SFX.fanfare();
 for(const b of word.querySelectorAll('canvas')){an(b,[{opacity:1,transform:'translateY(-60vh)'},{opacity:1,transform:'none',offset:.7},{opacity:1,transform:`translateY(${-4*PX}px)`,offset:.85},{opacity:1,transform:'none'}],260,{easing:'steps(9)'});await sleep(up?240:80)}
 FX.shake(12,250,box);an($('.lvn'),[{opacity:1,transform:'scale(3)'},{opacity:1,transform:'none'}],200,{easing:'steps(4)'});
 const conf=()=>{for(const s of[0,1])FX.burst(s*innerWidth,innerHeight*.8,70*big,{k:'conf',v:1250,a:s?-2.2:-.95,g:750,d:1.3,s:4,l:3.2,cs:['#fff','#f4b93c','#5cc9a0','#ff9070','#58b0e8']})};conf();
 await sleep(420);an($('.lvs'),[{opacity:1,transform:'translateY(60px)'},{opacity:1,transform:'none'}],200,{easing:'steps(5)'});if(up){await sleep(300);conf()}
 fast=false;const ok=$('#lvok');ok.focus({preventScroll:true});await new Promise(r=>ok.onclick=r);clearInterval(spin);close();app.inert=false;busy=false;HS='idle';draw()}
/* ---- 演出：撃破 ---- */
async function killFx(f,sp){const[x,y]=mid(mon),boss=f.boss,bm=$('#beams'),bar=$('#dock');FX.flash(260,1);FX.focus(x,y,.4);SFX.hit(1);FX.shake(24,380);FX.vib([80,40,80]);pose('punch',0);mon.classList.add('hit');await sleep(110);mon.classList.remove('hit');await sleep(240);pose('idle');
 // 部屋が闇に落ち、体の割れ目から光がもれる
 const T=boss?1700:850;bm.width=Math.ceil(innerWidth/PX);bm.height=Math.ceil(innerHeight/PX);bm.style.width=bm.width*PX+'px';bm.hidden=false;let ph=0,rad=6;const go=()=>{ph+=FX.calm?0:.06;rad*=boss?1.16:1.3;FX.rays(bm,x/PX,y/PX,Math.min(rad,900),ph,'#f8c030','#2a0c18',13)},iv=setInterval(go,80);go();SFX.rise(T/1000);
 const w=[];for(let i=0;i<16;i++)w.push({transform:`translate(${(i%2?1:-1)*(FX.calm?0:1+(i>>2))*PX}px,${-(i>>3)*PX}px)`,easing:ST});mon.animate(w,{duration:T});
 const N=boss?6:3;for(let i=0;i<N;i++){await sleep(T/N);mon.classList.toggle('hit');if(i<N-1){const a=x+rnd(-60,60),b=y+rnd(-60,60);FX.burst(a,b,26,{v:700});FX.ring(a,b,110,'#fff0a0',14,.35);SFX.hit(0);FX.shake(10,160)}}
 mon.classList.remove('hit');FX.shatter(mon,mon.getBoundingClientRect(),boss?1250:950);mon.style.opacity=0;clearInterval(iv);
 FX.flash(480,1);SFX.boom();FX.shake(boss?44:32,750);FX.vib(400);FX.burst(x,y,boss?240:120,{v:1500,s:8,l:1.2});FX.burst(x,y,40,{k:'star',v:800,s:6,g:200,l:1.4});[0,120,240].forEach((t,i)=>setTimeout(()=>FX.ring(x,y,260+i*190,['#fff','#f8c030','#f07828'][i],40),t));
 bm.hidden=true;await sleep(380);pose('flex');const s=document.createElement('div');s.className='slam';stage.append(s);
 for(const c of sp?'必殺':'撃破'){const b=logo(c,52,['#ffffff','#ffd860','#f07828','#c83020']);s.append(b);b.animate([{transform:'scale(5)',opacity:1},{transform:'scale(2)',offset:.5},{transform:'none'}],{duration:210,easing:'steps(5)'});await sleep(200);SFX.slam();FX.shake(18,200);const[q,r]=center(b);FX.burst(q,r,30,{v:800});await sleep(150)}
 const pr=$('#pnm')?.getBoundingClientRect(),to=B&&pr?[pr.left+20,pr.top+12]:center($('#gd'));FX.burst(x,y,boss?46:24,{k:'coin',v:900,l:1.25,w:.5,cs:['#fff'],to});for(let i=0;i<8;i++)SFX.coin(i);
 await sleep(1350);s.remove();HS='idle'}
/* ---- バトル：攻撃も防御もタイミング ---- */
const POPC={'':['#ffffff','#f2e6c8','#c8b8a0'],crit:['#ffffff','#ffd860','#f07828'],heal:['#ffffff','#b0f0d0','#5cc9a0'],hurt:['#ffd0b8','#ff7050','#c83020']};
const pop=(t,who,h=1,c='')=>{const e=logo(t,c==='crit'?22:17,POPC[c]),r=(who==='me'?hero:mon).getBoundingClientRect();e.className='pop';$('#pops').append(e);const w=e.width*PX;e.style.left=clamp(r.left+r.width/2-w/2+rnd(-8,8),4,innerWidth-w-4)+'px';e.style.top=Math.max(90,r.bottom-r.height*(.3+h*.55))+'px';e.animate([{transform:'translateY(16px)'},{transform:`translateY(${-10*PX}px)`,offset:.2},{transform:`translateY(${-6*PX}px)`,offset:.35},{transform:`translateY(${-6*PX}px)`,offset:.85},{transform:`translateY(${-12*PX}px)`,opacity:0}],{duration:950,easing:'steps(16)'}).onfinish=()=>e.remove()};
const battleUI=()=>`<div class="win"><p id="msg">金色で止めろ！</p><div class="aim"><u></u><s style="width:${B.p.crit*100}%"></s><i id="mk"></i></div><button class="go" id="act">こうげき</button><div class="two"><button class="btn" id="spc"><i style="transform:scaleX(0)"></i><span>必殺技</span></button><button class="btn" data-do="flee">にげる</button></div></div>`;
function bars(){$('#php').style.width=Math.max(0,B.php/B.p.hp*100)+'%';$('#mhp').style.width=Math.max(0,B.hp/B.f.hp*100)+'%';$('#phn').textContent=Math.max(0,Math.ceil(B.php));$('#mhn').textContent=Math.max(0,Math.ceil(B.hp));$('#mnm').textContent=B.f.name;$('#pnm').textContent=S.name;const g=$('#spc');if(g){g.firstChild.style.transform=`scaleX(${B.g/100})`;g.classList.toggle('full',B.g>=100);g.disabled=B.g<100||B.phase!=='aim'}}
const hop=(e,dx,d,k=[0,1,0])=>e.animate(k.map(v=>({transform:`translateX(${Math.round(dx*v/PX)*PX}px)`})),{duration:d,easing:'steps(8)'});
const gap=()=>mid(mon)[0]-mid(hero)[0]-46*PX;
function fight(){if(!S.en||B||busy)return;S.en--;S.pend=1;save();const p=me(),f=target();B={f,p,hp:f.hp,php:p.hp,g:0,phase:'aim',t0:performance.now(),sp:1.15+Math.min(.9,f.n*.07)};tab='home';HS='idle';draw();bars();mon.animate([{transform:`translateX(${120*PX}px)`},{transform:'none'}],{duration:380,easing:'steps(9)'});FX.flash(160,.8);SFX.slam();requestAnimationFrame(loop)}
function loop(now){if(!B)return;if(B.phase==='aim'){const c=(now-B.t0)/1000*B.sp%2;B.pos=c<1?c:2-c;$('#mk').style.transform=`translateX(${B.pos*100}%)`}
 else if(B.phase==='def'){const k=(now-B.t0)/B.dur;$('#ring').style.transform=`rotate(45deg) scale(${Math.max(.75,2.6-k*1.85)})`;if(k>=1){B.phase='anim';struck()}}
 requestAnimationFrame(loop)}
const say=(m,b,d)=>{const e=$('#msg'),a=$('#act');if(e)e.textContent=m;if(a){a.textContent=b;a.classList.toggle('def',!!d)}};
function act(){if(!B)return;SFX.wake();if(B.phase==='aim')strike(false);else if(B.phase==='def'&&!B.guard){const d=B.dur-(performance.now()-B.t0);B.guard=d<200?'p':d<420?'g':'b';HS='guard';paint();$('#ring').style.borderColor=B.guard==='b'?'#7d6f78':'#f4b93c'}}
async function strike(sp){const b=B,d=Math.abs(b.pos-.5),q=sp?3:d<=b.p.crit/2+.01?2:d<=.2?1:0;b.phase='anim';bars();
 if(sp){b.g=0;const c=document.createElement('div'),h=fit(heroPix(b.p.l,b.p.st,S.look,S.gear,'wind'),6);c.className='cut';h.style.cssText+=';left:-226px;top:-58px';const n=logo(['根性拳','パンプ拳','筋肉祭'][Math.min(2,rankOf(b.p.l)>>1)],24,['#fff','#fff0a0','#f8c030']);n.style.cssText+=`;right:10px;bottom:14px`;c.append(h,n);stage.append(c);c.animate([{transform:'translateX(-100%)'},{transform:'none',offset:.18},{transform:'none',offset:.85},{transform:'translateX(100%)'}],{duration:950,easing:'steps(24)'});SFX.rise(.75);FX.vib([30,30,60]);await sleep(940);c.remove();if(B!==b)return}
 pose('wind');hop(hero,-8*PX,130,[0,1,1]);await sleep(130);if(B!==b)return;pose('punch');const g=gap();hop(hero,g,230,[.2,1,1]);await sleep(120);if(B!==b)return;
 const dmg=b.p.atk*[.65,1.1,1.9,4][q]*rnd(.93,1.07),[x,y]=mid(mon);b.hp-=dmg;b.g=Math.min(100,b.g+[8,18,34,0][q]);mon.classList.add('hit');
 pop(fmt(dmg),'foe',.75,q>1?'crit':'');if(q>1)pop(sp?'必殺！':'会心！','foe',1.15,'crit');SFX.hit(q>1);FX.burst(x-20*PX,y,[10,24,60,130][q],{v:[400,600,1000,1400][q],s:[3,4,6,8][q]});FX.ring(x-20*PX,y,[60,110,220,380][q],q>1?'#f8c030':'#fff',20,.35);FX.shake([3,8,18,30][q],260);if(q>1){FX.focus(x,y,.2);FX.vib(60)}
 hop(mon,(4+q*5)*PX,300);bars();await sleep(q>1?130:80);mon.classList.remove('hit');if(b.hp<=0)return win(sp);
 await sleep(120);pose('idle');hop(hero,g,180,[1,.4,0]);await sleep(330);if(B!==b)return;b.phase='def';b.guard='';b.dur=Math.max(720,1150-b.f.n*30)+rnd(-90,140);b.t0=performance.now();$('#ring').hidden=false;$('#ring').style.borderColor='#fff';say('枠が縮みきる瞬間に…','ガード',1);bars();
 pose('idle',1);mon.animate([{transform:'none'},{transform:`translateX(${10*PX}px)`,offset:.8},{transform:`translateX(${-gap()}px)`}],{duration:b.dur,easing:'steps(14)'})}
async function struck(){const b=B;$('#ring').hidden=true;MA=0;hop(mon,-gap(),260,[1,.5,0]);const[x,y]=mid(hero);
 if(b.guard!=='p'&&Math.random()<b.p.dodge){pop('ひらり','me',1.1,'heal');b.g=Math.min(100,b.g+15);pose('idle');hop(hero,-26*PX,320)}
 else{const d=b.f.atk*({p:.12,g:.4,b:.8}[b.guard]||1)*rnd(.9,1.1);b.php-=d;pop(fmt(d),'me',.75,'hurt');
  if(b.guard==='p'){pop('完璧！','me',1.15,'heal');b.g=Math.min(100,b.g+22);SFX.guard();FX.ring(x,y,150,'#b0f0d0');FX.burst(x+16*PX,y,30,{cs:['#fff','#b0f0d0','#5cc9a0']});pose('guard')}
  else{pose(b.guard==='g'?'guard':'hurt');hero.classList.add('hit');setTimeout(()=>hero.classList.remove('hit'),90);hop(hero,(b.guard==='g'?-4:-10)*PX,240);SFX.hurt();FX.shake(b.guard==='g'?7:15,260);FX.burst(x,y,20,{});FX.vib(50);b.g=Math.min(100,b.g+10)}}
 bars();await sleep(480);if(B!==b)return;if(b.php<=0)return lose();pose('idle');b.phase='aim';b.t0=performance.now();say(b.g>=100?'必殺技が使える！':'金色で止めろ！','こうげき');bars()}
function end(){B=null;S.pend=0;$('#ring').hidden=true;HS='idle';MA=0}
async function win(sp){const f=B.f,first=!S.kills[f.i],g=Math.round(f.gold*(f.n<S.stage?.5:1)),adv=f.n===S.stage;busy=true;B.phase='anim';dock.inert=true;
 // 演出の途中で閉じても報酬が残るよう、先に保存する
 S.pend=0;S.gold+=g;S.kills[f.i]=(S.kills[f.i]||0)+1;if(adv)S.stage++;save();
 say(f.boss?'塔のぬしを倒した！':'倒した！','…');await killFx(f,sp);end();pick=null;busy=false;dock.inert=false;mon.style.opacity=1;
 draw();open(`<div class="card win"><h2>${f.name}を倒した</h2><p class="loot"><span>賞金</span><span>${fmt(g)}銭</span></p>${first?'<p class="loot"><span>はじめての撃破</span><span>塔に記された</span></p>':''}${adv?`<p class="loot"><span>${S.stage+1}階の住人</span><span>${foe(S.stage).name}</span></p>`:''}<button class="go" data-do="close">${adv?'上の階へ':'もどる'}</button></div>`);over.querySelector('button').focus()}
function lose(){const f=B.f;pose('hurt');SFX.lose();end();draw();open(`<div class="card win"><h2>あと一歩だった</h2><p>${f.name}の推奨はLv${f.lv}、いまはLv${me().l}。運動を記録すれば、もっと強い自分で挑める。</p><button class="go" data-do="train">運動を記録する</button><button class="btn" data-do="close">もどる</button></div>`)}
/* ---- 初回 ---- */
function intro(){open(`<div class="title"><div class="lg"></div><div><p>なまけの塔に、八つの怠け心が住みついた。<br>現実で鍛えた分だけ、強くなれる。</p><button class="go" data-do="begin" style="margin:auto">はじめる</button></div></div>`,'ttl');dock.style.visibility='hidden';$('#status').style.visibility='hidden';const k=over.querySelector('.lg'),s=Math.min(30,Math.floor(innerWidth/PX/6.2));k.style.cssText='display:grid;justify-items:center';k.append(logo('キンニク',s*1.35|0),logo('冒険記',s*1.75|0,['#ffffff','#f2e6c8','#c8a890']))}
function setup(){open(`<form id="fst" class="card win"><h2>自分をつくる</h2>${profile(1)}<p class="note">食べる目標からPFCも自動で決まる。あとから「食事」で変えられる。</p><button class="go">塔に入る</button></form>`);preview();for(const k in draft){const e=over.querySelector('#'+k);if(e)e.value=draft[k]}}
function readProfile(){S.name=$('#pn').value.trim()||'勇者';for(const[id,k,d]of[['pk','kg',60],['pg','goal',S.goal],['pd','days',3]])S[k]=num(id,d)||d}
const DO={fight,begin(){setup()},close(){close();draw()},train(){close();tab='ex';draw()},flee(){if(!B||B.phase==='anim'||busy)return;end();save();draw();toast('うまく逃げきった')},
 meal(d=day()){if(S.done[d]||!S.meals[d]?.length)return;const j=judge(d),k=eaten(d)[0];tab='home';gain(()=>{S.done[d]={r:j.pt+'点',pt:j.pt,xp:j.xp,k};S.xp+=j.xp;S.sx=S.sx.map(v=>v+j.xp/3);S.en=Math.min(15,S.en+j.en)},[`${d===day()?'きょう':'きのう'}の食事は ${j.pt}点`,j.pt>=90?'みごと。体の芯まで力がみなぎる。':j.pt>=60?'悪くない。目標まであと少し。':'記録できたことが、まず一歩。',`+${j.xp} XP`])},
 mealY(){DO.meal(day(1))},fit(){const t=clamp(kcalOf([0,1,2].map(i=>num('g'+i,0))),1200,6000);$('#pg').value=draft.pg=t;gsum()},
 snd(){S.snd=!S.snd;save();draw()},fx(){S.fx=S.fx==='full'?'calm':'full';save();draw()},
 demoLv(){const o=me();levelUp(o,{...o,l:o.l+1,st:statOf(o.l+1,S.sx.map(v=>v+80))})},
 demoRank(){const o=me(),r=rankOf(o.l);if(r>3)return DO.demoLv();const nx=RANKS[r+1][0],x=totalXp(nx)/3;levelUp(o,{l:nx,st:statOf(nx,[x,x,x])})},
 async demoKill(b){if(busy)return;busy=true;app.inert=true;const keep=pick;tab='home';if(b===true)pick=7;draw();await sleep(300);await killFx(curFoe,false);mon.style.opacity=1;pick=keep;busy=false;app.inert=false;tab='me';draw()},demoBoss(){DO.demoKill(true)},
 reset(){open(`<div class="card win"><h2>記録をすべて消しますか？</h2><p>レベル、運動、食事の記録が消える。元には戻せない。</p><button class="go" data-do="close">やめる</button><button class="btn" data-do="wipe">すべて消す</button></div>`)},
 wipe(){const u=S.uid,b=S.base;S={...fresh(),uid:u,base:b};save();draft={};tab='home';draw();intro()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(B&&e.target.closest('#stage'))act();return}SFX.wake();const d=b.dataset;
 if(b.id==='act'){if(e.detail===0)act();return}if(b.id==='spc'){if(B?.phase==='aim'&&B.g>=100)strike(true);return}
 if(b.closest('#cmd,.list,header'))SFX.tone(740,.06,{v:.04});
 if(d.do)DO[d.do]();else if(d.tab){if(B||busy)return;const was=tab;tab=d.tab;draft={};if(tab!=='home')HS='idle';draw();(tab==='home'?$(`#cmd [data-tab=${was}]`):panel)?.focus({preventScroll:true})}
 else if(d.step){const i=$('#'+d.for),v=clamp(Math.round(((+i.value||0)+ +d.step)*10)/10,+i.min,+i.max);i.value=draft[i.id]=v;if(tab==='ex')est();gsum()}
 else if(d.bal){const k=num('pg',0)||S.goal;grams(k,BAL[+d.bal][1]).forEach((g,i)=>{$('#g'+i).value=draft['g'+i]=g});gsum()}
 else if(d.pick){pick=+d.pick;tab='home';draw()}else if(d.gear){const i=+d.gear,c=gcost(S.gear[i]);if(S.gold>=c&&S.gear[i]<20){S.gold-=c;S.gear[i]++;save();draw();SFX.guard();const[x,y]=center(panel.querySelector('.pv'));FX.burst(x,y,40,{k:'star',s:5});toast(GEAR[i][0]+'をきたえた')}}
 else if(d.grp){grp=d.grp;ex=EX.find(q=>inGroup(q,grp)).id;draft={};draw()}else if(d.ex){ex=d.ex;draft={};draw()}else if(d.del)delEx(+d.del);
 else if(d.meal)addMeal(quick()[+d.meal]);else if(d.mdel){S.meals[day()].splice(+d.mdel,1);save();draw()}
 else if(d.look){const[k,v]=d.look.split('|');S.look[k]=k==='long'?!!v:+v;b.closest('form').querySelectorAll(`[data-look^=${k}]`).forEach(q=>q.setAttribute('aria-pressed',k==='long'?!!v:q===b));if(k==='long')b.dataset.look='long|'+(v?'':1);preview();paint();if(S.made)save()}});
function addMeal(q){const d=day();if(S.done[d])return draw();(S.meals[d]??=[]).push({...q});const ks=Object.keys(S.meals).sort();while(ks.length>60)delete S.meals[ks.shift()];const dk=Object.keys(S.done).sort();while(dk.length>400)delete S.done[dk.shift()];for(const k of['mn','mk','m0','m1','m2'])delete draft[k];save();draw();SFX.coin()}
document.addEventListener('submit',e=>{e.preventDefault();SFX.wake();const id=e.target.id;if(id==='fex')addEx();else if(id==='fme'){const m=[0,1,2].map(i=>num('m'+i,0)),has=m.some(Boolean),k=Math.round(num('mk',0))||kcalOf(m);if(!k)return toast('カロリーかPFCを入れてください');addMeal({n:$('#mn').value.trim()||'食事',k,...(has?{p:m[0],f:m[1],c:m[2]}:{})})}else if(id==='fgo'){S.goal=num('pg',0)||S.goal;S.pfc=[0,1,2].map(i=>num('g'+i,0)||1);draft={};save();draw();toast('目標を保存しました')}else if(id==='fpr'||id==='fst'){readProfile();if(id==='fst')S.pfc=grams(S.goal,BAL[0][1]);S.made=true;draft={};save();if(id==='fst'){close();dock.style.visibility=$('#status').style.visibility='';shown='';draw()}else{draw();toast('保存しました')}}});
document.addEventListener('input',e=>{if(e.target.id)draft[e.target.id]=e.target.value;if(tab==='ex')est();gsum()});
document.addEventListener('toggle',e=>{if(e.target.id==='dgo')draft.dgo=e.target.open},true);
document.addEventListener('pointerdown',e=>{if(e.target.closest('#act')){e.preventDefault();act()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!B&&!busy&&over.hidden&&tab!=='home'){tab='home';draw();return}if(B&&!busy&&(e.key===' '||e.key==='Enter')&&!e.target.closest?.('[data-do],#spc')){e.preventDefault();if(!e.repeat)act()}
 const c=[...document.querySelectorAll('#cmd button:not(:disabled)')],i=c.indexOf(document.activeElement);if(e.key.startsWith('Arrow')&&c.length&&panel.hidden&&over.hidden){e.preventDefault();c[clamp(i<0?0:i+({ArrowRight:1,ArrowLeft:-1,ArrowDown:i?3:1,ArrowUp:-3}[e.key]),0,c.length-1)].focus()}});
const hot=window.claude?.hot;hot?.snapshot?.(()=>({tab,grp,ex,draft}));
async function start(d={}){if(d.tab){tab=PAGE[d.tab]?d.tab:'home';grp=d.grp;ex=d.ex;draft=d.draft||{}}
 const fonts=Promise.race([Promise.all([document.fonts.load('16px DotGothic16','月曜推あ'),document.fonts.load('24px "Dela Gothic One"','キンニク冒険記撃破必殺進化会心！LEVELUP0123456789')]),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
 await Promise.all([load(),fonts]);if(S.pend){S.pend=0;S.en++;save()}if(!S.made)tab='home';draw();if(!S.made)intro()}
hud();layout();
if(hot?.ready)hot.ready(start);else start(hot?.data??{});
}
