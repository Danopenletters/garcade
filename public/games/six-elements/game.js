// ===== Six Elements: game logic, effects, HUD, menus =====
'use strict';
const $=s=>document.querySelector(s);
const W=960,H=540,FLOOR=470;
const wx=x=>(x-480)/100,wy=y=>(FLOOR-y)/100;
const hud=$('#hud'),hc=hud.getContext('2d');
let K=1;
function fit(){const s=Math.min(innerWidth/W,innerHeight/H),cw=Math.floor(W*s),ch=Math.floor(H*s);[glc,hud].forEach(c=>{c.style.width=cw+'px';c.style.height=ch+'px'});
 const d=Math.min(devicePixelRatio||1,2);glc.width=Math.round(cw*Math.min(d,1.5));glc.height=Math.round(ch*Math.min(d,1.5));hud.width=Math.round(cw*d);hud.height=Math.round(ch*d);K=hud.width/W;checkRotate()}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,200));

const IMG={};['hero_face','candle','cs_face','dk_face'].forEach(n=>{const i=new Image();i.src=n+'.jpg';IMG[n]=i});
$('#titleArt').style.backgroundImage='url(hero_full.jpg)';$('#cCloud').style.backgroundImage='url(cs_full.jpg)';$('#cDevil').style.backgroundImage='url(dk_full.jpg)';$('#ciPic').src='hero_face.jpg';

const store={get(k,d){try{const v=localStorage.getItem('sixel_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('sixel_'+k,JSON.stringify(v))}catch(e){}}};
const opts={hero:store.get('hero','Greyson'),side:store.get('side','Candle'),easy:store.get('easy',false),music:store.get('music',true),skip:store.get('skip',false)};
let beaten=store.get('beaten',{});

// ---------- audio ----------
let AC=null,sfxG,musG,nbuf=null;
function audio(){if(AC)return AC;try{AC=new (window.AudioContext||window.webkitAudioContext)();const m=AC.createGain();m.gain.value=.8;m.connect(AC.destination);sfxG=AC.createGain();sfxG.gain.value=.45;sfxG.connect(m);musG=AC.createGain();musG.gain.value=opts.music?.16:0;musG.connect(m)}catch(e){AC=null}return AC}
function note(t,f0,f1,dur,type,vol,dest){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(dest||sfxG);o.start(t);o.stop(t+dur+.03)}
function tone(f0,f1,dur,type='square',vol=.25,delay=0){if(!audio())return;try{note(AC.currentTime+delay,f0,f1,dur,type,vol)}catch(e){}}
function noise(dur,f0,f1,vol=.4,type='bandpass',t0){if(!audio())return;try{if(!nbuf){nbuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const t=t0||AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nbuf;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(t0?musG:sfxG);s.start(t);s.stop(t+dur)}catch(e){}}
const SFX={slash:()=>noise(.14,4000,900,.35,'highpass'),hit:()=>{noise(.12,1800,300,.45);tone(220,90,.12,'square',.2)},hurt:()=>{tone(400,120,.3,'sawtooth',.25);noise(.2,900,200,.3)},jump:d=>tone(d?420:300,d?900:700,.14,'triangle',.25),dash:()=>noise(.2,600,3000,.3),
 cast:id=>({wind:()=>noise(.3,500,2500,.35),fire:()=>{noise(.35,400,120,.5,'lowpass');tone(160,60,.3,'sawtooth',.15)},ice:()=>{tone(1800,2600,.18,'sine',.2);tone(2400,1200,.25,'triangle',.12,.05)},water:()=>noise(.45,300,1400,.45,'lowpass'),earth:()=>{tone(90,40,.35,'square',.3);noise(.3,300,80,.4,'lowpass')},electric:()=>{noise(.18,5000,1500,.4,'highpass');tone(900,100,.2,'sawtooth',.15)}})[id](),
 boom:()=>{tone(120,30,.5,'sine',.6);noise(.5,800,60,.6,'lowpass')},warn:()=>{tone(880,880,.09,'square',.15);tone(880,880,.09,'square',.15,.14)},roar:()=>{tone(110,55,.8,'sawtooth',.3);noise(.8,400,100,.35,'lowpass')},claw:()=>noise(.12,5000,1500,.3,'highpass'),zap:()=>{noise(.15,6000,2000,.3,'highpass');tone(1200,300,.15,'square',.1)},
 heal:()=>[523,659,784,1046].forEach((f,i)=>tone(f,f,.18,'triangle',.18,i*.08)),fail:()=>tone(200,150,.15,'square',.15),win:()=>[523,659,784,1046,784,1046].forEach((f,i)=>tone(f,f,.22,'square',.15,i*.12)),ko:()=>[392,330,262,196].forEach((f,i)=>tone(f,f*.97,.3,'triangle',.2,i*.2))};
function speak(txt,pitch=1.2){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);const v=speechSynthesis.getVoices().find(v=>/^en/i.test(v.lang));if(v)u.voice=v;u.pitch=pitch;u.rate=1.1;speechSynthesis.speak(u)}catch(e){}}
const SONGS={sky:{bpm:138,root:57,prog:[0,5,3,4],scale:[0,2,3,5,7,8,10]},fire:{bpm:156,root:52,prog:[0,0,5,6],scale:[0,1,3,5,7,8,10]}};
let song=null,seqT=0,mstep=0;const mhz=m=>440*Math.pow(2,(m-69)/12);
function musicTick(){if(!AC||!song||!opts.music||mode!=='play')return;const sp=60/song.bpm/2;if(seqT<AC.currentTime)seqT=AC.currentTime+.05;
 while(seqT<AC.currentTime+.2){const bar=(mstep>>3)%4,deg=song.prog[bar],sc=song.scale,ch=[0,2,4].map(i=>sc[(deg+i)%7]+12*Math.floor((deg+i)/7));
  try{note(seqT,mhz(song.root-12+ch[0]),mhz(song.root-12+ch[0]),sp*.9,'triangle',.5,musG);const arp=[0,1,2,1,0,2,1,2][mstep%8];note(seqT,mhz(song.root+12+ch[arp]),mhz(song.root+12+ch[arp]),sp*.6,'square',.12,musG);
  if(mstep%4===0)note(seqT,140,40,.14,'sine',.8,musG);if(mstep%4===2)noise(.08,6000,3000,.25,'highpass',seqT)}catch(e){}seqT+=sp;mstep++}}

// ---------- input ----------
const inp={l:0,r:0,jump:0,atk:0,mag:0,dash:0,burst:0};const pressed=new Set();
const KEYMAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyJ:'atk',KeyZ:'atk',KeyK:'mag',KeyX:'mag',KeyL:'dash',ShiftLeft:'dash',KeyC:'dash',KeyU:'burst',KeyV:'burst'};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;audio();const k=KEYMAP[e.code];if(k){e.preventDefault();if(!e.repeat){inp[k]=1;pressed.add(k)}}
 if(/^Digit[1-6]$/.test(e.code))setEl(+e.code.slice(5)-1);if(e.code==='KeyQ')setEl((hero.el+5)%6);if(e.code==='KeyE')setEl((hero.el+1)%6);
 if(e.code==='KeyP'||e.code==='Escape'){if(mode==='play')pauseGame();else if(mode==='paused')resume()}});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)inp[k]=0});
document.querySelectorAll('#pad [data-k]').forEach(b=>{const k=b.dataset.k;const dn=e=>{e.preventDefault();audio();inp[k]=1;pressed.add(k);b.classList.add('down');try{b.setPointerCapture(e.pointerId)}catch(_){}};const up=()=>{inp[k]=0;b.classList.remove('down')};
 b.addEventListener('pointerdown',dn);['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,up))});
addEventListener('contextmenu',e=>e.preventDefault());$('#kP').addEventListener('pointerdown',e=>{e.preventDefault();pauseGame()});

const EL=[{id:'wind',name:'Wind',col:'#7cf0a0',cost:12,icon:'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7'},{id:'fire',name:'Fire',col:'#ffa53a',cost:15,icon:'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 3 3 3 0-3-1-5 0-8z'},{id:'ice',name:'Ice',col:'#bfeaff',cost:18,icon:'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3'},{id:'water',name:'Water',col:'#5aa8ff',cost:20,icon:'M2 15c3 0 3-3 6-3s3 3 6 3 3-3 6-3M2 20c3 0 3-3 6-3s3 3 6 3 3-3 6-3M12 3c2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z'},{id:'earth',name:'Earth',col:'#d6a66b',cost:22,icon:'M4 18l3-8 5-4 6 3 2 9zM7 10l5 3 6-4M12 13v5'},{id:'electric',name:'Electric',col:'#c9a2ff',cost:28,icon:'M13 2L4 14h7l-1 8 9-12h-7z'}];
EL.forEach(e=>e.rgb=hexRGB(e.col));
$('#els').innerHTML=EL.map((e,i)=>`<button class="e" data-el="${i}" style="--c:${e.col}" aria-label="${e.name}" aria-pressed="${i===0}"><svg viewBox="0 0 24 24"><path d="${e.icon}"/></svg></button>`).join('');
document.querySelectorAll('#els .e').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();audio();setEl(+b.dataset.el)}));
function setEl(i){hero.el=i;document.querySelectorAll('#els .e').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));const e=EL[i];$('#kM').style.borderColor=e.col;$('#kM').style.background=e.col+'55';$('#magLab').textContent=e.name;$('#magIcon').innerHTML=`<path d="${e.icon}"/>`}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const ez={lin:t=>t,io:t=>t<.5?2*t*t:1-(-2*t+2)**2/2,in:t=>t*t,out:t=>1-(1-t)**2};
function over(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
const nm_=s=>s.replace(/\{H\}/g,opts.hero).replace(/\{C\}/g,opts.side);

// ---------- state ----------
let mode='menu',stageId='sky',boss=null,hero=null,hz=[],pj=[],fx=[],TT=0,DT=1/60,shakeT=0,shakeM=0,hs=0,freeze=0,banner=null,burst=null,downT=0,fightT=0,startPhase=1,flashT=0,flashCol='rgba(255,255,255,.3)',embers=[],hudTxt=[];
function shake(m,t){shakeM=Math.max(shakeM,m);shakeT=Math.max(shakeT,t)}
function pop(text,x,y,col='#fff',size=22){fx.push({k:'text',text,x,y,vy:-70,life:.9,max:.9,col,size})}
function sparks(x,y,col,n=10,sp=260){const c=typeof col==='string'?hexRGB(col):col;for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(.3,1)*sp;fx.push({k:'dot',x,y,z:rnd(-.3,.3),vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.25,.5),max:.5,r:rnd(2,4),col:c,g:300})}}
function boltFx(x1,y1,x2,y2,col){fx.push({k:'bolt',x1,y1,x2,y2,col:typeof col==='string'?hexRGB(col):col,life:.22,max:.22})}
function ringFx(x,y,col,r=60){fx.push({k:'ring',x,y,col:typeof col==='string'?hexRGB(col):col,r,life:.35,max:.35})}
function stagePlats(){return stageId==='sky'?[{x1:150,x2:300,y:350},{x1:660,x2:810,y:350}]:[]}
function groundY(h){let g=FLOOR;for(const p of stagePlats())if(h.x>p.x1&&h.x<p.x2&&h.y<=p.y+1)g=Math.min(g,p.y);return g}

