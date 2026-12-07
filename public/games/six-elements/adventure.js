// ===== Six Elements: Zelda-style dungeons leading to each boss =====
'use strict';
// Legend: # wall . floor (space) pit ~ water/lava  B block  P plate  T torch  t lit torch  C crystal  X cracked wall  F fire wall
// M cloud blocker  G gate (opens when room solved)  L locked door  O boss door  K chest+key  H pot  R hidden bridge  Z bridge (appears when solved)
// S start  a chaser enemy  b shooter enemy.  Doors sit at the middle of each edge.
const DUNGEONS={
 cloud:{name:'Sky Temple',boss:'cloud',theme:'sky',chase:'gust',shoot:'archer',start:'0,0',rooms:{
  '0,0':{cond:'kill',hint:'Gustlings! Beat them all to open the gate.',map:[
   '######G######',
   '#...........#',
   '#..a.....a..#',
   '#...........#',
   '#.....S.....#',
   '#...........#',
   '#..H.....H..#',
   '#...........#',
   '#############']},
  '0,-1':{cond:'torch',hint:'Four torches... use FIRE magic to light them all!',map:[
   '######L######',
   '#T.........T#',
   '#...........#',
   '#...........#',
   '#...........G',
   '#...........#',
   '#T.........T#',
   '#...........#',
   '######.######']},
  '1,-1':{cond:'plate',hint:'Push the block onto the glowing plate. Walk into it to push!',map:[
   '#############',
   '#.....b.....#',
   '#.##.....##.#',
   '#.#..B....#.#',
   '..#...P...#K#',
   '#.#.......#.#',
   '#.##.....##.#',
   '#.....b.....#',
   '#############']},
  '0,-2':{cond:'crystal',hint:'Zap both crystals with ELECTRIC to raise the bridge!',map:[
   '######G######',
   '#C.........C#',
   '#...........#',
   '#     Z     #',
   '#     Z     #',
   '#     Z     #',
   '#...a...a...#',
   '#...........#',
   '######.######']},
  '0,-3':{cond:'kill',hint:'Cloud blockers! Blow them away with WIND.',map:[
   '######.######',
   '#####MMM#####',
   '#.~~.....~~.#',
   '#.~~.a.b.~~.#',
   '#...........#',
   '#.H.~~~~~.H.#',
   '#...~~~~~...#',
   '#.....b.....#',
   '######.######']},
  '0,-4':{cond:null,hint:"The great door! Cloudscratch is behind it. Ready, {H}?",map:[
   '######O######',
   '#t.........t#',
   '#...........#',
   '#~~.......~~#',
   '#~~...H...~~#',
   '#~~.......~~#',
   '#t.........t#',
   '#...........#',
   '######.######']}}},
 devil:{name:'Infernal Keep',boss:'devil',theme:'fire',chase:'imp',shoot:'skull',start:'0,0',rooms:{
  '0,0':{cond:'kill',hint:'Imps! Water and Ice hurt them most.',map:[
   '######G######',
   '#~~.......~~#',
   '#~.........~#',
   '#...a...a...#',
   '#.....S.....#',
   '#.....a.....#',
   '#~.........~#',
   '#~~.......~~#',
   '#############']},
  '0,-1':{cond:null,hint:'Fire walls! Put them out with WATER. And that wall on the right looks cracked...',map:[
   '######L######',
   '#####FFF#####',
   '#...........#',
   '#.b.......b.#',
   '#...........X',
   '#...........#',
   '#.H.......H.#',
   '#...........#',
   '######.######']},
  '1,-1':{cond:null,hint:"A key across the lava! ICE magic can freeze it into a path.",map:[
   '#############',
   '#...~~~~~...#',
   '#.H.~~~~~.H.#',
   '#...~~~~~...#',
   '....~~~~~.K.#',
   '#...~~~~~...#',
   '#...~~~~~...#',
   '#...~~~~~...#',
   '#############']},
  '0,-2':{cond:'plate',hint:'Two blocks, two plates. Push them into place!',map:[
   '######G######',
   '#...........#',
   '#.P.......P.#',
   '#...........#',
   '#...B...B...#',
   '#.....a.....#',
   '#...........#',
   '#...........#',
   '######.######']},
  '0,-3':{cond:'crystal',hint:"The lava hides a secret bridge. I'll light it up when you get close!",map:[
   '######G######',
   '#..C........#',
   '#.b.......b.#',
   '#~~~~~~R~~~~#',
   '#~~~~~~RR~~~#',
   '#~~~~~~~R~~~#',
   '#...........#',
   '#...........#',
   '######.######']},
  '0,-4':{cond:null,hint:'The Devil King waits beyond this door. Full power, {H}!',map:[
   '######O######',
   '#t~.......~t#',
   '#.~.......~.#',
   '#...........#',
   '#.....H.....#',
   '#...........#',
   '#.~.......~.#',
   '#t~.......~t#',
   '######.######']}}}};
const ETYPES={gust:{hp:6,spd:2.3,r:.38,kind:'chase',weak:{earth:1.5,ice:1.5,wind:.5}},archer:{hp:8,spd:1.6,r:.38,kind:'shoot',weak:{earth:1.5,ice:1.5}},
 imp:{hp:7,spd:2.6,r:.38,kind:'chase',weak:{water:1.6,ice:1.5,fire:.3}},skull:{hp:8,spd:1.4,r:.38,kind:'shoot',fly:1,weak:{water:1.6,ice:1.4,fire:.2}}};
const ADV={active:false,id:null,d:null,rooms:{},cur:null,h:null,en:[],shots:[],pj:[],fx:[],trans:null,keys:new Set(),joy:[0,0],msgT:0,doorAnim:0,visited:{},pops:[]};
function advRoomOrigin(k){const [rx,rz]=k.split(',').map(Number);return[rx*14,rz*10]}
function advLoad(id){const d=DUNGEONS[id];ADV.id=id;ADV.d=d;ADV.rooms={};
 for(const k in d.rooms){const src=d.rooms[k];const tiles=src.map.map(r=>r.split(''));const st={k,src,tiles,blocks:[],spawns:[],solved:!src.cond,lit:0,o:advRoomOrigin(k),gateY:0,mesh:null,cleared:false,chestOpen:false};
  tiles.forEach((row,j)=>row.forEach((c,i)=>{if(c==='B'){st.blocks.push({i,j,fi:i,fj:j,t:1});row[i]='.'}else if(c==='a'||c==='b'){st.spawns.push({i,j,t:c==='a'?d.chase:d.shoot});row[i]='.'}else if(c==='S'){st.start=[i,j];row[i]='.'}}));
  ADV.rooms[k]=st}
 for(const k in ADV.rooms)advBuildRoom(ADV.rooms[k])}
function advTile(st,i,j){if(i<0||j<0||i>12||j>8){return '#'}return st.tiles[j][i]}
function advSolid(st,i,j,forEnemy){if(i<0||i>12||j<0||j>8){const ei=clamp(i,0,12),ej=clamp(j,0,8);if((ei===6&&(ej===0||ej===8))||(ej===4&&(ei===0||ei===12)))return advSolid(st,ei,ej,forEnemy);return true}
 const c=st.tiles[j][i];if('#TtCcXFMLOH'.includes(c))return true;if(c==='G')return !st.solved||st.gateY<.9;if(c==='K')return true;
 if(st.blocks.some(b=>b.i===i&&b.j===j))return true;if(forEnemy&&!forEnemy.fly&&advHazard(st,i,j))return true;return false}
