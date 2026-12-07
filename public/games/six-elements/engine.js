// ===== Six Elements mini 3D engine (WebGL1, no libraries) =====
'use strict';
const TAU=Math.PI*2;
// ---- math ----
const M4={
 id(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])},
 mul(a,b,o){o=o||new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},
 persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
 look(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz);xx/=l;xy/=l;xz/=l;const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1])}};
let cur=M4.id();const mstack=[];
function P(){mstack.push(cur.slice())}
function Q(){cur=mstack.pop()}
function T(x,y,z){const m=cur;for(let i=0;i<4;i++)m[12+i]+=m[i]*x+m[4+i]*y+m[8+i]*z}
function S(x,y,z){if(y===undefined){y=x;z=x}for(let i=0;i<4;i++){cur[i]*=x;cur[4+i]*=y;cur[8+i]*=z}}
function RX(a){const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<4;i++){const y=cur[4+i],z=cur[8+i];cur[4+i]=y*c+z*s;cur[8+i]=z*c-y*s}}
function RY(a){const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<4;i++){const x=cur[i],z=cur[8+i];cur[i]=x*c-z*s;cur[8+i]=x*s+z*c}}
function RZ(a){const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<4;i++){const x=cur[i],y=cur[4+i];cur[i]=x*c+y*s;cur[4+i]=y*c-x*s}}
function xf(p){const m=cur;return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
const nm9=new Float32Array(9);
function nmat(m,o){const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],i=m[10];const A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,D=-(b*i-c*h),E=a*i-c*g,F=-(a*h-b*g),G=b*f-c*e,H=-(a*f-c*d),I=a*e-b*d;const det=(a*A+b*B+c*C)||1;o[0]=A/det;o[1]=B/det;o[2]=C/det;o[3]=D/det;o[4]=E/det;o[5]=F/det;o[6]=G/det;o[7]=H/det;o[8]=I/det}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const V3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sc:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};

// ---- GL ----
const glc=document.getElementById('gl');
const gl=glc.getContext('webgl',{antialias:true,alpha:false,premultipliedAlpha:false,powerPreference:'high-performance'})||glc.getContext('experimental-webgl');
const GL_OK=!!gl;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function prog(vs,fs,attrs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));attrs.forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const inf=gl.getActiveUniform(p,i),nm=inf.name.replace('[0]','');u[nm]=gl.getUniformLocation(p,inf.name)}return{p,u}}
const MESH_VS=`attribute vec3 aP,aN;attribute vec2 aU;uniform mat4 uVP,uM;uniform mat3 uNM;varying vec3 vN,vW;varying vec2 vU;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=uNM*aN;vU=aU;gl_Position=uVP*w;}`;
const MESH_FS=`precision mediump float;varying vec3 vN,vW;varying vec2 vU;
uniform vec3 uCol,uEmi,uCam,uLD,uLC,uSky,uGnd,uFog,uRimC;uniform float uSpec,uShin,uRim,uAlpha,uFlash,uFogN,uFogF,uTexA,uTexE,uUnlit,uFogOn;
uniform vec3 uPP[4];uniform vec3 uPC[4];uniform float uPR[4];uniform sampler2D uTex;
void main(){vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);if(dot(N,V)<0.)N=-N;
vec4 tx=texture2D(uTex,vU);vec3 base=uCol*mix(vec3(1.),tx.rgb,uTexA);
vec3 L=normalize(uLD);float d=max(dot(N,L),0.);
vec3 lit=mix(uGnd,uSky,N.y*.5+.5)+uLC*d;
for(int i=0;i<4;i++){vec3 pl=uPP[i]-vW;float dl=max(length(pl),.001);float at=clamp(1.-dl/uPR[i],0.,1.);lit+=uPC[i]*at*at*(max(dot(N,pl/dl),0.)*.8+.2);}
vec3 H=normalize(L+V);float sp=pow(max(dot(N,H),0.),uShin)*uSpec*d;
float rim=pow(1.-max(dot(N,V),0.),3.)*uRim;
vec3 c=mix(base*lit,base,uUnlit)+uLC*sp+uRimC*rim+uEmi+tx.rgb*uTexE;
float fd=length(uCam-vW);c=mix(c,uFog,smoothstep(uFogN,uFogF,fd)*uFogOn);
c=mix(c,vec3(1.),uFlash);gl_FragColor=vec4(c,uAlpha);}`;
const SPR_VS=`attribute vec3 aP;attribute vec2 aU;attribute vec4 aC;uniform mat4 uVP;varying vec2 vU;varying vec4 vC;void main(){vU=aU;vC=aC;gl_Position=uVP*vec4(aP,1.);}`;
const SPR_FS=`precision mediump float;varying vec2 vU;varying vec4 vC;void main(){vec2 q=vU*2.-1.;float r=length(q);float a=clamp(1.-r,0.,1.);a=a*a*(3.-2.*a);gl_FragColor=vec4(vC.rgb*(1.+a*a*.6),vC.a*a);}`;
let MP=null,SP=null,whiteTex=null;
if(GL_OK){MP=prog(MESH_VS,MESH_FS,['aP','aN','aU']);SP=prog(SPR_VS,SPR_FS,['aP','aU','aC']);
 whiteTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,whiteTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));}
