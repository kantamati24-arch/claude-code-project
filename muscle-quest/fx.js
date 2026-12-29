// 演出エンジン：粒子（canvas）、揺れ、閃光、合成音
const rnd=(a,b)=>a+Math.random()*(b-a);
const FX={calm:false,sound:true,p:[],lines:0,run:0,last:0};
FX.cv=$('#fx');FX.c=FX.cv.getContext('2d');
// 画面全体を粗いドットの格子で描く（PX＝1ドットの大きさ）
let PX=2;
FX.size=()=>{FX.w=Math.ceil(innerWidth/PX);FX.h=Math.ceil(innerHeight/PX);FX.cv.width=FX.w;FX.cv.height=FX.h;FX.cv.style.width=FX.w*PX+'px';FX.cv.style.height=FX.h*PX+'px'};
FX.kick=()=>{if(!FX.run){FX.run=1;FX.last=performance.now();requestAnimationFrame(FX.tick)}};
const HOT=['#ffffff','#fff0a0','#f8c030','#f07828','#c83020','#601828'];
FX.tick=now=>{const dt=Math.min(.04,(now-FX.last)/1000),c=FX.c,sq=(x,y,s)=>c.fillRect(Math.round(x/PX-s/2),Math.round(y/PX-s/2),s,s);FX.last=now;c.clearRect(0,0,FX.w,FX.h);
 if(FX.lines>0){FX.lines-=dt;const[x,y]=FX.at,R=Math.hypot(innerWidth,innerHeight);c.fillStyle='#0e0a14';for(let i=0;i<46;i++){const a=i/46*TAU+rnd(-.05,.05);for(let r=rnd(150,260);r<R;r+=PX*2)sq(x+Math.cos(a)*r,y+Math.sin(a)*r,1+Math.floor((r-130)/90))}}
 FX.p=FX.p.filter(p=>(p.t+=dt)<p.l);
 for(const p of FX.p){if(p.t<0){if(p.still){c.fillStyle=p.c;sq(p.x,p.y,p.s)}continue}const k=p.t/p.l;
  if(p.k==='ring'){c.fillStyle=p.c;const r=p.r*(1-(1-k)**3),w=Math.max(1,Math.round(p.w*(1-k)/PX)),n=Math.ceil(r*TAU/PX/Math.max(1,w*.6));for(let i=0;i<n;i++){const a=i/n*TAU;if(k<.6||i%2)sq(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,w)}continue}
  if(p.to){const e=k*k,b=Math.sin(k*Math.PI);p.dx=p.x+(p.to[0]-p.x)*e+b*p.vx*.3;p.dy=p.y+(p.to[1]-p.y)*e+b*p.vy*.3}else{p.vx*=1-p.d*dt;p.vy=p.vy*(1-p.d*dt)+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.dx=p.x;p.dy=p.y}
  const s=Math.max(1,Math.round(p.s*(p.k==='dot'?1-k*k*.6:p.k==='conf'||p.k==='coin'?1:1-k)));
  if(p.k==='coin'){const f=Math.floor(p.t*12)%4,w=[4,3,1,3][f],X=Math.round(p.dx/PX),Y=Math.round(p.dy/PX);c.fillStyle='#8a5010';c.fillRect(X-w/2-1|0,Y-3,w+2,7);c.fillStyle='#f4b93c';c.fillRect(X-w/2|0,Y-2,w,5);c.fillStyle='#fff0a0';c.fillRect(X-w/2|0,Y-2,1,3)}
  else if(p.k==='star'){c.fillStyle=p.cs?p.c:HOT[Math.min(4,k*5|0)];const X=Math.round(p.dx/PX),Y=Math.round(p.dy/PX),q=Math.max(0,Math.round(s*.9));c.fillRect(X-q,Y,q*2+1,1);c.fillRect(X,Y-q,1,q*2+1);if(q>1)c.fillRect(X-1,Y-1,3,3)}
  else if(p.k==='conf'){c.fillStyle=p.c;const f=Math.floor(p.t*p.q)%2;c.fillRect(Math.round(p.dx/PX),Math.round(p.dy/PX),f?s:Math.max(1,s>>1),f?Math.max(1,s>>1):s)}
  else{c.fillStyle=p.cs?p.c:HOT[Math.min(5,k*6|0)];if(p.k==='dot')c.fillStyle=p.c;sq(p.dx,p.dy,s);if(p.k==='spark')for(let i=1;i<4;i++)sq(p.dx-p.vx*.012*i,p.dy-p.vy*.012*i,Math.max(1,s-i))}}
 if(FX.p.length||FX.lines>0)requestAnimationFrame(FX.tick);else{FX.run=0;c.clearRect(0,0,FX.w,FX.h)}};