function advHazard(st,i,j){const c=advTile(st,i,j);if(c===' ')return 'pit';if(c==='~')return ADV.d.theme==='fire'?'lava':'water';if(c==='Z'&&!st.solved)return 'pit';return null}
const tW=(st,i)=>st.o[0]+i-6,tZ=(st,j)=>st.o[1]+j-4;
const tI=(st,x)=>Math.round(x-st.o[0]+6),tJ=(st,z)=>Math.round(z-st.o[1]+4);
function advBuildRoom(st){const fl=[],wl=[],lv=[];const theme=ADV.d.theme;
 const box=(arr,x,y,z,sx,sy,sz)=>arr.push(xformG(boxG(),p=>[p[0]*sx+x,p[1]*sy+y,p[2]*sz+z]));
 for(let j=0;j<9;j++)for(let i=0;i<13;i++){const c=st.tiles[j][i],x=tW(st,i),z=tZ(st,j);
  if(c==='#'){box(wl,x,.6,z,1,1.2,1);continue}
  if(c==='X')continue;
  if(c===' '||c==='Z'||c==='i')continue;
  if(c==='~'||c==='R'){box(lv,x,-.22,z,1,.08,1);continue}
  box(fl,x,-.1,z,.98,.2,.98)}
 st.mesh={floor:fl.length?build(merge(...fl),true):null,wall:wl.length?build(merge(...wl),true):null,lava:lv.length?build(merge(...lv),true):null}}
// ---------- start ----------
function startAdventure(id){if(!TEX.door)advTextures();advLoad(id);ADV.active=true;boss=null;stageId=DUNGEONS[id].theme==='sky'?'sky':'fire';
 const h=newHero();Object.assign(h,{x:0,y:0,z:0,fx:0,fz:-1,ground:true,keys:0,lastSafe:[0,0],speed:0,ms:.78});candle.ms=.46;ADV.h=h;hero=h;setEl(h.el);
 ADV.visited={};ADV.en=[];ADV.shots=[];ADV.pj=[];ADV.fx=[];ADV.pops=[];ADV.trans=null;ADV.doorAnim=0;
 advEnter(DUNGEONS[id].start,null);const st=ADV.cur;h.x=tW(st,st.start[0]);h.z=tZ(st,st.start[1]);h.lastSafe=[h.x,h.z];ADV.entry=[h.x,h.z];
 ADV.cam=[st.o[0],st.o[1]];candle.reset();ADV.cw=[h.x-.8,1.4,h.z+.5];candle.say(`The ${ADV.d.name}! Find the boss door, {H}.`,3);
 document.body.classList.add('advm');show(null);mode='adv';song=SONGS[stageId];seqT=0;mstep=0;audio();banner={title:ADV.d.name,sub:'Find the boss door',t:0}}
function advEnter(k,dir){const st=ADV.rooms[k];ADV.cur=st;ADV.visited[k]=1;ADV.en=[];ADV.shots=[];ADV.pj=[];
 if(!st.cleared)st.spawns.forEach(s=>{const T_=ETYPES[s.t];ADV.en.push({t:s.t,x:tW(st,s.i),z:tZ(st,s.j),hp:T_.hp,max:T_.hp,kb:[0,0],kbT:0,flash:0,cd:1.5+Math.random(),yaw:0,stun:0,tele:0})});
 setTimeout(()=>{if(ADV.cur===st&&mode==='adv')candle.say(st.src.hint,3.2)},dir?400:3200)}
// ---------- input ----------
const ADVK={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
addEventListener('keydown',e=>{if(ADVK[e.code])ADV.keys.add(e.code);if(mode==='adv'&&e.code==='Space'){e.preventDefault();if(!e.repeat)pressed.add('atk')}});
addEventListener('keyup',e=>ADV.keys.delete(e.code));
{const joy=document.getElementById('joy'),knob=document.getElementById('knob');let pid=null;
 const upd=e=>{const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const R=r.width/2,l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l}knob.style.transform=`translate(${dx}px,${dy}px)`;const m=Math.min(1,l/R);ADV.joy=l<6?[0,0]:[dx/R/Math.max(m,.001)*m,dy/R/Math.max(m,.001)*m]};
 joy.addEventListener('pointerdown',e=>{e.preventDefault();audio();pid=e.pointerId;try{joy.setPointerCapture(pid)}catch(_){}upd(e)});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===pid)upd(e)});
 const end=()=>{pid=null;ADV.joy=[0,0];knob.style.transform=''};['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joy.addEventListener(ev,end))}
// ---------- update ----------
function advStep(dt){DT=dt;const h=ADV.h,st=ADV.cur;fightT+=dt;
 for(const f of ADV.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.vy-=(f.g||0)*dt}ADV.fx=ADV.fx.filter(f=>f.life>0);
 ADV.pops.forEach(p=>{p.life-=dt;p.y+=dt*.8});ADV.pops=ADV.pops.filter(p=>p.life>0);
 if(st.solved&&st.gateY<1)st.gateY=Math.min(1,st.gateY+dt*1.5);
 st.blocks.forEach(b=>{if(b.t<1)b.t=Math.min(1,b.t+dt*4)});
 if(ADV.trans){const t=ADV.trans;t.t+=dt*2.2;const u=ez.io(Math.min(1,t.t));ADV.cam=[lerp(t.a[0],t.b[0],u),lerp(t.a[1],t.b[1],u)];if(t.t>=1){ADV.trans=null}advCandle(dt);return}
 if(ADV.doorAnim>0){ADV.doorAnim+=dt;advCandle(dt);if(ADV.doorAnim>2.2&&!ADV.bossGo){ADV.bossGo=1;advBoss()}return}
 // hero
 h.inv-=dt;h.dashCD-=dt;h.comboT-=dt;h.drained-=dt;h.castT-=dt;h.kbT-=dt;h.ki=Math.min(100,h.ki+(h.drained>0?0:19)*dt);
 let mx=ADV.joy[0],mz=ADV.joy[1];for(const k of ADV.keys){mx+=ADVK[k][0];mz+=ADVK[k][1]}const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}
 let vx=0,vz=0;
 if(h.kbT>0){vx=h.kb[0];vz=h.kb[1]}
 else if(h.dashT>0){h.dashT-=dt;vx=h.fx*10;vz=h.fz*10;if(Math.random()<.6)ADV.fx.push({k:'s',x:h.x,y:.5,z:h.z,vx:0,vy:0,vz:0,life:.2,max:.2,r:.25,col:[.55,.8,1]})}
 else{const sp=(h.drained>0?2.6:4.3)*(h.atkT>0?.35:1);vx=mx*sp;vz=mz*sp;if(ml>.15&&h.atkT<=0){h.fx=mx/Math.max(ml,1e-3)*Math.min(1,ml);h.fz=mz/Math.max(ml,1e-3)*Math.min(1,ml);const fl=Math.hypot(h.fx,h.fz)||1;h.fx/=fl;h.fz/=fl}}
 if(pressed.has('dash')&&h.dashCD<=0){h.dashT=.17;h.inv=Math.max(h.inv,.25);h.dashCD=.5;SFX.dash();if(ml>.15){h.fx=mx/ml;h.fz=mz/ml}}
 if(pressed.has('atk')&&h.atkT<=0&&h.castT<=0){h.combo=h.comboT>0?(h.combo+1)%3:0;h.atkT=h.combo===2?.34:.25;h.comboT=.6;h.hitDone=false;SFX.slash()}
 if(pressed.has('mag')&&h.castT<=0&&h.atkT<=0)advCast();
 if(h.atkT>0){h.atkT-=dt;if(!h.hitDone&&h.atkT<(h.combo===2?.22:.16)){h.hitDone=true;advSword()}}
 h.speed=Math.hypot(vx,vz);h.vx=h.speed>.3?3:0;if(h.speed>.3)h.run+=dt*12*Math.min(1,h.speed/4);
 advMove(h,vx*dt,vz*dt,.3,null);
 // hazards
 const hi=tI(st,h.x),hj=tJ(st,h.z),hzd=advHazard(st,hi,hj);
 if(hzd&&h.dashT<=0&&!advRevealedSafe(st,hi,hj)){advFall(hzd)}else if(!hzd){h.lastSafe=[h.x,h.z]}
 // pickups
 ADV.items=(ADV.items||[]).filter(it=>{it.t+=dt;if(Math.hypot(it.x-h.x,it.z-h.z)<.6){if(it.k==='heart'){h.hp=Math.min(h.max,h.hp+2);SFX.heal();advPop('+♥',h.x,1.4,h.z,'#ff6b7a')}return false}return it.t<12});
 // transitions
 const lx=h.x-st.o[0],lz=h.z-st.o[1];let dir=null;if(lx>6.45)dir=[1,0];else if(lx<-6.45)dir=[-1,0];else if(lz>4.45)dir=[0,1];else if(lz<-4.45)dir=[0,-1];
 if(dir){const [rx,rz]=st.k.split(',').map(Number),nk=(rx+dir[0])+','+(rz+dir[1]);if(ADV.rooms[nk]){const a=[st.o[0],st.o[1]];advEnter(nk,dir);const ns=ADV.cur;if(dir[0])h.x=ns.o[0]-dir[0]*6.2;else h.z=ns.o[1]-dir[1]*4.2;h.lastSafe=[h.x,h.z];ADV.entry=[h.x,h.z];ADV.trans={a,b:[ns.o[0],ns.o[1]],t:0};ADV.items=[]}}
 // enemies
 advEnemies(dt);advShots(dt);advPj(dt);advCandle(dt);
 // puzzles
 if(!st.solved){const c=st.src.cond;let ok=false;
  if(c==='kill')ok=ADV.en.length===0;
  else if(c==='torch')ok=!st.tiles.some(r=>r.includes('T'));
  else if(c==='crystal')ok=!st.tiles.some(r=>r.includes('C'));
  else if(c==='plate'){ok=true;st.tiles.forEach((r,j)=>r.forEach((ch,i)=>{if(ch==='P'&&!st.blocks.some(b=>b.i===i&&b.j===j&&b.t>=1))ok=false}))}
  if(ok){st.solved=true;SFX.heal();setTimeout(()=>SFX.win(),250);candle.say(c==='kill'?'All clear! The way is open.':c==='plate'?'Click! Something opened!':'You solved it, {H}!',2.4);candle.expr='spark';candle.exprT=1;if(st.tiles.some(r=>r.includes('K')))advPop('A chest appeared!',tW(st,6),1.5,tZ(st,4),'#ffe066')}}
 if(st.src.cond==='kill'&&ADV.en.length===0)st.cleared=true;
 if(h.hp<=0)advRevive()}
