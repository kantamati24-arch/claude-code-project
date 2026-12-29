// 演出エンジン：粒子（canvas）、揺れ、閃光、合成音
const $=s=>document.querySelector(s),rnd=(a,b)=>a+Math.random()*(b-a);
const FX={calm:false,sound:true,p:[],lines:0,run:0,last:0};
FX.cv=$('#fx');FX.c=FX.cv.getContext('2d');
FX.size=()=>{const d=Math.min(devicePixelRatio||1,2);FX.cv.width=innerWidth*d;FX.cv.height=innerHeight*d;FX.c.setTransform(d,0,0,d,0,0)};
addEventListener('resize',FX.size);FX.size();
FX.kick=()=>{if(!FX.run){FX.run=1;FX.last=performance.now();requestAnimationFrame(FX.tick)}};
FX.tick=now=>{const dt=Math.min(.04,(now-FX.last)/1000),c=FX.c;FX.last=now;c.clearRect(0,0,innerWidth,innerHeight);
 if(FX.lines>0){FX.lines-=dt;const[x,y]=FX.at,R=Math.hypot(innerWidth,innerHeight);c.fillStyle=K;for(let i=0;i<54;i++){const a=i/54*6.283+rnd(-.04,.04),r=rnd(170,300),w=rnd(.01,.032);c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a-w)*R,y+Math.sin(a-w)*R);c.lineTo(x+Math.cos(a+w)*R,y+Math.sin(a+w)*R);c.fill()}}
 FX.p=FX.p.filter(p=>(p.t+=dt)<p.l);
 for(const p of FX.p){if(p.t<0)continue;const k=p.t/p.l;c.globalAlpha=Math.min(1,(1-k)*2.2);
  if(p.k==='ring'){c.strokeStyle=p.c;c.lineWidth=p.w*(1-k)+1;c.beginPath();c.arc(p.x,p.y,p.r*(1-(1-k)**3),0,7);c.stroke();continue}
  if(p.to){const e=k*k;p.dx=p.x+(p.to[0]-p.x)*e+Math.sin(k*3.14)*p.vx*.3;p.dy=p.y+(p.to[1]-p.y)*e+Math.sin(k*3.14)*p.vy*.3}
  else{p.vx*=1-p.d*dt;p.vy=p.vy*(1-p.d*dt)+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.dx=p.x;p.dy=p.y}
  c.fillStyle=p.c;c.save();c.translate(p.dx,p.dy);
  if(p.k==='coin'){c.scale(Math.abs(Math.cos(p.t*9))*.8+.2,1);c.beginPath();c.arc(0,0,p.s,0,7);c.fill();c.lineWidth=3;c.strokeStyle=K;c.stroke()}
  else if(p.k==='conf'){c.rotate(p.t*p.q);c.scale(1,Math.cos(p.t*p.q*1.3));c.fillRect(-p.s,-p.s*.6,p.s*2,p.s*1.2)}
  else if(p.k==='star'){c.rotate(p.t*p.q);c.beginPath();for(let i=0;i<8;i++){const r=(i%2?.28:1)*p.s*(1-k*.6);c.lineTo(Math.cos(i*.785)*r,Math.sin(i*.785)*r)}c.fill()}
  else{c.rotate(Math.atan2(p.vy,p.vx));const L=Math.min(46,Math.hypot(p.vx,p.vy)*.05)+p.s;c.beginPath();c.moveTo(L*.5,0);c.lineTo(0,p.s*.5);c.lineTo(-L,0);c.lineTo(0,-p.s*.5);c.fill()}
  c.restore()}
 c.globalAlpha=1;if(FX.p.length||FX.lines>0)requestAnimationFrame(FX.tick);else FX.run=0};