function texFromCanvas(cv){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);
 const pot=(cv.width&(cv.width-1))===0&&(cv.height&(cv.height-1))===0;if(pot){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)}
 else{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}return t}

// ---- geometry ----
function G(){return{p:[],u:[]}}
function tri(g,a,b,c,ua,ub,uc){g.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);g.u.push(ua?ua[0]:0,ua?ua[1]:0,ub?ub[0]:0,ub?ub[1]:0,uc?uc[0]:0,uc?uc[1]:0)}
function quad(g,a,b,c,d,ua,ub,uc,ud){tri(g,a,b,c,ua,ub,uc);tri(g,a,c,d,ua,uc,ud)}
function merge(...gs){const g=G();gs.forEach(x=>{g.p.push(...x.p);g.u.push(...x.u)});return g}
function xformG(g,fn){const o=G();for(let i=0;i<g.p.length;i+=3){const q=fn([g.p[i],g.p[i+1],g.p[i+2]]);o.p.push(q[0],q[1],q[2])}o.u=g.u.slice();return o}
function build(g,flat,dyn){const n=g.p.length/3,out=new Float32Array(n*8),fnm=new Float32Array(n*3),p=g.p;
 for(let i=0;i<n;i+=3){const ax=p[i*3],ay=p[i*3+1],az=p[i*3+2],ux=p[i*3+3]-ax,uy=p[i*3+4]-ay,uz=p[i*3+5]-az,vx=p[i*3+6]-ax,vy=p[i*3+7]-ay,vz=p[i*3+8]-az;const cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;for(let k=0;k<3;k++){fnm[(i+k)*3]=cx;fnm[(i+k)*3+1]=cy;fnm[(i+k)*3+2]=cz}}
 let nrm=fnm;if(!flat){const map=new Map();for(let i=0;i<n;i++){const key=Math.round(p[i*3]*1e3)+','+Math.round(p[i*3+1]*1e3)+','+Math.round(p[i*3+2]*1e3);let a=map.get(key);if(!a){a=[0,0,0];map.set(key,a)}
   const fx=fnm[i*3],fy=fnm[i*3+1],fz=fnm[i*3+2];// orient to agree with accumulated
   if(a[0]*fx+a[1]*fy+a[2]*fz<0){a[0]-=fx;a[1]-=fy;a[2]-=fz}else{a[0]+=fx;a[1]+=fy;a[2]+=fz}}
  nrm=new Float32Array(n*3);for(let i=0;i<n;i++){const key=Math.round(p[i*3]*1e3)+','+Math.round(p[i*3+1]*1e3)+','+Math.round(p[i*3+2]*1e3);const a=map.get(key);const s=(a[0]*fnm[i*3]+a[1]*fnm[i*3+1]+a[2]*fnm[i*3+2])<0?-1:1;nrm[i*3]=a[0]*s;nrm[i*3+1]=a[1]*s;nrm[i*3+2]=a[2]*s}}
 for(let i=0;i<n;i++){let x=nrm[i*3],y=nrm[i*3+1],z=nrm[i*3+2];const l=Math.hypot(x,y,z)||1;out[i*8]=p[i*3];out[i*8+1]=p[i*3+1];out[i*8+2]=p[i*3+2];out[i*8+3]=x/l;out[i*8+4]=y/l;out[i*8+5]=z/l;out[i*8+6]=g.u[i*2]||0;out[i*8+7]=g.u[i*2+1]||0}
 if(!GL_OK)return{n};if(dyn){if(!dyn.b)dyn.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,dyn.b);gl.bufferData(gl.ARRAY_BUFFER,out,gl.DYNAMIC_DRAW);dyn.n=n;return dyn}
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,out,gl.STATIC_DRAW);return{b,n}}
function lathe(prof,seg,o={}){const g=G(),a0=o.a0||0,a1=o.a1===undefined?TAU:o.a1,np=prof.length;
 for(let i=0;i<np-1;i++)for(let s=0;s<seg;s++){const t0=a0+(a1-a0)*s/seg,t1=a0+(a1-a0)*(s+1)/seg;const r=(k,t,ss)=>{const pr=prof[k];const bot=o.tatter&&k===np-1?o.tatter(ss):0;return[Math.cos(t)*pr[0],pr[1]+bot,Math.sin(t)*pr[0]]};
  quad(g,r(i,t0,s),r(i,t1,s+1),r(i+1,t1,s+1),r(i+1,t0,s),[s/seg,i/(np-1)],[(s+1)/seg,i/(np-1)],[(s+1)/seg,(i+1)/(np-1)],[s/seg,(i+1)/(np-1)])}return g}
