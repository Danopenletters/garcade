// ===== Six Elements: 3D models (hero, candle, Cloudscratch, Devil King, arenas) =====
'use strict';
const MAT={
 silver:mat([.62,.65,.72],{s:1.5,h:40,r:.5}),steel:mat([.22,.23,.27],{s:.8,h:30,r:.3}),
 navy:mat([.1,.14,.36],{s:.08,r:.35}),navyD:mat([.05,.07,.2],{s:.05,r:.25}),
 gold:mat([.9,.62,.2],{s:1.6,h:30,r:.4}),leather:mat([.36,.21,.11],{s:.25,h:12}),
 skin:mat([.95,.74,.6],{s:.15,h:10,r:.25}),hair:mat([.15,.09,.06],{s:.4,h:18,r:.3}),
 black:mat([.02,.02,.03],{s:.3,h:20}),cream:mat([.94,.88,.74],{s:.2,r:.25}),
 bone:mat([.93,.88,.74],{s:.5,h:20,r:.35}),blade:mat([.82,.88,.98],{s:2.2,h:70,r:.6}),
 scar:mat([.75,.38,.32]),mouth:mat([.55,.3,.26]),
 // Cloudscratch
 csWhite:mat([.9,.88,.95],{s:.2,r:.4}),csFeather:mat([.45,.4,.55],{s:.15,r:.35}),csDark:mat([.17,.12,.25],{s:.2,r:.35}),csWing:mat([.24,.18,.33],{s:.25,h:14,r:.4}),
 csStone:mat([.5,.43,.4],{s:.2,h:10,r:.3}),csPurple:mat([.33,.18,.45],{s:.1,r:.3}),csBeak:mat([.98,.76,.3],{s:1.2,h:30,r:.35}),csClaw:mat([.05,.04,.06],{s:1.5,h:40,r:.3}),
 // Devil King
 dkRed:mat([.5,.05,.07],{s:.25,h:12,r:.45}),dkRedD:mat([.25,.02,.03],{s:.1}),dkChar:mat([.12,.06,.05],{s:.4,h:20,r:.4}),dkHorn:mat([.32,.2,.17],{s:.5,h:16,r:.35}),dkFace:mat([.08,.035,.03],{s:.5,h:20,r:.45}),
 rock:mat([.42,.38,.48],{s:.05,r:.15}),grass:mat([.42,.6,.36],{s:.05}),marble:mat([.82,.8,.9],{s:.3,r:.2}),
 fstone:mat([.2,.12,.1],{s:.1,r:.3}),lavaRock:mat([.12,.07,.06],{s:.2})};