// ---------- hero ----------
function newHero(){return{x:200,y:FLOOR,vx:0,vy:0,face:1,ground:true,jumps:0,max:opts.easy?16:10,hp:opts.easy?16:10,ki:100,sup:0,inv:0,dashT:0,dashCD:0,atkT:0,combo:0,comboT:0,hitDone:true,castT:0,drained:0,el:hero?hero.el:0,run:0,dead:false,kbT:0,kbV:0,prevY:FLOOR,tr:[]}}
hero=newHero();
const heroBox=()=>({x:hero.x-15,y:hero.y-84,w:30,h:82});
function hurt(n,o={}){const h=hero;if(h.dead||h.inv>0||h.dashT>0||burst||downT>0)return false;
 if(o.kill){n=opts.easy?6:h.hp;pop(opts.easy?'OUCH!!':'ONE-HIT KO!',h.x,h.y-110,'#ff5050',30)}
 h.hp-=n;h.inv=1.1;h.vy=-360;h.ground=false;h.kbT=.22;h.kbV=(h.x<(o.from??h.x-h.face)?-1:1)*320;
 if(o.drain){h.ki=0;h.drained=2.6;pop('STAMINA DRAINED!',h.x,h.y-120,'#ffd84a',24)}
 SFX.hurt();shake(9,.25);flashT=.12;flashCol='rgba(255,40,40,.35)';h.sup=Math.min(100,h.sup+6);sparks(h.x,h.y-40,'#ff6b6b',12);candle.react('!');if(h.hp<=0){h.hp=0;heroDown()}return true}
function updateHero(dt){const h=hero;h.prevY=h.y;h.inv-=dt;h.dashCD-=dt;h.comboT-=dt;h.drained-=dt;h.castT-=dt;h.kbT-=dt;h.ki=Math.min(100,h.ki+(h.drained>0?0:19)*dt);
 if(h.dead){h.vy+=2200*dt;h.y=Math.min(FLOOR,h.y+h.vy*dt);return}
 const mv=(inp.r?1:0)-(inp.l?1:0);
 if(burst)h.vx=0;else if(h.kbT>0)h.vx=h.kbV;else if(h.dashT>0){h.dashT-=dt;h.vx=h.face*780;if(Math.random()<.7)fx.push({k:'ghost',x:h.x,y:h.y,life:.22,max:.22})}else{h.vx=mv*(h.drained>0?190:310);if(mv&&h.atkT<=0)h.face=mv}
 if(!burst){if(pressed.has('dash')&&h.dashCD<=0){h.dashT=.18;h.inv=Math.max(h.inv,.27);h.dashCD=.55;if(mv)h.face=mv;SFX.dash();if(!h.ground)h.vy=Math.min(h.vy,0)}
  if(pressed.has('jump')){if(h.ground){h.vy=-800;h.ground=false;h.jumps=1;SFX.jump()}else if(h.jumps<2){h.vy=-720;h.jumps=2;SFX.jump(1);ringFx(h.x,h.y,'#ffffff',30)}}
  if(pressed.has('atk')&&h.atkT<=0&&h.castT<=0){h.combo=h.comboT>0?(h.combo+1)%3:0;h.atkT=h.combo===2?.34:.25;h.comboT=.6;h.hitDone=false;SFX.slash();h.x+=h.face*10}
  if(pressed.has('mag')&&h.castT<=0&&h.atkT<=0)castMagic();if(pressed.has('burst')&&h.sup>=100)startBurst()}
 if(h.atkT>0){h.atkT-=dt;const at=h.combo===2?.22:.16;if(!h.hitDone&&h.atkT<at){h.hitDone=true;const hb={x:h.x+(h.face>0?-4:-84),y:h.y-90,w:88,h:88};if(boss&&boss.hp>0&&boss.boxes().some(b=>over(b,hb))){hitBoss([4,4,8][h.combo],'sword',h.x+h.face*50,h.y-46);hs=h.combo===2?.07:.04;shake(h.combo===2?6:3,.1)}}}
 if(h.dashT>0&&!h.ground)h.vy=0;else h.vy+=2200*dt;h.x=clamp(h.x+h.vx*dt,22,W-22);h.y+=h.vy*dt;const was=h.ground;h.ground=false;
 for(const p of stagePlats()){if(h.vy>=0&&h.prevY<=p.y+1&&h.y>=p.y&&h.x>p.x1&&h.x<p.x2){h.y=p.y;land(was)}}if(h.y>=FLOOR){h.y=FLOOR;land(was)}if(mv&&h.ground&&!burst)h.run+=dt*12}
function land(was){const h=hero;h.vy=0;h.ground=true;h.jumps=0;if(!was)for(let i=0;i<6;i++)fx.push({k:'dot',x:h.x+rnd(-12,12),y:h.y,z:rnd(-.2,.2),vx:rnd(-90,90),vy:rnd(-80,-20),life:.35,max:.35,r:4,col:[.85,.82,.9],g:200,alpha:1})}
function castMagic(){const h=hero,e=EL[h.el],f=h.face;
 if(h.drained>0){pop('Drained!',h.x,h.y-100,'#ffd84a');SFX.fail();return}
 if(h.ki<e.cost){pop('Need stamina!',h.x,h.y-100,'#ffd84a');SFX.fail();candle.say('Out of stamina! Use your sword while it fills up.',1.6);return}
 h.ki-=e.cost;h.castT=.3;SFX.cast(e.id);const hx=h.x+f*28,hy=h.y-48;
 switch(e.id){case'wind':pj.push({el:0,x:hx,y:hy,vx:960*f,vy:0,r:18,dmg:4,life:.8,pierce:1});break;case'fire':pj.push({el:1,x:hx,y:hy,vx:640*f,vy:0,r:16,dmg:6,life:1.4});break;case'ice':pj.push({el:2,x:hx,y:hy,vx:700*f,vy:0,r:14,dmg:5,life:1.3});break;
  case'water':pj.push({el:3,x:h.x+f*34,y:FLOOR,vx:520*f,vy:0,wave:1,w:46,hh:100,dmg:8,life:1.7,pierce:1});break;case'earth':for(let i=0;i<3;i++)pj.push({el:4,x:hx,y:hy,vx:(380+i*130)*f,vy:-430+i*80,g:1500,r:13,dmg:6,life:2,rot:0});break;
  case'electric':{let tx=h.x+f*760,ty=hy,hit=false;if(boss&&boss.hp>0){const bb=boss.boxes()[0];if(bb){const cx=bb.x+bb.w/2;if((cx-h.x)*f>0&&Math.abs(cx-h.x)<800){tx=cx;ty=bb.y+bb.h*.45;hit=true}}}boltFx(hx,hy,tx,ty,'#d9c2ff');if(hit){hitBoss(12,'electric',tx,ty);if(boss)boss.reveal=1.5}flashT=.06;flashCol='rgba(200,170,255,.25)';break}}}
function startBurst(){hero.sup=0;mode='cutin';$('#cutin').classList.add('on');SFX.roar();speak('Six Element Burst!',1.3);setTimeout(()=>{$('#cutin').classList.remove('on');if(mode==='cutin'){mode='play';burst={t:0,dur:1.7,tick:0};hero.inv=2.2;shake(10,1.6)}},1250)}
function updateBurst(dt){if(!burst)return;burst.t+=dt;burst.tick-=dt;const h=hero;if(burst.tick<=0){burst.tick=.1;const band=h.face>0?{x:h.x,y:h.y-110,w:W,h:110}:{x:0,y:h.y-110,w:h.x,h:110};if(boss&&boss.boxes().some(b=>over(b,band)))hitBoss(4.4,'burst',boss.x+rnd(-30,30),h.y-50-rnd(0,40));hz.forEach(z=>{if(z.box&&z.kind!=='eruption'){const b=z.box();if(b&&over(b,band))z.dead=true}})}if(burst.t>burst.dur)burst=null}