function sphereG(seg=16,rings=10){const pr=[];for(let i=0;i<=rings;i++){const a=-Math.PI/2+Math.PI*i/rings;pr.push([Math.cos(a),Math.sin(a)])}return lathe(pr,seg)}
function boxG(){const g=G(),v=(x,y,z)=>[x*.5,y*.5,z*.5];const F=[[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]],[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]],[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]];
 F.forEach(f=>quad(g,v(...f[0]),v(...f[1]),v(...f[2]),v(...f[3]),[0,0],[1,0],[1,1],[0,1]));return g}
function cylG(seg=12,rb=1,rt=1){return lathe([[0,0],[rb,0],[rt,1],[0,1]],seg)}
// catmull-rom sampled path
function spline(pts,per=6){const out=[];for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;out.push([0,1,2].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)))}}out.push(pts[pts.length-1]);return out}
function tubeG(pts,rad,sides=8){const g=G(),n=pts.length,R=typeof rad==='function'?rad:(i=>rad[Math.min(rad.length-1,Math.round(i/(n-1)*(rad.length-1)))]);
 let nrm=null;const rings=[];for(let i=0;i<n;i++){const t=V3.norm(V3.sub(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]));if(!nrm){nrm=Math.abs(t[1])<.9?V3.norm(V3.cross(t,[0,1,0])):V3.norm(V3.cross(t,[1,0,0]))}else{nrm=V3.norm(V3.sub(nrm,V3.sc(t,V3.dot(nrm,t))))}const bn=V3.cross(t,nrm),r=R(i,n);
  const ring=[];for(let s=0;s<sides;s++){const a=s/sides*TAU;ring.push(V3.add(pts[i],V3.add(V3.sc(nrm,Math.cos(a)*r),V3.sc(bn,Math.sin(a)*r))))}rings.push(ring)}
 for(let i=0;i<n-1;i++)for(let s=0;s<sides;s++){const s1=(s+1)%sides;quad(g,rings[i][s],rings[i][s1],rings[i+1][s1],rings[i+1][s],[s/sides,i/n],[(s+1)/sides,i/n],[(s+1)/sides,(i+1)/n],[s/sides,(i+1)/n])}
 [0,n-1].forEach(i=>{if(R(i,n)>1e-4)for(let s=0;s<sides;s++)tri(g,pts[i],rings[i][s],rings[i][(s+1)%sides])});return g}
