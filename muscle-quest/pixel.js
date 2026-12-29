// ドット絵エンジン：球・箱・面で組んだ立体を低解像度で描き、色数をしぼって焼き込む
const $=s=>document.querySelector(s),TAU=Math.PI*2;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
// 影・中間・光の3色から5段の色階を作る。輪郭は影よりさらに暗い色
const MAT={};
const mat=(n,a,b,c,o={})=>{const[A,B,C]=[a,b,c].map(hex);MAT[n]={r:[A,mix(A,B,.5),B,mix(B,C,.5),C],o:mix(A,[18,8,20],.62),...o};return n};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const LIGHT=norm([-.48,.72,.6]);
class Model{
 constructor(w,h,yaw=0,pitch=.16,base=8){this.w=w;this.h=h;this.b=base;const n=w*h;this.z=new Float32Array(n).fill(-1e9);this.s=new Float32Array(n);this.m=new Array(n);this.st=[];this.cy=Math.cos(yaw);this.sy=Math.sin(yaw);this.cp=Math.cos(pitch);this.sp=Math.sin(pitch);this.off=[0,0,0];this.lean=0}
 view([x,y,z]){x+=this.off[0];y+=this.off[1];z+=this.off[2]+this.lean*y;const X=x*this.cy+z*this.sy,Z=-x*this.sy+z*this.cy;return[X,y*this.cp-Z*this.sp,Z*this.cp+y*this.sp]}
 inv([X,Y,Z]){const y=Y*this.cp+Z*this.sp,z=-Y*this.sp+Z*this.cp;return[X*this.cy-z*this.sy,y,X*this.sy+z*this.cy]}
 put(i,z,n,m){if(z>this.z[i]){this.z[i]=z;this.s[i]=n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2];this.m[i]=m}}
 ell(p,r,m,f){const[X,Y,Z]=this.view(p),[a,b,c]=typeof r==='number'?[r,r,r]:r,cx=X+this.w/2,cy=this.h-this.b-Y;
  for(let y=Math.max(0,Math.ceil(cy-b));y<=Math.min(this.h-1,cy+b);y++)for(let x=Math.max(0,Math.ceil(cx-a));x<=Math.min(this.w-1,cx+a);x++){const u=(x-cx)/a,v=(cy-y)/b,q=1-u*u-v*v;if(q<0)continue;const k=Math.sqrt(q);let mm=m;if(f){mm=f(u,v,k);if(!mm)continue}this.put(y*this.w+x,Z+k*c,norm([u/a,v/b,k/c]),mm)}}
 chain(ps,m,f){for(let i=0;i<ps.length-1;i++){const A=ps[i],B=ps[i+1],d=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.ceil(d/Math.max(.7,Math.min(A[3],B[3])*.32)));for(let k=0;k<=n;k++){const q=mix4(A,B,k/n);this.ell(q,q[3],f?f((i+k/n)/(ps.length-1)):m)}}}
 box(c,h,m,f){const R=Math.hypot(...h),[X,Y]=this.view(c),cx=X+this.w/2,cy=this.h-this.b-Y,d=this.inv([0,0,1]),o=c.map((v,i)=>v+this.off[i]);
  for(let y=Math.max(0,Math.floor(cy-R));y<Math.min(this.h,cy+R);y++)for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(this.w,cx+R);x++){const p=sub(this.inv([x-this.w/2,this.h-this.b-y,0]),o);let lo=-1e9,hi=1e9,ax=0;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-6){if(Math.abs(p[i])>h[i]){lo=1e9}continue}const a=(-h[i]-p[i])/d[i],b=(h[i]-p[i])/d[i];const mx=Math.max(a,b);if(mx<hi){hi=mx;ax=i}lo=Math.max(lo,Math.min(a,b))}if(lo>hi)continue;
   const n=[0,0,0];n[ax]=Math.sign(d[ax]);const g=p.map((v,i)=>(v+d[i]*hi)/h[i]),X2=n[0]*this.cy+n[2]*this.sy,Z2=-n[0]*this.sy+n[2]*this.cy,mm=f?f(g,ax):m;if(mm)this.put(y*this.w+x,hi,[X2,n[1]*this.cp-Z2*this.sp,Z2*this.cp+n[1]*this.sp],mm)}}
 poly(ps,m,k=0){const v=ps.map(p=>this.view(p)).map(([x,y,z])=>[x+this.w/2,this.h-this.b-y,z]);for(let i=1;i<v.length-1;i++){const[A,B,C]=[v[0],v[i],v[i+1]],D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(!D)continue;
   for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=Math.min(this.h-1,Math.max(A[1],B[1],C[1]));y++)for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));x<=Math.min(this.w-1,Math.max(A[0],B[0],C[0]));x++){const b=((x-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y-A[1]))/D,c=((B[0]-A[0])*(y-A[1])-(x-A[0])*(B[1]-A[1]))/D;if(b<-.01||c<-.01||b+c>1.01)continue;const z=A[2]+(B[2]-A[2])*b+(C[2]-A[2])*c,j=y*this.w+x;if(z>this.z[j]){this.z[j]=z;this.s[j]=k+.35*(1-y/this.h);this.m[j]=m}}}}
 // 顔や模様は1ドットずつ手で置く。pal: 文字→色、'.'は透明
 stamp(p,rows,pal,ox=0,oy=0){this.st.push([p,rows,pal,ox,oy,this.off.slice(),this.lean])}
 render(){const{w,h}=this,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data,set=(i,q)=>{d[i*4]=q[0];d[i*4+1]=q[1];d[i*4+2]=q[2];d[i*4+3]=255};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,m=this.m[i],nb=[x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1];
   if(!m){let best=-1;for(const j of nb)if(j>=0&&this.m[j]&&!MAT[this.m[j]].glow&&(best<0||this.z[j]>this.z[best]))best=j;if(best>=0)set(i,MAT[this.m[best]].o);continue}
   const M=MAT[m],s=this.s[i];if(M.glow){set(i,M.r[s>.6?4:s>.25?3:2]);continue}
   let k=s<-.12?0:s<.24?1:s<.58?2:s<.86?3:4,edge=0;for(const j of nb)if(j>=0&&this.m[j]&&this.z[j]-this.z[i]>3.4)edge=1;
   set(i,edge?mix(M.r[0],M.o,.45):M.r[k])}
  g.putImageData(im,0,0);
  for(const[p,rows,pal,ox,oy,off,lean]of this.st){const o=this.off,l=this.lean;this.off=off;this.lean=lean;const[X,Y]=this.view(p);this.off=o;this.lean=l;const x0=Math.round(X+w/2+ox),y0=Math.round(h-this.b-Y+oy);rows.forEach((r,y)=>[...r].forEach((q,x)=>{if(pal[q]){g.fillStyle=pal[q];g.fillRect(x0+x,y0+y,1,1)}}))}
  return c}}
const mix4=(A,B,t)=>A.map((v,i)=>v+(B[i]-v)*t);