// ---------- candle ----------
const candle={x:150,y:360,expr:'happy',exprT:0,msg:'',msgT:0,sparkT:4,heal:{},revT:1,
 reset(){this.x=hero.x-40;this.y=hero.y-100;this.msg='';this.msgT=0;this.sparkT=4;this.heal={};this.revT=1},say(m,d=2.4){this.msg=nm_(m);this.msgT=d},warn(m,d=2.2){this.say(m,d);this.expr='alert';this.exprT=1.2},react(e){this.expr=e==='!'?'alert':e;this.exprT=1},
 update(dt){const tx=hero.x-hero.face*42,ty=hero.y-108+Math.sin(TT*3)*6;this.x+=(tx-this.x)*Math.min(1,dt*5);this.y+=(ty-this.y)*Math.min(1,dt*5);this.msgT-=dt;this.exprT-=dt;if(this.exprT<=0)this.expr=hero.hp<=hero.max*.3?'worried':'happy';
  if(!boss||boss.hp<=0)return;this.sparkT-=dt;const bb=boss.boxes()[0];
  if(this.sparkT<=0&&bb&&!boss.invis){this.sparkT=4.5;const tx2=bb.x+bb.w/2,ty2=bb.y+bb.h*.4;boltFx(this.x,this.y-10,tx2,ty2,'#ffd36b');SFX.zap();hitBoss(2,'spark',tx2,ty2);this.expr='spark';this.exprT=.6}
  if(boss.invis){this.revT-=dt;if(this.revT<=0){this.revT=2;boss.reveal=.8;ringFx(this.x,this.y,'#ffd36b',90);this.expr='spark';this.exprT=.6}}
  const key=boss.phase;if(hero.hp>0&&hero.hp<=Math.ceil(hero.max*.3)&&!this.heal[key]){this.heal[key]=1;hero.hp=Math.min(hero.max,hero.hp+4);this.say('Candlelight! Hang in there, {H}!');SFX.heal();for(let i=0;i<16;i++)fx.push({k:'dot',x:hero.x+rnd(-20,20),y:hero.y-rnd(0,70),z:rnd(-.2,.2),vx:0,vy:rnd(-120,-40),life:.8,max:.8,r:4,col:[1,.83,.42],g:0})}}};

// ---------- hazards (logic + 3D look) ----------
const X3=wx,Y3=wy;
function arcPts(cx,cy,r,a0,a1,n=12,z=0){const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,z])}return o}
function clawArc(x,y,dir,sp){return{x,y,dmg:1,update(dt){this.x+=dir*sp*dt;if(this.x<-90||this.x>W+90)this.dead=1},box(){return{x:this.x-22,y:this.y-22,w:44,h:44}},
 draw(){const cx=X3(this.x)-dir*.26,cy=Y3(this.y),a=dir>0?0:Math.PI,p=arcPts(cx,cy,.36,a-1.1,a+1.1,12);ribbon(p,.12,[1,.8,.35,.5]);ribbon(p,.04,[1,1,.85,1]);spr(cx+dir*.36,cy,0,.22,[1,.85,.4,.6])}}}
function shockwave(x,dir,sp,col='#ffd36b',dmg=1){const c=hexRGB(col);return{x,dmg,update(dt){this.x+=dir*sp*dt;if(this.x<-60||this.x>W+60)this.dead=1},box(){return{x:this.x-16,y:FLOOR-40,w:32,h:40}},
 draw(){const X=X3(this.x),a=dir>0?0:Math.PI;const p=arcPts(X-dir*.1,0,.32,a-1.5,a+.2,10);ribbon(p,.12,[c[0],c[1],c[2],.7]);ribbon(p,.04,[1,1,1,1]);spr(X,.15,0,.3,[c[0],c[1],c[2],.5]);if(Math.random()<.5)fx.push({k:'dot',x:this.x,y:FLOOR-5,z:rnd(-.3,.3),vx:-dir*rnd(20,80),vy:rnd(-120,-40),life:.4,max:.4,r:5,col:[.8,.75,.7],g:200})}}}
function warnLine(y,dur){return{t:0,update(dt){this.t+=dt;if(this.t>dur)this.dead=1},draw(){if((TT*12|0)%2)return;ribbon([[-6,Y3(y),0],[6,Y3(y),0]],.05,[1,.2,.15,.9])}}}
function shadowMark(x){return{x,locked:0,update(){},draw(){const X=X3(this.x);decal(X,.015,0,1.15,.5,[0,0,0,.55]);ringFloor(X,.02,0,1.15,.05,this.locked&&(TT*14|0)%2?[1,.15,.1,1]:[1,1,1,.5])}}}
function zone(x,y,w,h,life,dmg,o={}){return Object.assign({t:0,dmg,update(dt){this.t+=dt;if(this.t>life)this.dead=1},box(){return{x,y,w,h}},draw(){}},o)}
function strike(x,warn){return{x,t:0,dmg:1,fired:0,update(dt){this.t+=dt;if(this.t>warn&&!this.fired){this.fired=1;SFX.zap();shake(5,.15);flashT=.05;flashCol='rgba(255,240,180,.3)'}if(this.t>warn+.25)this.dead=1},box(){return this.t>warn?{x:this.x-26,y:0,w:52,h:FLOOR}:null},
 draw(){const X=X3(this.x);if(this.t<warn){const a=.12+.12*Math.sin(TT*30);ribbon([[X,0,0],[X,7,0]],.5,[1,.9,.4,a]);ringFloor(X,.02,0,.4,.05,[1,.9,.3,.9])}else{bolt3([X+rnd(-.2,.2),8,0],[X,0,0],[1,.85,.35],.08);spr(X,.1,0,.8,[1,.9,.5,.8]);light([X,1,0],[2,1.8,1],6,5)}}}}
function flames3(X,Y,w,h,n=6){for(let i=0;i<n;i++){const u=i/(n-1),ph=TT*14+i*1.7;spr(X+Math.sin(ph)*w*.15,Y+u*h,0,(1-u*.6)*w*.6+.05*Math.sin(ph),[1,.35+u*.4,.08,.75],true,(1-u*.5)*w*.9)}spr(X,Y+h*.3,0,w*.35,[1,.95,.7,.7])}
function firewall(x,target){const dur=1.5;return{x,x0:x,t:0,dmg:2,kind:'firewall',update(dt){this.t+=dt;if(this.t>.6){const u=clamp((this.t-.6)/dur,0,1);this.x=lerp(this.x0,target,ez.in(u));if(u>=1){this.dead=1;hz.push(zone(target-60,FLOOR-170,120,170,.3,2,{draw(){pillar3(target,1.2,1.7,this.t/.3)}}));SFX.boom();shake(8,.2)}}},
 box(){return this.t>.6?{x:this.x-17,y:FLOOR-118,w:34,h:118}:null},draw(){const k=clamp(this.t/.6,0,1);flames3(X3(this.x),0,.45,1.25*k,7);light([X3(this.x),.6,.3],[1.6,.6,.15],3,2)}}}
function pillar3(x,w,h,u){const X=X3(x);for(let i=0;i<8;i++){const t=i/7;spr(X+rnd(-.1,.1),t*h*(1-u*.3),0,w*.55*(1-u*.5),[1,.45+t*.3,.1,.8*(1-u)],true,w*.7)}spr(X,h*.4,0,w*.3,[1,1,.8,.9*(1-u)]);light([X,1,0],[2,.8,.2],5,4)}
function beam(owner,y,bh,warn,dur){return{t:0,dmg:3,update(dt){this.t+=dt;if(this.t>warn+dur)this.dead=1},ox(){return owner.x+owner.face*70},box(){if(this.t<warn)return null;const o=this.ox();return owner.face>0?{x:o,y:y-bh/2,w:W-o,h:bh}:{x:0,y:y-bh/2,w:o,h:bh}},
 draw(){const o=X3(this.ox()),x2=owner.face>0?7:-7,Y=Y3(y);if(this.t<warn){ribbon([[o,Y,0],[x2,Y,0]],.04,[1,.2,.1,.5+.5*Math.sin(TT*40)]);ribbon([[o,Y,0],[x2,Y,0]],bh/100,[1,.2,.1,.08])}
  else{const th=bh/100*(1+.1*Math.sin(TT*50));ribbon([[o,Y,0],[x2,Y,0]],th*1.4,[1,.35,.05,.6]);ribbon([[o,Y,0],[x2,Y,0]],th*.7,[1,.7,.3,.9]);ribbon([[o,Y,0],[x2,Y,0]],th*.25,[1,1,.9,1]);spr(o,Y,0,th*1.2,[1,.8,.4,.9]);light([o+(x2-o)*.3,Y,.5],[2.4,1,.3],7,6)}}}}