function earclip(pts){const n=pts.length;let idx=[...Array(n).keys()];let ar=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1]}if(ar<0)idx.reverse();
 const sg=(p,a,b)=>(p[0]-b[0])*(a[1]-b[1])-(a[0]-b[0])*(p[1]-b[1]);const pit=(p,a,b,c)=>{const d1=sg(p,a,b),d2=sg(p,b,c),d3=sg(p,c,a);return!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))};
 const res=[];let guard=0;while(idx.length>3&&guard++<10000){let ok=false;for(let i=0;i<idx.length;i++){const ia=idx[(i+idx.length-1)%idx.length],ib=idx[i],ic=idx[(i+1)%idx.length],a=pts[ia],b=pts[ib],c=pts[ic];
   if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<=1e-10)continue;let ins=false;for(const j of idx){if(j===ia||j===ib||j===ic)continue;if(pit(pts[j],a,b,c)){ins=true;break}}if(ins)continue;res.push([ia,ib,ic]);idx.splice(i,1);ok=true;break}if(!ok){res.push([idx[0],idx[1],idx[2]]);idx.splice(1,1)}}
 if(idx.length===3)res.push(idx.slice());return res}
function extrudeG(poly,d=.1){const g=G(),h=d/2,tr=earclip(poly);let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;poly.forEach(p=>{mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0]);mny=Math.min(mny,p[1]);mxy=Math.max(mxy,p[1])});const uv=p=>[(p[0]-mnx)/((mxx-mnx)||1),(p[1]-mny)/((mxy-mny)||1)];
 tr.forEach(([a,b,c])=>{tri(g,[...poly[a],h],[...poly[b],h],[...poly[c],h],uv(poly[a]),uv(poly[b]),uv(poly[c]));tri(g,[...poly[a],-h],[...poly[c],-h],[...poly[b],-h],uv(poly[a]),uv(poly[c]),uv(poly[b]))});
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];quad(g,[a[0],a[1],h],[a[0],a[1],-h],[b[0],b[1],-h],[b[0],b[1],h])}return g}
function torusG(R,r,seg=24,sides=8,arc=TAU){const pts=[];for(let i=0;i<=seg;i++){const a=arc*i/seg;pts.push([Math.cos(a)*R,0,Math.sin(a)*R])}return tubeG(pts,()=>r,sides)}
function discG(r,seg){const g=G();for(let s=0;s<seg;s++){const a0=s/seg*TAU,a1=(s+1)/seg*TAU;const p=a=>[Math.cos(a)*r,0,Math.sin(a)*r],uv=a=>[Math.cos(a)*.5+.5,Math.sin(a)*.5+.5];tri(g,[0,0,0],p(a0),p(a1),[.5,.5],uv(a0),uv(a1))}return g}
function rockG(seed,seg=7,rings=5,j=.25){const r=rng(seed);const g=sphereG(seg,rings);const cache=new Map();return xformG(g,p=>{const k=p.map(v=>Math.round(v*1e3)).join();if(!cache.has(k))cache.set(k,1+(r()-.5)*2*j);const f=cache.get(k);return[p[0]*f,p[1]*f,p[2]*f]})}
// dynamic cloth grid: fn(u,v)->[x,y,z]
function clothG(cols,rows,fn){const g=G(),pts=[];for(let r=0;r<=rows;r++){const row=[];for(let c=0;c<=cols;c++)row.push(fn(c/cols,r/rows,c));pts.push(row)}
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)quad(g,pts[r][c],pts[r][c+1],pts[r+1][c+1],pts[r+1][c],[c/cols,r/rows],[(c+1)/cols,r/rows],[(c+1)/cols,(r+1)/rows],[c/cols,(r+1)/rows]);return g}