function advRevealedSafe(st,i,j){return st.tiles[j]&&st.tiles[j][i]==='R'}
function advMove(o,dx,dz,r,forEnemy){const st=ADV.cur;const test=(x,z)=>{for(const [ox,oz] of [[-r,-r],[r,-r],[-r,r],[r,r]]){const i=tI(st,x+ox),j=tJ(st,z+oz);if(advSolid(st,i,j,forEnemy)){if(!forEnemy)advBump(i,j,dx,dz);return false}}return true};
 if(dx&&test(o.x+dx,o.z))o.x+=dx;if(dz&&test(o.x,o.z+dz))o.z+=dz}
function advBump(i,j,dx,dz){const st=ADV.cur,h=ADV.h,c=advTile(st,i,j);
 if(c==='L'){if(h.keys>0){h.keys--;st.tiles[j][i]='.';advBuildRoom(st);SFX.heal();candle.say('Unlocked!',1.5);advBurst(tW(st,i),.8,tZ(st,j),[1,.85,.3],20)}else if(!ADV.lockMsg||TT-ADV.lockMsg>3){ADV.lockMsg=TT;candle.say('Locked! We need a key. Search the other rooms.',2.4)}return}
 if(c==='O'){if(!ADV.doorAnim){ADV.doorAnim=.001;ADV.bossGo=0;SFX.roar();shake(6,1.5);candle.say(ADV.id==='cloud'?'Here we go... CLOUDSCRATCH!':'Here we go... THE DEVIL KING!',2)}return}
 if(c==='K'&&st.solved||c==='K'&&!st.src.cond){if(!st.chestOpen){st.chestOpen=true;st.chestT=TT;h.keys++;SFX.win();advPop('Got a key!',tW(st,i),1.6,tZ(st,j),'#ffe066');candle.say('A key! Now find the locked door.',2.4)}return}
 const b=st.blocks.find(b=>b.i===i&&b.j===j);
 if(b&&b.t>=1){const ax=Math.abs(dx)>Math.abs(dz);const di=ax?Math.sign(dx):0,dj=ax?0:Math.sign(dz);if(!di&&!dj)return;h.pushT=(h.pushB===b?h.pushT:0)+DT;h.pushB=b;
  if(h.pushT>.25){const ni=b.i+di,nj=b.j+dj;const nc=advTile(st,ni,nj);if(ni>0&&ni<12&&nj>0&&nj<8&&!advSolid(st,ni,nj)&&!advHazard(st,ni,nj)&&!ADV.en.some(e=>tI(st,e.x)===ni&&tJ(st,e.z)===nj)){b.fi=b.i;b.fj=b.j;b.i=ni;b.j=nj;b.t=0;h.pushT=-.15;noise(.25,300,120,.3,'lowpass');if(nc==='P')setTimeout(()=>tone(660,990,.12,'square',.15),220)}}}}
function advFall(kind){const h=ADV.h;h.hp-=1;h.inv=1;SFX.hurt();shake(6,.2);advBurst(h.x,.2,h.z,kind==='lava'?[1,.5,.1]:kind==='water'?[.5,.7,1]:[.9,.9,1],14);candle.say(kind==='lava'?'Ouch, lava! Careful!':kind==='water'?"Too deep! Armour doesn't float.":'Whoa, mind the edge!',1.6);h.x=h.lastSafe[0];h.z=h.lastSafe[1];
 const st=ADV.cur;for(let k=0;k<8;k++){if(!advHazard(st,tI(st,h.x),tJ(st,h.z)))break;h.x=lerp(h.x,ADV.entry[0],.3);h.z=lerp(h.z,ADV.entry[1],.3)}}
function advRevive(){const h=ADV.h;h.hp=h.max;h.inv=2;h.x=ADV.entry[0];h.z=ADV.entry[1];ADV.shots=[];SFX.heal();candle.say("Candlelight revive! Don't give up, {H}!",2.6);flashT=.3;flashCol='rgba(255,220,150,.5)'}
function advHurt(n,from){const h=ADV.h;if(h.inv>0||h.dashT>0||ADV.doorAnim)return;h.hp-=n;h.inv=1.1;const dx=h.x-from[0],dz=h.z-from[1],l=Math.hypot(dx,dz)||1;h.kb=[dx/l*7,dz/l*7];h.kbT=.15;SFX.hurt();shake(7,.2);flashT=.1;flashCol='rgba(255,40,40,.3)';candle.react('!');advBurst(h.x,.7,h.z,[1,.4,.4],10)}
function advSword(){const h=ADV.h,st=ADV.cur;const reach=1.45;let hit=false;
 ADV.en.forEach(e=>{const dx=e.x-h.x,dz=e.z-h.z,d=Math.hypot(dx,dz);if(d<reach+ETYPES[e.t].r*.5&&(dx*h.fx+dz*h.fz)/(d||1)>.2){advHitEnemy(e,[4,4,8][h.combo],'sword');hit=true}});
 for(let k=1;k<=2;k++){const i=tI(st,h.x+h.fx*k*.7),j=tJ(st,h.z+h.fz*k*.7);if(advTile(st,i,j)==='H'){advBreakPot(i,j);hit=true;break}}
 if(hit)shake(3,.08)}
function advBreakPot(i,j){const st=ADV.cur;st.tiles[j][i]='.';const x=tW(st,i),z=tZ(st,j);advBurst(x,.4,z,[.8,.5,.3],14);noise(.2,2000,500,.35);if(Math.random()<.6)(ADV.items=ADV.items||[]).push({k:'heart',x,z,t:0})}
function advHitEnemy(e,dmg,el){const T_=ETYPES[e.t],m=T_.weak[el]||1,d=dmg*m;e.hp-=d;e.flash=.1;e.stun=.25;const h=ADV.h,dx=e.x-h.x,dz=e.z-h.z,l=Math.hypot(dx,dz)||1;e.kb=[dx/l*6,dz/l*6];e.kbT=.14;
 const c=EL.find(x=>x.id===el);advPop(Math.round(d)+(m>1?' WEAK!':m<1?' resist':''),e.x,1.3,e.z,m>1?'#ffe066':m<1?'#aaaaaa':c?c.col:'#ffffff');SFX.hit();advBurst(e.x,.6,e.z,c?c.rgb:[1,1,1],8);
 if(el==='fire')e.burn=2;if(el==='ice')e.slow=3;
 if(e.hp<=0){e.dead=1;advBurst(e.x,.6,e.z,[1,1,1],20);noise(.3,1500,200,.4);if(Math.random()<.35)(ADV.items=ADV.items||[]).push({k:'heart',x:e.x,z:e.z,t:0})}}