function cracks(x){const r=Math.random;const arms=Array.from({length:7},(_,i)=>{const a=i/7*TAU+r()*.4;return[Math.cos(a),Math.sin(a)*.5,.6+r()*.5]});return{x,locked:0,update(){},draw(){const X=X3(this.x),red=this.locked&&(TT*14|0)%2;const col=red?[1,.1,.05,1]:[1,.5,.1,.9];
 arms.forEach(([dx,dz,l])=>ribbon(jagPts([X,.02,0],[X+dx*l,.02,dz*l],4,.12),.06,col,true,true));ringFloor(X,.025,0,.75,.06,this.locked?[1,.15,.1,1]:[1,.5,.15,.6]);if(this.locked)hudTxt.push([this.x,FLOOR-40,'MOVE!','#ff4040'])}}}
function eruption(x){return{x,t:0,dmg:0,kill:1,kind:'eruption',update(dt){this.t+=dt;if(this.t>.8)this.dead=1},box(){if(this.t>.4)return null;const p=clamp(this.t/.18,0,1);return{x:x-70,y:FLOOR-260*p,w:140,h:260*p}},
 draw(){const p=this.t<.4?clamp(this.t/.18,0,1):1-(this.t-.4)/.4,X=X3(x);for(let i=0;i<4;i++){P();T(X-.5+i*.33,-1.6+1.9*p+(i%2)*.2,0);RZ(Math.PI/2+(i<2?.25:-.25));RX(i<2?Math.PI:0);S(2.6);D(MS.dkClaw,GLOW.lava);Q()}spr(X,.3,0,1.2*p,[1,.5,.1,.6]);light([X,1,0],[2.5,.9,.2],6,6)}}}
function quake(){return{t:0,dmg:1,update(dt){this.t+=dt;if(this.t<.3)shake(3,.05);else shake(10,.05);if(this.t>.62)this.dead=1},box(){return this.t>.3?{x:0,y:FLOOR-6,w:W,h:8}:null},
 draw(){const a=this.t>.3?1:.5;for(let i=0;i<10;i++){const x0=-5+i;ribbon(jagPts([x0,.02,rnd(-.5,.5)],[x0+.9,.02,rnd(-.5,.5)],3,.15),.05,[1,.5,.1,a],true,true)}if(this.t<.3)hudTxt.push([480,FLOOR-150,'JUMP!','#ffd36b'])}}}
function crownHz(owner,x0,y0,tx){return{t:0,st:0,x:x0,y:y0,dmg:2,update(dt){this.t+=dt;if(this.st===0){const u=clamp(this.t/.9,0,1);this.x=lerp(x0,tx,u);this.y=lerp(y0,FLOOR-14,u)-Math.sin(u*Math.PI)*120;if(u>=1){this.st=1;this.t=0;SFX.boom();shake(10,.3);ringFx(this.x,FLOOR,'#ffd36b',100);hz.push(shockwave(this.x,1,430),shockwave(this.x,-1,430))}}
  else if(this.st===1){if(this.t>.35){this.st=2;this.t=0;this.sx=this.x}}else{const u=clamp(this.t/.5,0,1);this.x=lerp(this.sx,owner.x,u);this.y=lerp(FLOOR-14,owner.y-300,u);if(u>=1){this.dead=1;owner.crown=1}}},
 box(){return this.st===0?{x:this.x-26,y:this.y-18,w:52,h:36}:null},draw(){P();T(X3(this.x),Y3(this.y)-.1,0);RY(this.st===1?0:TT*14);RX(.3);S(.38);drawCrown3();Q();spr(X3(this.x),Y3(this.y),0,.4,[1,.8,.3,.4])}}}
function circleHz(x,delay){const rmax=115;return{t:-delay,x,dmg:3,update(dt){this.t+=dt;if(this.t>1.1&&!this.b){this.b=1;SFX.boom();shake(12,.3)}if(this.t>1.5)this.dead=1},r(){return rmax*clamp(this.t/1.1,0,1)},box(){return this.t>1.1&&this.t<1.45?{x:x-rmax,y:FLOOR-230,w:rmax*2,h:230}:null},
 draw(){if(this.t<0)return;const X=X3(x),r=this.r()/100;if(this.t<=1.1){ringFloor(X,.03,0,rmax/100,.03,[1,.3,.1,.5]);ringFloor(X,.03,0,r,.09,[1,.55,.15,1]);ringFloor(X,.03,0,r*.6,.05,[1,.8,.3,.8]);decal(X,.02,0,r,r*.55,[1,.35,.05,.25],true)}else pillar3(x,2.3,2.4,(this.t-1.1)/.4)}}}
function debris(x){const m=MS.rocks[Math.random()*5|0];return{x,t:0,dmg:1,update(dt){this.t+=dt;if(this.t>1.25){this.dead=1;sparks(x,FLOOR-10,'#ff9a3a',10);SFX.hit()}},y(){return lerp(-60,FLOOR-18,ez.in(clamp((this.t-.9)/.35,0,1)))},box(){return this.t>.9?{x:x-18,y:this.y()-18,w:36,h:36}:null},
 draw(){const X=X3(x);decal(X,.015,0,.3*clamp(this.t,0,1),.15,[0,0,0,.6]);if(this.t>.6){P();T(X,Y3(this.y()),0);RX(TT*6);S(.2);D(m,MAT.lavaRock);P();S(1.03);D(m,GLOW.lava,{a:.4});Q();Q();spr(X,Y3(this.y())+.2,0,.25,[1,.5,.1,.5])}}}}

// ---------- bosses (logic) ----------
class Boss{constructor(o){Object.assign(this,o);this.x=760;this.y=FLOOR;this.face=-1;this.phase=1;this.co=null;this.cool=2;this.flash=0;this.burn=0;this.burnA=0;this.slow=0;this.pose='idle';this.poseT=0;this.reveal=0;this.last='';this.invis=0;this.off=0}
 get spd(){return[1,1,1.2,1.42][this.phase]*(this.slow>0?.65:1)*(opts.easy?.82:1)}
 *wait(s){let t=0;while(t<s){t+=DT*this.spd;yield}}
 *move(tx,ty,dur,e=ez.io){const sx=this.x,sy=this.y;let t=0;while(t<dur){t+=DT*this.spd;const u=e(Math.min(1,t/dur));this.x=lerp(sx,tx,u);this.y=lerp(sy,ty,u);yield}}
 setPose(p){this.pose=p;this.poseT=0}faceHero(){this.face=hero.x<this.x?-1:1}
 update(dt){this.flash-=dt;this.slow-=dt;this.reveal-=dt;this.poseT+=dt;
  if(this.burn>0){this.burn-=dt;this.burnA+=dt;if(this.burnA>.5){this.burnA=0;const b=this.boxes()[0];if(b)hitBoss(1,'burn',b.x+b.w/2+rnd(-20,20),b.y+b.h*.5)}}
  if(this.co){if(this.co.next().done){this.co=null;this.cool=this.coolTime()}}else{this.cool-=dt*this.spd;this.faceHero();this.idle(dt);if(this.cool<=0){const l=this.moves();let m;do{m=l[Math.random()*l.length|0]}while(m===this.last&&l.length>1);this.last=m;this.co=this[m]()}}
  this.extra&&this.extra(dt)}}
class Cloud extends Boss{
 constructor(){super({name:'Cloudscratch',max:opts.easy?140:200,collarMax:opts.easy?60:90,weak:{ice:1.5,earth:1.5,wind:.5,electric:.6},phases:['','Break the bone mask!','A faster, more aggressive divine form','His true godly form is unleashed']});this.hp=this.max;this.collar=this.collarMax;this.armor=1;this.ltT=4}
 moves(){return this.phase<3?['scratch','charge','fall','scratch','hop']:['scratch','charge','fall','storm','scratch']}coolTime(){return[0,1.4,1,.65][this.phase]}
 boxes(){if(this.off)return[];if(this.pose==='charge')return[{x:this.x-80,y:this.y-100,w:160,h:100}];return[{x:this.x-72,y:this.y-290,w:144,h:290}]}
 idle(dt){const tx=clamp(hero.x+(hero.x<480?300:-300),110,850);this.x+=clamp(tx-this.x,-80*dt,80*dt)}
 extra(dt){if(this.phase===3&&!this.off){this.ltT-=dt;if(this.ltT<=0){this.ltT=4.5;hz.push(strike(hero.x,.9))}}}
 *hop(){this.setPose('fly');const tx=clamp(hero.x+(hero.x<480?rnd(250,380):-rnd(250,380)),110,850);yield*this.move(tx,FLOOR,.8);this.setPose('idle')}
 *scratch(){this.faceHero();this.setPose('raise');candle.warn(this.phase>1?'Sky Scratch! Jump the LOW claws!':'Claws coming! Jump the LOW ones, stay down for the HIGH ones!');yield*this.wait(.75);
  for(let i=0;i<5;i++){this.faceHero();this.setPose('swipe');const hi=Math.random()<.45;hz.push(clawArc(this.x+this.face*90,hi?FLOOR-114:FLOOR-26,this.face,500+this.phase*70));SFX.claw();yield*this.wait(.27)}this.setPose('idle');yield*this.wait(.3)}
 *charge(){const fromX=hero.x<480?W-110:110;this.setPose('fly');yield*this.move(fromX,FLOOR,.6);this.face=fromX>480?-1:1;this.setPose('crouch');candle.warn('Beak Charge! JUMP over him!');hz.push(warnLine(FLOOR-50,.8));SFX.warn();yield*this.wait(.85);
  this.setPose('charge');const z=zone(0,0,0,0,9,2);z.box=()=>({x:this.x-75,y:this.y-100,w:150,h:100});hz.push(z);SFX.dash();yield*this.move(fromX>480?110:W-110,FLOOR,.75,ez.lin);z.dead=1;shake(6,.2);this.setPose('idle');yield*this.wait(.4)}
 *fall(){this.setPose('fly');candle.warn("He's flying up! Run from his shadow!");yield*this.move(this.x,-260,.6,ez.in);this.off=1;const s=shadowMark(clamp(hero.x,110,850));hz.push(s);let t=0;while(t<1.3){t+=DT*this.spd;s.x+=(clamp(hero.x,110,850)-s.x)*Math.min(1,DT*5);yield}
  s.locked=1;SFX.warn();yield*this.wait(.5);this.x=s.x;this.setPose('dive');this.off=0;yield*this.move(s.x,FLOOR,.2,ez.in);s.dead=1;hz.push(zone(s.x-90,FLOOR-200,180,200,.15,2));hz.push(shockwave(s.x+60,1,460),shockwave(s.x-60,-1,460));SFX.boom();shake(14,.4);ringFx(s.x,FLOOR,'#ffffff',120);this.setPose('land');yield*this.wait(.6);this.setPose('idle')}
 *storm(){this.setPose('roar');candle.warn('Lightning! Get out of the glowing spots!');SFX.roar();for(let i=0;i<4;i++){hz.push(strike(i===0?hero.x:rnd(60,900),.9));yield*this.wait(.35)}yield*this.wait(.8);this.setPose('idle')}
 damage(d){if(this.armor){this.collar-=d;if(this.collar<=0){this.collar=0;this.armor=0;sparks(this.x+this.face*30,this.y-230,'#efe3c6',30,420);phaseUp(this,'COLLAR SHATTERED!',this.phases[2],'His armour is broken! Now hit him with everything!')}}else{this.hp-=d;if(this.phase===2&&this.hp<=this.max*.5)phaseUp(this,'PHASE 3',this.phases[3],"He's glowing gold... watch out for lightning!")}}
 draw(){drawCloud3(this)}}