// ---- renderer ----
const R3={vp:null,cam:[0,0,10],camR:[1,0,0],camU:[0,1,0],flash:0,alpha:1,lastB:null,add:[],alp:[],sprBuf:null,lights:[],stageU:null};
function mat(c,o={}){return Object.assign({c,s:.12,h:16,r:.25,e:null,ta:0,te:0,tex:null,unlit:0},o)}
const Z3=[0,0,0];
function D(m,mt,o){if(!GL_OK||!m)return;const u=MP.u;gl.uniformMatrix4fv(u.uM,false,cur);nmat(cur,nm9);gl.uniformMatrix3fv(u.uNM,false,nm9);
 gl.uniform3fv(u.uCol,mt.c);gl.uniform3fv(u.uEmi,(o&&o.e)||mt.e||Z3);gl.uniform1f(u.uSpec,mt.s);gl.uniform1f(u.uShin,mt.h);gl.uniform1f(u.uRim,mt.r);
 const a=(o&&o.a!==undefined?o.a:1)*R3.alpha;gl.uniform1f(u.uAlpha,a);gl.uniform1f(u.uFlash,(o&&o.flash)||R3.flash);gl.uniform1f(u.uUnlit,mt.unlit);gl.uniform1f(u.uFogOn,mt.nofog?0:1);
 gl.uniform1f(u.uTexA,mt.ta);gl.uniform1f(u.uTexE,mt.te);gl.bindTexture(gl.TEXTURE_2D,mt.tex||whiteTex);
 if(a<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 if(R3.lastB!==m.b){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(2,2,gl.FLOAT,false,32,24);R3.lastB=m.b}
 gl.drawArrays(gl.TRIANGLES,0,m.n);if(a<1)gl.disable(gl.BLEND)}
// sprites: center, half axes
function q3(list,c,ax,ay,col){const a=[c[0]-ax[0]-ay[0],c[1]-ax[1]-ay[1],c[2]-ax[2]-ay[2]],b=[c[0]+ax[0]-ay[0],c[1]+ax[1]-ay[1],c[2]+ax[2]-ay[2]],d=[c[0]+ax[0]+ay[0],c[1]+ax[1]+ay[1],c[2]+ax[2]+ay[2]],e=[c[0]-ax[0]+ay[0],c[1]-ax[1]+ay[1],c[2]-ax[2]+ay[2]];
 const P_=(p,u,v)=>list.push(p[0],p[1],p[2],u,v,col[0],col[1],col[2],col[3]);P_(a,0,0);P_(b,1,0);P_(d,1,1);P_(a,0,0);P_(d,1,1);P_(e,0,1)}
function spr(x,y,z,s,col,add=true,sy){const r=R3.camR,u=R3.camU,t=sy||s;q3(add?R3.add:R3.alp,[x,y,z],[r[0]*s,r[1]*s,r[2]*s],[u[0]*t,u[1]*t,u[2]*t],col)}
function decal(x,y,z,rx,rz,col,add=false){q3(add?R3.add:R3.alp,[x,y,z],[rx,0,0],[0,0,rz],col)}
function ribbon(pts,w,col,add=true,flat=false){const list=add?R3.add:R3.alp;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],d=V3.sub(b,a);let s=flat?V3.norm(V3.cross(d,[0,1,0])):V3.norm(V3.cross(d,V3.sub(R3.cam,a)));const ww=typeof w==='function'?w(i/(pts.length-1)):w;s=V3.sc(s,ww/2);
  const p=[a,b,V3.sub(b,s),V3.add(b,s),V3.sub(a,s),V3.add(a,s)];const P_=(q,v)=>list.push(q[0],q[1],q[2],.5,v,col[0],col[1],col[2],col[3]);P_(p[4],0);P_(p[2],0);P_(p[3],1);P_(p[4],0);P_(p[3],1);P_(p[5],1)}}