function advEnemies(dt){const h=ADV.h,st=ADV.cur;
 for(const e of ADV.en){const T_=ETYPES[e.t];e.flash-=dt;e.stun-=dt;e.kbT-=dt;e.slow-=dt;
  if(e.burn>0){e.burn-=dt;e.bt=(e.bt||0)+dt;if(e.bt>.5){e.bt=0;e.hp-=1;e.flash=.05;if(e.hp<=0){e.dead=1;advBurst(e.x,.6,e.z,[1,.6,.2],16)}}}
  const dx=h.x-e.x,dz=h.z-e.z,d=Math.hypot(dx,dz)||1;e.yaw=Math.atan2(-dz,dx);const sp=T_.spd*(e.slow>0?.5:1);
  if(e.kbT>0)advMove(e,e.kb[0]*dt,e.kb[1]*dt,.3,T_);
  else if(e.stun<=0){if(T_.kind==='chase'){if(d<11)advMove(e,dx/d*sp*dt,dz/d*sp*dt,.3,T_)}
   else{const want=d<3.2?-1:d>5.5?1:0;const sx=-dz/d*Math.sin(TT*.7+e.x)*.6;advMove(e,(dx/d*want+sx)*sp*dt,(dz/d*want+dx/d*Math.sin(TT*.7+e.x)*.6)*sp*dt,.3,T_);
    e.cd-=dt;if(e.cd<.5&&!e.tele){e.tele=1}if(e.cd<=0){e.cd=2.3+Math.random()*.6;e.tele=0;ADV.shots.push({x:e.x,z:e.z,vx:dx/d*5.5,vz:dz/d*5.5,life:3,k:ADV.d.theme==='fire'?'fire':'feather'});tone(ADV.d.theme==='fire'?200:900,ADV.d.theme==='fire'?90:600,.12,'triangle',.12)}}}
  for(const o of ADV.en)if(o!==e){const ox=e.x-o.x,oz=e.z-o.z,od=Math.hypot(ox,oz);if(od<.7&&od>0){e.x+=ox/od*(.7-od)*.5;e.z+=oz/od*(.7-od)*.5}}
  if(d<T_.r+.38&&!e.dead)advHurt(1,[e.x,e.z])}
 const before=ADV.en.length;ADV.en=ADV.en.filter(e=>!e.dead);if(before&&!ADV.en.length&&st.src.cond!=='kill')st.cleared=true}
function advShots(dt){const h=ADV.h,st=ADV.cur;for(const s of ADV.shots){s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;if(advSolid(st,tI(st,s.x),tJ(st,s.z))&&!advHazard(st,tI(st,s.x),tJ(st,s.z))){s.life=0;advBurst(s.x,.6,s.z,s.k==='fire'?[1,.5,.1]:[.8,.6,1],6)}
  if(Math.hypot(s.x-h.x,s.z-h.z)<.45){s.life=0;advHurt(1,[s.x-s.vx,s.z-s.vz])}}ADV.shots=ADV.shots.filter(s=>s.life>0)}
function advCast(){const h=ADV.h,e=EL[h.el];if(h.drained>0)return;
 if(h.ki<e.cost){advPop('Need stamina!',h.x,1.6,h.z,'#ffd84a');SFX.fail();return}h.ki-=e.cost;h.castT=.3;SFX.cast(e.id);
 const sx=h.x+h.fx*.5,sz=h.z+h.fz*.5;
 if(e.id==='electric'){const st=ADV.cur;let x=sx,z=sz,hitE=null;for(let s=0;s<36;s++){x+=h.fx*.2;z+=h.fz*.2;const i=tI(st,x),j=tJ(st,z),c=advTile(st,i,j);
   hitE=ADV.en.find(en=>Math.hypot(en.x-x,en.z-z)<.5);if(hitE){advHitEnemy(hitE,12,'electric');break}
   if(c==='C'){st.tiles[j][i]='c';advBurst(tW(st,i),1,tZ(st,j),[.8,.7,1],24);tone(1200,2400,.3,'sine',.2);candle.say('The crystal is charged!',1.6);break}
   if(advSolid(st,i,j)&&!'Hh'.includes(c))break}
  ADV.fx.push({k:'bolt',a:[sx,.75,sz],b:[x,.75,z],life:.22,max:.22,x:0,y:0,z:0,vx:0,vy:0,vz:0});flashT=.05;flashCol='rgba(200,170,255,.2)';return}
 const base={el:h.el,x:sx,z:sz,y:.75,vx:h.fx,vz:h.fz,life:1.1,done:new Set()};
 if(e.id==='wind'){Object.assign(base,{sp:10,dmg:4,pierce:1,life:.7})}
 if(e.id==='fire'){Object.assign(base,{sp:7.5,dmg:6})}
 if(e.id==='ice'){Object.assign(base,{sp:7,dmg:5,life:1.2})}
 if(e.id==='water'){Object.assign(base,{sp:6,dmg:8,pierce:1,life:1.2,y:.35})}
 if(e.id==='earth'){for(let k=-1;k<=1;k++){const a=Math.atan2(h.fz,h.fx)+k*.22;ADV.pj.push(Object.assign({},base,{vx:Math.cos(a),vz:Math.sin(a),sp:7.5,dmg:6,life:.75,done:new Set()}))}return}
 ADV.pj.push(base)}
function advPj(dt){const st=ADV.cur;for(const p of ADV.pj){p.life-=dt;p.x+=p.vx*p.sp*dt;p.z+=p.vz*p.sp*dt;const id=EL[p.el].id;
 for(const e of ADV.en)if(!e.dead&&!p.done.has(e)&&Math.hypot(e.x-p.x,e.z-p.z)<.55){advHitEnemy(e,p.dmg,id);p.done.add(e);if(!p.pierce){p.life=0;break}}
 const i=tI(st,p.x),j=tJ(st,p.z),c=advTile(st,i,j);
 if(id==='fire'&&c==='T'){st.tiles[j][i]='t';p.life=0;tone(500,900,.2,'triangle',.2);advBurst(tW(st,i),1,tZ(st,j),[1,.6,.2],14)}
 if(id==='water'&&c==='F'){st.tiles[j][i]='.';advBuildRoom(st);for(let k=0;k<12;k++)ADV.fx.push({k:'smoke',x:tW(st,i)+rnd(-.3,.3),y:.4,z:tZ(st,j)+rnd(-.3,.3),vx:0,vy:rnd(.8,1.6),vz:0,life:.9,max:.9,r:.35,col:[.9,.9,.95]});noise(.4,3000,800,.3);if(!ADV.fwMsg){ADV.fwMsg=1;candle.say('Ha! Water beats fire!',1.6)}}
 if(id==='earth'&&c==='X'){st.tiles[j][i]='.';advBuildRoom(st);p.life=0;advBurst(tW(st,i),.6,tZ(st,j),[.6,.45,.35],30);SFX.boom();shake(8,.3);candle.say('A secret passage!',1.8)}
 if(id==='wind'&&c==='M'){st.tiles[j][i]='.';for(let k=0;k<10;k++)ADV.fx.push({k:'smoke',x:tW(st,i),y:.6,z:tZ(st,j),vx:p.vx*rnd(2,4)+rnd(-1,1),vy:rnd(0,.5),vz:p.vz*rnd(2,4)+rnd(-1,1),life:.8,max:.8,r:.45,col:[1,1,1]});noise(.3,800,3000,.3)}
 if(id==='ice'&&c==='~'){st.tiles[j][i]='i';advBuildRoom(st);advBurst(tW(st,i),0,tZ(st,j),[.7,.9,1],6);if(!ADV.iceMsg){ADV.iceMsg=1;candle.say('It froze solid! We can walk on it!',2)}}
 if(c==='H'&&id!=='wind'){advBreakPot(i,j);if(!p.pierce)p.life=0}
 if(advSolid(st,i,j))p.life=0}
 ADV.pj=ADV.pj.filter(p=>p.life>0)}