class Devil extends Boss{
 constructor(){super({name:'The Devil King',max:opts.easy?300:450,weak:{water:1.5,ice:1.4,fire:.3},phases:['','The Devil Awakens','The True Form','The Broken King']});this.hp=this.max;this.crown=1;this.horns=2;this.under=0;this.debT=6}
 moves(){return this.phase===1?['slam','mist','ring','beam','charge','drain','throwCrown']:this.phase===2?['slam','mist','ring','beam','charge','drain','throwCrown','chargeRing']:['slam','mist','ring','charge','drain','throwCrown','dual','dual','chargeRing']}coolTime(){return[0,1.8,1.1,.45][this.phase]}
 boxes(){if(this.under||this.off)return[];if(this.pose==='charge')return[{x:this.x-85,y:this.y-150,w:170,h:150}];return[{x:this.x-85,y:this.y-320,w:170,h:320}]}
 idle(dt){const d=hero.x-this.x;if(Math.abs(d)>260)this.x+=Math.sign(d)*70*dt}
 extra(dt){if(this.phase>=2){this.debT-=dt;if(this.debT<=0){this.debT=7;hz.push(debris(rnd(40,920)),debris(clamp(hero.x+rnd(-80,80),30,930)))}}}
 *slam(){candle.warn('Underground Slam! When the ground glows red, MOVE! His claws are a one-hit KO!',3);this.setPose('crouch');yield*this.wait(.45);this.setPose('jump');yield*this.move(this.x,FLOOR-240,.35,ez.out);yield*this.move(this.x,FLOOR+360,.35,ez.in);this.under=1;shake(10,.3);SFX.boom();
  const cr=cracks(this.x);hz.push(cr);let t=0;const tr=this.phase===1?1.6:1.2;while(t<tr){t+=DT*this.spd;cr.x+=clamp(hero.x-cr.x,-390*DT,390*DT);yield}cr.locked=1;SFX.warn();yield*this.wait(this.phase===1?.85:.6);cr.dead=1;hz.push(eruption(cr.x));this.x=cr.x;SFX.boom();shake(16,.5);yield*this.wait(.35);
  hz.push(quake());candle.say('Jump! Earthquake!',1.2);yield*this.wait(.4);this.under=0;this.setPose('rise');yield*this.move(this.x,FLOOR,.45,ez.out);this.setPose('idle')}
 *mist(){candle.warn("He's invisible! Look for the lightning crackles, I'll light him up!",2.6);this.setPose('roar');SFX.zap();yield*this.wait(.4);this.invis=1;let t=0;const dur=this.phase===1?6:5;
  while(t<dur){t+=DT;const d=hero.x-this.x;this.face=Math.sign(d)||1;if(Math.abs(d)>115){this.x+=Math.sign(d)*170*this.spd*DT;yield}else{this.setPose('swipe');yield*this.wait(.4);hz.push(this.swipe(false));SFX.claw();yield*this.wait(.6);this.setPose('idle');t+=1}}this.invis=0;this.setPose('idle')}
 swipe(drain){const f=this.face,x=f>0?this.x+10:this.x-150;return zone(x,FLOOR-180,140,180,.15,drain?1:2,{drain,draw(){const cx=X3(x+70)-f*.4;for(let i=0;i<3;i++){const p=arcPts(cx,.9-.3+i*.3,.75,f>0?-.9:Math.PI-.6,f>0?.6:Math.PI+.9,10);ribbon(p,.07,drain?[1,.85,.2,.9]:[1,.45,.1,.9])}}})}
 *ring(){this.setPose('cast');candle.warn('Fire Ring! Jump over a wall, or blast it with WATER!');SFX.roar();const cx=hero.x;hz.push(firewall(Math.max(20,cx-210),cx),firewall(Math.min(W-20,cx+210),cx));yield*this.wait(2.6);this.setPose('idle')}
 *beam(){this.faceHero();this.setPose('horn');const low=Math.random()<.55;candle.warn(low?'Horn Beam, LOW! Jump!':'Horn Beam, HIGH! Stay on the ground!');SFX.warn();hz.push(beam(this,low?FLOOR-38:FLOOR-122,low?58:62,1,.75));yield*this.wait(1);SFX.boom();shake(8,.7);yield*this.wait(.8);this.setPose('idle');yield*this.wait(.3)}
 *charge(){const fromX=hero.x<480?W-120:120;this.setPose('jump');yield*this.move(fromX,FLOOR,.6);this.face=fromX>480?-1:1;this.setPose('crouch');candle.warn('Fire Ring Charge! DOUBLE JUMP over him!');hz.push(warnLine(FLOOR-75,.9));SFX.warn();yield*this.wait(.95);
  this.setPose('charge');const z=zone(0,0,0,0,9,2);z.box=()=>({x:this.x-80,y:this.y-150,w:160,h:150});z.draw=()=>{for(let i=0;i<3;i++){const X=X3(this.x)+(i-1)*.35,p=arcPts(X,.8,.8,TT*8+i,TT*8+i+5,16);ribbon(p.map(q=>[q[0]+(q[1]-.8)*.0,q[1],(q[0]-X)*.8]),.1,[1,.5,.1,.9])}light([X3(this.x),1,.5],[2,.8,.2],5,4)};hz.push(z);SFX.dash();yield*this.move(fromX>480?120:W-120,FLOOR,.8,ez.lin);z.dead=1;shake(6,.2);this.setPose('idle');yield*this.wait(.35)}
 *chargeRing(){yield*this.charge();yield*this.ring()}
 *drain(){candle.warn('Stamina Drain claws! DASH away from him!');this.faceHero();this.setPose('crouch');yield*this.wait(.55);this.setPose('lunge');yield*this.move(clamp(hero.x-this.face*95,100,860),FLOOR,.3);for(let i=0;i<2+(this.phase>1);i++){this.faceHero();this.setPose('swipe');yield*this.wait(.32);hz.push(this.swipe(true));SFX.claw();yield*this.wait(.3)}this.setPose('idle')}
 *throwCrown(){this.faceHero();this.setPose('throw');candle.warn('Crown throw! Jump the shockwave when it lands!');yield*this.wait(.5);this.crown=0;hz.push(crownHz(this,this.x+this.face*30,this.y-310,clamp(hero.x,40,920)));SFX.dash();yield*this.wait(1.4);this.setPose('idle');let t=0;while(!this.crown&&t<2){t+=DT;yield}this.crown=1}
 *dual(){this.setPose('cast');candle.warn('Dual Circle! Get OUT of the circles!');SFX.roar();const c1=clamp(hero.x+(Math.random()<.5?-50:50),60,900),c2=clamp(c1+(c1<480?270:-270),60,900);hz.push(circleHz(c1,0),circleHz(c2,.25));yield*this.wait(1.7);this.setPose('idle')}
 damage(d){this.hp-=d;if(this.phase===1&&this.hp<=this.max*2/3)phaseUp(this,'PHASE 2',this.phases[2],"He's getting faster! Stay sharp, {H}!");else if(this.phase===2&&this.hp<=this.max/3){phaseUp(this,'PHASE 3',this.phases[3],'His horn broke! The Broken King is even faster!');this.horns=1;sparks(this.x,this.y-330,'#6a3a30',20,300)}}
 draw(){drawDevil3(this)}}