const glowM=c=>mat([0,0,0],{e:c,s:0,r:0});
const GLOW={sword:glowM([.6,.85,1.3]),eye:glowM([2.2,1.2,.25]),gold:glowM([1.6,1.1,.3]),lava:glowM([2,.7,.15]),candle:glowM([1.8,1.3,.4]),gemR:glowM([1.6,.15,.2]),gemP:glowM([.9,.4,1.6]),gemB:glowM([.3,.9,1.8]),white:glowM([1.6,1.6,1.6])};
let MS={};
function initModels(){
 const B=(g,f)=>build(g,f);
 MS.sph=B(sphereG(16,10));MS.sphF=B(sphereG(7,5),true);MS.cyl=B(cylG(12));MS.cylF=B(cylG(8),true);MS.box=B(boxG(),true);MS.cone=B(cylG(10,1,0));
 // hero
 MS.breast=B(xformG(lathe([[.16,-.12],[.18,0],[.24,.2],[.27,.36],[.25,.45],[.18,.53],[.1,.56]],14),p=>[p[0],p[1],p[2]*.8]));
 MS.faulds=B(lathe([[.2,0],[.24,-.1],[.28,-.2]],12),true);
 MS.pauldron=B(lathe([[0,.13],[.09,.12],[.14,.07],[.16,0],[.155,-.04]],12));
 MS.greave=B(lathe([[.065,0],[.08,.12],[.085,.28],[.07,.42],[.05,.43]],10));
 MS.belt=B(torusG(.215,.025,20,6));MS.scarf=B(torusG(.09,.055,16,8));
 const tab=[[-.11,0],[.11,0],[.12,-.5],[.07,-.43],[.045,-.55],[0,-.46],[-.05,-.56],[-.085,-.44],[-.12,-.52]];MS.tabard=B(extrudeG(tab,.02),true);
 const star=[];for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?.022:.05;star.push([Math.cos(a)*r,Math.sin(a)*r])}MS.star=B(extrudeG(star,.015),true);
 MS.blade=B(extrudeG([[0,-.024],[.62,-.021],[.72,0],[.62,.021],[0,.024]],.014),true);
 { const r=rng(7);const parts=[xformG(sphereG(14,9),p=>[p[0]*.15-.03,p[1]*.14+.035,p[2]*.145])];
   for(let i=0;i<26;i++){let th=r()*TAU,ph=r()*1.2;let dx=Math.cos(th)*Math.sin(ph),dy=Math.cos(ph),dz=Math.sin(th)*Math.sin(ph);if(dx>.3)dx*=.3;const base=[dx*.13-.03,dy*.13+.035,dz*.14],len=.08+r()*.11,tip=[base[0]+(dx-.6)*len,base[1]+dy*len*.6-len*.25,base[2]+dz*len*1.1];parts.push(tubeG([base,V3.lerp(base,tip,.5),tip],[.04,.025,0],5))}
   for(let i=0;i<6;i++){const z=(i-2.5)*.04,base=[.08,.11,z],tip=[.16+r()*.03,.0-r()*.04,z*1.3+(r()-.5)*.03];parts.push(tubeG([base,V3.lerp(base,tip,.5),tip],[.035,.022,0],5))}
   MS.hair=B(merge(...parts))}
 // candle sidekick
 MS.cBody=B(extrudeG([[0,.5],[.42,0],[0,-.68],[-.42,0]],.3),true);
 MS.cTrim=B(tubeG([[0,.5,.155],[.42,0,.155],[0,-.68,.155],[-.42,0,.155],[0,.5,.155]],()=>.022,5));
 MS.cTrimB=B(tubeG([[0,.5,-.155],[.42,0,-.155],[0,-.68,-.155],[-.42,0,-.155],[0,.5,-.155]],()=>.02,5));
 MS.arc=B(torusG(.065,.017,10,5,Math.PI));MS.ring=B(torusG(.05,.014,12,5));
 MS.shield=B(extrudeG([[-.09,.08],[.09,.08],[.09,-.02],[0,-.12],[-.09,-.02]],.02),true);
 { const parts=[xformG(sphereG(12,8),p=>[p[0]*.34,p[1]*.17+.33,p[2]*.2])];const r=rng(3);
   for(let i=0;i<7;i++){const x=-.3+i*.1,z=(i%2?.13:-.13),l=.12+r()*.22,y0=.28-Math.abs(x)*.6;parts.push(tubeG([[x,y0,z],[x,y0-l,z]],[.03,.026],6));parts.push(xformG(sphereG(6,4),p=>[p[0]*.04+x,p[1]*.045+y0-l,p[2]*.04+z]))}
   MS.wax=B(merge(...parts))}
 MS.stick=B(cylG(10,.07,.065));
 // Cloudscratch
 const tat=(amp,seed)=>{const r=rng(seed);const v=[];return s=>{if(v[s]===undefined)v[s]=(s%2?-1:1)*amp*(.4+r()*.6)+amp*.3;return v[s]}};
 MS.csSkirtIn=B(lathe([[.95,4.0],[1.25,2.6],[1.55,.6],[1.6,.15]],18,{tatter:tat(.22,5)}));
 MS.csSkirtOut=B(lathe([[1.05,4.15],[1.38,2.6],[1.72,.75],[1.8,.4]],16,{a0:.7,a1:TAU-.7,tatter:tat(.35,9)}));
 MS.csBanner=B(extrudeG([[-.33,0],[.33,0],[.36,-2.9],[.18,-2.7],[.05,-3.05],[-.1,-2.75],[-.25,-3],[-.36,-2.8]],.05),true);
 MS.csTorso=B(lathe([[.0,3.2],[1.0,3.3],[1.25,3.8],[1.2,4.3],[.85,4.72],[.5,4.95]],18));
 { const parts=[];for(let r=0;r<5;r++)for(let k=-3;k<=3;k++){const a=k*.24,y=3.55+r*.26,R=1.22-Math.abs(r-1.5)*.05;parts.push(xformG(sphereG(7,5),p=>{const q=[p[0]*.05,p[1]*.2,p[2]*.17];const c=Math.cos(a),s=Math.sin(a);return[q[0]*c-q[2]*s+Math.cos(a)*R,q[1]+y,q[0]*s+q[2]*c+Math.sin(a)*R]}))}MS.csPlume=B(merge(...parts))}
 MS.csNeck=B(lathe([[.65,4.55],[.58,4.95],[.47,5.35],[.3,5.6]],16));
 MS.csHead=B(sphereG(16,12));
 { const parts=[],r=rng(11);for(let i=0;i<14;i++){const z=(r()-.5)*.7,y=.15+r()*.35,base=[-.15+r()*.2,y,z],tip=[-1.0-r()*.6,y+.25+r()*.5,z*1.5];parts.push(tubeG(spline([base,[(base[0]+tip[0])/2,(base[1]+tip[1])/2+.1,z*1.2],tip],4),i=>.09*(1-i/13),5))}
   for(let i=0;i<10;i++){const a=r()*TAU;const base=[-.1+Math.cos(a)*.1,-.35+r()*.2,Math.sin(a)*.4];parts.push(tubeG([base,[base[0]-.4,base[1]-.25,base[2]*1.3]],[.08,0],5))}MS.csCrest=B(merge(...parts))}
 MS.csBeakU=B(xformG(tubeG(spline([[.35,-.02,0],[.75,.03,0],[1.05,-.08,0],[1.17,-.3,0],[1.08,-.47,0]],4),i=>[.22,.19,.16,.13,.1,.08,.06,.05,.04,.03,.02,.01,0,0,0,0,0][i]||0,10),p=>[p[0],p[1],p[2]*.85]));
 MS.csBeakL=B(xformG(tubeG(spline([[.35,-.17,0],[.68,-.24,0],[.9,-.32,0]],4),i=>.14*(1-i/8),8),p=>[p[0],p[1],p[2]*.8]));
 MS.fang=B(tubeG(spline([[0,0,0],[.06,-.5,0],[0,-1,0]],3),i=>.13*(1-i/6),6));
 MS.band=B(torusG(.85,.1,28,6));MS.medal=B(cylG(14,1,1));
 { const n=10,pts=[];for(let i=0;i<n;i++)pts.push([0,-1.45*i/(n-1),0]);MS.csArmU=B(tubeG(pts,i=>.42+.13*Math.sin(i/(n-1)*Math.PI)-.04*i/n,12));
   const pl=[];for(let i=0;i<n;i++)pl.push([0,-1.35*i/(n-1),0]);MS.csArmL=B(tubeG(pl,i=>.36+.07*Math.sin(i/(n-1)*Math.PI*1.3),12));
   const r=rng(21),cr=[];for(let k=0;k<4;k++){const a=r()*TAU;let p0=[Math.cos(a)*.44,-.1-r()*.3,Math.sin(a)*.44];const pts2=[p0];for(let j=0;j<4;j++){p0=[Math.cos(a+(r()-.5)*.6)*.45,p0[1]-.22,Math.sin(a+(r()-.5)*.6)*.45];pts2.push(p0)}cr.push(tubeG(pts2,()=>.022,4))}MS.csCracks=B(merge(...cr))}
 MS.armBand=B(torusG(.44,.06,20,6));
 MS.finger=B(tubeG(spline([[0,0,0],[.25,-.05,0],[.42,-.2,0]],3),i=>.11-.004*i,8));
 MS.claw=B(tubeG(spline([[0,0,0],[.2,-.06,0],[.32,-.28,0],[.28,-.46,0]],4),i=>.085*(1-i/12),7));
 MS.feather=B(extrudeG([[0,-.07],[.55,-.11],[.95,-.04],[1,0],[.85,.07],[.3,.08],[0,.05]],.035),true);
 MS.wingBone=B(tubeG(spline([[0,0,0],[-1.1,1.4,0],[-2.5,2.1,0]],5),i=>.16*(1-i/14)+.04,7));
 // Devil King
 MS.dkRobe=B(lathe([[1.0,3.85],[1.38,2.6],[1.85,.8],[2.0,.35]],18,{a0:.55,a1:TAU-.55,tatter:tat(.3,13)}));
 MS.dkTrim=B(merge(...[.55,-.55].map(a=>tubeG([[1.0,3.85],[1.38,2.6],[1.85,.8],[2.0,.35]].map(([r,y])=>[Math.cos(a)*r*1.01,y,Math.sin(a)*r*1.01]),()=>.07,5))));
 MS.ice=B(merge(...[0,1,2].map(k=>xformG(lathe([[0,-.3],[.08,0],[0,.3]],4),p=>{const a=k*1.1,c=Math.cos(a),s=Math.sin(a);return[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]}))),true);
 MS.dkInner=B(lathe([[.75,3.6],[.9,1.8],[.98,.4],[.9,.2]],14),true);
 MS.dkTorso=B(lathe([[.0,2.8],[.88,2.9],[1.15,3.6],[1.2,4.2],[.82,4.72],[.45,4.9]],16));
 { const r=rng(31),parts=[];for(let k=0;k<7;k++){const a=(r()-.5)*1.3;let y=3.0+r()*1.5;const pts=[];for(let j=0;j<5;j++){const aa=a+(r()-.5)*.35;const R=1.17;pts.push([Math.cos(aa)*R,y,Math.sin(aa)*R]);y-=.18+r()*.1}parts.push(tubeG(pts,()=>.03,4))}MS.dkCracks=B(merge(...parts))}
 MS.dkMantle=B(lathe([[0,5.05],[.95,5.0],[1.55,4.65],[1.8,4.1],[1.72,3.65]],18,{a0:.75,a1:TAU-.75}));
 MS.dkMantleTrim=B(torusG(1.73,.07,30,6,TAU-1.5));
 { const pts=[];for(let k=0;k<=18;k++){const t=k/18;pts.push([1.12+.1*Math.sin(t*Math.PI),4.45-Math.sin(t*Math.PI)*.75,-.65+1.3*t])}const parts=[];pts.forEach((p,i)=>parts.push(xformG(torusG(.06,.018,10,4),q=>{const c=i%2?[q[0],q[2],q[1]]:q;return[c[0]+p[0],c[1]+p[1],c[2]+p[2]]})));MS.dkChain=B(merge(...parts))}
 MS.dkCollar=B(torusG(.8,.07,20,6,Math.PI*.9));
 MS.dkFace=B(xformG(lathe([[0,-.95],[.28,-.72],[.48,-.3],[.56,.1],[.52,.5],[.28,.78],[0,.86]],16),p=>[p[0],p[1],p[2]*.85]));
 MS.dkHood=B(lathe([[.58,-.55],[.72,0],[.7,.55],[.45,.95],[0,1.08]],16,{a0:.95,a1:TAU-.95}));
 { const top=[],bot=[];for(let i=0;i<=8;i++){const x=-.32+i*.08;top.push([x,i%2?-.09:0+Math.abs(i-4)*.01])}for(let i=8;i>=0;i--){const x=-.32+i*.08;bot.push([x,i%2?-.17:-.27+Math.abs(i-4)*.015])}MS.dkMouth=B(extrudeG([...top,[.36,-.13],...bot,[-.36,-.13]],.03),true)}
 const hornPath=spline([[0,.35,.4],[-.1,.85,.72],[-.5,1.18,1.08],[-1.0,1.05,1.38],[-1.18,.6,1.52],[-.92,.18,1.58],[-.55,.1,1.5]],5);
 const hr=(i,n)=>(.34*(1-i/(n-1))+.04)*(1+.09*Math.sin(i*2.2));
 MS.horn=B(tubeG(hornPath,hr,10));MS.hornM=B(tubeG(hornPath.map(p=>[p[0],p[1],-p[2]]),hr,10));
 const hb=hornPath.slice(0,Math.floor(hornPath.length*.42));MS.hornB=B(tubeG(hb,(i,n)=>hr(i,hornPath.length),10));
 { const parts=[lathe([[.5,0],[.56,0],[.56,.26],[.5,.26],[.5,0]],20)];for(let k=0;k<7;k++){const a=k/7*TAU,h=k===0?.62:.42;parts.push(tubeG([[Math.cos(a)*.53,.24,Math.sin(a)*.53],[Math.cos(a)*.6,.24+h*.5,Math.sin(a)*.6],[Math.cos(a)*.64,.24+h,Math.sin(a)*.64]],[.09,.05,0],6))}MS.crown=B(merge(...parts))}
 MS.dkArmU=B(tubeG([[0,0,0],[0,-.6,0],[0,-1.3,0]],[.38,.36,.3],10));MS.dkArmL=B(tubeG([[0,0,0],[0,-.6,0],[0,-1.2,0]],[.3,.28,.24],10));
 MS.dkSleeve=B(lathe([[.4,0],[.5,-.5],[.7,-1.05],[.75,-1.15]],12,{tatter:tat(.12,4)}));
 MS.dkClaw=B(tubeG(spline([[0,0,0],[.32,-.04,0],[.62,-.24,0],[.78,-.52,0]],4),i=>.08*(1-i/12)+.004,7));
 MS.halo=B(torusG(2.7,.075,56,6));
 // backdrop quad
 { const g=G();quad(g,[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],[0,1],[1,1],[1,0],[0,0]);MS.quad=B(g,true)}
 { const g=G();quad(g,[-7.5,0,-2.75],[7.5,0,-2.75],[7.5,0,2.75],[-7.5,0,2.75],[0,0],[6,0],[6,2.2],[0,2.2]);MS.cliffTop=B(g,true)}
 MS.cliff=B(extrudeG([[-7.5,0],[7.5,0],[7.2,-.8],[6.5,-1.6],[5,-2.4],[3,-2.8],[1,-3.6],[-1.5,-3],[-3.5,-3.4],[-5.5,-2.2],[-7,-1.2]],5.5),true);
 MS.island=B(lathe([[1,0],[.97,-.22],[.7,-.55],[.38,-.95],[.12,-1.35],[0,-1.5]],7,{tatter:null}),true);
 MS.islandTop=B(cylG(7,1,1),true);
 MS.dome=B(lathe([[1,0],[.92,.4],[.7,.72],[.38,.93],[0,1]],12));
 MS.rocks=[1,2,3,4,5].map(s=>B(rockG(s*17,7,5,.28),true));
 MS.disc=B(discG(11,56));
 MS.rim=B(lathe([[11,0],[11.3,-.2],[11.4,-1.5]],56),true);
 { const pts=[[-1.2,0],[-1.2,3.6],[1.2,3.6],[1.2,0],[.72,0],[.72,2.0]];for(let i=1;i<12;i++){const a=i/12*Math.PI;pts.push([Math.cos(a)*.72,2+Math.sin(a)*.72])}pts.push([-.72,2],[-.72,0]);MS.arch=B(extrudeG(pts,1),true)}
}
// ---- painted textures ----
function paintTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return texFromCanvas(c)}
let TEX={};
function initTextures(){const R_=rng(99);
 TEX.sky=paintTex(1024,512,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2a2150');g.addColorStop(.45,'#6c5c9c');g.addColorStop(.72,'#d9b7c9');g.addColorStop(.86,'#f6d6a0');g.addColorStop(1,'#b9a6cf');c.fillStyle=g;c.fillRect(0,0,w,h);
  g=c.createRadialGradient(720,250,10,720,250,260);g.addColorStop(0,'rgba(255,250,225,1)');g.addColorStop(.25,'rgba(255,230,170,.6)');g.addColorStop(1,'rgba(255,220,170,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){c.save();c.translate(720,250);c.rotate(-1.2+i*.17);c.fillStyle='rgba(255,240,200,.05)';c.fillRect(0,-8,700,16);c.restore()}
  for(let i=0;i<220;i++){const x=R_()*w,y=260+R_()*260,r=20+R_()*60;g=c.createRadialGradient(x,y,1,x,y,r);const a=.12+R_()*.2;g.addColorStop(0,`rgba(255,245,250,${a})`);g.addColorStop(1,'rgba(255,245,250,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
  c.fillStyle='rgba(110,90,150,.55)';[[150,250,1],[430,210,.6],[880,300,.8],[300,330,.45],[640,330,.35]].forEach(([x,y,s])=>{c.beginPath();c.moveTo(x-60*s,y);c.lineTo(x+60*s,y);c.lineTo(x+10*s,y+70*s);c.lineTo(x-15*s,y+40*s);c.fill();for(let k=0;k<5;k++)c.fillRect(x-40*s+k*18*s,y-45*s,7*s,45*s);c.fillRect(x-48*s,y-52*s,96*s,9*s);c.beginPath();c.arc(x,y-52*s,22*s,Math.PI,0);c.fill()})});
 TEX.fire=paintTex(1024,512,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0e0306');g.addColorStop(.4,'#3c0a07');g.addColorStop(.7,'#a3290a');g.addColorStop(.85,'#ff7a1e');g.addColorStop(1,'#5a1306');c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<160;i++){const x=R_()*w,y=360+R_()*130,hh=40+R_()*140;g=c.createLinearGradient(0,y-hh,0,y);g.addColorStop(0,'rgba(255,200,80,0)');g.addColorStop(.6,'rgba(255,120,30,.35)');g.addColorStop(1,'rgba(255,80,20,.6)');c.fillStyle=g;c.beginPath();c.moveTo(x-18,y);c.quadraticCurveTo(x-6,y-hh*.6,x+(R_()-.5)*20,y-hh);c.quadraticCurveTo(x+6,y-hh*.6,x+18,y);c.fill()}
  for(let i=0;i<90;i++){const x=R_()*w,y=R_()*300,r=30+R_()*70;g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'rgba(60,20,20,.35)');g.addColorStop(1,'rgba(60,20,20,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
  c.fillStyle='#120404';for(let i=0;i<9;i++){const x=R_()*w,y=60+R_()*220,s=8+R_()*22;c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s,y-s*.2);c.lineTo(x+s*.6,y+s*.8);c.lineTo(x-s*.7,y+s*.6);c.lineTo(x-s,y-s*.3);c.fill()}});
 TEX.stone=paintTex(256,256,(c,w,h)=>{c.fillStyle='#8f86a0';c.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=120+R_()*40|0;c.fillStyle=`rgb(${v},${v-6},${v+14})`;c.fillRect(x*64+(y%2)*32+2,y*64+2,60,60)}for(let i=0;i<600;i++){c.fillStyle=`rgba(0,0,0,${R_()*.12})`;c.fillRect(R_()*w,R_()*h,2,2)}for(let i=0;i<40;i++){c.fillStyle=`rgba(90,140,80,${.3+R_()*.4})`;c.beginPath();c.arc(R_()*w,R_()*h,3+R_()*8,0,7);c.fill()}});
 TEX.arena=paintTex(1024,1024,(c,w,h)=>{c.fillStyle='#2a1512';c.fillRect(0,0,w,h);const cx=w/2,cy=h/2;
  for(let i=0;i<1400;i++){const a=R_()*TAU,r=R_()*512,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,s=14+R_()*26;const v=38+R_()*30|0;c.fillStyle=`rgb(${v+10},${v-6},${v-10})`;c.save();c.translate(x,y);c.rotate(a);c.fillRect(-s/2,-s/2,s,s*.8);c.restore()}
  c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=2;for(let i=0;i<300;i++){const a=R_()*TAU,r=R_()*500;c.beginPath();c.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.lineTo(cx+Math.cos(a+.05)*r+R_()*20,cy+Math.sin(a+.05)*r+R_()*20);c.stroke()}
  [90,160,230,300,380].forEach((r,k)=>{c.strokeStyle=`rgba(255,${140+k*15},40,.95)`;c.lineWidth=k%2?3:6;c.shadowColor='#ff6a00';c.shadowBlur=18;c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke()});
  c.font='bold 26px serif';c.fillStyle='rgba(255,170,60,.95)';for(let k=0;k<36;k++){const a=k/36*TAU;c.save();c.translate(cx+Math.cos(a)*340,cy+Math.sin(a)*340);c.rotate(a+Math.PI/2);c.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺ'[k%9],-8,8);c.restore()}
  c.strokeStyle='rgba(255,120,30,.8)';c.lineWidth=3;for(let i=0;i<40;i++){let a=R_()*TAU,r=60+R_()*420;c.beginPath();c.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);for(let j=0;j<5;j++){a+=(R_()-.5)*.15;r+=15+R_()*20;c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}c.stroke()}c.shadowBlur=0});
}
// ---- stage settings ----
const STAGES={
 sky:{ld:V3.norm([.6,1,.7]),lc:[.95,.85,.72],sky:[.4,.36,.55],gnd:[.2,.17,.26],fog:[.74,.68,.86],fogN:20,fogF:70,rim:[1,.8,.6]},
 fire:{ld:V3.norm([-.3,1,.6]),lc:[.75,.35,.22],sky:[.3,.1,.08],gnd:[.55,.2,.06],fog:[.2,.04,.03],fogN:18,fogF:60,rim:[1.1,.5,.2]}};