FX.burst=(x,y,n,o={})=>{if(FX.calm)n=Math.ceil(n/5);for(let i=0;i<n;i++){const a=o.a==null?rnd(0,TAU):o.a+rnd(-.6,.6),v=rnd(.2,1)*(o.v||600);FX.p.push({k:o.k||'spark',x:x+rnd(-8,8),y:y+rnd(-8,8),vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:o.g??500,d:o.d??1.6,s:rnd(.5,1)*(o.s||5),q:rnd(6,14),cs:!!o.cs,c:o.cs?o.cs[i%o.cs.length]:'#fff',t:-(o.w||0)*Math.random(),l:rnd(.5,1)*(o.l||1),to:o.to})}FX.kick()};
FX.gather=(x,y,n,l)=>{if(FX.calm)return;for(let i=0;i<n;i++){const a=rnd(0,TAU),r=rnd(200,520);FX.p.push({k:'star',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,vx:rnd(-200,200),vy:rnd(-200,200),s:rnd(2,5),cs:1,c:HOT[i%3],t:-rnd(0,l*.6),l:l*.45,to:[x,y]})}FX.kick()};
FX.ring=(x,y,r,c='#fff',w=26,l=.6)=>{FX.p.push({k:'ring',x,y,r,c,w,t:0,l});FX.kick()};
FX.focus=(x,y,t)=>{if(FX.calm)return;FX.at=[x,y];FX.lines=t;FX.kick()};
// 絵を構成するドットそのものを飛び散らせる
FX.shatter=(cv,rc,v=900)=>{const g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height).data,q=rc.width/cv.width,cx=rc.left+rc.width/2,cy=rc.top+rc.height*.6,st=FX.calm?5:2;for(let y=0;y<cv.height;y+=st)for(let x=0;x<cv.width;x+=st){const i=(y*cv.width+x)*4;if(!d[i+3])continue;const X=rc.left+x*q,Y=rc.top+y*q,a=Math.atan2(Y-cy,X-cx)+rnd(-.5,.5),u=rnd(.25,1)*v;FX.p.push({k:'dot',still:1,x:X,y:Y,vx:Math.cos(a)*u,vy:Math.sin(a)*u-260,g:1100,d:1,s:2,c:`rgb(${d[i]},${d[i+1]},${d[i+2]})`,t:-(y/cv.height)*.22,l:rnd(.8,1.7)})}FX.kick()};
// 回転する光の筋。中心から半径radまで、網点でぼかす
FX.rays=(cv,x,y,rad,ph,A,B,n=11)=>{const w=cv.width,h=cv.height,g=cv.getContext('2d'),im=g.createImageData(w,h),d=im.data,a=hex(A),b=B&&hex(B),hot=hex('#fff0a0');for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=i-x,Y=j-y,r=Math.hypot(X,Y);if(r>rad*(.6+bay(i,j)*.4))continue;const on=((Math.atan2(Y,X)/TAU*n+ph)%1+1)%1<.5,q=on?(r<rad*.3*(.4+bay(i,j))?hot:a):b;if(!q)continue;const o=(j*w+i)*4;d[o]=q[0];d[o+1]=q[1];d[o+2]=q[2];d[o+3]=255}g.putImageData(im,0,0)};
// 題字：太い書体をドットに落とし、段ぼかしと縁取りをつける
const logo=(t,s=24,cs=['#fff8d0','#f8c030','#e8682c'],o={})=>{const k=document.createElement('canvas');let g=k.getContext('2d');const f=`${s}px ${o.f||'"Dela Gothic One"'},sans-serif`;g.font=f;const w=Math.ceil(g.measureText(t).width)+8,h=Math.ceil(s*1.25)+8;k.width=w;k.height=h;g=k.getContext('2d',{willReadFrequently:true});g.font=f;g.textBaseline='top';g.fillText(t,4,4);const d=g.getImageData(0,0,w,h),a=d.data,on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&src[y*w+x],src=new Uint8Array(w*h);for(let i=0;i<w*h;i++)src[i]=a[i*4+3]>(s>=36?170:120)?1:0;const q=cs.map(hex),ol=hex(o.ol||'#1a0e18');
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;let c=null;if(on(x,y)){const u=(y-4)/s*q.length*.9;c=on(x,y-1)||s<20?q[Math.max(0,Math.min(q.length-1,Math.floor(u+(bay(x,y)-.5)*.7)))]:[255,255,255]}else for(let j=-2;j<=2&&!c;j++)for(let z=-2;z<=2;z++)if((Math.abs(j)+Math.abs(z)<4&&on(x+z,y+j))||on(x,y-3)){c=ol;break}a[i+3]=c?255:0;if(c)[a[i],a[i+1],a[i+2]]=c}
 g.putImageData(d,0,0);k.style.width=w*PX+'px';return k};
FX.shake=(n,ms=300,el=$('#app'))=>{if(FX.calm)return;const k=[];for(let i=0;i<9;i++){const q=n*(1-i/9);k.push({transform:`translate(${Math.round(rnd(-q,q)/PX)*PX}px,${Math.round(rnd(-q,q)/PX)*PX}px)`,easing:'steps(1)'})}k.push({transform:'none'});el.animate(k,{duration:ms})};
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