function hitBoss(dmg,el,x,y){if(!boss||boss.hp<=0||mode!=='play'&&mode!=='cutin')return;const m=boss.weak[el]||1,d=dmg*m*(opts.easy?1.15:1);boss.damage(d);boss.flash=.08;if(boss.invis)boss.reveal=Math.max(boss.reveal,.9);
 const e=EL.find(e=>e.id===el),col=e?e.col:el==='sword'?'#ffffff':el==='burst'?'#ffe066':'#ffd36b';if(el!=='burn')pop(Math.round(d)+(m>1?' WEAK!':m<1?' resist':''),x+rnd(-10,10),y,m>1?'#ffe066':m<1?'#aaaaaa':col,m>1?28:22);
 sparks(x,y,col,el==='sword'?10:14);if(el!=='burn'&&el!=='spark')SFX.hit();if(el!=='burst')hero.sup=Math.min(100,hero.sup+d*.6);if(boss.hp<=0){boss.hp=0;bossDown()}}
function phaseUp(b,title,sub,line){b.phase++;b.co=null;b.cool=1.2;b.invis=0;b.under=0;b.off=0;b.y=FLOOR;b.setPose('roar');b.crown=1;hz=[];freeze=2;banner={title,sub,t:0};SFX.roar();shake(12,.8);candle.say(line,3);startPhase=b.phase}

// ---------- projectiles ----------
function updatePj(dt){for(const p of pj){p.life-=dt;p.x+=p.vx*dt;if(p.g){p.vy+=p.g*dt;p.rot+=dt*10}p.y+=p.vy*dt;if(p.el===4&&p.y>=FLOOR-8){p.life=0;sparks(p.x,FLOOR-6,'#c99a62',8)}
 if(p.el===1&&Math.random()<.8)fx.push({k:'dot',x:p.x,y:p.y,z:rnd(-.05,.05),vx:-p.vx*.1,vy:rnd(-40,40),life:.3,max:.3,r:6,col:[1,.55,.15],g:-100});
 if(p.wave){for(const z of hz)if(z.kind==='firewall'&&!z.dead&&Math.abs(z.x-p.x)<40){z.dead=1;for(let i=0;i<14;i++)fx.push({k:'smoke',x:z.x,y:FLOOR-rnd(0,100),z:rnd(-.2,.2),vx:rnd(-40,40),vy:rnd(-160,-60),life:.9,max:.9,r:14,col:[.9,.9,.95],g:-50});candle.say('Ha! Water beats fire!',1.4)}}
 if(boss&&boss.hp>0&&!p.done){const box=p.wave?{x:p.x-p.w/2,y:FLOOR-p.hh,w:p.w,h:p.hh}:{x:p.x-p.r,y:p.y-p.r,w:p.r*2,h:p.r*2};if(boss.boxes().some(b=>over(b,box))){hitBoss(p.dmg,EL[p.el].id,p.x,p.wave?FLOOR-60:p.y);if(p.el===1)boss.burn=2.5;if(p.el===2)boss.slow=3;if(p.pierce)p.done=1;else p.life=0}}}
 pj=pj.filter(p=>p.life>0&&p.x>-60&&p.x<W+60)}
function drawPj3(){for(const p of pj){const e=EL[p.el],c=e.rgb,X=X3(p.x),Y=Y3(p.y);
 if(p.el===0){const pts=[];for(let i=0;i<16;i++){const a=TT*20+i*.6,r=.18-i*.008;pts.push([X-Math.sign(p.vx)*i*.035,Y+Math.cos(a)*r,Math.sin(a)*r])}ribbon(pts,.06,[c[0],c[1],c[2],.9]);spr(X,Y,0,.3,[c[0],c[1],c[2],.4])}
 else if(p.el===1){spr(X,Y,0,.32,[1,.45,.1,.9]);spr(X,Y,0,.15,[1,.95,.7,1]);light([X,Y,.3],[2,.9,.3],3,3)}
 else if(p.el===2){P();T(X,Y,0);RZ(TT*8);RX(TT*5);S(.6);D(MS.ice,mat([.75,.9,1],{s:2,h:60,r:.8,e:[.15,.3,.45]}));Q();spr(X,Y,0,.3,[.6,.85,1,.6])}
 else if(p.el===3){const d=Math.sign(p.vx);for(let i=0;i<9;i++){const t=i/8;spr(X-d*t*.15,t*.95,0,.28-t*.08,[.3,.6,1,.6],false,.3)}const crest=arcPts(X-d*.05,.7,.3,d>0?-.3:Math.PI+.3,d>0?1.9:Math.PI-1.9,8);ribbon(crest,.08,[.9,.97,1,.9]);spr(X,.4,0,.6,[.3,.6,1,.3])}
 else if(p.el===4){P();T(X,Y,0);RX(p.rot);RZ(p.rot*.7);S(.13);D(MS.rocks[1],mat([.55,.38,.22],{s:.1}));Q()}}}

// ---------- fx ----------
function updFx(dt){for(const f of fx){f.life-=dt;if(f.k==='dot'||f.k==='smoke'){f.vy+=(f.g||0)*dt;f.x+=f.vx*dt;f.y+=f.vy*dt}if(f.k==='text')f.y+=f.vy*dt}fx=fx.filter(f=>f.life>0)}
function drawFx3(){for(const f of fx){const a=clamp(f.life/f.max,0,1);
 if(f.k==='dot')spr(X3(f.x),Y3(f.y),f.z||0,f.r/100*1.4,[f.col[0],f.col[1],f.col[2],a]);
 else if(f.k==='smoke')spr(X3(f.x),Y3(f.y),f.z||0,f.r/100*(2-a),[f.col[0],f.col[1],f.col[2],a*.5],false);
 else if(f.k==='bolt'){if(!f.pts)f.pts=jagPts([X3(f.x1),Y3(f.y1),0],[X3(f.x2),Y3(f.y2),0],9,.3);ribbon(f.pts,.18,[f.col[0],f.col[1],f.col[2],.45*a]);ribbon(f.pts,.05,[1,1,1,a]);light([X3(f.x2),Y3(f.y2),.5],[f.col[0]*2,f.col[1]*2,f.col[2]*2],4,3)}
 else if(f.k==='ring')ringFloor(X3(f.x),Y3(f.y)+.03,0,f.r/100*(1.6-a),.08*a+.02,[f.col[0],f.col[1],f.col[2],a]);
 else if(f.k==='ghost')spr(X3(f.x),Y3(f.y)+.42,0,.25,[.55,.8,1,a*.5],true,.45)}}
function drawBurst3(){if(!burst)return;const h=hero,Y=Y3(h.y)+.46,x0=X3(h.x)+h.face*.3,x2=h.face>0?7:-7,u=burst.t/burst.dur,th=(1+.1*Math.sin(TT*40))*(u<.1?u*10:u>.85?(1-u)/.15:1);
 EL.forEach((e,i)=>{const o=(i-2.5)*.13*th+Math.sin(TT*30+i)*.03;ribbon([[x0,Y+o,0],[x2,Y+o,0]],.16*th,[e.rgb[0],e.rgb[1],e.rgb[2],.85])});ribbon([[x0,Y,0],[x2,Y,0]],.28*th,[1,1,1,1]);spr(x0,Y,0,.9*th,[1,1,.9,.9]);
 for(let i=0;i<6;i++){const c=EL[i].rgb;spr(x0+(x2-x0)*Math.random(),Y+rnd(-.4,.4),rnd(-.3,.3),.15,[c[0],c[1],c[2],1])}light([x0+(x2-x0)*.3,Y,.6],[2.5,2.3,2],9,9)}

