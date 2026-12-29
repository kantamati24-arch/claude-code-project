{
const app=$('#app'),stage=$('#stage'),panel=$('#panel'),over=$('#over');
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
let S=fresh(),tab='go',sub='foe',grp='w',ex='bench',pick=null,draft={},B=null,busy=false;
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
/* ---- 描画 ---- */
const ICO={en:`<svg viewBox="0 0 24 24"><path d="M13 1L4 14h7l-2 9L20 9h-8z" fill="#ffd028" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/></svg>`,gd:`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#ffd028" stroke="${K}" stroke-width="2.4"/><path d="M9 7v10M15 7v10M9 12h6" stroke="${K}" stroke-width="2.4"/></svg>`};
const TABS=[['go','冒険','M5 19L19 5M14 5h5v5M5 5l5 5M14 14l5 5M4 16l4 4'],['ex','運動','M7 12h10M4 8v8M7 6v12M17 6v12M20 8v8'],['eat','食事','M7 3v18M4 3v5q0 3 3 3t3-3V3M17 21V3q-4 3-4 10h4'],['log','記録','M4 20V10M10 20V4M16 20v-7M21 20H3'],['me','設定','M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6']];
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
function hud(){const m=me();$('#lv').textContent='Lv.'+m.l;$('#nm').textContent=S.name;$('#xpb').style.width=m.into/m.need*100+'%';$('#xpt').textContent=`次のレベルまで ${m.need-m.into} XP`;$('#en').innerHTML=ICO.en+`気合 ${S.en}`;$('#gd').innerHTML=ICO.gd+fmt(S.gold)}
const target=()=>foe(pick??S.stage);
function scene(){const m=me(),f=B?.f||target();$('#bg').innerHTML=bgSVG(Math.floor(f.n/3));$('#hero').innerHTML=heroSVG(m.l,m.st,S.look);$('#mon').innerHTML=monSVG(f.i);$('#mon').style.opacity=1;$('#bars').hidden=!B}
function draw(){hud();scene();FX.calm=S.fx==='calm'||matchMedia('(prefers-reduced-motion:reduce)').matches;FX.sound=S.snd;
 $('#tabs').innerHTML=TABS.map(([id,n,d])=>`<button data-tab="${id}" ${id===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join('');
 panel.innerHTML=B?battleUI():{go:goUI,ex:exUI,eat:eatUI,log:logUI,me:meUI}[tab]();if(!B&&tab==='ex')est();sub=B?'foe':sub;
 for(const e of panel.querySelectorAll('input[id],select[id]'))if(draft[e.id]!=null)e.value=draft[e.id];gsum()}
const GEAR=[['鉄のグローブ','攻撃力'],['革のプロテクター','HP'],['風のシューズ','会心のはば']],gcost=n=>Math.round(60*1.45**n);
const totalXp=lv=>{let x=0;for(let l=1;l<lv;l++)x+=need(l);return x};
const AREA=['夕焼けの荒野','みどりの湖畔','赤い夜の砂漠'];
function goUI(){return`<div class="chips">${[['foe','次の相手'],['map','ロードマップ'],['gear','装備']].map(([k,n])=>`<button data-sub="${k}" aria-pressed="${k===sub}">${n}</button>`).join('')}</div>`+{foe:foeUI,map:mapUI,gear:gearUI}[sub]()}
function foeUI(){const f=target(),m=me(),mx=Math.max(20,m.st.str,m.st.vit,m.st.agi);
 return`<h1>${f.n===S.stage?'次の相手':'もう一度戦う'}</h1><div class="foecard">${monSVG(f.i)}<div><b>${f.name}</b><p>${f.w}</p><p>推奨 Lv.${f.lv}　賞金 ${fmt(f.gold*(f.n<S.stage?.5:1))}</p></div></div>
 <button class="btn go" data-do="fight" ${S.en?'':'disabled'}>${S.en?'気合を1つ使って戦う':'気合がない。運動してためよう'}</button>
 <h2>${RANKS[rankOf(m.l)][1]}のからだ</h2>${[['ちから','str','攻撃力'],['たいりょく','vit','HP'],['すばやさ','agi','会心と回避']].map(([n,k,d])=>`<div class="stat"><span>${n}<small>${d}</small></span><div class="meter"><i style="width:${m.st[k]/mx*100}%"></i></div><b>${m.st[k]}</b></div>`).join('')}`}
function gearUI(){return`<h1>装備をきたえる</h1>${GEAR.map(([n,d],i)=>`<div class="row"><span><b>${n} +${S.gear[i]}</b><small>${d}が上がる</small></span><button class="btn sm" data-gear="${i}" ${S.gold<gcost(S.gear[i])||S.gear[i]>=20?'disabled':''}>${S.gear[i]>=20?'最大':fmt(gcost(S.gear[i]))+' 払う'}</button></div>`).join('')}`}
// ロードマップ：いまの周の8体と、次の周の1体目。道は節の位置から引く
function mapUI(){const H=116,cyc=Math.floor(S.stage/8),fs=[...Array(9)].map((_,i)=>foe(cyc*8+i)),X=i=>[17,30][i%2],at=S.stage%8,Y=i=>i*H+H/2;
 const road=n=>{let d=`M${X(0)} ${Y(0)}`;for(let i=1;i<=n;i++)d+=`C${X(i-1)} ${Y(i-1)+H/2} ${X(i)} ${Y(i)-H/2} ${X(i)} ${Y(i)}`;return d};
 return`<h1>ボスまであと${8-at}体</h1><p>${cyc?cyc+1+'周目。':''}倒した相手とは、タップでもう一度戦えます。</p><div class="map" style="height:${9*H}px"><svg viewBox="0 0 100 ${9*H}" preserveAspectRatio="none" aria-hidden="true"><path d="${road(8)}" class="ahead"/>${at?`<path d="${road(at)}" class="past"/>`:''}</svg>
 ${fs.map((f,i)=>{const past=f.n<S.stage,now=f.n===S.stage,left=totalXp(f.lv)-S.xp,area=i===0||Math.floor(f.n/3)!==Math.floor((f.n-1)/3);
  return`<button data-pick="${f.n}" ${past||now?'':'disabled'} class="node ${past?'past':now?'now':''} ${f.boss?'boss':''}" style="top:${i*H}px;height:${H}px;--x:${X(i)}%"><span class="face">${monSVG(f.i)}</span><span class="tag">${f.boss?'<small class="area">ボス</small>':area?`<small class="area">${AREA[Math.floor(f.n/3)%3]}</small>`:''}<b>${f.name}</b><small>推奨 Lv.${f.lv}　賞金 ${fmt(f.gold)}</small><small class="st">${past?`撃破ずみ（通算${S.kills[f.i]||1}体）`:now?'いまここ':left>0?`推奨Lvまで あと${fmt(left)} XP`:'レベルは足りている'}</small></span></button>`}).join('')}</div>`}
const field=(id,l,v,min,max,step=1)=>`<label for="${id}">${l}<input id="${id}" type="number" inputmode="decimal" value="${v}" min="${min}" max="${max}" step="${step}"></label>`;
function exUI(){const e=exOf(ex),l=S.last[ex]||{},w=l.w??40,r=l.r??10,s=l.s??3,m=l.m??30;
 return`<h1>きょうの運動を記録</h1><div class="chips">${GROUP.map(([g,n])=>`<button data-grp="${g}" aria-pressed="${g===grp}">${n}</button>`).join('')}</div>
 <form id="fex">${grp==='r'?'<p>休むのもトレーニングのうち。1日1回、休養日を記録すると気合が1つ戻ります。</p>':`<label for="xsel">種目<select id="xsel">${EX.filter(q=>inGroup(q,grp)).map(q=>`<option value="${q.id}" ${q.id===ex?'selected':''}>${q.n}</option>`).join('')}</select></label><br>
 <div class="fields">${e.k==='c'?field('xm','時間（分）',m,1,300):(e.k==='w'?field('xw','重さ（kg）',w,1,400,.5):'')+field('xr',e.k==='h'?'秒数':'回数',e.k==='h'?l.r??45:r,1,e.k==='h'?600:100)+field('xs','セット',s,1,20)}</div>`}
 <p class="est" id="est"></p><button class="btn go">記録して強くなる</button></form>
 <h2>きょうの記録</h2>${logs(S.logs.filter(q=>q.d===day()))||'<p>まだありません。1セットだけでも経験値になります。</p>'}
 <p class="note">1日300 XPを超えた分は伸びがゆるやかになります。痛みや体調不良があるときは休んでください。</p>`}
const num=(id,d)=>{const e=$('#'+id);if(!e)return d;const v=+e.value;return e.value!==''&&isFinite(v)?clamp(v,+e.min,+e.max):0};
function calc(){const e=exOf(ex),o={id:ex,w:num('xw',0),r:num('xr',0),s:num('xs',0),m:num('xm',0)};let raw=0,kcal=0;
 if(e.k==='c'){kcal=e.m*S.kg*o.m/60*1.05;raw=kcal*.28}else if(e.k==='r')raw=15;else{kcal=o.s*2.5/60*5*S.kg*1.05*(o.r?1:0);raw=e.k==='h'?o.r*o.s*.2:o.r*o.s*1.3*(e.k==='w'?Math.min(3,o.w/S.kg):e.m)}
 const score=e.k==='w'?o.w*(1+o.r/30):e.k==='c'?o.m:o.r,had=S.pr[ex],pr=e.k!=='r'&&raw>0&&had&&score>had.v;if(pr)raw*=1.5;
 let used=S.logs.filter(q=>q.d===day()).reduce((a,q)=>a+q.raw,0),left=raw,xp=0;for(const[cap,rate]of[[300,1],[500,.5],[1e9,.2]]){const t=clamp(cap-used,0,left);xp+=t*rate;used+=t;left-=t}
 return{...o,raw:Math.round(raw),xp:raw>0?Math.max(1,Math.round(xp)):0,kcal:Math.round(kcal),pr,score}}
function est(){const c=calc(),e=$('#est');if(e)e.textContent=c.xp?`+${c.xp} XP${c.kcal?`　消費 約${c.kcal} kcal`:''}${c.pr?'　自己ベスト更新！':''}`:'数字を入れてください'}
const desc=q=>{const e=exOf(q.id);return e.k==='c'?q.m+'分':e.k==='r'?'しっかり休んだ':(e.k==='w'?q.w+'kg × ':'')+q.r+(e.k==='h'?'秒':'回')+' × '+q.s+'セット'};
const logs=a=>a.slice().reverse().map(q=>`<div class="row"><span><b>${exOf(q.id).n}</b>${q.pr?' <b style="color:var(--red)">自己ベスト</b>':''}<small>${q.d===day()?'':local(q.d).toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})+'　'}${desc(q)}　+${q.xp} XP</small></span><button class="btn sm" data-del="${q.t}">消す</button></div>`).join('');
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
const goalForm=()=>`<form id="fgo"><div class="fields">${field('pg','カロリー（kcal）',S.goal,1200,6000)}${pfc().map((g,i)=>field('g'+i,MAC[i]+'（g）',g,1,900)).join('')}</div><p class="note" id="gsum"></p>
 <label>割合からPFCを自動で決める</label><div class="chips">${BAL.map(([n,b],i)=>`<button type="button" data-bal="${i}">${n} ${b.map(q=>Math.round(q*100)).join(':')}</button>`).join('')}</div><button type="button" class="btn sm" data-do="fit">カロリーをPFCの合計に合わせる</button><br><br><button class="btn go">目標を保存する</button></form>`;
function gsum(){const e=$('#gsum');if(!e)return;const t=kcalOf([0,1,2].map(i=>num('g'+i,0))),k=num('pg',0);e.textContent=`PFCの合計は ${fmt(t)} kcal。`+(k&&Math.abs(t/k-1)>.05?`カロリーの目標と${fmt(Math.abs(t-k))} kcalずれています。`:'カロリーの目標と合っています。')}
function eatUI(){const e=eaten(),g=[S.goal,...pfc()],done=S.done[day()],j=judge(),list=S.meals[day()]||[],burn=S.logs.filter(q=>q.d===day()).reduce((a,q)=>a+(q.kcal||0),0),y=day(1),old=S.meals[y]?.length&&!S.done[y];
 return`${old?`<div class="foecard" style="display:block"><p style="margin:0 0 10px"><b>きのうの食事がまだ確定していません</b>${judge(y).pt}点　+${judge(y).xp} XP</p><button class="btn sm" data-do="mealY">きのうの分を確定する</button></div>`:''}<h1>きょうの食事</h1>
 ${['カロリー',...MAC].map((n,i)=>{const u=i?'g':'kcal',d=g[i]-e[i];return`<div class="mac"><b>${n}</b><span><b>${g1(e[i])}</b> / ${fmt(g[i])} ${u}</span><small>${near(e[i],g[i])===1?'目標どおり':d>0?`あと${g1(d)} ${u}`:`${g1(-d)} ${u}オーバー`}</small><div class="kbar"><i style="width:${Math.min(100,e[i]/g[i]/1.5*100)}%"></i><u style="left:60%;width:13.33%"></u></div></div>`}).join('')}
 <p class="score">${done?`<b>${esc(done.r)}</b> で確定ずみ　+${done.xp} XP`:list.length?`いま確定すると <b>${j.pt}点</b>　+${j.xp} XP${j.en?`　気合+${j.en}`:''}`:'食べたものを追加すると、点数が出ます'}</p>
 ${done||!list.length?'':'<button class="btn go" data-do="meal">1日の食事を確定する</button>'}
 <details id="dgo" ${draft.dgo?'open':''}><summary>目標のカロリーとPFCを変える</summary>${goalForm()}</details>
 ${done?'':`<h2>食べたものを追加</h2><form id="fme"><label for="mn">名前<input id="mn" maxlength="30" placeholder="昼ごはん" autocomplete="off"></label><br><div class="fields">${field('mk','カロリー（kcal）','',0,5000)}${MAC.map((n,i)=>field('m'+i,n+'（g）','',0,500,.1)).join('')}</div><p class="note">PFCだけ入れれば、カロリーは自動で計算します。</p><button class="btn">追加する</button></form><div class="chips" style="margin-top:16px">${quick().map((q,i)=>`<button data-meal="${i}">${esc(q.n)} ${fmt(q.k)}</button>`).join('')}</div>`}
 ${list.length?'<h2>きょう食べたもの</h2>':''}${list.map((q,i)=>`<div class="row"><span><b>${esc(q.n)}</b><small>${q.p==null?'PFCは未入力':`P ${g1(q.p)}　F ${g1(q.f)}　C ${g1(q.c)}`}</small></span>${fmt(q.k)} kcal ${done?'':`<button class="btn sm" data-mdel="${i}">消す</button>`}</div>`).join('')}
 <p class="note" style="margin-top:20px">緑の範囲（目標の±10%）に入ると満点で、離れるほど点が下がります。配点はカロリー40点、PFCが20点ずつ。少なすぎても減点です。候補の数値は目安です。運動での消費は約${fmt(burn)} kcal。</p>`}
const weekDays=()=>{const w=(new Date().getDay()+6)%7;return[...Array(7)].map((_,i)=>day(w-i))};
const active=d=>S.logs.some(q=>q.d===d&&q.id!=='rest');
function logUI(){const w=weekDays(),n=w.filter(active).length,h=[...Array(14)].map((_,i)=>S.logs.filter(q=>q.d===day(13-i)).reduce((a,q)=>a+q.xp,0)),mx=Math.max(1,...h),pr=Object.entries(S.pr);
 return`<h1>今週は${n}日運動した</h1><div class="week">${w.map((d,i)=>`<div class="${active(d)?'on':''} ${d===day()?'now':''}">${'月火水木金土日'[i]}</div>`).join('')}</div><p>${n>=S.days?'週の目標を達成！':`目標の週${S.days}日まで、あと${S.days-n}日。達成すると気合3つと賞金200。`}</p>
 <h2>14日間の経験値</h2><div class="hist" role="img" aria-label="14日間の合計${h.reduce((a,b)=>a+b)}XP">${h.map(v=>`<i style="height:${v/mx*100}%" title="${v} XP"></i>`).join('')}</div><div class="hx"><span>2週間前</span><span>最高 ${Math.max(...h)} XP</span><span>きょう</span></div>
 ${pr.length?`<h2>自己ベスト</h2>${pr.map(([id,p])=>`<div class="row"><span><b>${exOf(id).n}</b></span>${desc({...p,id})}</div>`).join('')}`:''}
 <h2>これまでの運動</h2>${logs(S.logs.slice(-60))||'<p>運動を記録するとここに並びます。</p>'}`}
const profile=first=>`<div class="fields"><label for="pn">名前<input id="pn" maxlength="10" value="${esc(S.name)}" autocomplete="off"></label>${field('pk','体重（kg）',S.kg,30,250,.1)}</div><div class="fields">${first?field('pg','目標カロリー（kcal/日）',S.goal,1200,6000):''}${field('pd','週の運動日数',S.days,1,7)}</div>
 <label>髪の色</label><div class="chips">${['黒','赤茶','金','青緑'].map((n,i)=>`<button type="button" data-look="hair|${i}" aria-pressed="${S.look.hair===i}">${n}</button>`).join('')}<button type="button" data-look="long|${S.look.long?'':1}" aria-pressed="${S.look.long}">ロング</button></div><label>肌の色</label><div class="chips">${['明るい','小麦','濃い'].map((n,i)=>`<button type="button" data-look="skin|${i}" aria-pressed="${S.look.skin===i}">${n}</button>`).join('')}</div>`;
function meUI(){return`<h1>自分の設定</h1><form id="fpr">${profile()}<button class="btn go">保存する</button></form>
 <h2>1日の目標</h2>${goalForm()}
 <h2>演出を試す</h2><p>記録には影響しません。</p><div class="chips"><button data-do="demoLv">レベルアップ</button><button data-do="demoRank">進化</button><button data-do="demoKill">撃破</button><button data-do="demoBoss">ボス撃破</button></div>
 <h2>音と演出</h2><div class="chips"><button data-do="snd" aria-pressed="${S.snd}">効果音</button><button data-do="fx" aria-pressed="${S.fx==='full'}">派手な演出（光と揺れ）</button></div>
 <h2>データ</h2><p>${ref?'記録は自分のアカウントに保存され、別の端末でも続きから遊べます。':'いまはこの端末のブラウザにだけ保存しています。'}</p><button class="btn sm" data-do="reset">最初からやり直す</button>
 <p class="note" style="margin-top:20px">消費カロリーは体重と運動強度からの目安です。目標カロリーに迷う場合や持病がある場合は、医師や管理栄養士に相談してください。</p>`}
let tt;function toast(m,act){const t=$('#toast');t.textContent=m;if(act){const b=document.createElement('button');b.textContent='元に戻す';b.onclick=()=>{act();t.className=''};t.append(b)}t.className='on';clearTimeout(tt);tt=setTimeout(()=>t.className='',act?6000:2600)}
/* ---- 成長の反映 ---- */
async function gain(fn){const o=me();fn();const n=me();save();draw();
 if(n.l>o.l)await levelUp(o,n);else{const[x,y]=center($('#hero'));FX.burst(x,y,40,{k:'star',v:420,g:-200,s:14});FX.ring(x,y,160,'#ffd028');$('#hero svg').animate([{transform:'scale(1)'},{transform:'scale(1.13,1.16)'},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,1.6,.4,1)'});SFX.coin();pop('+'+(S.xp-lastXp)+' XP',26,45,'crit')}}
let lastXp=0;
function addEx(){const c=calc();if(!c.xp)return toast('数字を入れてください');if(ex==='rest'&&S.logs.some(q=>q.d===day()&&q.id==='rest'))return toast('きょうの休養はもう記録しました');
 const e=exOf(ex),en=ex==='rest'?1:clamp(Math.ceil(c.xp/30),1,3);lastXp=S.xp;draft={};
 const q={t:Date.now(),d:day(),id:ex,w:c.w,r:c.r,s:c.s,m:c.m,xp:c.xp,raw:c.raw,kcal:c.kcal,pr:c.pr,en,v:c.score};
 const bonus=!B&&ex!=='rest'&&S.week!==weekDays()[0]&&weekDays().filter(d=>active(d)||d===day()).length>=S.days;
 gain(()=>{S.logs.push(q);if(S.logs.length>400)S.logs.shift();S.xp+=c.xp;e.st.forEach((k,i)=>S.sx[i]+=c.xp*k);S.en=Math.min(15,S.en+en+(bonus?3:0));if(bonus){S.gold+=200;S.week=weekDays()[0]}S.last[ex]={w:c.w,r:c.r,s:c.s,m:c.m};if(ex!=='rest'&&(!S.pr[ex]||c.score>S.pr[ex].v))S.pr[ex]={v:c.score,w:c.w,r:c.r,s:c.s,m:c.m}});
 toast(bonus?`週${S.days}日の目標達成！ 気合+${en+3}、賞金+200`:c.pr?`自己ベスト更新！ 気合+${en}`:`気合+${en}`)}
function delEx(t){const i=S.logs.findIndex(q=>q.t===t);if(i<0)return;const back=JSON.stringify(S),q=S.logs[i],e=exOf(q.id);S.logs.splice(i,1);S.xp=Math.max(0,S.xp-q.xp);e.st.forEach((k,j)=>S.sx[j]=Math.max(0,S.sx[j]-q.xp*k));S.en=Math.max(0,S.en-(q.en||0));
 delete S.pr[q.id];for(const x of S.logs)if(x.id===q.id&&x.id!=='rest'&&(!S.pr[x.id]||x.v>S.pr[x.id].v))S.pr[x.id]={v:x.v,w:x.w,r:x.r,s:x.s,m:x.m};
 save();draw();const at=S.t;toast('記録を消しました',()=>{if(S.t!==at)return toast('そのあとに記録が変わったため戻せません');S={...JSON.parse(back),base:S.base};save();draw()})}
/* ---- 演出：レベルアップ ---- */
const open=(h,c='')=>{over.className=c;over.innerHTML=h;over.hidden=false;over.scrollTop=0},close=()=>{over.hidden=true;over.innerHTML='';over.className='';fast=false};
async function levelUp(o,n){if(busy)return;busy=true;app.inert=true;fast=false;const up=rankOf(n.l)>rankOf(o.l),big=up?1.6:1;
 open(`<div id="rays"></div><div id="pillar"></div><div class="lv"><div class="lvh sil">${heroSVG(o.l,o.st,S.look)}</div><div class="word" aria-label="レベルアップ">${[...(up?'進化！！':'LEVEL UP')].map(c=>`<b>${c}</b>`).join('')}</div><div class="lvn">Lv.${o.l} → <b>${n.l}</b></div><div class="lvs">${up?`<span class="rank">${RANKS[rankOf(n.l)][1]}の姿になった</span>`:''}${[['ちから','str'],['たいりょく','vit'],['すばやさ','agi']].map(([a,k])=>`<p><span>${a}</span><span>${o.st[k]} → <b>${n.st[k]}</b></span></p>`).join('')}<button class="btn go" id="lvok">もっと強くなる</button></div></div>`,'lvup');
 over.onpointerdown=e=>{if(e.target.id!=='lvok')skip()};
 const h=$('.lvh'),[x,y]=center(h),T=900*big;
 SFX.rise(T/1000+.1);FX.gather(x,y,90*big,T/1000+.2);FX.shake(7,T,over.querySelector('.lv'));FX.vib([20,60,20,60,40,40,60]);
 h.animate([{transform:'scale(.9)'},{transform:'scale(1.02)'},{transform:'scale(.72)'}],{duration:T,fill:'forwards',easing:'ease-in'});await sleep(T);
 // 解放
 FX.flash(520,1);SFX.boom();FX.vib(300);h.classList.remove('sil');h.innerHTML=heroSVG(n.l,n.st,S.look);
 h.animate([{transform:'scale(.4)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:fast?1:620,fill:'forwards',easing:'cubic-bezier(.2,1.3,.4,1)'});
 $('#pillar').animate([{transform:'scaleX(0)',opacity:1},{transform:'scaleX(1.5)',opacity:1,offset:.15},{transform:'scaleX(1)',opacity:.9,offset:.6},{transform:'scaleX(.0)',opacity:0}],{duration:1500});
 $('#rays').animate([{opacity:0},{opacity:1}],{duration:500,fill:'forwards'});
 FX.shake(26,600,over.querySelector('.lv'));FX.burst(x,y,170*big,{v:1300,s:18,l:1.3});for(let i=0;i<3+up*2;i++)setTimeout(()=>FX.ring(x,y,300+i*170,['#fff','#ffd028','#fff'][i%3],40),i*110);
 await sleep(420);SFX.fanfare();
 for(const b of over.querySelectorAll('.word b')){b.animate([{opacity:0,transform:'translateY(-120px) scale(3) rotate(-14deg)'},{opacity:1,transform:'scale(.8,.7)',offset:.7},{opacity:1,transform:'none'}],{duration:fast?1:240,fill:'forwards',easing:'ease-in'});if(b.textContent!==' ')await sleep(up?200:75)}
 FX.shake(12,250,over.querySelector('.lv'));
 const N=$('.lvn');N.animate([{opacity:0,transform:'scale(2.6)'},{opacity:1,transform:'none'}],{duration:260,fill:'forwards',easing:'cubic-bezier(.2,1.5,.5,1)'});
 const conf=()=>{for(const s of[0,1])FX.burst(s*innerWidth,innerHeight*.75,60*big,{k:'conf',v:1250,a:s?-2.2:-.95,g:750,d:1.3,s:9,l:3.2,cs:['#fff','#ffd028','#08777b','#ff8f5a','#231522']})};conf();
 await sleep(420);$('.lvs').animate([{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],{duration:260,fill:'forwards'});if(up){await sleep(300);conf()}
 fast=false;const ok=$('#lvok');ok.focus({preventScroll:true});await new Promise(r=>ok.onclick=r);close();app.inert=false;busy=false;draw()}
/* ---- 演出：撃破 ---- */
async function killFx(f,sp){const mon=$('#mon'),[x,y]=center(mon),bm=$('#beams'),z=$('#zoom'),boss=f.boss,ox=`${(x-stage.getBoundingClientRect().left)}px 70%`;
 FX.flash(300,1);FX.focus(x,y,.42);SFX.hit(1);FX.shake(24,380);FX.vib([80,40,80]);mon.querySelector('svg').style.animationPlayState='paused';
 z.style.transformOrigin=ox;const zi=z.animate([{transform:'none'},{transform:`scale(${FX.calm?1:1.22})`}],{duration:200,fill:'forwards',easing:'ease-out'});await sleep(330);
 // ひび割れて光がもれる
 const T=boss?1500:700;SFX.rise(T/1000);bm.style.bottom=(stage.getBoundingClientRect().bottom-y)+'px';
 const ba=bm.animate([{opacity:0,transform:'scale(.05)'},{opacity:.95,transform:'scale(.75) rotate(40deg)'}],{duration:T,fill:'forwards',easing:'ease-in'});
 const w=[];for(let i=0;i<14;i++)w.push({transform:`translateX(calc(-50% + ${(i%2?1:-1)*(FX.calm?1:i*.8)}px)) scale(${1+i*.012})`});mon.animate(w,{duration:T});
 for(let i=0;i<(boss?5:2);i++){await sleep(T/(boss?5:2));if(i<(boss?4:1)){const a=x+rnd(-60,60),b=y+rnd(-60,60);FX.burst(a,b,26,{v:700});FX.ring(a,b,110,'#ffd028',16,.35);SFX.hit(0);FX.shake(10,160)}}
 // 爆散
 const svg=mon.innerHTML,box=mon.cloneNode(false);box.id='';box.style.cssText='left:75%;transform:translateX(-50%);height:'+mon.offsetHeight+'px';mon.style.opacity=0;ba.cancel();
 const N=FX.calm?6:16;for(let i=0;i<N;i++){const p=k=>{const a=k/N*6.283;return`${50+Math.cos(a)*80}% ${50+Math.sin(a)*80}%`},d=document.createElement('div'),a=(i+.5)/N*6.283,v=rnd(190,460);d.className='shard';d.innerHTML=svg;d.style.clipPath=`polygon(50% 55%,${p(i)},${p(i+1)})`;box.append(d);
  d.animate([{transform:'none',opacity:1},{transform:`translate(${Math.cos(a)*v}px,${Math.sin(a)*v-80}px) rotate(${rnd(-300,300)}deg) scale(.7)`,opacity:1,offset:.55},{transform:`translate(${Math.cos(a)*v*1.25}px,${Math.sin(a)*v+240}px) rotate(${rnd(-600,600)}deg) scale(.2)`,opacity:0}],{duration:rnd(800,1300),fill:'forwards',easing:'cubic-bezier(.1,.7,.5,1)'})}z.append(box);
 FX.flash(480,1);SFX.boom();FX.shake(boss?44:32,750);FX.vib(400);
 FX.burst(x,y,boss?260:150,{v:1500,s:20,l:1.3});FX.burst(x,y,40,{k:'star',v:800,s:24,g:200,l:1.4});[0,120,240].forEach((t,i)=>setTimeout(()=>FX.ring(x,y,260+i*190,['#fff','#ffd028','#ff6a3d'][i],46),t));
 zi.cancel();z.animate([{transform:`scale(${FX.calm?1:1.22})`},{transform:'none'}],{duration:500,easing:'ease-out'});
 await sleep(360);const s=document.createElement('div');s.className='slam';stage.append(s);
 for(const c of sp?'必殺':'撃破'){const b=document.createElement('b');b.textContent=c;s.append(b);b.animate([{transform:'scale(4.5) rotate(-20deg)',opacity:0},{transform:'scale(.86)',opacity:1,offset:.75},{transform:'none',opacity:1}],{duration:230,easing:'ease-in'});await sleep(190);SFX.slam();FX.shake(16,200);const[q,r]=center(b);FX.burst(q,r,26,{v:800});await sleep(130)}
 // 賞金が財布へ飛ぶ
 const to=center($('#gd'));FX.burst(x,y,boss?46:24,{k:'coin',v:900,s:11,l:1.25,w:.5,cs:['#ffd028','#ffb02e'],to});for(let i=0;i<8;i++)SFX.coin(i);
 await sleep(1250);s.animate([{opacity:1},{opacity:0,transform:'translateX(-50%) scale(1.5)'}],{duration:200});await sleep(190);s.remove();box.remove()}
/* ---- バトル：攻撃も防御もタイミング ---- */
const pop=(t,l,b,c='')=>{const e=document.createElement('div');e.className='pop '+c;e.textContent=t;e.style.cssText=`left:${l}%;bottom:${b}%`;$('#pops').append(e);const x=rnd(-14,14);e.animate([{transform:'translate(-50%,20px) scale(.3)',opacity:0},{transform:`translate(calc(-50% + ${x}px),-14px) scale(1.25)`,opacity:1,offset:.2},{transform:`translate(calc(-50% + ${x}px),-20px)`,opacity:1,offset:.7},{transform:`translate(calc(-50% + ${x}px),-60px)`,opacity:0}],{duration:900}).onfinish=()=>e.remove()};
const battleUI=()=>`<h1 id="msg">黄色で止めろ！</h1><div class="aim"><u></u><s style="width:${B.p.crit*100}%"></s><i id="mk"></i></div><button class="btn go" id="act">こうげき！</button><div class="two"><button class="btn gauge" id="spc"><i style="transform:scaleX(0)"></i><span>必殺技</span></button><button class="btn" data-do="flee">にげる</button></div><p class="note" style="margin-top:14px">白い輪が縮みきる瞬間にガードすると、ダメージを大きく減らせます。スペースキーでも操作できます。</p>`;
function bars(){$('#php').style.width=Math.max(0,B.php/B.p.hp*100)+'%';$('#mhp').style.width=Math.max(0,B.hp/B.f.hp*100)+'%';$('#phn').textContent=Math.max(0,Math.ceil(B.php));$('#mhn').textContent=Math.max(0,Math.ceil(B.hp));$('#mnm').textContent=B.f.name;const g=$('#spc');if(g){g.firstChild.style.transform=`scaleX(${B.g/100})`;g.classList.toggle('full',B.g>=100);g.disabled=B.g<100||B.phase!=='aim'}}
function fight(){if(!S.en||B||busy)return;S.en--;S.pend=1;save();const p=me(),f=target();B={f,p,hp:f.hp,php:p.hp,g:0,phase:'aim',t0:performance.now(),sp:1.15+Math.min(.9,f.n*.07)};draw();$('#tabs').inert=true;bars();panel.scrollTop=0;$('#mon').animate([{transform:'translateX(120%)'},{transform:'translateX(-60%)'},{transform:'translateX(-50%)'}],{duration:450,easing:'ease-out'});SFX.slam();requestAnimationFrame(loop)}
function loop(now){if(!B)return;if(B.phase==='aim'){const c=(now-B.t0)/1000*B.sp%2;B.pos=c<1?c:2-c;$('#mk').style.transform=`translateX(${B.pos*100}%)`}
 else if(B.phase==='def'){const k=(now-B.t0)/B.dur;$('#ring').style.transform=`scale(${Math.max(.75,2.6-k*1.85)})`;if(k>=1){B.phase='anim';struck()}}
 requestAnimationFrame(loop)}
const say=(m,b,d)=>{const e=$('#msg'),a=$('#act');if(e)e.textContent=m;if(a){a.textContent=b;a.classList.toggle('def',!!d)}};
function act(){if(!B)return;SFX.wake();if(B.phase==='aim')strike(false);else if(B.phase==='def'&&!B.guard){const d=B.dur-(performance.now()-B.t0);B.guard=d<200?'p':d<420?'g':'b';$('#ring').style.borderColor=B.guard==='b'?'#8b737f':'#ffd028'}}
async function strike(sp){const b=B,d=Math.abs(b.pos-.5),q=sp?3:d<=b.p.crit/2+.01?2:d<=.2?1:0;b.phase='anim';bars();
 if(sp){b.g=0;const c=document.createElement('div');c.className='cut';c.textContent=['限界突破パンチ','超回復ナックル','全身全霊フルバースト'][Math.min(2,rankOf(b.p.l)>>1)];stage.append(c);c.animate([{transform:'translateX(-100%)'},{transform:'none',offset:.2},{transform:'none',offset:.8},{transform:'translateX(100%)'}],{duration:850,easing:'ease-out'});SFX.rise(.7);FX.vib([30,30,60]);await sleep(840);c.remove();if(B!==b)return}
 const h=$('#hero');h.animate([{transform:'translateX(-50%)'},{transform:'translateX(-72%) rotate(-7deg)',offset:.35},{transform:`translateX(calc(-50% + ${stage.offsetWidth*.3}px)) rotate(9deg)`,offset:.6},{transform:'translateX(-50%)'}],{duration:430});await sleep(240);if(B!==b)return;
 const dmg=b.p.atk*[.65,1.1,1.9,4][q]*rnd(.93,1.07),[x,y]=center($('#mon'));b.hp-=dmg;b.g=Math.min(100,b.g+[8,18,34,0][q]);
 pop(fmt(dmg),75,48,q>1?'crit':'');if(q>1)pop(sp?'必殺！':'会心！',75,64,'crit');SFX.hit(q>1);FX.burst(x,y,[12,26,70,140][q],{v:[400,600,1000,1400][q]});FX.ring(x,y,[60,110,220,380][q],q>1?'#ffd028':'#fff',24,.4);FX.shake([3,8,18,30][q],260);if(q>1){FX.focus(x,y,.2);FX.vib(60)}
 $('#mon').animate([{transform:'translateX(-50%)'},{transform:`translateX(${-40+q*6}%) rotate(${6+q*4}deg) scale(.9,1.06)`},{transform:'translateX(-50%)'}],{duration:320});bars();
 if(b.hp<=0){await sleep(60);return win(sp)}
 await sleep(520);if(B!==b)return;b.phase='def';b.guard='';b.dur=Math.max(720,1150-b.f.n*30)+rnd(-90,140);b.t0=performance.now();$('#ring').hidden=false;$('#ring').style.borderColor='#fff';say('輪が縮みきる瞬間に…','ガード！',1);bars();
 $('#mon').animate([{transform:'translateX(-50%)'},{transform:'translateX(-34%) scale(1.08,.94)',offset:.85},{transform:`translateX(calc(-50% - ${stage.offsetWidth*.3}px))`}],{duration:b.dur,easing:'ease-in'})}
async function struck(){const b=B;$('#ring').hidden=true;$('#mon').animate([{transform:`translateX(calc(-50% - ${stage.offsetWidth*.3}px))`},{transform:'translateX(-50%)'}],{duration:260,easing:'ease-out'});const[x,y]=center($('#hero'));
 if(b.guard!=='p'&&Math.random()<b.p.dodge){pop('ひらり！',26,50,'heal');b.g=Math.min(100,b.g+15);$('#hero').animate([{transform:'translateX(-50%)'},{transform:'translateX(-95%)'},{transform:'translateX(-50%)'}],{duration:300})}
 else{const d=b.f.atk*({p:.12,g:.4,b:.8}[b.guard]||1)*rnd(.9,1.1);b.php-=d;pop('-'+fmt(d),26,48,'hurt');
  if(b.guard==='p'){pop('完璧ガード！',26,62,'heal');b.g=Math.min(100,b.g+22);SFX.guard();FX.ring(x,y,150,'#9ff5cf');FX.burst(x,y,30,{cs:['#fff','#9ff5cf','#45b8a5']})}
  else{SFX.hurt();FX.shake(b.guard==='g'?7:15,260);FX.burst(x,y,20,{cs:['#fff','#ff6a3d']});FX.vib(50);b.g=Math.min(100,b.g+10)}}
 bars();await sleep(480);if(B!==b)return;if(b.php<=0)return lose();b.phase='aim';b.t0=performance.now();say(b.g>=100?'必殺技が使える！':'黄色で止めろ！','こうげき！');bars()}
function end(){B=null;S.pend=0;$('#ring').hidden=true;$('#tabs').inert=false}
async function win(sp){const f=B.f,first=!S.kills[f.i],g=Math.round(f.gold*(f.n<S.stage?.5:1)),adv=f.n===S.stage;busy=true;
 // 演出の途中で閉じても報酬が残るよう、先に保存する
 S.pend=0;S.gold+=g;S.kills[f.i]=(S.kills[f.i]||0)+1;if(adv)S.stage++;save();
 say(f.boss?'ボスを倒した！':'倒した！','…');await killFx(f,sp);hud();end();pick=null;busy=false;
 open(`<div class="card"><h2>${f.name}を倒した</h2><p class="loot"><span>賞金</span><span>+${fmt(g)}</span></p>${first?'<p class="loot"><span>モンスター図鑑</span><span>新しく登録</span></p>':''}${adv?`<p class="loot"><span>次の相手</span><span>${foe(S.stage).name}</span></p>`:''}<button class="btn go" data-do="close">つぎへ</button></div>`);over.querySelector('button').focus();draw()}
function lose(){const f=B.f;SFX.lose();end();draw();open(`<div class="card"><h2>あと一歩だった</h2><p>${f.name}の推奨は Lv.${f.lv}、いまは Lv.${me().l}。運動を記録すれば、次はもっと強い自分で挑めます。</p><button class="btn go" data-do="train">運動を記録する</button><button class="btn" data-do="close">もどる</button></div>`)}
/* ---- 初回 ---- */
function intro(){open(`<div class="card"><h2>キンニク冒険記</h2><p>現実の運動だけが、あなたのレベルを上げます。鍛えた体で、怠け心のモンスターを倒そう。</p><form id="fst">${profile(1)}<button class="btn go">冒険をはじめる</button></form><p class="note" style="margin:14px 0 0">目標カロリーは食べる量の目標です。PFC（たんぱく質・脂質・炭水化物）は自動で決まり、「食事」でいつでも変えられます。</p></div>`)}
function readProfile(){S.name=$('#pn').value.trim()||'勇者';for(const[id,k,d]of[['pk','kg',60],['pg','goal',S.goal],['pd','days',3]])S[k]=num(id,d)||d}
const DO={fight,close(){close();draw()},train(){close();tab='ex';draw()},flee(){if(!B||B.phase==='anim'||busy)return;end();save();draw();toast('うまく逃げきった')},
 meal(d=day()){if(S.done[d]||!S.meals[d]?.length)return;const j=judge(d),k=eaten(d)[0];lastXp=S.xp;gain(()=>{S.done[d]={r:j.pt+'点',pt:j.pt,xp:j.xp,k};S.xp+=j.xp;S.sx=S.sx.map(v=>v+j.xp/3);S.en=Math.min(15,S.en+j.en)});toast(j.pt+'点！'+(j.en?` 気合+${j.en}`:''))},
 mealY(){DO.meal(day(1))},fit(){const t=clamp(kcalOf([0,1,2].map(i=>num('g'+i,0))),1200,6000);$('#pg').value=draft.pg=t;gsum()},
 snd(){S.snd=!S.snd;save();draw()},fx(){S.fx=S.fx==='full'?'calm':'full';save();draw()},
 demoLv(){const o=me(),n={...o,l:o.l+1,st:statOf(o.l+1,S.sx.map(v=>v+80))};levelUp(o,n)},
 demoRank(){const o=me(),nx=RANKS[Math.min(4,rankOf(o.l)+1)][0],r=rankOf(o.l);if(r>3)return DO.demoLv();let x=0;for(let l=1;l<nx;l++)x+=need(l);levelUp(o,{l:nx,st:statOf(nx,[x/3,x/3,x/3])})},
 async demoKill(b){if(busy)return;busy=true;app.inert=true;const f=b===true?{...foe(7)}:target();$('#mon').innerHTML=monSVG(f.i);await killFx(f,false);busy=false;app.inert=false;draw()},demoBoss(){DO.demoKill(true)},
 reset(){open(`<div class="card"><h2>記録をすべて消しますか？</h2><p>レベル、運動、食事の記録が消えます。元には戻せません。</p><button class="btn go" data-do="close">やめる</button><button class="btn" data-do="wipe">すべて消す</button></div>`)},
 wipe(){const u=S.uid,b=S.base;S={...fresh(),uid:u,base:b};save();draft={};tab='go';draw();intro()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SFX.wake();const d=b.dataset;
 if(b.id==='act'){if(e.detail===0)act();return}if(b.id==='spc'){if(B?.phase==='aim'&&B.g>=100)strike(true);return}
 if(d.do)DO[d.do]();else if(d.tab){if(B||busy)return;tab=d.tab;pick=null;draft={};draw();panel.scrollTop=0}
 else if(d.sub){sub=d.sub;draw();panel.scrollTop=0;panel.querySelector('.node.now')?.scrollIntoView({block:'center'})}
 else if(d.bal){const k=num('pg',0)||S.goal;grams(k,BAL[+d.bal][1]).forEach((g,i)=>{$('#g'+i).value=draft['g'+i]=g});gsum()}
 else if(d.pick){pick=+d.pick;sub='foe';draw();panel.scrollTop=0}else if(d.gear){const i=+d.gear,c=gcost(S.gear[i]);if(S.gold>=c&&S.gear[i]<20){S.gold-=c;S.gear[i]++;save();draw();SFX.guard();const[x,y]=center($('#hero'));FX.burst(x,y,40,{k:'star',s:16});toast(GEAR[i][0]+'を強化した')}}
 else if(d.grp){grp=d.grp;ex=EX.find(q=>inGroup(q,grp)).id;draft={};draw()}else if(d.del)delEx(+d.del);
 else if(d.meal){addMeal(quick()[+d.meal])}else if(d.mdel){S.meals[day()].splice(+d.mdel,1);save();draw()}
 else if(d.look){const[k,v]=d.look.split('|');S.look[k]=k==='long'?!!v:+v;b.closest('form').querySelectorAll(`[data-look^=${k}]`).forEach(q=>q.setAttribute('aria-pressed',k==='long'?!!v:q===b));if(k==='long')b.dataset.look='long|'+(v?'':1);scene();if(S.made)save()}});
function addMeal(q){const d=day();if(S.done[d])return draw();(S.meals[d]??=[]).push({...q});const ks=Object.keys(S.meals).sort();while(ks.length>60)delete S.meals[ks.shift()];const dk=Object.keys(S.done).sort();while(dk.length>400)delete S.done[dk.shift()];for(const k of['mn','mk','m0','m1','m2'])delete draft[k];save();draw();SFX.coin()}
document.addEventListener('submit',e=>{e.preventDefault();SFX.wake();const id=e.target.id;if(id==='fex')addEx();else if(id==='fme'){const m=[0,1,2].map(i=>num('m'+i,0)),has=m.some(Boolean),k=Math.round(num('mk',0))||kcalOf(m);if(!k)return toast('カロリーかPFCを入れてください');addMeal({n:$('#mn').value.trim()||'食事',k,...(has?{p:m[0],f:m[1],c:m[2]}:{})})}else if(id==='fgo'){S.goal=num('pg',0)||S.goal;S.pfc=[0,1,2].map(i=>num('g'+i,0)||1);draft={};save();draw();toast('目標を保存しました')}else if(id==='fpr'||id==='fst'){readProfile();if(id==='fst')S.pfc=grams(S.goal,BAL[0][1]);S.made=true;draft={};save();if(id==='fst')close();draw();toast(id==='fst'?'まずは一戦。気合は3つあります':'保存しました')}});
document.addEventListener('input',e=>{if(e.target.id&&e.target.id!=='xsel')draft[e.target.id]=e.target.value;if(tab==='ex')est();gsum()});
document.addEventListener('toggle',e=>{if(e.target.id==='dgo')draft.dgo=e.target.open},true);
document.addEventListener('change',e=>{if(e.target.id==='xsel'){ex=e.target.value;draft={};draw();$('#xsel').focus()}});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#act')){e.preventDefault();act()}});
document.addEventListener('keydown',e=>{if(B&&!busy&&(e.key===' '||e.key==='Enter')&&!e.target.closest?.('[data-do],#spc')){e.preventDefault();if(!e.repeat)act()}});
const hot=window.claude?.hot;hot?.snapshot?.(()=>({tab,sub,grp,ex,draft}));
async function start(d={}){if(d.tab){tab=d.tab;sub=d.sub||'foe';grp=d.grp;ex=d.ex;draft=d.draft||{}}await load();if(S.pend){S.pend=0;S.en++;save()}draw();if(!S.made){intro();for(const k in draft){const e=over.querySelector('#'+k);if(e)e.value=draft[k]}}}
scene();hud();
if(hot?.ready)hot.ready(start);else start(hot?.data??{});
}