function advCandle(dt){const h=ADV.h;const tx=h.x-h.fx*.8+.35,tz=h.z-h.fz*.8+.45,ty=1.6+Math.sin(TT*3)*.08;const w=ADV.cw;const k=Math.min(1,dt*5);w[0]+=(tx-w[0])*k;w[1]+=(ty-w[1])*k;w[2]+=(tz-w[2])*k;
 candle.msgT-=dt;candle.exprT-=dt;if(candle.exprT<=0)candle.expr=h.hp<=h.max*.3?'worried':'happy';
 candle.sparkT-=dt;if(candle.sparkT<=0&&ADV.en.length){const e=ADV.en.reduce((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)<Math.hypot(b.x-h.x,b.z-h.z)?a:b);if(Math.hypot(e.x-h.x,e.z-h.z)<6){candle.sparkT=4;ADV.fx.push({k:'bolt',a:w.slice(),b:[e.x,.6,e.z],life:.2,max:.2,x:0,y:0,z:0,vx:0,vy:0,vz:0});SFX.zap();advHitEnemy(e,2,'spark');candle.expr='spark';candle.exprT=.5}}}
function advBurst(x,y,z,col,n){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=rnd(1,3);ADV.fx.push({k:'s',x,y,z,vx:Math.cos(a)*s,vy:rnd(.5,3),vz:Math.sin(a)*s,g:6,life:rnd(.3,.6),max:.6,r:.08,col})}}
function advPop(text,x,y,z,col){ADV.pops.push({text,x,y,z,col,life:1.1})}
function advBoss(){song=null;ADV.doorAnim=0;mode='over';document.body.classList.remove('advm');curFight=ADV.d.boss;talk(curFight==='cloud'?IN_CLOUD:IN_DEVIL,()=>vs(()=>startFight(curFight,1)))}
// ---------- textures ----------
function advTextures(){const R_=rng(77);
 TEX.marble=paintTex(256,256,(c,w,h)=>{c.fillStyle='#d9d3e6';c.fillRect(0,0,w,h);for(let i=0;i<30;i++){c.strokeStyle=`rgba(150,130,180,${.15+R_()*.2})`;c.lineWidth=1+R_()*2;c.beginPath();let x=R_()*w,y=R_()*h;c.moveTo(x,y);for(let k=0;k<5;k++){x+=(R_()-.5)*90;y+=(R_()-.5)*90;c.lineTo(x,y)}c.stroke()}c.strokeStyle='rgba(120,100,150,.6)';c.lineWidth=6;c.strokeRect(0,0,w,h);c.strokeStyle='rgba(212,167,68,.6)';c.lineWidth=3;c.strokeRect(18,18,w-36,h-36)});
 TEX.brick=paintTex(256,256,(c,w,h)=>{c.fillStyle='#2a1513';c.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<3;x++){const v=50+R_()*25|0;c.fillStyle=`rgb(${v+12},${v-10},${v-14})`;c.fillRect(x*86+(y%2)*43-43+3,y*64+3,80,58)}c.strokeStyle='rgba(255,110,30,.45)';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();let x=R_()*w,y=R_()*h;c.moveTo(x,y);for(let k=0;k<4;k++){x+=(R_()-.5)*50;y+=R_()*40;c.lineTo(x,y)}c.stroke()}});
 TEX.cloudsBelow=paintTex(512,512,(c,w,h)=>{c.fillStyle='#b8a8d8';c.fillRect(0,0,w,h);for(let i=0;i<160;i++){const x=R_()*w,y=R_()*h,r=20+R_()*60;const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'rgba(255,250,255,.5)');g.addColorStop(1,'rgba(255,250,255,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}});
 TEX.lava=paintTex(128,128,(c,w,h)=>{c.fillStyle='#ff7a10';c.fillRect(0,0,w,h);for(let i=0;i<40;i++){const x=R_()*w,y=R_()*h,r=4+R_()*14;const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,R_()<.5?'rgba(255,230,120,.9)':'rgba(90,15,5,.85)');g.addColorStop(1,'rgba(255,120,20,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}});
 TEX.water=paintTex(128,128,(c,w,h)=>{c.fillStyle='#3d6fd0';c.fillRect(0,0,w,h);c.strokeStyle='rgba(220,240,255,.5)';c.lineWidth=2;for(let i=0;i<10;i++){const y=R_()*h,x=R_()*w;c.beginPath();c.arc(x,y,6+R_()*10,.2,2.6);c.stroke()}});
 TEX.abyss=paintTex(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.7);g.addColorStop(0,'#5a1306');g.addColorStop(1,'#0a0202');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const face=(img)=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');try{if(img.complete&&img.naturalWidth){const s=Math.min(img.naturalWidth,img.naturalHeight);c.drawImage(img,(img.naturalWidth-s)/2,0,s,s,0,0,256,256)}}catch(e){}try{return texFromCanvas(cv)}catch(e){const c2=document.createElement('canvas');c2.width=c2.height=256;const x=c2.getContext('2d');x.fillStyle='#3a1a4a';x.fillRect(0,0,256,256);x.strokeStyle='#f6c453';x.lineWidth=10;x.beginPath();x.arc(128,128,90,0,7);x.stroke();return texFromCanvas(c2)}};
 TEX.doorCS=face(IMG.cs_face);TEX.doorDK=face(IMG.dk_face);TEX.door=1}
// ---------- render ----------
const AM={};
function advMats(){if(AM.ok)return;AM.ok=1;AM.marbleF=mat([.78,.74,.88],{tex:TEX.marble,ta:1,s:.4,h:30});AM.marbleW=mat([.55,.5,.68],{tex:TEX.marble,ta:1,s:.3,r:.3});AM.brickF=mat([.9,.8,.78],{tex:TEX.brick,ta:1,s:.2});AM.brickW=mat([.75,.62,.6],{tex:TEX.brick,ta:1,te:.25});
 AM.lavaT=mat([0,0,0],{tex:TEX.lava,te:1.5,s:0,r:0});AM.water=mat([.55,.75,1],{tex:TEX.water,ta:1,s:2,h:60,r:.6,e:[.04,.08,.18]});AM.ice=mat([.75,.9,1],{s:2,h:60,r:.8,e:[.1,.18,.28]});AM.obsidian=mat([.12,.1,.16],{s:1.5,h:50,r:.5});
 AM.below=mat([1,1,1],{tex:TEX.cloudsBelow,ta:1,unlit:1,nofog:1});AM.abyss=mat([1,1,1],{tex:TEX.abyss,ta:1,unlit:1,nofog:1});AM.wood=mat([.42,.25,.12],{s:.2});AM.terra=mat([.72,.38,.22],{s:.3,h:20});AM.dull=mat([.35,.25,.5],{s:1.2,h:40,r:.5});
 AM.doorCS=mat([1,1,1],{tex:TEX.doorCS,ta:1,unlit:1});AM.doorDK=mat([1,1,1],{tex:TEX.doorDK,ta:1,unlit:1});
 MS.tail=build(tubeG(spline([[0,0,0],[-.3,-.1,0],[-.45,.2,0],[-.4,.35,0]],3),i=>.045*(1-i/10)+.01,5));MS.bowl=build(lathe([[0,0],[.18,.02],[.3,.18],[.32,.26],[.28,.26]],12));MS.pot=build(lathe([[0,0],[.22,0],[.3,.18],[.28,.38],[.16,.5],[.18,.58],[0,.58]],12));
 const hp=[];for(let i=0;i<=20;i++){const t=i/20*TAU;hp.push([16*Math.sin(t)**3/16,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16])}MS.heart=build(extrudeG(hp.slice(0,20),.25),true);
 MS.key=build(merge(xformG(torusG(.16,.045,14,6),p=>[p[0],p[2]+.0,p[1]]),xformG(boxG(),p=>[p[0]*.6+.45,p[1]*.07,p[2]*.07]),xformG(boxG(),p=>[p[0]*.08+.62,p[1]*.18-.1,p[2]*.07]),xformG(boxG(),p=>[p[0]*.08+.72,p[1]*.14-.08,p[2]*.07])),true)}
function advRender(dt){advMats();const st=ADV.cur,theme=ADV.d.theme,S_=STAGES[theme==='sky'?'sky':'fire'];const h=ADV.h;
 const cx=ADV.cam[0],cz=ADV.cam[1];const sx=shakeT>0?rnd(-1,1)*shakeM*.01:0,sz=shakeT>0?rnd(-1,1)*shakeM*.01:0;
 const st2=Object.assign({},S_,theme==='sky'?{fog:[.62,.56,.8],fogN:20,fogF:40,ld:V3.norm([.5,1,.7]),lc:[.82,.74,.62],sky:[.36,.33,.5],gnd:[.18,.15,.25]}:{fog:[.12,.03,.02],fogN:20,fogF:40,ld:V3.norm([-.3,1,.5]),lc:[.7,.42,.3],sky:[.32,.16,.14],gnd:[.45,.18,.08]});
 const showRooms=[st];if(ADV.trans)for(const k in ADV.rooms){const r=ADV.rooms[k];if(r!==st&&Math.abs(r.o[0]-ADV.trans.a[0])<1&&Math.abs(r.o[1]-ADV.trans.a[1])<1)showRooms.push(r)}
 light([ADV.cw[0],ADV.cw[1]+.4,ADV.cw[2]],[1.3,.85,.4],4.5,5);
 for(const r of showRooms)r.tiles.forEach((row,j)=>row.forEach((c,i)=>{if(c==='t'||c==='F')light([tW(r,i),1.2,tZ(r,j)],[1.4,.7,.25],4,c==='t'?3:2)}));
 begin3([cx+sx,11,cz+7.4+sz],[cx,0,cz+.45],.64,st2);
 P();T(cx,-6,cz);RX(-Math.PI/2);S(60,40,1);D(MS.quad,theme==='sky'?AM.below:AM.abyss);Q();
 for(const r of showRooms)advDrawRoom(r);
 // hero & candle
 const hy=0;heroModel(h,h.x,hy,h.z,Math.atan2(-h.fz,h.fx),0);candleModel(candle,ADV.cw[0],ADV.cw[1],ADV.cw[2]);
 for(const e of ADV.en)advDrawEnemy(e);
 for(const it of (ADV.items||[])){if(it.t>9&&(TT*10|0)%2)continue;P();T(it.x,.45+Math.sin(TT*4)*.08,it.z);RY(TT*2);S(.35);RZ(Math.PI);D(MS.heart,mat([.95,.15,.25],{s:1,h:30,e:[.3,0,.05]}));Q()}
 for(const s of ADV.shots){if(s.k==='fire'){spr(s.x,.7,s.z,.3,[1,.45,.1,.9]);spr(s.x,.7,s.z,.13,[1,.95,.7,1]);light([s.x,.9,s.z],[1.5,.6,.15],2.5,1)}else{const l=Math.hypot(s.vx,s.vz);ribbon([[s.x-s.vx/l*.4,.7,s.z-s.vz/l*.4],[s.x,.7,s.z]],.1,[.85,.7,1,.95]);spr(s.x,.7,s.z,.18,[.9,.8,1,.7])}}
 for(const p of ADV.pj){const e=EL[p.el],c=e.rgb;
  if(e.id==='wind'){const pts=[];for(let i=0;i<14;i++){const a=TT*20+i*.6;pts.push([p.x-p.vx*i*.06+Math.cos(a)*.18*(-p.vz),p.y+Math.sin(a)*.18,p.z-p.vz*i*.06+Math.cos(a)*.18*p.vx])}ribbon(pts,.07,[c[0],c[1],c[2],.9]);spr(p.x,p.y,p.z,.3,[c[0],c[1],c[2],.4])}
  else if(e.id==='fire'){spr(p.x,p.y,p.z,.34,[1,.45,.1,.9]);spr(p.x,p.y,p.z,.15,[1,.95,.7,1]);light([p.x,1,p.z],[2,.9,.3],3,4)}
  else if(e.id==='ice'){P();T(p.x,p.y,p.z);RY(TT*8);RX(TT*5);S(.6);D(MS.ice,mat([.75,.9,1],{s:2,h:60,r:.8,e:[.15,.3,.45]}));Q();spr(p.x,p.y,p.z,.3,[.6,.85,1,.6])}
  else if(e.id==='water'){for(let i=0;i<6;i++)spr(p.x-p.vx*i*.08,.2+i*.1,p.z-p.vz*i*.08,.38-i*.03,[.3,.6,1,.55],false);spr(p.x,.5,p.z,.25,[.9,.97,1,.8])}
  else if(e.id==='earth'){P();T(p.x,p.y,p.z);RX(TT*9);RZ(TT*7);S(.16);D(MS.rocks[1],mat([.55,.38,.22],{s:.1}));Q()}}
 for(const f of ADV.fx){const a=clamp(f.life/f.max,0,1);if(f.k==='s')spr(f.x,f.y,f.z,f.r,[f.col[0],f.col[1],f.col[2],a]);else if(f.k==='smoke')spr(f.x,f.y,f.z,f.r*(2-a),[f.col[0],f.col[1],f.col[2],a*.6],false);else if(f.k==='bolt'){if(!f.pts)f.pts=jagPts(f.a,f.b,8,.3);ribbon(f.pts,.16,[.8,.7,1,.5*a]);ribbon(f.pts,.05,[1,1,1,a])}}
 if(theme==='fire'){if(embers.length<50)embers.push([cx+rnd(-7,7),-.3,cz+rnd(-5,5),rnd(.5,1.4),rnd(0,6)]);embers.forEach(e=>{e[1]+=e[3]*dt;spr(e[0]+Math.sin(TT+e[4])*.3,e[1],e[2],.04,[1,.6,.2,.9])});embers=embers.filter(e=>e[1]<5)}
 else{for(let i=0;i<14;i++){const a=i*2.4;spr(cx+Math.cos(a)*9+((TT*.3+i)%6)-3,-2.4-(i%3)*.6,cz+Math.sin(a)*7,2.4,[1,.97,1,.35],false,1.3)}}
 end3()}
function advDrawRoom(st){const theme=ADV.d.theme,sky=theme==='sky';const m=st.mesh;
 if(m.floor){P();D(m.floor,sky?AM.marbleF:AM.brickF);Q()}if(m.wall){P();D(m.wall,sky?AM.marbleW:AM.brickW);Q()}
 if(m.lava){P();T(0,Math.sin(TT*2)*.02,0);D(m.lava,sky?AM.water:AM.lavaT);Q()}
 const h=ADV.h;
 st.tiles.forEach((row,j)=>row.forEach((c,i)=>{const x=tW(st,i),z=tZ(st,j);
  if(c==='T'||c==='t'){P();T(x,0,z);P();S(.24,.7,.24);D(MS.cylF,sky?AM.marbleW:AM.brickW);Q();P();T(0,.7,0);D(MS.bowl,MAT.gold);Q();Q();if(c==='t'){for(let k=0;k<4;k++){const ph=TT*12+k*1.7+i;spr(x+Math.sin(ph)*.05,1.05+k*.12,z,.22-k*.04,[1,.5+k*.1,.12,.85])}spr(x,1.1,z,.7,[1,.6,.2,.15])}else spr(x,.95,z,.12,[.4,.4,.5,.4],false)}
  else if(c==='P'){const pressed=st.blocks.some(b=>b.i===i&&b.j===j&&b.t>=1);P();T(x,.02,z);S(.82,.05,.82);D(MS.box,pressed?glowM([.3,1.2,.6]):mat([.55,.5,.7],{s:.5,e:[.1,.15,.35]}));Q();if(!pressed)ringFloor(x,.06,z,.32,.04,[.4,.8,1,.5+.3*Math.sin(TT*4)])}
  else if(c==='C'||c==='c'){P();T(x,0,z);P();S(.28,.45,.28);D(MS.cylF,sky?AM.marbleW:AM.brickW);Q();P();T(0,1.05+Math.sin(TT*2+i)*.05,0);RY(TT*.8);S(1.4,1.8,1.4);D(MS.ice,c==='c'?glowM([.9,.7,1.8]):AM.dull);Q();Q();if(c==='c'){spr(x,1.05,z,.6,[.8,.6,1,.4]);if(Math.random()<.3)ribbon(jagPts([x,1.05,z],[x+rnd(-.6,.6),.3,z+rnd(-.6,.6)],4,.2),.03,[.9,.8,1,.9])}else spr(x,1.05,z,.25,[.6,.5,.9,.25])}
  else if(c==='G'){const y=-(st.solved?st.gateY:0)*1.25;const hor=i===0||i===12;for(let k=0;k<5;k++){P();T(x+(hor?0:(k-2)*.2),y,z+(hor?(k-2)*.2:0));S(.07,1.25,.07);D(MS.cylF,MAT.steel);Q()}P();T(x,y+1.1,z);S(hor?.12:1,.1,hor?1:.12);D(MS.box,MAT.steel);Q()}
  else if(c==='L'){P();T(x,.65,z);S(i===0||i===12?.35:1,1.3,i===0||i===12?1:.35);D(MS.box,AM.wood);Q();P();T(x,.7,z+(j===8?-.2:.2));S(.22);RX(Math.PI/2);D(MS.ring,MAT.gold);Q();P();T(x,.55,z+(j===8?-.2:.2));S(.16,.18,.08);D(MS.box,MAT.gold);Q()}
  else if(c==='O'){const up=ADV.doorAnim?Math.min(1,ADV.doorAnim/1.6)*1.9:0;P();T(x,0,z);[-1,1].forEach(sd=>{P();T(sd*1.15,1,0);S(.38,2,.5);D(MS.box,sky?AM.marbleW:AM.brickW);Q()});P();T(0,2.15,0);S(2.7,.35,.55);D(MS.box,MAT.gold);Q();
   P();T(0,1-up,.05);S(1.9,2,.3);D(MS.box,sky?mat([.3,.22,.45],{s:.5}):mat([.3,.06,.06],{s:.5}));Q();P();T(0,1.1-up,.22);S(1.1,1.1,1);D(MS.quad,sky?AM.doorCS:AM.doorDK);Q();P();T(0,1.1-up,.21);RX(Math.PI/2);S(4.3);D(MS.ring,MAT.gold);Q();Q();spr(x,1.1,z+.4,1.4,sky?[.8,.6,1,.25+.1*Math.sin(TT*3)]:[1,.4,.1,.3+.1*Math.sin(TT*3)])}
  else if(c==='K'&&(st.solved||!st.src.cond)){const op=st.chestOpen;P();T(x,0,z);P();T(0,.25,0);S(.8,.5,.55);D(MS.box,AM.wood);Q();P();T(0,.25,0);S(.84,.08,.58);D(MS.box,MAT.gold);Q();P();T(0,.5,-.27);RX(op?-1.6:0);T(0,.08,.27);S(.82,.16,.56);D(MS.box,AM.wood);Q();if(op&&TT-st.chestT<2.5){P();T(0,1+Math.min(1,(TT-st.chestT))*.5,0);RY(TT*3);S(.9);D(MS.key,MAT.gold);Q();spr(x,1.4,z,.6,[1,.9,.4,.4])}Q()}
  else if(c==='H'){P();T(x,0,z);S(.9);D(MS.pot,AM.terra);Q()}
  else if(c==='X'){P();T(x,.6,z);S(1,1.2,1);D(MS.box,sky?mat([.72,.66,.8],{tex:TEX.marble,ta:1}):mat([.95,.75,.6],{tex:TEX.brick,ta:1,te:.2}));Q();const fx=i===12?x-.52:i===0?x+.52:x,fz=(i===0||i===12)?z:z+.52,side=(i===0||i===12);
   for(let k=0;k<4;k++){const r=rng(i*31+j*7+k),o=(k-1.5)*.22;const a=side?[fx,1.15,fz+o]:[fx+o,1.15,fz],b=side?[fx,.1,fz+o+(r()-.5)*.3]:[fx+o+(r()-.5)*.3,.1,fz];ribbon(jagPts(a,b,5,.18,r),.06,sky?[.2,.12,.28,.9]:[1,.55,.15,1],!sky)}
   for(let k=0;k<3;k++){const r=rng(i*13+k);ribbon(jagPts([x-.4,1.21,z+(r()-.5)*.8],[x+.4,1.21,z+(r()-.5)*.8],4,.15,r),.05,sky?[.2,.12,.28,.9]:[1,.55,.15,1],!sky,true)}}
  else if(c==='F'){for(let k=0;k<5;k++){const ph=TT*13+k*1.3+i*2;spr(x+Math.sin(ph)*.15,.2+k*.25,z,.45-k*.06,[1,.4+k*.1,.08,.8])}spr(x,.5,z,.25,[1,.95,.7,.8])}
  else if(c==='M'){for(let k=0;k<5;k++){const a=k*1.3+TT*.5;P();T(x+Math.cos(a)*.25,.5+(k%2)*.3,z+Math.sin(a)*.2);S(.4+.05*Math.sin(TT*2+k));D(MS.sph,mat([.97,.96,1],{s:.1,r:.6}));Q()}}
  else if(c==='Z'&&st.solved){P();T(x,-.1,z);S(.96,.18,.96);D(MS.box,glowM([.5,.4,.9]));Q()}
  else if(c==='R'){const d=Math.hypot(x-h.x,z-h.z),a=clamp(1-(d-1.6)/1.4,0,1);if(a>0){P();T(x,-.08,z);S(.96,.12,.96);D(MS.box,mat([.9,.7,.3],{e:[.6,.4,.1],s:.5}),{a:.25+a*.6});Q();spr(x,.1,z,.5,[1,.8,.3,.3*a])}}
  else if(c==='i'){P();T(x,-.12,z);S(.98,.2,.98);D(MS.box,sky?AM.ice:AM.obsidian);Q()}
 }));
 st.blocks.forEach(b=>{const u=ez.io(b.t),x=lerp(tW(st,b.fi),tW(st,b.i),u),z=lerp(tZ(st,b.fj),tZ(st,b.j),u);P();T(x,.46,z);S(.92);D(MS.box,sky?mat([.6,.55,.72],{tex:TEX.marble,ta:1,s:.3}):mat([.45,.35,.33],{tex:TEX.brick,ta:1}));Q();P();T(x,.93,z);S(.4,.02,.4);D(MS.box,glowM(sky?[.5,.7,1.4]:[1.4,.5,.1]));Q()})}
function advDrawEnemy(e){const t=e.t,bob=Math.sin(TT*4+e.x)*.08;R3.flash=e.flash>0?.7:0;decal(e.x,.02,e.z,.48,.34,[0,0,0,.4]);
 P();T(e.x,0,e.z);RY(e.yaw);S(1.3);
 if(t==='gust'){T(0,.65+bob,0);S(.42);[[0,0,0,1],[.55,.25,.35,.7],[-.5,.15,-.4,.72],[.05,.6,-.15,.75],[-.3,-.3,.5,.62],[.2,-.2,-.55,.6]].forEach(([a,b,c,r])=>{P();T(a,b,c);S(r);D(MS.sph,mat([.97,.96,1],{s:.2,r:.7}));Q()});
  [-1,1].forEach(sd=>{P();T(.95,.15,sd*.3);RX(sd*.4);S(.08,.14,.16);D(MS.box,MAT.black);Q();P();T(.92,.36,sd*.3);RX(sd*-.6);S(.06,.05,.3);D(MS.box,MAT.csDark);Q()});P();T(.95,-.18,0);S(.05,.06,.3);D(MS.box,MAT.black);Q()}
 else if(t==='archer'){T(0,bob*.5,0);P();S(.32,.75,.32);D(MS.cone,MAT.csPurple);Q();P();T(0,.85,0);S(.24);D(MS.sph,MAT.csWhite);Q();P();T(.18,.83,0);RZ(-Math.PI/2);S(.08,.2,.08);D(MS.cone,MAT.csBeak);Q();[-1,1].forEach(sd=>{P();T(.18,.9,sd*.1);S(.04);D(MS.sph,GLOW.eye);Q();P();T(-.1,.55,sd*.22);RX(sd*.5);RZ(-2.2);S(.5);D(MS.feather,MAT.csWing);Q()});
  P();T(.32,.55,0);RX(Math.PI/2);S(2.6,2.6,4);D(MS.arc,MAT.gold);Q();if(e.tele)spr(e.x+Math.cos(e.yaw)*.4,.6,e.z-Math.sin(e.yaw)*.4,.3,[.9,.7,1,.8])}
 else if(t==='imp'){T(0,.1+Math.abs(bob),0);P();T(0,.4,0);S(.3,.33,.28);D(MS.sph,MAT.dkRed);Q();P();T(.05,.8,0);S(.24);D(MS.sph,mat([.55,.08,.08],{s:.4}));Q();[-1,1].forEach(sd=>{P();T(0,.98,sd*.12);RX(sd*-.5);S(.05,.2,.05);D(MS.cone,MAT.dkHorn);Q();P();T(.2,.84,sd*.09);S(.05);D(MS.sph,GLOW.eye);Q();P();T(-.15,.55,sd*.2);RX(sd*(.6+Math.sin(TT*14)*.4));RZ(-2);S(.45);D(MS.feather,mat([.25,.04,.05]));Q();P();T(.05,.08,sd*.12);S(.08,.12,.08);D(MS.sph,MAT.dkChar);Q()});
  P();T(-.25,.3,0);D(MS.tail,MAT.dkRed);Q()}
 else if(t==='skull'){T(0,.85+bob,0);P();S(.32,.3,.3);D(MS.sph,MAT.bone);Q();P();T(.12,-.22,0);S(.25,.1,.24);D(MS.box,MAT.bone);Q();[-1,1].forEach(sd=>{P();T(.24,.02,sd*.11);S(.08);D(MS.sph,MAT.black);Q();P();T(.29,.02,sd*.11);S(.035);D(MS.sph,GLOW.lava);Q()});for(let k=0;k<4;k++){P();T(.26,-.17,(k-1.5)*.06);S(.03,.06,.04);D(MS.box,MAT.cream);Q()}
  Q();for(let k=0;k<4;k++){const ph=TT*12+k*1.6;spr(e.x-Math.cos(e.yaw)*.15+Math.sin(ph)*.08,.95+bob+k*.1,e.z+Math.sin(e.yaw)*.15,.28-k*.05,[1,.45,.1,.8])}if(e.tele)spr(e.x,.85,e.z,.45,[1,.5,.1,.7]);R3.flash=0;return}
 Q();R3.flash=0;
 if(e.hp<e.max){const p=project([e.x,1.5,e.z]);ADV.bars=ADV.bars||[];ADV.bars.push([p[0],p[1],e.hp/e.max])}}
function advHud(c){const h=ADV.h;
 for(const p of ADV.pops){const [sx,sy]=project([p.x,p.y,p.z]);c.globalAlpha=clamp(p.life,0,1);txt(c,p.text,sx,sy,22,p.col,'center');c.globalAlpha=1}
 (ADV.bars||[]).forEach(([x,y,v])=>{c.fillStyle='rgba(0,0,0,.6)';c.fillRect(x-20,y,40,5);c.fillStyle='#ff5a5a';c.fillRect(x-20,y,40*v,5)});ADV.bars=[];
 if(candle.msgT>0&&candle.msg)topBubble(c);
 c.save();c.beginPath();c.arc(40,40,27,0,7);c.save();c.clip();if(IMG.hero_face.complete&&IMG.hero_face.naturalWidth)c.drawImage(IMG.hero_face,90,0,300,300,13,13,54,54);c.restore();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();
 txt(c,opts.hero,74,26,22,'#fff');const n=h.max/2;for(let i=0;i<n;i++)heart(c,82+i*20,42,1.4,clamp((h.hp-i*2)/2,0,1));bar(c,74,56,150,9,h.ki/100,'#ffd84a');
 const e=EL[h.el];c.font='800 13px Nunito';c.fillStyle=e.col;c.textAlign='left';c.fillText(e.name+' · '+e.cost,232,64);
 // key
 c.save();c.translate(80,86);c.strokeStyle='#ffd36b';c.lineWidth=3;c.beginPath();c.arc(0,0,6,0,7);c.moveTo(6,0);c.lineTo(20,0);c.lineTo(20,5);c.moveTo(15,0);c.lineTo(15,4);c.stroke();c.restore();txt(c,'× '+h.keys,106,92,20,'#ffd36b');
 // minimap
 const ks=Object.keys(ADV.rooms),cs=14;const xs=ks.map(k=>+k.split(',')[0]),zs=ks.map(k=>+k.split(',')[1]);const mnx=Math.min(...xs),mnz=Math.min(...zs),mxx=Math.max(...xs);const mx0=W-70-(mxx-mnx)*cs,my0=60;
 txt(c,ADV.d.name,W-70+cs,40,20,'#ffe9b0','right');
 ks.forEach(k=>{const [x,z]=k.split(',').map(Number),px=mx0+(x-mnx)*cs,py=my0+(z-mnz)*cs;const vis=ADV.visited[k],cur=ADV.cur.k===k,isBoss=ADV.rooms[k].src.map[0].includes('O');if(!vis&&!isBoss)return;
  c.fillStyle=cur?'#ffe066':vis?'rgba(255,255,255,.75)':'rgba(255,255,255,.15)';c.fillRect(px,py,cs-3,cs-3);if(isBoss){c.fillStyle='#ff5a5a';c.beginPath();c.arc(px+(cs-3)/2,py+(cs-3)/2,3,0,7);c.fill()}});
 c.restore()}
function bubble(c,sx,sy){c.save();c.font='800 15px Nunito,sans-serif';const words=candle.msg.split(' '),lines=[];let ln='';for(const w of words){const t2=ln?ln+' '+w:w;if(c.measureText(t2).width>230&&ln){lines.push(ln);ln=w}else ln=t2}lines.push(ln);
 const bw=Math.max(...lines.map(l=>c.measureText(l).width))+20,bh=lines.length*19+12;const bx=clamp(sx-bw/2,8,W-bw-8),by=clamp(sy-bh-14,104,H-bh);c.globalAlpha=clamp(candle.msgT*4,0,1);rr(c,bx,by,bw,bh,10);c.fillStyle='#fffbea';c.fill();c.strokeStyle='#0c0a12';c.lineWidth=2.5;c.stroke();c.fillStyle='#0c0a12';c.textAlign='left';lines.forEach((l,i)=>c.fillText(l,bx+10,by+21+i*19));c.restore()}

function topBubble(c){c.save();c.font='800 16px Nunito,sans-serif';const words=candle.msg.split(' '),lines=[];let ln='';for(const w of words){const t2=ln?ln+' '+w:w;if(c.measureText(t2).width>360&&ln){lines.push(ln);ln=w}else ln=t2}lines.push(ln);
 const bw=Math.max(...lines.map(l=>c.measureText(l).width))+70,bh=Math.max(46,lines.length*20+18),bx=W/2-bw/2,by=8;c.globalAlpha=clamp(candle.msgT*4,0,1);rr(c,bx,by,bw,bh,12);c.fillStyle='#fffbea';c.fill();c.strokeStyle='#0c0a12';c.lineWidth=2.5;c.stroke();
 if(IMG.candle.complete&&IMG.candle.naturalWidth){c.save();rr(c,bx+8,by+7,bh-14,bh-14,8);c.clip();c.drawImage(IMG.candle,60,40,220,220,bx+8,by+7,bh-14,bh-14);c.restore()}
 c.fillStyle='#0c0a12';c.textAlign='left';lines.forEach((l,i)=>c.fillText(l,bx+bh+2,by+bh/2-(lines.length-1)*10+6+i*20));c.restore()}
