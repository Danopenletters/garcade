// ===== Six Elements: character drawing (posed each frame) =====
'use strict';
const capeDyn={},capeTat=(()=>{const r=rng(42);return Array.from({length:12},()=>.72+r()*.28)})();
function limb(m,len,r,mt,rz){P();S(r,-len,rz||r);D(m,mt);Q()}
function drawHero3(h){heroModel(h,wx(h.x),wy(h.y),0,h.face>0?-.55:Math.PI+.55,wy(groundY(h)))}
function heroModel(h,X,Y,Z,yaw,gy){
 decal(X,gy+.012,Z,.34-(Y-gy)*.05,.2,[0,0,0,.5]);
 if(h.inv>0&&!burst&&!h.dead&&(TT*16|0)%2)return;
 const run=h.ground&&Math.abs(h.vx)>1&&!burst,s=Math.sin(h.run),air=!h.ground;
 P();T(X,Y,Z);RY(yaw);
 if(h.dead){RZ(1.45);T(.1,0,0)}
 S(h.ms||.6);
 const bob=run?Math.abs(Math.cos(h.run))*.05:Math.sin(TT*3)*.008;T(0,bob,0);
 // legs
 const la=air?.75:run?s*.8:.06,lb=air?-.35:run?-s*.8:-.06,ka=air?1.1:run?Math.max(0,-Math.cos(h.run))*1.1+.1:.06,kb=air?.4:run?Math.max(0,Math.cos(h.run))*1.1+.1:.06;
 const leg=(z,a,k)=>{P();T(0,.93,z);RZ(a);limb(MS.cyl,.47,.085,MAT.steel);P();T(.02,-.15,0);S(.1,.17,.1);D(MS.sph,MAT.silver);Q();T(0,-.47,0);P();S(.095,.085,.095);D(MS.sph,MAT.silver);Q();RZ(-k);P();S(1,-1,1);D(MS.greave,MAT.silver);Q();T(0,-.44,0);P();T(.06,-.035,0);S(.25,.12,.13);D(MS.box,MAT.steel);Q();P();T(.12,-.01,0);S(.07,.06,.065);D(MS.sph,MAT.silver);Q();Q()};
 leg(-.11,lb,kb);leg(.11,la,ka);
 // torso
 const atk=h.atkT>0,cast=h.castT>0;const lean=air?-.05:run?.12:(atk?.1:0);
 P();T(0,.93,0);RZ(-lean);if(atk&&h.combo===2)RY(-.5*Math.sin((1-h.atkT/.34)*Math.PI));
 D(MS.breast,MAT.silver);
 P();T(0,.02,0);D(MS.belt,MAT.leather);Q();P();T(.215,.02,0);S(.04,.05,.05);D(MS.box,MAT.gold);Q();
 P();T(0,0,0);D(MS.faulds,MAT.silver);Q();
 P();T(.2,.02,0);RY(Math.PI/2);D(MS.tabard,MAT.navy);Q();P();T(.205,-.22,.105);S(.012,.46,.012);D(MS.box,MAT.gold);Q();P();T(.205,-.22,-.105);S(.012,.46,.012);D(MS.box,MAT.gold);Q();
 P();T(-.19,.02,0);RY(Math.PI/2);D(MS.tabard,MAT.navyD);Q();
 P();T(.24,.28,.0);RY(Math.PI/2);D(MS.star,MAT.gold);Q();
 P();T(.225,.26,0);RX(.75);S(.025,.6,.06);D(MS.box,MAT.leather);Q();
 // cape (cloth)
 const spd=Math.abs(h.vx)/310,flow=Math.min(1,spd*.7+(air?.4:0)+.06);
 build(clothG(8,6,(u,v,c)=>{const L=1.25*capeTat[Math.min(11,c)];const w=Math.sin(TT*6+v*5+u*3)*.035*v;return[-.15-v*L*(.16+flow*.62)-v*v*.06+w,.52-v*L*(1-flow*.45),(u-.5)*(.5+.24*v)]}),false,capeDyn);
 D(capeDyn,MAT.navy);
 // shoulders
 [1,-1].forEach(sd=>{P();T(0,.49,sd*.25);RX(sd*.45);D(MS.pauldron,MAT.silver);T(-.01,-.07,0);S(1.08,.85,1.08);D(MS.pauldron,MAT.silver);Q()});
 // head
 P();T(.01,.73,0);P();T(0,-.17,0);S(.06,.1,.06);D(MS.cyl,MAT.skin);Q();P();T(0,-.13,0);S(1,.85,1);D(MS.scarf,MAT.navy);Q();P();T(-.1,-.12,0);S(.1,.09,.17);D(MS.sph,MAT.navy);Q();
  P();S(.128,.145,.122);D(MS.sph,MAT.skin);Q();
  [1,-1].forEach(sd=>{P();T(.112,.012,sd*.047);S(.012,.017,.015);D(MS.sph,MAT.black);Q();P();T(.118,.048,sd*.05);RX(sd*.2);S(.01,.012,.048);D(MS.box,MAT.hair);Q();P();T(0,0,sd*.122);S(.025,.04,.02);D(MS.sph,MAT.skin);Q()});
  P();T(.128,-.025,0);S(.025,.03,.018);D(MS.sph,MAT.skin);Q();P();T(.118,-.075,0);S(.006,.006,.032);D(MS.box,MAT.mouth);Q();P();T(.1,-.02,.075);RX(.6);S(.005,.045,.006);D(MS.box,MAT.scar);Q();
  D(MS.hair,MAT.hair);
 Q();
 // sword on back when not swinging
 const sword=()=>{D(MS.blade,MAT.blade);P();T(-.02,0,0);S(.03,.12,.03);D(MS.box,MAT.gold);Q();P();T(-.02,0,0);RZ(Math.PI/2);limb(MS.cyl,.15,.022,MAT.leather);T(0,-.16,0);S(.03);D(MS.sph,MAT.gold);Q()};
 if(!atk){P();T(-.16,.62,-.08);RZ(-1.95);sword();Q()}
 // arms
 const arm=(z,sa,ea,sd,holdSword)=>{P();T(0,.48,z);RX(sd*.12);RZ(sa);limb(MS.cyl,.27,.058,MAT.steel);P();T(0,-.13,0);S(.072,.13,.072);D(MS.sph,MAT.silver);Q();T(0,-.27,0);P();S(.062);D(MS.sph,MAT.silver);Q();RZ(ea);
  P();S(.068,-.25,.068);D(MS.cyl,MAT.silver);Q();T(0,-.27,0);P();S(.07,.075,.062);D(MS.sph,MAT.steel);Q();
  if(holdSword){P();T(0,-.04,0);RZ(-Math.PI/2);sword();const tip=xf([.72,0,0]),base=xf([.1,0,0]);h.tr=h.tr||[];h.tr.push([base,tip]);if(h.tr.length>7)h.tr.shift();Q()}
  if(cast&&sd>0){const e=EL[h.el],c=hexRGB(e.col);const p=xf([0,-.1,0]);spr(p[0],p[1],p[2],.22,[c[0],c[1],c[2],.9]);spr(p[0],p[1],p[2],.1,[1,1,1,1]);light(p,[c[0]*1.5,c[1]*1.5,c[2]*1.5],2.5,3)}
  Q()};
 let rsa=run?-s*.6+.1:air?-.6:.12,rea=.35;
 if(atk){const dur=h.combo===2?.34:.25,u=Math.min(1,Math.max(0,1-h.atkT/dur));let a0=2.9,a1=.1;if(h.combo===1){a0=.2;a1=2.7}if(h.combo===2){a0=3.4;a1=-.4}rsa=a0+(a1-a0)*ez.out(u);rea=.05}
 else if(cast){rsa=1.55;rea=.05}
 if(!atk)h.tr=[];
 arm(-.27,run?s*.6+.1:air?.5:.05,.35,-1,false);
 arm(.27,rsa,rea,1,atk);
 Q();Q();
 if(atk&&h.tr&&h.tr.length>1){const L=R3.add;for(let i=0;i<h.tr.length-1;i++){const [a0,b0]=h.tr[i],[a1,b1]=h.tr[i+1];const al=(i+1)/h.tr.length*.7;const P_=(q,u,v)=>L.push(q[0],q[1],q[2],.5,v,.75,.9,1,al);P_(a0,0,0);P_(b0,0,1);P_(b1,0,1);P_(a0,0,0);P_(b1,0,1);P_(a1,0,0)}}
 if(h.sup>=100||burst){const p=[X,Y+.45,0];for(let i=0;i<6;i++){const c=hexRGB(EL[i].col),a=TT*4+i;spr(X+Math.cos(a)*.35,Y+.2+((TT*1.5+i/6)%1)*.9,Math.sin(a)*.35,.12,[c[0],c[1],c[2],.8])}spr(p[0],p[1],p[2],.7,[1,.85,.4,.25])}
}
function hexRGB(h){const n=parseInt(h.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}
// ---- candle sidekick ----
function drawCandle3(cd){candleModel(cd,wx(cd.x),wy(cd.y),.35)}
function candleModel(cd,X,Y,Z){const e=cd.expr;
 P();T(X,Y,Z);RY(Math.sin(TT*1.3)*.25);RZ(Math.sin(TT*2)*.06);S(cd.ms||.36);
 D(MS.cBody,MAT.navy);D(MS.cTrim,MAT.gold);D(MS.cTrimB,MAT.gold);
 P();T(0,.0,.13);S(.26,.18,.06);D(MS.sph,MAT.black);Q();
 const em=GLOW.candle;
 if(e==='alert'){[-.08,.08].forEach(x=>{P();T(x,.01,.19);RX(-Math.PI/2);S(.9);D(MS.ring,em);Q()})}
 else if(e==='worried'){[-1,1].forEach(sd=>{P();T(sd*.08,.01,.19);RZ(sd*.35);S(.1,.025,.02);D(MS.box,em);Q()})}
 else{[-.08,.08].forEach(x=>{P();T(x,-.02,.19);RX(-Math.PI/2);D(MS.arc,em);Q()})}
 P();T(0,-.28,.16);D(MS.shield,MAT.gold);Q();P();T(0,-.28,.172);S(.09,.02,.01);D(MS.box,em);Q();
 D(MS.wax,MAT.cream);P();T(0,.44,0);S(1,.24,1);D(MS.stick,MAT.cream);Q();
 P();T(-.42,0,0);for(let i=0;i<3;i++){T(-.01,-.06,0);P();S(.025);D(MS.sph,MAT.gold);Q()}T(0,-.12,0);P();S(.07,.11,.07);D(MS.box,MAT.gold);Q();P();S(.05,.08,.05);D(MS.sph,GLOW.candle);Q();const lp=xf([0,0,0]);Q();
 const fp=xf([0,.82,0]);Q();
 const fl=1+.15*Math.sin(TT*25);spr(fp[0],fp[1]+.02,fp[2],.16*fl,[1,.55,.15,.9],true,.24*fl);spr(fp[0],fp[1],fp[2],.07,[1,.95,.7,1],true,.12);spr(fp[0],fp[1],fp[2],.45,[1,.6,.2,.18]);spr(lp[0],lp[1],lp[2],.12,[1,.8,.3,.6]);
 light(fp,[1.3,.8,.35],2.2,4);
 if(e==='spark'||e==='alert'){for(let i=0;i<2;i++){const a=TT*9+i*3;ribbon(jagPts([X+Math.cos(a)*.25,Y-.25,Z+Math.sin(a)*.2],[X+Math.cos(a+1.5)*.3,Y+.1,Z],4,.08),.025,[1,.9,.4,.9])}}
 const sw=[];for(let i=0;i<14;i++){const a=TT*5+i*.5,r=.12+i*.012;sw.push([X+Math.cos(a)*r,Y-.27-i*.015,Z+Math.sin(a)*r])}ribbon(sw,.02,[1,.8,.3,.7]);
}
// ---- Cloudscratch ----
function drawCloud3(b){
 if(b.off)return;const ph=b.phase,X=wx(b.x),Y=wy(b.y),pose=b.pose,pt=b.poseT;
 decal(X,.012,-.6,1.4,.6,[0,0,0,.45]);
 R3.flash=b.flash>0?.55:0;
 P();const bob=(pose==='idle'||pose==='fly')?Math.sin(TT*2.2)*.07:0;T(X,Y+bob,-.6);RY(b.face<0?Math.PI+.5:-.5);
 if(pose==='charge'){RZ(-.55);T(.4,-.3,0)}if(pose==='crouch')T(0,-.15,0);if(pose==='roar')RZ(.12);
 S(.5);
 // feet
 [-1,1].forEach(sd=>{P();T(.15,.15,sd*.55);S(.38,.18,.28);D(MS.sph,MAT.csStone);Q();for(let i=0;i<3;i++){P();T(.45,.12,sd*.55+(i-1)*.14);S(.8);D(MS.claw,MAT.csClaw);Q()}});
 D(MS.csSkirtIn,MAT.cream);D(MS.csSkirtOut,MAT.csPurple);
 P();T(1.33,3.75,0);RY(Math.PI/2);RX(-.1);D(MS.csBanner,MAT.navyD);P();T(0,-1.3,.04);RX(Math.PI/2);S(.22);D(MS.medal,mat([.9,.62,.2]),{});Q();P();T(0,-1.3,.06);S(.06,.9,.03);D(MS.box,MAT.gold);Q();P();T(0,-1.15,.06);S(.6,.06,.03);D(MS.box,MAT.gold);Q();Q();
 D(MS.csTorso,MAT.csFeather);D(MS.csPlume,MAT.csWhite);D(MS.csNeck,MAT.csWhite);
 // wings
 const flap=(pose==='fly'||pose==='dive')?Math.sin(TT*12)*.45:Math.sin(TT*2.5)*.12;
 [-1,1].forEach(sd=>{P();T(-.55,4.45,sd*.5);RX(sd*(.55+flap));RZ(-.15);D(MS.wingBone,MAT.csWing);
  for(let i=0;i<11;i++){const t=i/10,p=[-2.5*t*t*.4-1.6*t*.6,2.1*Math.sqrt(t),0];P();T(p[0],p[1],0);RZ(-1.9-t*.7);S(1.1+t*1.5,1.1+t*.6,1);D(MS.feather,i%3?MAT.csWing:MAT.csDark);Q()}
  for(let i=0;i<8;i++){const t=i/7*.85,p=[-2.3*t*.7,2*Math.sqrt(t)*.95,sd*.05];P();T(p[0],p[1]+.05,p[2]);RZ(-1.6-t*.5);S(.6+t*.5,.9,1);D(MS.feather,MAT.csFeather);Q()}Q()});
 // back arm
 P();T(.1,4.1,-1.0);RX(.25);RZ(.4);limb(MS.cyl,1.3,.3,MAT.csStone);T(0,-1.3,0);RZ(.5);limb(MS.cyl,1.1,.25,MAT.csStone);Q();
 // collar
 if(b.armor){const dmg=1-b.collar/b.collarMax;P();T(0,4.62,0);RX(.08);D(MS.band,MAT.bone);for(let k=0;k<16;k++){const a=k/16*TAU;if(Math.cos(a)<-.6)continue;P();T(Math.cos(a)*.88,0,Math.sin(a)*.88);RY(-a);RZ(.35);S(.9+((k*7)%3)*.25);D(MS.fang,MAT.bone);Q()}
  [-1,1].forEach(sd=>{P();T(.82,-.08,sd*.34);RZ(Math.PI/2);S(.17,.05,.17);D(MS.medal,MAT.gold);Q()});
  const nc=Math.floor(dmg*8);for(let i=0;i<nc;i++){const a=(i/8-.5)*2.4;P();T(Math.cos(a)*.95,-.05,Math.sin(a)*.95);RY(-a);RZ(.3*(i%2?1:-1));S(.02,.25,.02);D(MS.box,GLOW.lava);Q()}Q()}
 else{P();T(0,4.62,0);for(let k=0;k<10;k++){const a=k/10*TAU;if(Math.cos(a)<-.5)continue;P();T(Math.cos(a)*.86,0,Math.sin(a)*.86);RY(-a);RZ(.4);S(.35);D(MS.fang,MAT.bone);Q()}D(MS.band,mat([.55,.5,.42]),{});Q();P();T(1.05,4.0,0);S(.03,.5,.6);D(MS.box,ph===3?GLOW.gold:GLOW.lava);Q()}
 // head
 P();T(.3,5.62,0);if(pose==='roar')RZ(.3);if(pose==='swipe'||pose==='charge')RZ(-.1);
 P();S(.62,.5,.48);D(MS.csHead,MAT.csWhite);Q();P();T(-.1,-.1,0);S(.5,.38,.5);D(MS.csHead,mat([.72,.7,.8]));Q();
 D(MS.csCrest,MAT.csDark);
 [-1,1].forEach(sd=>{P();T(.38,.08,sd*.3);S(.085);D(MS.sph,GLOW.eye);Q();P();T(.44,.08,sd*.33);S(.035);D(MS.sph,MAT.black);Q();P();T(.4,.2,sd*.3);RZ(-.35);S(.3,.07,.14);D(MS.box,MAT.csDark);Q();const ep=xf([.42,.08,sd*.33]);spr(ep[0],ep[1],ep[2],.12,[1,.75,.2,.6])});
 D(MS.csBeakU,MAT.csBeak);const open=(pose==='roar'||pose==='swipe'||pose==='charge'||pose==='raise')?.35:.05;P();T(.35,-.17,0);RZ(-open);T(-.35,.17,0);D(MS.csBeakL,MAT.csBeak);Q();
 Q();
 // giant arm (near side)
 let sa=.45,ea=.55;if(pose==='raise')sa=2.9,ea=.3;if(pose==='swipe'){const u=Math.min(1,pt*4.5);sa=2.7-2.5*ez.out(u);ea=.35}if(pose==='crouch'||pose==='charge')sa=1.45,ea=.15;if(pose==='fly'||pose==='dive')sa=.9,ea=1.1;if(pose==='roar')sa=2.3,ea=1.1;if(pose==='land')sa=.25,ea=.2;
 P();T(.35,4.25,.95);RX(-.3);RZ(sa);S(1.35);P();S(.62,.55,.6);D(MS.sph,MAT.csFeather);Q();D(MS.csArmU,MAT.csStone);D(MS.csCracks,ph===3?GLOW.gold:GLOW.lava);
 T(0,-1.42,0);RZ(ea);P();S(.46);D(MS.sph,MAT.csStone);Q();P();T(0,-.15,0);S(1.05,.6,1.05);D(MS.armBand,MAT.csPurple);Q();D(MS.csArmL,MAT.csStone);
 [.35,.6,.85,1.1].forEach((y,i)=>{P();T(0,-y,0);S(1-i*.05,1,1-i*.05);D(MS.armBand,MAT.gold);Q()});
 P();RY(.4);D(MS.csCracks,ph===3?GLOW.gold:GLOW.lava);Q();
 T(0,-1.4,0);RZ(.35);P();S(.45,.36,.42);D(MS.sph,MAT.csStone);Q();
 for(let i=0;i<4;i++){P();T(.2,-.1,(i-1.5)*.2);RY((i-1.5)*-.12);S(1,1,1);D(MS.finger,MAT.csStone);T(.42,-.2,0);RZ(-.2);S(1.3);D(MS.claw,MAT.csClaw);Q()}
 P();T(-.05,-.1,.32);RY(-1.2);D(MS.finger,MAT.csStone);T(.42,-.2,0);S(1.1);D(MS.claw,MAT.csClaw);Q();
 Q();
 Q();R3.flash=0;
 if(ph===3){for(let i=0;i<3;i++){const a=Math.random()*TAU,r=1+Math.random()*.8;ribbon(jagPts([X+Math.cos(a)*.4,Y+1.6+Math.sin(a)*.6,-.6],[X+Math.cos(a)*r,Y+1.6+Math.sin(a)*r,-.3],5,.25),.05,[1,.9,.35,.9])}spr(X,Y+1.6,0,2.2,[1,.85,.3,.18]);light([X,Y+2,1],[1.4,1.1,.4],5,2)}
}
// ---- Devil King ----
function drawCrown3(){D(MS.crown,MAT.gold);[[0,GLOW.gemR],[.5,GLOW.gemP],[-.5,GLOW.gemB]].forEach(([a,m])=>{P();T(Math.cos(a)*.57,.13,Math.sin(a)*.57);S(.07,.08,.07);D(MS.sph,m);Q()})}
function drawDevil3(b){
 if(b.under)return;const ph=b.phase,X=wx(b.x),Y=wy(b.y),pose=b.pose,pt=b.poseT;
 const invA=b.invis?(b.reveal>0?.45:.05):1;
 if(!b.invis)decal(X,.012,-.6,1.6,.7,[0,0,0,.5]);
 // halo
 if(!b.invis){P();T(X-.2,Y+2.25,-1.7);RX(Math.PI/2);const hs=1+.02*Math.sin(TT*6);S(.5*hs);D(MS.halo,glowM([2.2,.9,.2]));Q();for(let i=0;i<22;i++){const a=i/22*TAU+TT*.3;spr(X-.2+Math.cos(a)*1.35,Y+2.25+Math.sin(a)*1.35,-1.7,.32+.1*Math.sin(TT*8+i),[1,.5,.12,.5])}light([X,Y+2.3,-.6],[1.6,.6,.15],6,3)}
 R3.flash=b.flash>0?.55:0;R3.alpha=invA;
 P();T(X,Y,-.6);RY(b.face<0?Math.PI+.45:-.45);
 if(pose==='charge'){RZ(-.5);T(.5,-.4,0)}if(pose==='crouch')T(0,-.18,0);if(pose==='roar')RZ(.1);
 S(.5);
 [-1,1].forEach(sd=>{P();T(.4,.12,sd*.5);S(.4,.16,.3);D(MS.sph,MAT.dkChar);Q();for(let i=0;i<3;i++){P();T(.7,.1,sd*.5+(i-1)*.14);S(.5);D(MS.dkClaw,MAT.dkChar);Q()}});
 D(MS.dkInner,MAT.dkChar);D(MS.dkRobe,MAT.dkRed);
 D(MS.dkTrim,MAT.gold);
 D(MS.dkTorso,MAT.dkChar);D(MS.dkCracks,GLOW.lava);
 P();T(0,4.4,0);RY(Math.PI/2);RX(Math.PI/2);RZ(Math.PI*.05);D(MS.dkCollar,MAT.gold);Q();
 D(MS.dkChain,MAT.gold);D(MS.dkMantle,MAT.dkRed);P();T(0,3.66,0);RY(.75);D(MS.dkMantleTrim,MAT.gold);Q();
 // far arm
 P();T(-.1,4.2,-1.35);RX(.35);RZ(.5);D(MS.dkSleeve,MAT.dkRed);D(MS.dkArmU,MAT.dkChar);T(0,-1.3,0);RZ(.8);D(MS.dkArmL,MAT.dkChar);T(0,-1.2,0);for(let i=0;i<4;i++){P();T(.1,0,(i-1.5)*.13);RZ(-.3);D(MS.dkClaw,GLOW.lava);Q()}Q();
 // head
 P();T(.1,5.55,0);if(pose==='roar')RZ(.25);
 D(MS.dkHood,MAT.dkRed);P();T(.05,0,0);D(MS.dkFace,MAT.dkFace);Q();
 [-1,1].forEach(sd=>{P();T(.45,.18,sd*.2);RY(sd*.35);RX(sd*-.35);S(.06,.05,.15);D(MS.sph,GLOW.eye);Q();const ep=xf([.5,.18,sd*.2]);spr(ep[0],ep[1],ep[2],.14,[1,.55,.1,.7])});
 P();T(.5,.02,.0);RY(Math.PI/2);S(.95);D(MS.dkMouth,glowM([2.2,.95,.2]));Q();
 const hg=pose==='horn';D(MS.hornM,hg?glowM([1.8,.6,.1]):MAT.dkHorn);D(b.horns<2?MS.hornB:MS.horn,hg?glowM([1.8,.6,.1]):MAT.dkHorn);
 if(b.horns<2){const bp=xf([-.4,1.2,1.05]);spr(bp[0],bp[1],bp[2],.25,[1,.5,.1,.6])}
 if(b.crown){P();T(0,.74,0);RZ(-.12);drawCrown3();Q()}
 if(hg){const hp=xf([-.2,1.1,-.9]);spr(hp[0],hp[1],hp[2],.6,[1,.4,.05,.8])}
 Q();
 // near arm
 let sa=.75,ea=.9;if(pose==='swipe'){const u=Math.min(1,pt*4);sa=2.5-2*ez.out(u);ea=.4}if(pose==='horn')sa=2.6,ea=1.6;if(pose==='throw'){const u=Math.min(1,pt*3);sa=2.8-1.6*u;ea=.3}if(pose==='cast'||pose==='roar')sa=2.5,ea=.7;if(pose==='crouch'||pose==='charge'||pose==='lunge')sa=1.5,ea=.1;if(pose==='jump'||pose==='rise')sa=2.7,ea=.4;
 P();T(.1,4.25,1.1);RX(-.3);RZ(sa);S(1.3);D(MS.dkSleeve,MAT.dkRed);P();T(0,-1.1,0);D(MS.armBand,MAT.gold);Q();D(MS.dkArmU,MAT.dkChar);T(0,-1.3,0);RZ(ea);D(MS.dkArmL,MAT.dkChar);T(0,-1.2,0);P();S(.3,.25,.32);D(MS.sph,MAT.dkChar);Q();
 for(let i=0;i<4;i++){P();T(.12,-.05,(i-1.5)*.15);RY((i-1.5)*-.15);RZ(-.15);S(1.15);D(MS.dkClaw,GLOW.lava);const cp=xf([.78,-.52,0]);Q();spr(cp[0],cp[1],cp[2],.1,[1,.6,.2,.6])}
 P();T(0,-.05,.25);RY(-1.1);D(MS.dkClaw,GLOW.lava);Q();
 Q();
 Q();R3.flash=0;R3.alpha=1;
 if(ph>=2&&!b.invis){for(let i=0;i<6;i++){const sd=i%2?1:-1,ph2=TT*7+i;spr(X+(i%3-1)*.3,Y+2.35+((TT*1.4+i/6)%1)*.7,sd*.6-.6,.25+.08*Math.sin(ph2),[1,.45,.1,.55],true,.4)}}
}