const HOT=['#fff','#ffd028','#ffb02e','#ff6a3d','#d5321b'];
FX.burst=(x,y,n,o={})=>{if(FX.calm)n=Math.ceil(n/5);const cs=o.cs||HOT;for(let i=0;i<n;i++){const a=o.a==null?rnd(0,6.283):o.a+rnd(-.6,.6),v=rnd(.2,1)*(o.v||600);FX.p.push({k:o.k||'spark',x:x+rnd(-8,8),y:y+rnd(-8,8),vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:o.g??500,d:o.d??1.6,s:rnd(.5,1)*(o.s||12),q:rnd(-8,8),c:cs[i%cs.length],t:-(o.w||0)*Math.random(),l:rnd(.5,1)*(o.l||1),to:o.to})}FX.kick()};
FX.gather=(x,y,n,l)=>{if(FX.calm)return;for(let i=0;i<n;i++){const a=rnd(0,6.283),r=rnd(200,520);FX.p.push({k:'star',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,vx:rnd(-200,200),vy:rnd(-200,200),s:rnd(6,15),q:5,c:HOT[i%3],t:-rnd(0,l*.6),l:l*.45,to:[x,y]})}FX.kick()};
FX.ring=(x,y,r,c='#fff',w=26,l=.6)=>{FX.p.push({k:'ring',x,y,r,c,w,t:0,l});FX.kick()};
FX.focus=(x,y,t)=>{if(FX.calm)return;FX.at=[x,y];FX.lines=t;FX.kick()};
FX.shake=(n,ms=300,el=$('#app'))=>{if(FX.calm)return;const k=[];for(let i=0;i<9;i++){const q=n*(1-i/9);k.push({transform:`translate(${rnd(-q,q)}px,${rnd(-q,q)}px)`})}k.push({transform:'none'});el.animate(k,{duration:ms})};
FX.flash=(ms=260,o=.9)=>{$('#flash').animate([{opacity:FX.calm?.15:o},{opacity:0}],{duration:ms,easing:'ease-out'})};
FX.vib=p=>{try{navigator.vibrate?.(p)}catch{}};
const center=el=>{const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
// 待ち時間。skip()で早送り
let waits=[],fast=false;
const sleep=ms=>new Promise(r=>{if(fast)return r();const w={r,id:setTimeout(()=>{waits=waits.filter(x=>x!==w);r()},ms)};waits.push(w)});
const skip=()=>{fast=true;for(const w of waits){clearTimeout(w.id);w.r()}waits=[]};
let ac;
const SFX={
 wake(){try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}},
 tone(f,d,o={}){if(!ac||!FX.sound)return;const t=ac.currentTime+(o.at||0),n=ac.createOscillator(),g=ac.createGain();n.type=o.w||'square';n.frequency.setValueAtTime(f,t);if(o.to)n.frequency.exponentialRampToValueAtTime(o.to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.09,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(g).connect(ac.destination);n.start(t);n.stop(t+d+.02)},
 noise(d,o={}){if(!ac||!FX.sound)return;const t=ac.currentTime+(o.at||0),b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**2;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(o.f||1800,t);f.frequency.exponentialRampToValueAtTime(o.f2||200,t+d);g.gain.value=o.v||.35;s.connect(f).connect(g).connect(ac.destination);s.start(t)},
 hit(c){SFX.noise(c?.3:.16,{f:c?4200:2200});SFX.tone(c?240:170,.16,{to:50,w:'triangle',v:.35})},
 guard(){SFX.tone(1300,.12,{to:1900,v:.07});SFX.tone(1950,.2,{at:.03,w:'triangle',v:.1})},
 hurt(){SFX.noise(.22,{f:900});SFX.tone(130,.2,{to:45,w:'sawtooth',v:.14})},
 rise(d){SFX.tone(90,d,{to:900,w:'sawtooth',v:.06});SFX.tone(135,d,{to:1350,w:'triangle',v:.09})},
 boom(){SFX.noise(1.3,{f:3200,f2:50,v:.7});SFX.tone(110,.9,{to:26,w:'sine',v:.6})},
 slam(){SFX.noise(.25,{f:1400,v:.5});SFX.tone(90,.3,{to:35,w:'sine',v:.5})},
 coin(i=0){SFX.tone(988,.07,{at:i*.07,v:.04});SFX.tone(1319,.18,{at:i*.07+.06,v:.04})},
 fanfare(){[[523,0],[523,.12],[523,.24],[659,.36],[784,.6],[659,.78],[1047,.92]].forEach(([f,at],i)=>{const d=i>5?1:.2;SFX.tone(f,d,{at,v:.08});SFX.tone(f/2,d,{at,w:'triangle',v:.13});SFX.tone(f*1.26,d,{at,w:'triangle',v:.05})})},
 lose(){[392,330,262,196].forEach((f,i)=>SFX.tone(f,.3,{at:i*.2,w:'triangle',v:.12}))}};