// ---------- HUD (2D overlay) ----------
function bar(c,x,y,w,h,v,col,bgc='rgba(0,0,0,.55)'){rr(c,x,y,w,h,h/2);c.fillStyle=bgc;c.fill();if(v>0){rr(c,x,y,Math.max(h,w*v),h,h/2);c.fillStyle=col;c.fill()}rr(c,x,y,w,h,h/2);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.5;c.stroke()}
function heart(c,x,y,s,f){c.save();c.translate(x,y);c.scale(s,s);const pth=()=>{c.beginPath();c.moveTo(0,4);c.bezierCurveTo(-9,-3,-6,-11,0,-6);c.bezierCurveTo(6,-11,9,-3,0,4)};pth();c.fillStyle='rgba(0,0,0,.5)';c.fill();if(f>0){c.save();c.clip();c.fillStyle='#ff3b4d';c.fillRect(-10,-12,f>=1?20:10,20);c.restore()}pth();c.strokeStyle='#fff';c.lineWidth=1;c.stroke();c.restore()}
function txt(c,s,x,y,size,col,align='left'){c.font=`400 ${size}px Bangers,Impact,sans-serif`;c.textAlign=align;c.lineWidth=Math.max(3,size/7);c.strokeStyle='#000';c.lineJoin='round';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function drawHud(){const c=hc;c.setTransform(K,0,0,K,0,0);c.clearRect(0,0,W,H);if(mode==='menu'||!hero)return;
 if(flashT>0){c.fillStyle=flashCol;c.fillRect(0,0,W,H)}
 if(ADV.active&&!boss){advHud(c);bannerHud(c);return}
 for(const f of fx)if(f.k==='text'){const [sx,sy]=project([X3(f.x),Y3(f.y),0]);c.globalAlpha=clamp(f.life/f.max,0,1);txt(c,f.text,sx,sy,f.size,f.col,'center');c.globalAlpha=1}
 hudTxt.forEach(([x,y,s,col])=>{const [sx,sy]=project([X3(x),Y3(y),0]);txt(c,s,sx,sy,34,col,'center')});
 if(candle.msgT>0&&candle.msg){const [sx,sy]=project([X3(candle.x),Y3(candle.y)+.25,.35]);c.save();c.font='800 15px Nunito,sans-serif';const words=candle.msg.split(' '),lines=[];let ln='';for(const w of words){const t2=ln?ln+' '+w:w;if(c.measureText(t2).width>230&&ln){lines.push(ln);ln=w}else ln=t2}lines.push(ln);
  const bw=Math.max(...lines.map(l=>c.measureText(l).width))+20,bh=lines.length*19+12;const bx=clamp(sx-bw/2,8,W-bw-8),by=clamp(sy-bh-14,92,H-bh);c.globalAlpha=clamp(candle.msgT*4,0,1);rr(c,bx,by,bw,bh,10);c.fillStyle='#fffbea';c.fill();c.strokeStyle='#0c0a12';c.lineWidth=2.5;c.stroke();c.fillStyle='#0c0a12';c.textAlign='left';lines.forEach((l,i)=>c.fillText(l,bx+10,by+21+i*19));c.restore()}
 const h=hero;c.save();c.beginPath();c.arc(40,40,27,0,7);c.save();c.clip();if(IMG.hero_face.complete&&IMG.hero_face.naturalWidth)c.drawImage(IMG.hero_face,90,0,300,300,13,13,54,54);c.restore();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
 txt(c,opts.hero,74,26,22,'#fff');const n=h.max/2;for(let i=0;i<n;i++)heart(c,82+i*20,42,1.4,clamp((h.hp-i*2)/2,0,1));
 bar(c,74,56,150,9,h.ki/100,h.drained>0?'#777':'#ffd84a');const sg=c.createLinearGradient(74,0,224,0);EL.forEach((e,i)=>sg.addColorStop(i/5,e.col));bar(c,74,69,150,9,h.sup/100,sg);
 if(h.sup>=100&&(TT*4|0)%2)txt(c,'BURST READY!',232,80,18,'#ffe066');const e=EL[h.el];c.font='800 13px Nunito';c.fillStyle=e.col;c.textAlign='left';c.fillText(e.name+' · '+e.cost,232,64);
 if(boss){const bw=Math.min(380,W*.4),bx=W-bw-62,by=24;txt(c,boss.name,bx+bw,by,24,'#ffe9b0','right');c.font='800 12px Nunito';c.fillStyle='#fff';c.textAlign='right';c.fillText('Phase '+boss.phase+' · '+boss.phases[boss.phase],bx+bw,by+44);c.textAlign='left';
  if(boss.armor){bar(c,bx,by+8,bw,14,boss.collar/boss.collarMax,'#ecdfc2');c.font='800 11px Nunito';c.fillStyle='#000';c.fillText('BONE MASK COLLAR',bx+10,by+19)}else{bar(c,bx,by+8,bw,14,boss.hp/boss.max,stageId==='sky'?'#b68cff':'#ff5a2a');if(boss instanceof Devil)[1/3,2/3].forEach(v=>{c.fillStyle='#fff';c.fillRect(bx+bw*v,by+8,2,14)})}}c.restore();
 bannerHud(c)}
function bannerHud(c){if(banner){const u=banner.t;const a=u<.2?u/.2:u>1.8?(2.2-u)/.4:1;c.save();c.globalAlpha=clamp(a,0,1);c.translate(W/2,H/2-30);c.rotate(-.06);c.fillStyle='rgba(0,0,0,.85)';c.fillRect(-W,-60,W*2,120);c.fillStyle='#f6c453';c.fillRect(-W,-64,W*2,5);c.fillRect(-W,59,W*2,5);txt(c,banner.title,0,10,64,'#f6c453','center');c.font='800 18px Nunito';c.fillStyle='#fff';c.textAlign='center';c.fillText(banner.sub,0,42);c.restore()}}

// ---------- camera + 3D render ----------
const camS={cx:0,hw:5.6,ly:1.3};
function render(dt){if(!GL_OK)return;if(ADV.active&&!boss&&mode!=='menu'){advRender(dt);return}if(mode==='menu'||!boss){gl.clearColor(.05,.04,.08,1);gl.clear(gl.COLOR_BUFFER_BIT);return}
 const st=STAGES[stageId];const bx=(boss.off||boss.under)?hero.x:boss.x;let l=Math.min(hero.x,bx)-190,r=Math.max(hero.x,bx)+190;const span=clamp(r-l,860,1080),cx=clamp((l+r)/2,span/2-60,W-span/2+60);
 const k=Math.min(1,dt*2.5);camS.cx+=(wx(cx)-camS.cx)*k;camS.hw+=(span/200-camS.hw)*k;const fov=.56,asp=16/9,hh=camS.hw/asp,dist=camS.hw/(Math.tan(fov/2)*asp);const ly=Math.max(1.7,3.9-hh);camS.ly+=(ly-camS.ly)*k;
 const sx=shakeT>0?rnd(-1,1)*shakeM*.006:0,sy=shakeT>0?rnd(-1,1)*shakeM*.006:0;
 const CO=window.__camOverride;begin3(CO?CO[0]:[camS.cx+.9+sx,camS.ly+.55+sy,dist],CO?CO[1]:[camS.cx+sx*.5,camS.ly+sy*.5,0],fov,st);
 if(stageId==='sky')drawSky();else drawFire();
 for(const z of hz)z.draw();boss.draw();drawPj3();drawBurst3();drawHero3(hero);drawCandle3(candle);drawFx3();
 if(stageId==='fire'){if(embers.length<70)embers.push([rnd(-8,8),-.2,rnd(-6,2),rnd(.4,1.2),rnd(0,6)]);embers.forEach(e=>{e[1]+=e[3]*dt;spr(e[0]+Math.sin(TT+e[4])*.3,e[1],e[2],.04,[1,.6,.2,.9])});embers=embers.filter(e=>e[1]<7)}
 end3()}

// ---------- loop ----------
function step(dt){DT=dt;fightT+=dt;updateHero(dt);candle.update(dt);if(boss&&boss.hp>0)boss.update(dt);updateBurst(dt);updatePj(dt);
 for(const z of hz){z.update(dt);if(!z.dead&&z.box&&!hero.dead){const b=z.box();if(b&&over(b,heroBox()))hurt(z.dmg,{kill:z.kill,drain:z.drain,from:b.x+b.w/2})}}hz=hz.filter(z=>!z.dead);updFx(dt)}
let last=performance.now();
function frame(now){const real=Math.min(.033,(now-last)/1000);last=now;TT+=real;hudTxt=[];
 try{
 if(mode==='adv'){advStep(real);pressed.clear()}
 else if(mode==='play'){if(hs>0)hs-=real;else if(freeze>0){freeze-=real;DT=real;updFx(real);if(boss)boss.poseT+=real}else{step(real);pressed.clear()}}
 else if(mode==='down'){downT-=real;step(real*.35);pressed.clear();if(downT<=0)afterDown()}else pressed.clear();
 if(banner){banner.t+=real;if(banner.t>2.2)banner=null}
 if(shakeT>0)shakeT-=real;else shakeM=0;flashT-=real;
 render(real);drawHud();musicTick();$('#kB').classList.toggle('on',mode==='play'&&hero.sup>=100);
 }catch(err){console.error(err);window.__err=String(err&&err.stack||err)}
 requestAnimationFrame(frame)}

// ---------- flow ----------
const pad=$('#pad');const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;if(touch)$('#keyhelp').style.display='none';
function show(id){document.querySelectorAll('.scr').forEach(s=>{if(s.id!=='rotate'&&s.id!=='cutin')s.classList.toggle('on',s.id===id)});pad.classList.toggle('on',!id&&touch)}
let curFight='cloud';
function startFight(id,phase=1){candle.ms=.36;ADV.active=false;ADV.prev='play';document.body.classList.remove('advm');stageId=id==='cloud'?'sky':'fire';boss=id==='cloud'?new Cloud():new Devil();hero=newHero();setEl(hero.el);candle.reset();hz=[];pj=[];fx=[];burst=null;banner=null;freeze=0;fightT=0;embers=[];camS.cx=0;camS.hw=5.4;
 if(phase>1){boss.phase=phase;if(id==='cloud'){boss.armor=0;boss.collar=0;if(phase===3)boss.hp=boss.max*.5}else{boss.hp=boss.max*(1-(phase-1)/3);if(phase===3)boss.horns=1}}
 startPhase=phase;show(null);mode='play';song=SONGS[stageId];seqT=0;mstep=0;audio();banner={title:phase>1?'PHASE '+phase:'FIGHT!',sub:boss.name+' · '+boss.phases[phase],t:0};freeze=1.2;
 candle.say(id==='cloud'?'Break his Bone Mask Collar first! Ice and Earth hit him hardest.':'Water and Ice hurt him most. Fire barely tickles him!',3.5)}
function heroDown(){hero.dead=true;mode='down';downT=1.4;SFX.ko();burst=null}
function bossDown(){mode='down';downT=2.4;hz=[];SFX.win();for(let i=0;i<6;i++)setTimeout(()=>{if(boss){sparks(boss.x+rnd(-80,80),boss.y-rnd(40,280),'#fff4c0',24,500);SFX.boom();shake(10,.3)}},i*300)}
function afterDown(){song=null;if(hero.dead)result(false);else{beaten[curFight]=1;store.set('beaten',beaten);talk(curFight==='cloud'?OUT_CLOUD:OUT_DEVIL,()=>result(true))}mode='over'}
function pauseGame(){if(mode!=='play'&&mode!=='adv')return;ADV.prev=mode;mode='paused';$('#pRestart').textContent=ADV.prev==='adv'?'Restart dungeon':'Restart fight';$('#pause').classList.add('on');pad.classList.remove('on')}
function resume(){$('#pause').classList.remove('on');mode=ADV.prev||'play';pad.classList.toggle('on',touch)}
$('#resume').onclick=resume;$('#pRestart').onclick=()=>{$('#pause').classList.remove('on');if(ADV.prev==='adv')startAdventure(ADV.id);else startFight(curFight,1)};$('#pQuit').onclick=()=>{$('#pause').classList.remove('on');ADV.active=false;document.body.classList.remove('advm');mode='menu';boss=null;song=null;show('select');refreshSelect()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
const PIC={hero:'hero_face.jpg',candle:'candle.jpg',cs:'cs_face.jpg',dk:'dk_face.jpg'},WHO={hero:()=>opts.hero,candle:()=>opts.side,cs:()=>'Cloudscratch',dk:()=>'The Devil King'};
const IN_CLOUD=[['candle','{H}! Wake up! The sky is cracking open!'],['hero','Cloudscratch, the Sky God. He guards the way to the Devil King.'],['cs','Who DARES climb to my throne above the clouds?'],['candle','His Bone Mask Collar protects him. Smash it first! Ice and Earth hit him hardest.'],['hero',"Let's go, {C}. Full power!"]];
const OUT_CLOUD=[['cs','Impossible... a mortal... broke my collar...'],['candle','YOU DID IT, {H}!!'],['hero','One down. The Devil King is next.']];
const IN_DEVIL=[['dk','So. The little knight brought me all SIX elemental powers. How generous.'],['hero',"You'll never have them!"],['candle','Careful! If he goes underground, RUN. His claws are a one-hit KO!'],['candle','Water and Ice hurt him most. Fire barely tickles him.'],['dk','Then BURN!']];
const OUT_DEVIL=[['dk','My crown... my kingdom... NOOOO!'],['candle','The Devil King is defeated! The six elements are safe!'],['hero',"We did it together, {C}. Let's go home."]];
let tq=[],tdone=null,tTimer=0,tFull='',tShown=0;
function talk(lines,done){tq=lines.slice();tdone=done;$('#talk').style.backgroundImage=`url(${curFight==='cloud'?'cs_full.jpg':'dk_full.jpg'})`;show('talk');pad.classList.remove('on');tFull='';tShown=0;nextLine()}
function nextLine(){if(tShown<tFull.length){tShown=tFull.length;$('#tTxt').textContent=tFull;return}const l=tq.shift();if(!l){const d=tdone;tdone=null;d&&d();return}
 $('#tPic').src=PIC[l[0]];$('#tWho').textContent=WHO[l[0]]();tFull=nm_(l[1]);tShown=0;$('#tTxt').textContent='';clearInterval(tTimer);tTimer=setInterval(()=>{tShown++;$('#tTxt').textContent=tFull.slice(0,tShown);if(tShown>=tFull.length)clearInterval(tTimer)},22);tone(600+Math.random()*200,500,.05,'square',.06)}
$('#talk').addEventListener('click',e=>{if(e.target.id!=='skip')nextLine()});
$('#skip').onclick=e=>{e.stopPropagation();clearInterval(tTimer);tq=[];tShown=0;tFull='';const d=tdone;tdone=null;d&&d()};
function vs(then){$('#vsL').style.backgroundImage='url(hero_face.jpg)';$('#vsR').style.backgroundImage=`url(${curFight==='cloud'?'cs_face.jpg':'dk_face.jpg'})`;$('#vsNL').textContent=opts.hero;$('#vsNR').textContent=curFight==='cloud'?'Cloudscratch':'The Devil King';
 const el=$('#vs');show('vs');el.querySelectorAll('.half,.vt').forEach(n=>{n.style.animation='none';void n.offsetWidth;n.style.animation=''});SFX.roar();setTimeout(()=>SFX.boom(),450);let done=0;const go=()=>{if(done)return;done=1;then()};el.onclick=go;setTimeout(go,2300)}
function begin(id){curFight=id;audio();if(!GL_OK){alert0();return}if(opts.skip)talk(id==='cloud'?IN_CLOUD:IN_DEVIL,()=>vs(()=>startFight(id,1)));else talk(id==='cloud'?ADV_IN_CLOUD:ADV_IN_DEVIL,()=>startAdventure(id))}
const ADV_IN_CLOUD=[['candle','The Sky Temple floats above the clouds. Cloudscratch waits at the very top.'],['hero',"Then we climb. Puzzles, monsters, whatever it takes."],['candle','Remember: each of your six powers can open a different path!']];
const ADV_IN_DEVIL=[['candle','The Infernal Keep... the Devil King\'s castle. Lava everywhere!'],['hero','Stay close, {C}. Light the way.'],['candle','Secret bridges hide in the lava. I\'ll glow when we\'re near one!']];
function alert0(){$('#rH').textContent='No 3D here';$('#rP').textContent='This browser can\'t show 3D graphics (WebGL). Try Safari or Chrome.';$('#rStats').textContent='';$('#rBtns').innerHTML='';show('result')}
function result(win){const r=$('#result');r.classList.toggle('lose',!win);const final=win&&curFight==='devil';$('#rPic').src=win?(curFight==='cloud'?'cs_face.jpg':'dk_face.jpg'):'hero_face.jpg';
 $('#rH').textContent=win?(final?'You saved the elements!':'Victory!'):'K.O.';$('#rP').textContent=win?(final?`${opts.hero} and ${opts.side} beat the Devil King! Characters and bosses dreamed up by Greyson.`:`${opts.hero} broke Cloudscratch! The Devil King awaits.`):`${opts.side}: "Get up, ${opts.hero}! We can do this!"`;
 const m=Math.floor(fightT/60),s=Math.round(fightT%60);$('#rStats').textContent=win?`Fight time ${m}:${String(s).padStart(2,'0')}${opts.easy?' · Easy':''}`:`You reached phase ${startPhase}.`;
 const B=[];if(win){if(!final)B.push(['Fight the Devil King',()=>begin('devil')]);B.push([final?'Play again':'Choose battle',()=>{show('select');refreshSelect()}],['Title',()=>show('title')])}else{if(startPhase>1)B.push([`Retry from phase ${startPhase}`,()=>startFight(curFight,startPhase)]);B.push(['Restart fight',()=>startFight(curFight,1)],['Choose battle',()=>{show('select');refreshSelect()}])}
 $('#rBtns').innerHTML='';B.forEach(([t,f],i)=>{const b=document.createElement('button');b.className='btn'+(i?' alt':'');b.textContent=t;b.onclick=f;$('#rBtns').appendChild(b)});show('result')}
function refreshSelect(){$('#cCloud').classList.toggle('beat',!!beaten.cloud);$('#cDevil').classList.toggle('beat',!!beaten.devil)}
$('#nHero').value=opts.hero;$('#nSide').value=opts.side;$('#nHero').oninput=e=>{opts.hero=e.target.value.trim()||'Hero';store.set('hero',opts.hero)};$('#nSide').oninput=e=>{opts.side=e.target.value.trim()||'Candle';store.set('side',opts.side)};
function diff(){$('#dEasy').setAttribute('aria-pressed',opts.easy);$('#dNorm').setAttribute('aria-pressed',!opts.easy)}diff();$('#dEasy').onclick=()=>{opts.easy=true;store.set('easy',true);diff()};$('#dNorm').onclick=()=>{opts.easy=false;store.set('easy',false);diff()};
function musUI(){['#mus','#pMus'].forEach(s=>{$(s).setAttribute('aria-pressed',opts.music);$(s).textContent=opts.music?'Music on':'Music off'});if(musG)musG.gain.value=opts.music?.16:0}musUI();[$('#mus'),$('#pMus')].forEach(b=>b.onclick=()=>{opts.music=!opts.music;store.set('music',opts.music);audio();musUI()});
function skipUI(){$('#skipD').setAttribute('aria-pressed',opts.skip);$('#skipD').textContent=opts.skip?'Boss fights only':'Dungeons on'}skipUI();$('#skipD').onclick=()=>{opts.skip=!opts.skip;store.set('skip',opts.skip);skipUI()};
$('#go').onclick=()=>{audio();show('select');refreshSelect()};$('#back').onclick=()=>show('title');$('#cCloud').onclick=()=>begin('cloud');$('#cDevil').onclick=()=>begin('devil');
$('#fs').onclick=async()=>{try{await document.documentElement.requestFullscreen();try{await screen.orientation.lock('landscape')}catch(e){}}catch(e){$('#fs').textContent='Not available here';$('#fs').disabled=true}};
let rotOk=false;function checkRotate(){$('#rotate').classList.toggle('on',touch&&innerHeight>innerWidth&&!rotOk)}$('#rotOk').onclick=()=>{rotOk=true;checkRotate()};
window.__six={get adv(){return ADV},noBanner:()=>{banner=null;freeze=0},startFight:(id,p)=>{curFight=id;startFight(id,p)},get boss(){return boss},get hero(){return hero},get mode(){return mode}};
if(GL_OK){initModels();initTextures()}
fit();setEl(0);addEventListener("load",()=>requestAnimationFrame(frame));
