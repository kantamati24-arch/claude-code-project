// 主人公。ちから→腕と肩、たいりょく→胸と背中と腹、すばやさ→脚。階級と装備で衣装が変わる
const RANKS=[[1,'見習い'],[5,'挑戦者'],[10,'戦士'],[20,'闘士'],[35,'伝説の横綱']];
const rankOf=l=>RANKS.reduce((r,x,i)=>l>=x[0]?i:r,0);
['#8a4a3c,#e09a72,#ffe0b8','#6e3626,#c07a4c,#f2bf88','#3f2018,#84502f,#c48a58'].forEach((s,i)=>mat('skin'+i,...s.split(',')));
['#1c1626,#3a3046,#7a6c88','#4a1a16,#9a3f22,#e08848','#8a5418,#dca030,#fff0a0','#0e3a48,#1f7c84,#7cd8c4'].forEach((s,i)=>mat('hair'+i,...s.split(',')));
mat('hairG','#b8681c','#f8d048','#fffbd8');mat('shirt','#7c86a0','#d4d8dc','#ffffff');mat('sweat','#33384c','#626a80','#969eac');mat('gi','#8088a8','#d8dce4','#ffffff');mat('ink','#171320','#2e2838','#5a5064');mat('red','#701828','#cc3030','#ff8058');mat('gold','#8a5010','#e8a828','#fff098');mat('wrap','#9a8a78','#e4d8c0','#fffcee');mat('coat','#16323c','#1f6468','#4fa08c');mat('rope','#a89c88','#efe6d0','#ffffff');mat('blue','#1c2c68','#3460b8','#78b0f0');mat('bone','#8c7458','#e8d4a8','#fffbe4');
const HP={ // 肘と拳の位置（体の座標：x=左右、y=高さ、z=前）
 idle:{L:[[-15,53,9],[-7,69,18]],R:[[16,53,5],[8,65,15]]},wind:{L:[[-13,56,12],[-6,70,20]],R:[[19,60,-12],[17,67,-1]],tw:-.5,lean:-.1},
 punch:{L:[[-17,55,-2],[-12,66,8]],R:[[9,67,20],[2,70,38]],tw:.55,lean:.22},guard:{L:[[-9,57,13],[-3,76,16]],R:[[10,57,13],[5,77,14]],lean:-.06},
 hurt:{L:[[-20,58,4],[-24,70,12]],R:[[19,56,6],[24,66,14]],lean:-.26},flex:{L:[[-24,71,2],[-17,88,3]],R:[[24,71,2],[17,88,3]],yaw:.12}};