function ringFloor(x,y,z,r,w,col,seg=40){const pts=[];for(let i=0;i<=seg;i++){const a=i/seg*TAU;pts.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r*.55])}ribbon(pts,w,col,true,true)}
function jagPts(a,b,n,amp,r=Math.random){const o=[a];for(let i=1;i<n;i++){const t=i/n;o.push([a[0]+(b[0]-a[0])*t+(r()-.5)*amp,a[1]+(b[1]-a[1])*t+(r()-.5)*amp,a[2]+(b[2]-a[2])*t+(r()-.5)*amp*.5])}o.push(b);return o}
function bolt3(a,b,col,w=.06){const p=jagPts(a,b,9,.35);ribbon(p,w*3,[col[0],col[1],col[2],.35]);ribbon(p,w,[1,1,1,1])}
function flushSpr(list,add){if(!list.length)return;const u=SP.u;gl.useProgram(SP.p);gl.uniformMatrix4fv(u.uVP,false,R3.vp);if(!R3.sprBuf)R3.sprBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,R3.sprBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,36,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,36,20);
 gl.enable(gl.BLEND);if(add)gl.blendFunc(gl.SRC_ALPHA,gl.ONE);else gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,list.length/9);gl.depthMask(true);gl.disable(gl.BLEND);R3.lastB=null}
function begin3(cam,look,fov,st){const w=glc.width,h=glc.height;gl.viewport(0,0,w,h);gl.clearColor(st.fog[0],st.fog[1],st.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 const pr=M4.persp(fov,w/h,.1,140),vw=M4.look(cam,look,[0,1,0]);R3.vp=M4.mul(pr,vw);R3.cam=cam;R3.camR=[vw[0],vw[4],vw[8]];R3.camU=[vw[1],vw[5],vw[9]];R3.add=[];R3.alp=[];R3.lastB=null;R3.flash=0;R3.alpha=1;
 const u=MP.u;gl.useProgram(MP.p);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.enableVertexAttribArray(2);gl.uniformMatrix4fv(u.uVP,false,R3.vp);gl.uniform3fv(u.uCam,cam);gl.uniform3fv(u.uLD,st.ld);gl.uniform3fv(u.uLC,st.lc);gl.uniform3fv(u.uSky,st.sky);gl.uniform3fv(u.uGnd,st.gnd);gl.uniform3fv(u.uFog,st.fog);gl.uniform3fv(u.uRimC,st.rim);gl.uniform1f(u.uFogN,st.fogN);gl.uniform1f(u.uFogF,st.fogF);gl.uniform1i(u.uTex,0);gl.activeTexture(gl.TEXTURE0);
 const L=R3.lights.slice().sort((a,b)=>b.k-a.k).slice(0,4);const pp=[],pc=[],prr=[];for(let i=0;i<4;i++){const l=L[i];pp.push(...(l?l.p:[0,-50,0]));pc.push(...(l?l.c:[0,0,0]));prr.push(l?l.r:1)}gl.uniform3fv(u.uPP,pp);gl.uniform3fv(u.uPC,pc);gl.uniform1fv(u.uPR,prr);cur=M4.id()}
function end3(){flushSpr(R3.alp,false);flushSpr(R3.add,true);gl.disableVertexAttribArray(2);gl.useProgram(MP.p);R3.lights=[]}
function light(p,c,r,k=1){R3.lights.push({p,c,r,k})}
function project(p){const m=R3.vp;if(!m)return[0,0];const x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(x/w*.5+.5)*960,(1-(y/w*.5+.5))*540]}