const CLOUDS=(()=>{const r=rng(5),a=[];for(let i=0;i<46;i++)a.push([r()*40-20,-1.5-r()*4,-14+r()*14,2+r()*4,.45+r()*.4]);for(let i=0;i<16;i++)a.push([r()*60-30,2+r()*8,-30-r()*8,4+r()*6,.25+r()*.3]);return a})();
function drawSky(){const t=TT;
 P();T(0,8,-46);S(132,66,1);D(MS.quad,mat([1,1,1],{tex:TEX.sky,ta:1,unlit:1,nofog:1}));Q();
 [[-15,5.5,-24,2.2],[13,8.5,-28,2.6],[-3,11,-34,1.8],[22,3,-20,1.6],[-26,1,-22,1.4]].forEach(([x,y,z,s],i)=>{P();T(x,y+Math.sin(t*.4+i)*.3,z);S(s);RY(i);
  P();S(2.6,2.2,2.6);D(MS.island,MAT.rock);Q();P();T(0,0,0);S(2.6,.12,2.6);D(MS.islandTop,MAT.grass);Q();
  for(let k=0;k<6;k++){P();T(-1.2+k*.48,.1,-.4);S(.13,1.2+(k%3===1?-.5:0),.13);D(MS.cylF,MAT.marble);Q()}P();T(0,1.3,-.4);S(3,.15,1.1);D(MS.box,MAT.marble);Q();P();T(0,1.38,-.4);S(.7);D(MS.dome,MAT.marble);Q();Q()});
 P();T(0,0,-.6);D(MS.cliff,MAT.rock);Q();P();T(0,.005,-.6);D(MS.cliffTop,mat([.78,.74,.82],{tex:TEX.stone,ta:1,s:.1}));Q();
 [[-6.2,-2.9,1.6],[-4.6,-2.9,.9],[-2.1,-3,1.3],[3.2,-2.95,.6],[5.4,-2.9,1.9],[6.6,-2.8,1.1]].forEach(([x,z,h],i)=>{P();T(x,0,z);S(.22,h,.22);D(MS.cylF,MAT.marble);Q();if(i%2){P();T(x,h,z);S(.32,.1,.32);D(MS.box,MAT.marble);Q()}});
 P();T(-3.6,.12,-2.2);RZ(1.57);RY(.3);S(.2,1.4,.2);D(MS.cylF,MAT.marble);Q();
 [[-7,0,1.6,.6],[6.9,0,1.8,.7],[-5,0,-3,.8],[4.4,0,-3.1,1],[0.5,-.2,-3.3,.7]].forEach(([x,y,z,s],i)=>{P();T(x,y,z);S(s,s*.7,s);D(MS.rocks[i%5],MAT.rock);Q()});
 stagePlats().forEach((p,i)=>{const cx=wx((p.x1+p.x2)/2),cy=wy(p.y),w=(p.x2-p.x1)/200;P();T(cx,cy+Math.sin(t*1.3+i)*.0,0);P();S(w,.75,w*.75);D(MS.island,MAT.rock);Q();P();T(0,-.06,0);S(w,.08,w*.75);D(MS.islandTop,MAT.grass);Q();Q()});
 CLOUDS.forEach(([x,y,z,s,a],i)=>{const xx=((x+t*.25*(1+i%3)+30)%60)-30;spr(xx,y,z,s,[1,.95,1,a],false,s*.55)});
}
const ARCHES=(()=>{const a=[];for(let k=0;k<15;k++){const an=Math.PI*1.08+k/14*Math.PI*.84;a.push(an)}return a})();
const SKYROCKS=(()=>{const r=rng(8),a=[];for(let i=0;i<7;i++)a.push([r()*30-15,5+r()*7,-12-r()*14,.5+r()*1.2,r()*6]);return a})();
function drawFire(){const t=TT;
 P();T(0,8,-46);S(132,66,1);D(MS.quad,mat([1,1,1],{tex:TEX.fire,ta:1,unlit:1,nofog:1}));Q();
 P();T(0,0,-1.5);D(MS.disc,mat([.7,.62,.6],{tex:TEX.arena,ta:1,te:.75,s:.15,h:10}));Q();
 P();T(0,0,-1.5);D(MS.rim,MAT.fstone);Q();
 const cx=0,cz=-1.5,Rr=12.5;ARCHES.forEach((an,k)=>{const x=cx+Math.cos(an)*Rr,z=cz+Math.sin(an)*Rr,b=Math.atan2(-Math.cos(an),-Math.sin(an));
  P();T(x,0,z);RY(b);D(MS.arch,MAT.fstone);P();T(0,3.6,0);S(.75);D(MS.arch,MAT.fstone);Q();P();T(0,6.45,0);S(2.5,.35,1.1);D(MS.box,MAT.fstone);Q();Q();
  for(let j=0;j<2;j++){const fx=x*1.12,fz=z*1.12+cz*.1,ph=TT*6+k*1.7+j*3;spr(fx+(j-.5)*1.2,2+j*2.6+Math.sin(ph)*.3,fz-1,2.2+Math.sin(ph*1.3)*.4,[1,.45,.12,.55],true,3.2)}});
 SKYROCKS.forEach(([x,y,z,s,ph],i)=>{P();T(x,y+Math.sin(t*.5+ph)*.4,z);RY(t*.2+ph);RX(ph);S(s);D(MS.rocks[i%5],MAT.lavaRock);P();S(1.02);D(MS.rocks[i%5],glowM([.5,.12,.02]),{a:.35});Q();Q()});
 light([0,3,-4],[1.4,.5,.15],10,.5);
}