function heroPix(lv,st,look,gear=[0,0,0],pose='idle',t=0){
 const gr=x=>1-Math.exp(-Math.max(0,x)/38),A=gr(st.str-6),B=gr(st.vit-6),C=gr(st.agi-6),r=rankOf(lv),P=HP[pose],s=Math.sin(t*TAU),br=s*.8;
 const m=new Model(112,120,(P.yaw??.62),.1,9),sk='skin'+(look.skin||0),hr='hair'+(look.hair||0),pants=r<2?'sweat':r>3?'ink':'gi',shoe=gear[2]?'red':r<2?'shirt':sk,fx=pose==='flex';
 // 脚
 const legs=fx?[[-6,-12,3,-15,0],[6,12,3,15,0]]:[[-5.5,-11,-2,-11,-13],[5.5,9,13,8,15]];
 for(const[hx,kx,kz,ax,az]of legs){const th=4.9+2*C+.7*B;m.chain([[hx,41,0,th],[(hx+kx)/2,32,kz*.6+1,th+.7*C],[kx,22,kz,3.9+1.1*C]],pants);m.chain([[kx,22,kz,3.9+1.1*C],[kx*.5+ax*.5,16,(kz+az)/2-1.6,3.9+1.9*C],[ax,5,az,2.8+.5*C]],pants);
  if(gear[1])m.ell([kx,23.5,kz+3],[4.6,4.4,3.6],'ink');m.ell([ax,2.4,az+3],[3.9,2.9,6.2],shoe);if(shoe!==sk)m.ell([ax,.9,az+3],[4.3,1.4,6.6],'bone')}
 // 胴。上半身は腰から先をひねる
 const cy=m.cy,sy=m.sy;m.lean=P.lean||0;m.off=[0,br*.5,-(P.lean||0)*38];
 m.ell([0,43,0],[8+B,5.4,6.2],pants);
 const tw=P.tw||0,ya=(P.yaw??.62)+tw;m.cy=Math.cos(ya);m.sy=Math.sin(ya);
 const sw=10.4+4.4*B+2.4*A,top=r<2?'shirt':sk;
 m.chain([[0,46,0,6.6+.8*B],[0,54,0,7+2*B]],top);m.ell([0,62,0],[8.6+4*B,8.6,6.6+1.4*B],top);
 for(const q of[-1,1]){m.ell([q*(5+3.4*B),58,-1],[4.6+2.6*B,8,5],top);m.ell([q*(4.2+1.5*B),64.5,4+1.2*B],[4.4+1.9*B,3.7+.7*B,3+1.3*B],top);m.chain([[q*2.5,74,-1,2.6+B],[q*sw*.75,69.5,-1,2.8+1.6*A]],r?sk:top)}
 if(B>.12&&r>1)for(let i=0;i<3;i++)for(const q of[-1,1])m.ell([q*(2.4+.3*B),57-i*4.2,5.3+1.7*B],[2.4+.3*B,1.9,1.7],sk);
 if(r===1){for(const q of[-1,1])m.chain([[q*5,72,2,1.7],[q*4.2,66,6+B,1.7]],top)}
 // 腰まわり：帯→金のベルト→横綱の綱
 if(r===2||r===1)m.ell([0,45.5,0],[8.9+B,2.2,7],'ink');
 if(r===2){m.chain([[1,45,7,1.6],[3,38,9,1.3],[2,32,9,1.2]],'ink')}
 if(r===3){m.ell([0,46,0],[9.4+B,2.6,7.4],'ink');m.ell([0,46.5,6.4],[5,4,2],'gold');m.ell([0,46.5,8],[2,1.8,1],'red')}
 if(r===4){const R=9.6+B;const ring=[];for(let i=0;i<=14;i++){const a=i/14*TAU;ring.push([Math.cos(a)*R,46+Math.sin(i*3)*.4,Math.sin(a)*(R-1.8),2.7])}m.chain(ring,'rope');for(const[x,z]of[[-6,7],[0,9.4],[6,7]])m.poly([[x-1.6,44,z+1],[x+1.6,44,z+1],[x+2.6,39,z+1.6],[x-.4,38,z+1.6],[x+1,32,z+2],[x-2,33,z+2]],'shirt',.7)}
 // 腕
 const arm=(q,[e,f],mm)=>{const sh=[q*sw,69,0],de=3.9+3*A;m.ell(sh,[de,de*.95,de],r?sk:'shirt');const md=mix4(sh,e,.5);m.chain([[...sh,3+1.6*A],[...mix4(sh,e,.45),3.1+2.5*A],[...e,2.6+1.1*A]],sk);if(!r)m.chain([[...sh,3.8+1.4*A],[...mix4(sh,e,.42),3.7+2.1*A]],'shirt');if(A>.2)m.ell([md[0],md[1]+(fx?2.2:0),md[2]+1.4],[2.2+2.1*A,2.6+2*A,2.4+1.8*A],r?sk:'shirt');
  m.chain([[...e,2.7+1*A],[...mix4(e,f,.35),2.9+1.9*A],[...f,2.1+.5*A]],sk);if(r>1&&!gear[0])m.chain([[...mix4(e,f,.62),2.9+.9*A],[...f,2.7+.5*A]],'wrap');if(gear[1])m.ell(e,[3.5+A,3.5+A,3.6+A],'ink');
  m.ell([f[0],f[1]+1.4,f[2]+.6],gear[0]?[5.1,5.3,5.1]:[3.5+.5*A,3.7+.5*A,3.6],gear[0]?'red':r>1?'wrap':sk);if(gear[0])m.chain([[...mix4(e,f,.74),3.6],[...mix4(e,f,.9),3.8]],'shirt');else m.ell([f[0]-q*2.6,f[1]+2,f[2]+2.4],1.5,sk)};
 arm(-1,P.L);arm(1,P.R);
 // 羽織（闘士以上）
 if(r>2){const c=r>3?'red':'coat',w=s*1.6,N=5;for(let i=0;i<N;i++){const f=k=>{const u=k/N*2-1;return[[u*(sw+1),73-Math.abs(u)*2,-5],[u*(sw+5)-3-w*.4,44,-13-w+(k%2)*3],[u*(sw+8)-7-w,15+(k%2)*3,-20-w*2+(k%2)*4]]},p=f(i),q=f(i+1);m.poly([p[0],q[0],q[1],p[1]],c,i%2?.5:.05);m.poly([p[1],q[1],q[2],p[2]],c,i%2?.3:-.1)}for(const q of[-1,1])m.chain([[q*3,75.5,-2,2.2],[q*(sw-1),73.5,-4,2.6]],r>3?'gold':'red')}
 // 頭
 const yh=ya-tw*.7;m.cy=Math.cos(yh);m.sy=Math.sin(yh);m.off[1]=br;
 m.chain([[0,70,-1,3.4+1.3*B],[0,77,0,3.3+1*B]],sk);
 m.ell([0,86,0],[7.9,8.6,8],sk);m.ell([0,81,2.4],[5.6,4.4,5.4],sk);m.ell([-7.9,84.5,-.6],[1.6,2.6,1.9],sk);m.ell([7.9,84.5,-.6],[1.6,2.6,1.9],sk);
 m.ell([0,88.8,-2.6],[8.9,7.8,8],hr);
 if(r===4){m.ell([0,91,1],[8.6,5.6,7.6],hr);m.chain([[0,95,-6,3.4],[0,99,-7,2.6],[0,100.6,-1,3],[0,99,5,3.4]],hr);m.ell([0,98.4,-6.4],[2.8,1.5,2.8],'shirt')}
 else for(const[x,y,z,X,Y,Z,w]of[[-5,93,2,-9,97,5,3.6],[-1,95,3,-3,99.6,7,3.8],[4,94.6,2,4,99,7,3.8],[6.4,92,0,10.6,95.6,2,3.4],[-1,95,-3,-3,99,-7,4],[4,94,-4,5,98,-8,3.8],[-6.4,91,-4,-10.4,93,-8,3.4],[-5,91.6,6,-7,87.6,8.8,2.7],[-1,92.6,7,-2.4,87.8,9.8,2.8],[3.4,92.4,6.8,2.4,88.4,9.8,2.6],[6.4,91,5,7.6,87,7.6,2.4]])m.chain([[x,y,z,w],[(x+X)/2,(y+Y)/2+.8,(z+Z)/2,w*.74],[X,Y,Z,.7]],hr);
 if(look.long&&r<4){const w=s*1.6;m.chain([[0,90,-8,3.4],[-1,88,-13,3.6],[-2+w*.4,78,-16,4],[-2+w,66,-17-w,3.2],[-1+w*1.4,56,-15-w,.8]],hr);m.ell([0,89,-10],2.4,'red')}
 if(r>0&&r<4){const b='red',ring=[];for(let i=0;i<=12;i++){const a=i/12*TAU;ring.push([Math.cos(a)*8.6,89.6,Math.sin(a)*8.4,1.2])}m.chain(ring,b);const w=s*2;m.chain([[-2,89,-8,1.4],[-7,87+w,-13,1.5],[-12,83+w*1.4,-18,.9]],b);m.chain([[-1,89,-8,1.4],[-3,85+w,-14,1.4],[-7,79+w*1.4,-19,.8]],b)}
 const dk='#241420',ir=['#2a5a78','#2a5a78','#8a2820','#8a2820','#c87818'][r],F={k:dk,w:'#fffdf4',i:ir,n:'#'+MAT[sk].r[1].map(v=>v.toString(16).padStart(2,'0')).join(''),m:'#7a2a2c',t:'#fff'};
 const face=pose==='hurt'?['kk....k.','..k..k..','kk....k.','........','..mmm...','..mtm...']:pose==='punch'||pose==='flex'?['kkk..kk.','.wi...i.','.wk...k.','....n...','..ttt...','..mmm...']:pose==='guard'?['.kk..kk.','.wi...i.','.wk...k.','....n...','..mm....']:r?['kkk..kk.','.wi...i.','.wk...k.','....n...','........','..mmm...']:['.kk...k.','.wi...i.','.wk...k.','.wk..nk.','........','...mm...'];
 m.stamp([0,86.6,0],face,F,fx?-4:-1,0);
 return m.render()}
