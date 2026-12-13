'use client';

import React, { useCallback, useEffect, useRef, useState } from "react";

/* ---------------- Game data ---------------- */
const M=[
"###################",
"#........#........#",
"#o##.###.#.###.##o#",
"#.................#",
"#.##.#.#####.#.##.#",
"#....#...#...#....#",
"####.### # ###.####",
"   #.#       #.#   ",
"####.# ##-## #.####",
"    .  #   #  .    ",
"####.# ##### #.####",
"   #.#       #.#   ",
"####.# ##### #.####",
"#........#........#",
"#.##.###.#.###.##.#",
"#o.#...........#.o#",
"##.#.#.#####.#.#.##",
"#....#...#...#....#",
"#.######.#.######.#",
"#.................#",
"###################"].map(r=>r.split(''));
const T=24,W=19,H=21,HUD=40,PICK=1200,D4=[[1,0],[-1,0],[0,1],[0,-1]];
const C=['#ffe600','#ff7ad9','#4ff0ff','#7aff7a','#ff9b3b','#f4f4ff'];
const FX=[
 {id:'turbo',n:'TURBO',d:'Faster!',c:'#4ff0ff'},
 {id:'slow',n:'SLUGGISH',d:'Slower…',c:'#9a9ab0'},
 {id:'x2',n:'DOUBLE',d:'2x points',c:'#ffe600'},
 {id:'shield',n:'SHIELD',d:'Ghost-proof',c:'#7aff7a'},
 {id:'hunter',n:'HUNTER',d:'Eat ghosts',c:'#ff5b5b'}];
const THEMES={
 classic:{bg:'#000',ui:'#05050f',wf:'#0a0a3a',ws:'#3b4bff',ws2:'#3b4bff',door:'#ff9bd2',dot:'#ffd8a8',gc:['#ff3b3b','#ff9bd2','#4ff0ff'],fr:'#2233ff',bar:'#07071c',pn:'#14145a',bd:'#3b4bff',ac:'#ffe600',cy:'#4ff0ff'},
 christmas:{bg:'#06140c',ui:'#06140c',wf:'#0f3a1f',ws:'#e0372e',ws2:'#f4f4f4',door:'#ffd54a',dot:'#ffffff',gc:['#2fbf5b','#ff5b5b','#ffd54a'],fr:'#3b7bff',bar:'#0a2314',pn:'#14502b',bd:'#e0372e',ac:'#ff5b5b',cy:'#9fffc0'},
 volcano:{bg:'#120403',ui:'#120403',wf:'#2a0d08',ws:'#ff5a1f',ws2:'#ff9d1c',door:'#ffb347',dot:'#ffb347',gc:['#ff3b1d','#ff9d1c','#ffe14d'],fr:'#6a3bd0',bar:'#1d0805',pn:'#4a140a',bd:'#ff5a1f',ac:'#ff9d1c',cy:'#ffd27a'}};

const ARROWS = ["arrowup", "arrowdown", "arrowleft", "arrowright", " "];
const AR = (W * T) / (H * T + HUD);
const SPRITES = {
  pacman: '/games/pac-duel/sprites/pacman-mouth.webp',
  ghostDirections: '/games/pac-duel/sprites/ghost-directions.webp',
  ghostWalk: '/games/pac-duel/sprites/ghost-walk.webp',
  ghostStates: '/games/pac-duel/sprites/ghost-states.webp',
  powerups: '/games/pac-duel/sprites/powerups.webp',
  fruit: '/games/pac-duel/sprites/bonus-fruit.webp',
  collision: '/games/pac-duel/sprites/collision-gameover.webp',
};

/* ---------------- Engine (canvas game logic, framework-free) ---------------- */
function createEngine(cv, hooks) {
  const g = cv.getContext("2d");
  const sheets = Object.fromEntries(Object.entries(SPRITES).map(([name, src]) => {
    const image = new Image();
    image.src = src;
    return [name, image];
  }));
  let TH = THEMES.classic, themeKey = "classic", amb = [], parts = [];
  let state = "idle", mode = "normal";
  let cfg = { n: ["Player 1", "Player 2"], c: [C[0], C[1]], a: ["pac", "pac"] };
  let dots, left, players, ghosts, fright = 0, frame = 0, turn = 0, phase = null, phT = 0, hand = [], pick = null, win = null, winT = 0;
  let pickups = [], fruit = null, fruitDelay = 0, hitPause = 0;
  let raf = 0, last = 0, acc = 0, sig = "", lastFill = "";
  const swipes = new Map();
  cv.width = W * T;
  cv.height = H * T + HUD;

  function setTheme(k) {
    themeKey = k; TH = THEMES[k];
    amb = k === "classic" ? [] : Array.from({ length: k === "christmas" ? 60 : 40 }, () => ({ x: Math.random() * 456, y: Math.random() * 504, v: .3 + Math.random() * .9, r: 1 + Math.random() * 2, p: Math.random() * 6 }));
  }

const wall=(c,r)=>{if(r<0||r>=H)return true;c=((c%W)+W)%W;const h=M[r][c];return h==='#'||h==='-'};
const al=e=>((e.x%T)+T)%T===0&&((e.y%T)+T)%T===0;
const wrap=e=>{if(e.x<=-T)e.x+=W*T;if(e.x>=W*T)e.x-=W*T};
const col=e=>((Math.round(e.x/T)%W)+W)%W;
function snap(p){p.x=Math.round(p.x/T)*T;p.y=Math.round(p.y/T)*T;wrap(p);p.dx=p.dy=p.nx=p.ny=0}
function mk(c,r,i){return{sx:c*T,sy:r*T,x:c*T,y:r*T,dx:0,dy:0,nx:0,ny:0,cs:3,face:0,faceTo:0,col:cfg.c[i],av:cfg.a[i],hf:1,name:cfg.n[i],id:i,score:0,lives:3,inv:0,hit:0,alive:true,hide:false,fx:null}}
function init(){
 dots=M.map(r=>r.map(h=>h==='.'?1:h==='o'?2:0));
 left=dots.flat().filter(Boolean).length;
 players=[mk(7,15,0),mk(11,15,1)];
 ghosts=[7,9,11].map((c,i)=>({sx:c*T,sy:7*T,x:c*T,y:7*T,dx:0,dy:0,i,eaten:false,gone:false,wait:i*90}));
 fright=0;turn=0;phase=null;win=null;winT=0;parts=[];pickups=[];hitPause=0;
 fruit={x:9*T,y:9*T,type:0,life:900};fruitDelay=900;
 if(mode==='card')startTurn();
}
const hasFx=(p,id)=>p.fx&&p.fx.id===id;
const add=(p,n)=>{p.score+=hasFx(p,'x2')?n*2:n};

function startTurn(){
 if(!players[turn].alive)turn=1-turn;
 if(!players[turn].alive){beginEnd();return}
 phase='pick';phT=PICK;pick=null;
 hand=FX.slice().sort(()=>Math.random()-.5).slice(0,4);
}
function choose(i){if(state!=='play'||phase!=='pick')return;pick=i;phase='reveal';phT=100}

function addPickup(x,y,value,color){
 pickups.push({x,y,value,color,life:42});
 burst(x,y,color,value>=50?12:6);
}
function eat(p,silent){
 const cc=col(p),rr=Math.round(p.y/T);
 if(rr>=0&&rr<H&&dots[rr][cc]){
  const power=dots[rr][cc]===2,points=power?50:10;
  if(!silent){add(p,points);addPickup(cc*T+T/2,rr*T+T/2,points,power?'#78aaff':'#ffe6a1');if(power)fright=360}
  dots[rr][cc]=0;left--;
 }
}
function collectFruit(p){
 if(!fruit)return;
 if(Math.hypot(p.x-fruit.x,p.y-fruit.y)<18){
  const points=[100,200,300,500][fruit.type]||100;
  add(p,points);addPickup(fruit.x+T/2,fruit.y+T/2,points,'#ffd54a');
  fruit=null;fruitDelay=720;
 }
}
function movePlayer(p){
 const a=al(p),c=Math.round(p.x/T),r=Math.round(p.y/T);
 if(a)p.cs=hasFx(p,'turbo')?4:hasFx(p,'slow')?2:3;
 if(p.nx||p.ny){
  if((p.dx||p.dy)&&p.nx===-p.dx&&p.ny===-p.dy){p.dx=p.nx;p.dy=p.ny}
  else if(a&&!wall(c+p.nx,r+p.ny)){p.dx=p.nx;p.dy=p.ny}
 }
 if(a&&wall(c+p.dx,r+p.dy)){p.dx=p.dy=0}
 if(p.dx||p.dy)p.faceTo=Math.atan2(p.dy,p.dx);
 p.x+=p.dx*p.cs;p.y+=p.dy*p.cs;wrap(p);
 eat(p,false);
 collectFruit(p);
}
function wander(p){
 if(al(p)){
  const c=Math.round(p.x/T),r=Math.round(p.y/T);
  let o=D4.filter(d=>!wall(c+d[0],r+d[1])&&!(d[0]===-p.dx&&d[1]===-p.dy));
  if(!o.length)o=[[-p.dx,-p.dy]];
  const k=o.find(d=>d[0]===p.dx&&d[1]===p.dy);
  const d=k&&Math.random()<.7?k:o[Math.random()*o.length|0];
  p.dx=d[0];p.dy=d[1];
 }
 if(p.dx||p.dy)p.faceTo=Math.atan2(p.dy,p.dx);
 p.x+=p.dx*2;p.y+=p.dy*2;wrap(p);
}
function directionTo(c0,r0,targetC,targetR){
 const key=(c,r)=>r*W+c,seen=new Set([key(c0,r0)]),q=[];
 for(const d of D4)if(!wall(c0+d[0],r0+d[1])){const c=((c0+d[0])%W+W)%W,r=r0+d[1];q.push([c,r,d]);seen.add(key(c,r))}
 while(q.length){
  const[c,r,first]=q.shift();
  if(c===targetC&&r===targetR)return first;
  for(const d of D4)if(!wall(c+d[0],r+d[1])){
   const nc=((c+d[0])%W+W)%W,nr=r+d[1],k=key(nc,nr);
   if(!seen.has(k)){seen.add(k);q.push([nc,nr,first])}
  }
 }
 return[0,0];
}
function moveEatenGhost(h){
 if(al(h)){
  const d=directionTo(col(h),Math.round(h.y/T),col({x:h.sx}),Math.round(h.sy/T));
  h.dx=d[0];h.dy=d[1];
 }
 h.x+=h.dx*4;h.y+=h.dy*4;wrap(h);
 if(Math.hypot(h.x-h.sx,h.y-h.sy)<=4){
  h.x=h.sx;h.y=h.sy;h.dx=h.dy=0;h.eaten=false;h.wait=24;
 }
}
function moveGhost(h){
 if(h.gone)return;
 if(h.eaten){moveEatenGhost(h);return}
 if(h.wait>0){h.wait--;return}
 if(fright&&frame%2)return;
 if(al(h)){
  const c=Math.round(h.x/T),r=Math.round(h.y/T);
  let o=D4.filter(d=>!wall(c+d[0],r+d[1])&&!(d[0]===-h.dx&&d[1]===-h.dy));
  if(!o.length)o=[[-h.dx,-h.dy]];
  const live=mode==='card'&&phase==='act'?[players[turn]]:players.filter(p=>p.alive);
  let d;
  if(fright||Math.random()<0.15*h.i||!live.length)d=o[Math.random()*o.length|0];
  else{
   const t=live.reduce((b,p)=>Math.hypot(p.x-h.x,p.y-h.y)<Math.hypot(b.x-h.x,b.y-h.y)?p:b);
   d=o.reduce((b,x)=>{const f=q=>Math.hypot((c+q[0])*T-t.x,(r+q[1])*T-t.y);return f(x)<f(b)?x:b});
  }
  h.dx=d[0];h.dy=d[1];
 }
 h.x+=h.dx*2;h.y+=h.dy*2;wrap(h);
}
function collide(list){
 for(const p of list){if(!p.alive)continue;
  if(p.hit)continue;
  for(const h of ghosts){if(h.eaten||h.gone)continue;
   if(Math.abs(p.x-h.x)<16&&Math.abs(p.y-h.y)<16){
    if(fright||hasFx(p,'hunter')){h.eaten=true;add(p,200);addPickup(h.x+T/2,h.y+T/2,200,'#8dcfff')}
    else if(!p.inv&&!hasFx(p,'shield')){
     p.lives--;p.hit=32;hitPause=8;
     break;
    }
   }
  }
 }
}
function updateHit(){
 if(hitPause>0){hitPause--;return true}
 const hurt=players.filter(p=>p.hit>0);
 if(!hurt.length)return false;
 for(const p of hurt){
  p.hit--;
  if(p.hit===0){
   if(p.lives<=0){
    p.alive=false;
    if(mode==='card'&&players[turn]===p){p.fx=null;turn=1-turn;startTurn()}
   }
   else{p.x=p.sx;p.y=p.sy;p.dx=p.dy=p.nx=p.ny=0;p.inv=120}
  }
 }
 return true;
}
function updateFruit(){
 if(fruit){
  fruit.life--;
  if(fruit.life<=0){fruit=null;fruitDelay=480}
 }else if(fruitDelay>0)fruitDelay--;
 else fruit={x:9*T,y:9*T,type:Math.floor(Math.random()*4),life:900};
}
function beginEnd(){
 const[a,b]=players;
 if(a.score===b.score){state='over';return}
 win=a.score>b.score?a:b;
 players.forEach(q=>{if(q!==win)q.hide=true});
 win.alive=true;win.lives=Math.max(1,win.lives);win.inv=0;win.fx=null;snap(win);
 fright=1e9;phase=null;winT=0;parts=[];
 dots=M.map(r=>r.map(h=>h==='.'?1:h==='o'?2:0));left=dots.flat().filter(Boolean).length;
 ghosts.forEach(h=>{h.gone=false;h.eaten=false;h.x=h.sx;h.y=h.sy;h.dx=h.dy=0;h.wait=0});
 state='win';
}
function bfs(c0,r0,gT=true,block=null){
 const key=(c,r)=>r*W+c,seen=new Set([key(c0,r0)]),q=[];
 const gt=new Set(ghosts.filter(h=>!h.gone&&!h.eaten).map(h=>key(col(h),Math.round(h.y/T))));
 const nxt=(c,r,d)=>[((c+d[0])%W+W)%W,r+d[1]];
 for(const d of D4)if(!wall(c0+d[0],r0+d[1])){const[c,r]=nxt(c0,r0,d);if(block&&block.has(key(c,r)))continue;q.push([c,r,d]);seen.add(key(c,r))}
 while(q.length){
  const[c,r,d0]=q.shift();
  if(dots[r][c]||(gT&&gt.has(key(c,r))))return d0;
  for(const d of D4)if(!wall(c+d[0],r+d[1])){const[nc,nr]=nxt(c,r,d),k=key(nc,nr);if(!seen.has(k)&&!(block&&block.has(k))){seen.add(k);q.push([nc,nr,d0])}}
 }
 return[0,0];
}
const hue=(a=1)=>'hsla('+(frame*6%360)+',100%,60%,'+a+')';
function burst(x,y,c,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=.5+Math.random()*2.5;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:20+Math.random()*15,c})}}
function updParts(){parts.forEach(q=>{q.x+=q.vx;q.y+=q.vy;q.l--});parts=parts.filter(q=>q.l>0);pickups.forEach(q=>q.life--);pickups=pickups.filter(q=>q.life>0)}
function winUpdate(){
 const p=win;
 ghosts.forEach(moveGhost);updParts();
 if(left<=0&&ghosts.every(h=>h.gone)){if(++winT>80)state='over';return}
 if(al(p)){const d=bfs(col(p),Math.round(p.y/T));p.dx=d[0];p.dy=d[1];p.cs=6}
 if(p.dx||p.dy)p.faceTo=Math.atan2(p.dy,p.dx);
 p.x+=p.dx*p.cs;p.y+=p.dy*p.cs;wrap(p);
 const px=p.x+T/2,py=p.y+T/2,pc=col(p),pr=Math.round(p.y/T);
 for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){
  const rr=pr+dr,cc=((pc+dc)%W+W)%W;
  if(rr<0||rr>=H||dc*dc+dr*dr>5)continue;
  if(dots[rr][cc]){dots[rr][cc]=0;left--;addPickup(cc*T+T/2,rr*T+T/2,10,hue())}
 }
 collectFruit(p);
 for(const h of ghosts)if(!h.gone&&!h.eaten&&Math.hypot(p.x-h.x,p.y-h.y)<44){h.gone=true;burst(h.x+T/2,h.y+T/2,'#fff',26)}
 if(frame%2===0)parts.push({x:px,y:py,vx:(Math.random()-.5)*1.5,vy:(Math.random()-.5)*1.5,l:30,c:hue()});
}
function autoSteer(p){
 if(!al(p))return;
 const c=col(p),r=Math.round(p.y/T);
 const safe=fright>0||hasFx(p,'hunter')||hasFx(p,'shield');
 const live=ghosts.filter(h=>!h.eaten&&!h.gone);
 let d;
 if(safe)d=bfs(c,r,true);
 else{
  const block=new Set();
  for(const h of live){const hc=col(h),hr=Math.round(h.y/T);
   for(let dc=-2;dc<=2;dc++)for(let dr=-2;dr<=2;dr++)if(Math.abs(dc)+Math.abs(dr)<=2)block.add((hr+dr)*W+(((hc+dc)%W)+W)%W)}
  block.delete(r*W+c);
  d=bfs(c,r,false,block);
  if(!d[0]&&!d[1]){
   let best=-1;
   for(const q of D4)if(!wall(c+q[0],r+q[1])){
    const m=Math.min(999,...live.map(h=>Math.hypot((c+q[0])*T-h.x,(r+q[1])*T-h.y)));
    if(m>best){best=m;d=q}
   }
  }
 }
 p.nx=d[0];p.ny=d[1];
}
function cardUpdate(){
 const p=players[turn];
 if(phase==='act'){
  p.fx.t=phT;autoSteer(p);movePlayer(p);if(p.inv>0)p.inv--;
  ghosts.forEach(moveGhost);if(fright>0)fright--;
  collide([p]);
  if(left<=0||!players.some(q=>q.alive)){beginEnd();return}
  if(--phT<=0){p.fx=null;players.forEach(snap);turn=1-turn;startTurn()}
  return;
 }
 players.forEach(q=>{if(q.alive)wander(q)});
 ghosts.forEach(moveGhost);if(fright>0)fright--;
 if(phase==='pick'){if(--phT<=0)choose(Math.random()*4|0)}
 else if(--phT<=0){phase='act';phT=600;players.forEach(snap);p.fx={...hand[pick],t:600}}
}
function update(){
 if(state==='win')return winUpdate();
 if(updateHit())return;
 updateFruit();updParts();
 if(mode==='card')return cardUpdate();
 players.forEach(p=>{if(p.alive){movePlayer(p);if(p.inv>0)p.inv--}});
 ghosts.forEach(moveGhost);if(fright>0)fright--;
 collide(players);
 if(left<=0||!players.some(p=>p.alive))beginEnd();
}

function txt(s,x,y,sz,c,a='center'){g.font='bold '+sz+'px "Courier New",monospace';g.fillStyle=c;g.textAlign=a;g.fillText(s,x,y)}
function sprite(sheet,sx,sy,sw,sh,x,y,w,h){
 if(!sheet||!sheet.complete||!sheet.naturalWidth)return false;
 g.drawImage(sheet,sx,sy,sw,sh,x,y,w,h);
 return true;
}
function bgFx(){
 if(themeKey!=='volcano')return;
 const y1=HUD+H*T,rg=g.createLinearGradient(0,y1-130,0,y1);
 rg.addColorStop(0,'rgba(255,60,10,0)');rg.addColorStop(1,'rgba(255,70,10,.38)');
 g.fillStyle=rg;g.fillRect(0,y1-130,cv.width,130);
}
function drawAmb(){
 amb.forEach(a=>{
  if(themeKey==='christmas'){a.y+=a.v*.6;a.x+=Math.sin(a.p+frame*.02)*.4;if(a.y>H*T)a.y=-4;g.fillStyle='rgba(255,255,255,.8)'}
  else{a.y-=a.v;a.x+=Math.sin(a.p+frame*.05)*.5;if(a.y<-4)a.y=H*T;g.fillStyle='rgba(255,'+(110+a.r*30|0)+',40,.75)'}
  g.beginPath();g.arc(a.x,a.y+HUD,a.r,0,7);g.fill();
 });
}
function drawParts(){
 parts.forEach(q=>{g.globalAlpha=Math.max(0,q.l/30);g.fillStyle=q.c;g.fillRect(q.x-2,q.y+HUD-2,4,4)});
 pickups.forEach(q=>{
  const progress=1-q.life/42;
  g.globalAlpha=Math.min(1,q.life/12);
  g.fillStyle=q.color;
  g.font='bold 11px "Courier New",monospace';
  g.textAlign='center';
  g.shadowColor=q.color;g.shadowBlur=8;
  g.fillText('+'+q.value,q.x,q.y+HUD-progress*15);
  g.shadowBlur=0;
 });
 g.globalAlpha=1;
}
function unicorn(cx,cy,p){
 const f=p.hf;
 ['#ff5b8a','#ffd54a','#5bd0ff'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(cx-f*(8+i*.5),cy-7+i*5,3.6,0,7);g.fill()});
 g.fillStyle='#ff5b8a';g.beginPath();g.arc(cx-f*11,cy+6,3,0,7);g.fill();
 g.fillStyle='#5bd0ff';g.beginPath();g.arc(cx-f*14,cy+9,2.6,0,7);g.fill();
 g.fillStyle=p.col;g.beginPath();g.moveTo(cx-f*2,cy-9);g.lineTo(cx-f*5,cy-15);g.lineTo(cx-f*7,cy-8);g.closePath();g.fill();
 g.fillStyle='#ffd54a';g.beginPath();g.moveTo(cx+f*2,cy-9);g.lineTo(cx+f*8,cy-7);g.lineTo(cx+f*9,cy-19);g.closePath();g.fill();
 g.strokeStyle='#fff3b0';g.lineWidth=1;g.beginPath();g.moveTo(cx+f*4,cy-11);g.lineTo(cx+f*7,cy-11);g.stroke();
 g.fillStyle='#000';g.beginPath();g.arc(cx+f,cy-3,1.8,0,7);g.fill();
 g.fillStyle='#fff';g.fillRect(cx+f-1,cy-4.5,1,1);
 if(frame%40<20){g.fillStyle='#fff';g.fillRect(cx+f*14,cy-14,2,2);g.fillRect(cx+f*13,cy-13,4,1)}
}
function hat(cx,cy){
 g.fillStyle='#d9322b';g.beginPath();g.moveTo(cx-9,cy-5);g.lineTo(cx+3,cy-17);g.lineTo(cx+9,cy-4);g.closePath();g.fill();
 g.fillStyle='#fff';g.fillRect(cx-10,cy-7,20,4);g.beginPath();g.arc(cx+3,cy-18,3,0,7);g.fill();
}
function flame(cx,cy){
 const f=Math.sin(frame*.3)*2;
 g.fillStyle='#ffe14d';
 [[-6,6],[0,10],[6,6]].forEach(([dx,h])=>{g.beginPath();g.moveTo(cx+dx-3,cy-8);g.lineTo(cx+dx,cy-8-h-f);g.lineTo(cx+dx+3,cy-8);g.closePath();g.fill()});
}
function drawWalls(){
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){
  const h=M[r][c],x=c*T,y=r*T+HUD,d=dots[r][c],cx=x+T/2,cy=y+T/2;
  if(h==='#'){
   g.fillStyle=TH.wf;g.fillRect(x+1,y+1,T-2,T-2);
   if(themeKey==='volcano'){g.strokeStyle='rgba(255,90,30,'+(.18+.08*Math.sin(frame*.07+r+c))+')';g.lineWidth=6;g.strokeRect(x+3,y+3,T-6,T-6)}
   g.strokeStyle=(r+c)%2?TH.ws2:TH.ws;g.lineWidth=2;g.strokeRect(x+3,y+3,T-6,T-6);
  }else if(h==='-'){g.fillStyle=TH.door;g.fillRect(x,y+T/2-2,T,4)}
  if(d===1){
   g.fillStyle=TH.dot;
   if(themeKey==='classic')g.fillRect(cx-2,cy-2,4,4);else{g.beginPath();g.arc(cx,cy,2.5,0,7);g.fill()}
  }else if(d===2){
   if(themeKey==='christmas'){g.fillStyle='#e0372e';g.beginPath();g.arc(cx,cy+1,6,0,7);g.fill();g.fillStyle='#ffd54a';g.fillRect(cx-2,cy-7,4,3);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(cx-3,cy-2,2,2)}
   else if(themeKey==='volcano'){const rg=g.createRadialGradient(cx,cy,1,cx,cy,9);rg.addColorStop(0,'#fff3b0');rg.addColorStop(.5,'#ff7a1a');rg.addColorStop(1,'rgba(255,60,10,0)');g.fillStyle=rg;g.beginPath();g.arc(cx,cy,8+Math.sin(frame*.15)*1.5,0,7);g.fill()}
   else if(frame%30<22){g.fillStyle=TH.dot;g.beginPath();g.arc(cx,cy,6,0,7);g.fill()}
  }
 }
 if(fruit){
  const pulse=1+Math.sin(frame*.22)*.08;
  const size=20*pulse,x=fruit.x+T/2,y=fruit.y+T/2+HUD;
  const sources=[[0,0],[1,0],[2,0],[0,1]];
  const[sx,sy]=sources[fruit.type]||sources[0];
  if(!sprite(sheets.fruit,sx*384,sy*384,384,384,x-size/2,y-size/2,size,size)){
   txt(['🍓','🍊','🍎','🍉'][fruit.type]||'🍓',x,y+5,16,'#fff');
  }
 }
}
function drawPlayer(p){
 if((!p.alive&&!p.hit)||p.hide||(!p.hit&&p.inv&&frame%10<5))return;
 if(p.dx)p.hf=p.dx>0?1:-1;
 const cx=p.x+T/2,cy=p.y+T/2+HUD,m=0.05+0.3*Math.abs(Math.sin(frame*0.25));
 const idle=mode==='card'&&state==='play'&&(phase!=='act'||players[turn]!==p);
 const turnDelta=Math.atan2(Math.sin(p.faceTo-p.face),Math.cos(p.faceTo-p.face));
 p.face+=turnDelta*.24;
 g.globalAlpha=idle?0.55:1;
 if(p.fx){g.strokeStyle=p.fx.c;g.lineWidth=2;g.beginPath();g.arc(cx,cy,13,0,7);g.stroke()}
 const vic=p===win&&(state==='win'||state==='over');
 if(vic){
  const rg=g.createRadialGradient(cx,cy,4,cx,cy,34+4*Math.sin(frame*.2));
  rg.addColorStop(0,'rgba(255,255,255,.9)');rg.addColorStop(.35,hue(.5));rg.addColorStop(1,hue(0));
  g.fillStyle=rg;g.beginPath();g.arc(cx,cy,40,0,7);g.fill();
  g.strokeStyle=hue(1-(frame%60)/60);g.lineWidth=3;g.beginPath();g.arc(cx,cy,(frame%60)*1.1,0,7);g.stroke();
  g.shadowColor=hue(1);g.shadowBlur=20;
 }
 if(p.av==='uni'){
  g.save();
  const scale=p.hit?Math.max(.08,p.hit/32):1;
  g.translate(cx,cy);g.scale(scale,scale);g.translate(-cx,-cy);
  g.fillStyle=p.col;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,10,p.face+m,p.face+Math.PI*2-m);g.closePath();g.fill();
  g.shadowBlur=0;unicorn(cx,cy,p);g.restore();
 }else{
  const scale=p.hit?Math.max(.08,p.hit/32):1;
  const mouth=p.hit?2:(p.dx||p.dy?[0,1,2,1][Math.floor(frame/4)%4]:2);
  g.save();g.translate(cx,cy);g.rotate(p.face);
  const drawn=sprite(sheets.pacman,mouth*384,0,384,384,-13*scale,-13*scale,26*scale,26*scale);
  g.restore();
  if(!drawn){
   g.save();g.translate(cx,cy);g.rotate(p.face);
   g.fillStyle=p.col;g.beginPath();g.moveTo(0,0);g.arc(0,0,10,m,m+Math.PI*2-m*2);g.closePath();g.fill();g.restore();
  }
 }
 g.shadowBlur=0;
 if(themeKey==='christmas'&&!p.hit)hat(cx,cy);
 if(p.hit>10&&sheets.collision&&sheets.collision.complete){
  g.globalAlpha=Math.min(1,(p.hit-10)/10);
  sprite(sheets.collision,288,0,288,256,cx-20,cy-20,40,36);
 }
 g.globalAlpha=1;
}
function drawGhost(h){
 if(h.gone)return;
 const cx=h.x+T/2,cy=h.y+T/2+HUD;
 const angle=h.dx||h.dy?Math.atan2(h.dy,h.dx):0;
 if(h.eaten){
  g.save();g.translate(cx,cy);g.rotate(angle);
  const eyesDrawn=sprite(sheets.powerups,2*384,384,384,384,-13,-9,26,18);
  g.restore();
  if(eyesDrawn)return;
  g.fillStyle='#fff';g.fillRect(cx-7,cy-4,5,7);g.fillRect(cx+2,cy-4,5,7);
  g.fillStyle='#14308f';g.fillRect(cx-6+Math.sign(h.dx),cy-2+Math.sign(h.dy),2,3);g.fillRect(cx+3+Math.sign(h.dx),cy-2+Math.sign(h.dy),2,3);
  return;
 }
 const f=fright>0,fl=f&&fright<120&&frame%12<6;
 const walkFrame=Math.floor(frame/9)%3;
 const directional=sheets.ghostDirections;
 if(!f&&directional&&directional.complete&&directional.naturalWidth){
  const direction=h.dy<0?0:h.dy>0?1:h.dx<0?2:3;
  const tint={classic:['0deg','320deg','180deg'],christmas:['120deg','0deg','45deg'],volcano:['10deg','25deg','50deg']}[themeKey][h.i];
  g.save();g.translate(cx,cy);g.filter='hue-rotate('+tint+')';
  sprite(directional,243+walkFrame*242,direction*192,182,192,-14,-13,28,26);
  g.filter='none';g.restore();
  return;
 }
 const source=sheets[f?'ghostStates':'ghostWalk'];
 const sourceW=288,sourceH=f?192:256,sourceCol=f?Math.floor(frame/12)%4:h.i,sourceRow=f?1:walkFrame;
 if(source&&source.complete&&source.naturalWidth){
  g.save();g.translate(cx,cy);g.rotate(angle);
  g.filter=fl?'brightness(0) invert(1)':'none';
  sprite(source,sourceCol*sourceW,sourceRow*sourceH,sourceW,sourceH,-14,-13,28,26);
  g.filter='none';g.restore();
  if(fl){g.strokeStyle='#fff';g.globalAlpha=.75;g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,13,0,7);g.stroke();g.globalAlpha=1}
  return;
 }
 const x=h.x,y=h.y+HUD;
 g.fillStyle=f?(fl?'#fff':TH.fr):TH.gc[h.i];
 g.beginPath();g.arc(x+T/2,y+T/2,10,Math.PI,0);g.lineTo(x+T/2+10,y+T/2+10);
 for(let i=0;i<4;i++)g.lineTo(x+T/2+10-(i+0.5)*5,y+T/2+(i%2?10:6));
 g.lineTo(x+T/2-10,y+T/2+10);g.closePath();g.fill();
 g.fillStyle='#fff';g.fillRect(x+6,y+8,4,5);g.fillRect(x+14,y+8,4,5);
 g.fillStyle='#000';g.fillRect(x+7+h.dx,y+10+h.dy,2,3);g.fillRect(x+15+h.dx,y+10+h.dy,2,3);
 if(!f){if(themeKey==='christmas')hat(x+T/2,y+T/2);else if(themeKey==='volcano')flame(x+T/2,y+T/2)}
}
function draw(){
 g.fillStyle=TH.bg;g.fillRect(0,0,cv.width,cv.height);
 g.imageSmoothingEnabled=false;
 if(!players||state==='idle')return;
 const hy=HUD/2+7;
 if(state==='win')txt('VICTORY LAP!',cv.width/2,hy,20,win.col);
 else if(fright)txt('POWER!',cv.width/2,hy,20,'#4ff0ff');
 else txt(mode==='card'?'CARD MODE':'PAC-DUEL',cv.width/2,hy,16,'#aab');
 bgFx();drawWalls();ghosts.forEach(drawGhost);players.forEach(drawPlayer);drawAmb();drawParts();
 if(state==='over'){
  const my=HUD+H*T/2;
  g.fillStyle='rgba(0,0,0,.78)';g.fillRect(0,my-90,cv.width,180);
  const[a,b]=players,d=a.score===b.score,w=a.score>b.score?a:b;
  txt(d?'IT’S A DRAW!':w.name.toUpperCase()+' WINS!',cv.width/2,my-30,28,d?'#fff':w.col);
  txt(a.score+'  –  '+b.score,cv.width/2,my+8,22,'#f2f2ff');
  txt('ENTER rematch · ESC menu',cv.width/2,my+50,15,'#4ff0ff');
 }
}

  /* ---- panel snapshot for React ---- */
  function view() {
    if (state === "idle" || !players) return null;
    const card = mode === "card", p = players[turn], [a, b] = players;
    const live = card && state === "play" && !!phase;
    let msg = "";
    if (card) {
      if (live) msg = phase === "pick" ? p.name.toUpperCase() + " – PICK A CARD (" + Math.ceil(phT / 60) + ")" : phase === "reveal" ? p.name.toUpperCase() + " DREW " + hand[pick].n + "!" : p.name.toUpperCase() + ": " + p.fx.n + " " + Math.ceil(phT / 60) + "s – auto-steering";
      else if (state === "win") msg = win.name.toUpperCase() + " – VICTORY LAP!";
      else msg = a.score === b.score ? "IT’S A DRAW!" : (a.score > b.score ? a : b).name.toUpperCase() + " WINS!";
    }
    return {
      mode, state, live, phase, pick, turn, msg, msgCol: live ? p.col : "#fff",
      hint: live && phase === "pick" ? "Press 1–4 or tap a card" : "",
      hand: live ? hand.map(h => ({ id: h.id, n: h.n, d: h.d, c: h.c })) : [],
      players: players.map((q, i) => ({ name: q.name, score: q.score, lives: q.lives, alive: q.alive, col: q.col, fx: q.fx ? q.fx.n : "", fxT: q.fx ? Math.ceil(q.fx.t / 60) : 0, fxC: q.fx ? q.fx.c : "", act: card && state === "play" && turn === i })),
    };
  }
  function emit() {
    const v = view(), s = JSON.stringify(v);
    if (s !== sig) { sig = s; hooks.onView(v); }
    const fr = state === "play" && mode === "card" && phase ? (phase === "pick" ? phT / PICK : phase === "act" ? phT / 600 : 0) : 0;
    const fw = (Math.max(0, Math.min(1, fr)) * 100).toFixed(1) + "%";
    if (fw !== lastFill) { lastFill = fw; hooks.onFill(fw); }
  }

  function loop(t) {
    acc += Math.min(100, t - last); last = t;
    while (acc >= 16.67) { frame++; if (state === "play" || state === "win") update(); acc -= 16.67; }
    draw(); emit();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  /* ---- public API ---- */
  return {
    setTheme,
    getState: () => state,
    start(m, c) { mode = m; cfg = c; cv.width = W * T; cv.height = H * T + HUD; swipes.clear(); init(); state = "play"; sig = ""; lastFill = ""; },
    stop() { state = "idle"; swipes.clear(); sig = ""; },
    choose,
    key(k) {
      if (state !== "play") return;
      if (mode === "card") { if (phase === "pick") { const i = "1234".indexOf(k); if (k.length === 1 && i >= 0) choose(i); } return; }
      const A = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }, B = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
      if (A[k]) { players[0].nx = A[k][0]; players[0].ny = A[k][1]; }
      if (B[k]) { players[1].nx = B[k][0]; players[1].ny = B[k][1]; }
    },
    pDown(e) {
      if (e.pointerType === "mouse" || state !== "play" || mode !== "normal") return;
      const t = e.currentTarget, r = t.getBoundingClientRect(), y = (e.clientY - r.top) * cv.height / r.height;
      if (y < HUD || y > HUD + H * T) return;
      swipes.set(e.pointerId, { x: e.clientX, y: e.clientY, pl: e.clientX < r.left + r.width / 2 ? 0 : 1 });
      t.setPointerCapture(e.pointerId);
    },
    pMove(e) {
      const s = swipes.get(e.pointerId); if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.hypot(dx, dy) < 20) return;
      const p = players && players[s.pl]; if (!p || !p.alive) return;
      if (Math.abs(dx) > Math.abs(dy)) { p.nx = Math.sign(dx); p.ny = 0; } else { p.nx = 0; p.ny = Math.sign(dy); }
      s.x = e.clientX; s.y = e.clientY;
    },
    pEnd(e) { swipes.delete(e.pointerId); },
    destroy() {
      cancelAnimationFrame(raf);
      swipes.clear();
      Object.values(sheets).forEach(image => {
        image.onload = null;
        image.onerror = null;
        image.removeAttribute("src");
      });
      amb = []; parts = []; pickups = []; players = null; ghosts = null; dots = null; hand = [];
      g.clearRect(0, 0, cv.width, cv.height);
      cv.width = 0;
      cv.height = 0;
    },
  };
}

/* ---------------- React component ---------------- */
export default function PacDuel() {
  const cvRef = useRef(null), engRef = useRef(null), fillRef = useRef(null);
  const [screen, setScreen] = useState("splash");
  const [themeKey, setThemeKey] = useState("classic");
  const [mode, setMode] = useState("normal");
  const [cfg, setCfg] = useState({ n: ["Player 1", "Player 2"], c: [C[0], C[1]], a: ["pac", "pac"] });
  const [names, setNames] = useState(["Player 1", "Player 2"]);
  const [view, setView] = useState(null);
  const [vp, setVp] = useState(() => ({ w: typeof window === "undefined" ? 1280 : window.innerWidth, h: typeof window === "undefined" ? 800 : window.innerHeight }));

  const live = useRef({});
  live.current = { screen, mode, cfg, names };

  useEffect(() => {
    const eng = createEngine(cvRef.current, {
      onView: setView,
      onFill: (w) => { if (fillRef.current) fillRef.current.style.width = w; },
    });
    engRef.current = eng;
    return () => eng.destroy();
  }, []);

  useEffect(() => {
    if (engRef.current) engRef.current.setTheme(themeKey);
  }, [themeKey]);

  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const startGame = useCallback((m) => {
    setMode(m); setScreen("game");
    engRef.current.start(m, live.current.cfg);
  }, []);
  const leave = useCallback(() => {
    engRef.current.stop(); setView(null); setScreen("menu");
  }, []);
  const continueInfo = useCallback(() => {
    const n = [0, 1].map((i) => live.current.names[i].trim() || "Player " + (i + 1));
    setCfg((o) => ({ ...o, n })); setScreen("theme");
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      const L = live.current;
      if (e.target && e.target.tagName === "INPUT") { if (e.key === "Enter" && L.screen === "info") continueInfo(); return; }
      const k = e.key.toLowerCase();
      if (L.screen === "game" && ARROWS.includes(k)) e.preventDefault();
      if (L.screen === "splash") { setScreen("info"); return; }
      if (L.screen !== "game") return;
      const st = engRef.current.getState();
      if (st === "over") { if (k === "enter") startGame(L.mode); if (k === "escape") leave(); return; }
      if (k === "escape") { leave(); return; }
      engRef.current.key(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [continueInfo, leave, startGame]);

  /* ---- responsive sizing ---- */
  const inGame = screen === "game";
  const stk = vp.w < 760 || vp.w / vp.h < 1.05, pad = 12, gap = 18;
  let w;
  if (!inGame) w = Math.min(vp.w - pad * 2, (vp.h - pad * 2) * AR);
  else if (stk) w = Math.min(vp.w - pad * 2, vp.h * (mode === "card" ? 0.54 : 0.66) * AR);
  else w = Math.min(vp.w - pad * 2 - gap - 340, (vp.h - pad * 2) * AR);
  w = Math.max(280, Math.floor(w));
  const zoom = String((w / (W * T)).toFixed(3));
  const sideW = stk ? Math.max(w, Math.min(vp.w - pad * 2, 520)) : undefined;

  const TH = THEMES[themeKey];
  const vars = { "--bg": TH.ui, "--ac": TH.ac, "--cy": TH.cy, "--bd": TH.bd, "--pn": TH.pn };
  const noFocus = (e) => e.preventDefault();
  const pickColor = (i, c) => setCfg((o) => { const cc = [...o.c]; if (cc[1 - i] === c) cc[1 - i] = cc[i]; cc[i] = c; return { ...o, c: cc }; });
  const pickAvatar = (i, k) => setCfg((o) => { const a = [...o.a]; a[i] = k; return { ...o, a }; });
  const scr = { zoom };

  return (
    <div className="pd-root" style={vars}>
      <style>{CSS}</style>
      <div className={"pd-app" + (stk ? " stk" : "")}>
        <div className="pd-stage" style={{ width: w }}>
          <canvas
            ref={cvRef} className="pd-cv"
            onPointerDown={(e) => engRef.current && engRef.current.pDown(e)}
            onPointerMove={(e) => engRef.current && engRef.current.pMove(e)}
            onPointerUp={(e) => engRef.current && engRef.current.pEnd(e)}
            onPointerCancel={(e) => engRef.current && engRef.current.pEnd(e)}
          />

          {screen === "splash" && (
            <div className="scr" style={scr} onClick={() => setScreen("info")}>
              <h1>PAC-DUEL</h1><p>2 PLAYER PAC-MAN</p>
              <div className="run"><span>🟡 · · · 👻👻👻</span></div>
              <p className="blink">PRESS ANY KEY OR TAP TO START</p>
            </div>
          )}

          {screen === "info" && (
            <div className="scr" style={scr}>
              <h2>PLAYER INFO</h2>
              {[0, 1].map((i) => (
                <React.Fragment key={i}>
                  <p>Player {i + 1} · {i ? "Arrow keys" : "W A S D"} (normal mode)</p>
                  <input maxLength={10} value={names[i]} aria-label={"Player " + (i + 1) + " name"}
                    onChange={(e) => setNames((o) => o.map((v, j) => (j === i ? e.target.value : v)))} />
                  <div className="sws">
                    {C.map((c) => (
                      <button key={c} className={"sw" + (cfg.c[i] === c ? " on" : "")} style={{ background: c }} aria-label="colour" onClick={() => pickColor(i, c)} />
                    ))}
                  </div>
                  <div className="sws">
                    {[["pac", "🟡 Pac-Man"], ["uni", "🦄 Unicorn"]].map(([k, l]) => (
                      <button key={k} className={"tg" + (cfg.a[i] === k ? " on" : "")} onClick={() => pickAvatar(i, k)}>{l}</button>
                    ))}
                  </div>
                </React.Fragment>
              ))}
              <button className="b" onClick={continueInfo}>CONTINUE</button>
            </div>
          )}

          {screen === "theme" && (
            <div className="scr" style={scr}>
              <h2>CHOOSE A THEME</h2>
              <button className="b" onClick={() => { setThemeKey("classic"); setScreen("menu"); }}>🟡 CLASSIC ARCADE</button>
              <button className="b" onClick={() => { setThemeKey("christmas"); setScreen("menu"); }}>🎄 CHRISTMAS</button>
              <button className="b" onClick={() => { setThemeKey("volcano"); setScreen("menu"); }}>🌋 VOLCANO</button>
            </div>
          )}

          {screen === "menu" && (
            <div className="scr" style={scr}>
              <h1 style={{ fontSize: 36 }}>MAIN MENU</h1>
              <p>{cfg.n[0] + "  vs  " + cfg.n[1]}</p>
              <button className="b" onClick={() => startGame("normal")}>NORMAL MODE</button>
              <button className="b" onClick={() => startGame("card")}>CARD MODE</button>
              <button className="b" onClick={() => setScreen("how")}>HOW TO PLAY</button>
              <button className="b" onClick={() => setScreen("theme")}>CHANGE THEME</button>
              <button className="b" onClick={() => setScreen("info")}>EDIT PLAYERS</button>
            </div>
          )}

          {screen === "how" && (
            <div className="scr" style={scr}>
              <h2>HOW TO PLAY</h2>
              <div className="card"><b>Normal:</b> both players race through one maze (touch: swipe on your half of the screen). Dots = 10, power pellets = 50, blue ghosts = 200. 3 lives each.</div>
              <div className="card"><b>Card mode:</b> take turns. On your turn pick a face-down card (press 1–4 or tap it). The result flips and decides how your Pac-Man performs for 10 seconds, and then it steers itself. All you do is pick a card. Between turns both Pac-Men wander idly.<br />TURBO · SLUGGISH · DOUBLE POINTS · SHIELD · HUNTER</div>
              <div className="card"><b>Winner:</b> highest score wins, then the board refills and they take a glowing, super-powered victory lap, devouring every snack and ghost in their path.</div>
              <p>Esc during a match returns to the menu.</p>
              <button className="b" onClick={() => setScreen("menu")}>BACK</button>
            </div>
          )}
        </div>

        {inGame && view && (
          <aside className="pd-side" style={sideW ? { width: sideW } : undefined} aria-label="Match panel">
            <div className="pd-pl-row">
              {view.players.map((p, i) => (
                <div key={i} className={"pl" + (p.act ? " act" : "")} style={{ borderColor: p.col }}>
                  <div className="pn" style={{ color: p.col }}>{(p.act ? "▶ " : "") + p.name.toUpperCase()}</div>
                  <div className="ps">{p.score}</div>
                  <div className="pv" style={{ color: p.col }}>{p.alive ? "♥".repeat(p.lives) : "OUT"}</div>
                  <div className="pf" style={{ color: p.fxC || undefined }}>{p.fx ? p.fx + " " + p.fxT + "s" : ""}</div>
                </div>
              ))}
            </div>

            {view.mode === "card" ? (
              <div className="pd-card-box">
                <div className="msg" style={{ color: view.msgCol }}>{view.msg}</div>
                <div className="bar"><i ref={fillRef} /></div>
                {view.live && (
                  <div className="cards">
                    {view.hand.map((h, k) => {
                      const ch = view.pick === k, rev = view.phase !== "pick" && ch, p = view.players[view.turn];
                      return (
                        <button
                          key={h.id} type="button" disabled={view.phase !== "pick"}
                          className={"cd" + (rev ? " rev" : "") + (view.pick != null && !ch ? " dim" : "")}
                          style={rev ? { background: h.c, borderColor: "#fff", color: "#000" } : { borderColor: p.col, color: p.col }}
                          aria-label={rev ? h.n + " – " + h.d : "Card " + (k + 1)}
                          onMouseDown={noFocus} onClick={() => engRef.current.choose(k)}
                        >
                          {rev ? (<><span className="cn">{h.n}</span><span>{h.d}</span></>) : <span className="num">{k + 1}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="hint">{view.hint}</div>
              </div>
            ) : (
              <div className="pd-norm">
                <div className="ctl"><b>Player 1</b> · W A S D</div>
                <div className="ctl"><b>Player 2</b> · Arrow keys</div>
                <div className="ctl"><b>Touch</b> · swipe on your half of the board</div>
              </div>
            )}

            <div className="pd-btns">
              {view.state === "over" && <button className="b" onMouseDown={noFocus} onClick={() => startGame(mode)}>REMATCH</button>}
              <button className="b" onMouseDown={noFocus} onClick={leave}>MENU</button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

const CSS = `
.pd-root{--tx:#f2f2ff;min-height:100svh;background:var(--bg);color:var(--tx);font-family:"Courier New",monospace;display:flex;align-items:center;justify-content:center;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
.pd-app{display:flex;gap:18px;padding:12px;box-sizing:border-box;width:100%;align-items:stretch;justify-content:center}
.pd-app.stk{flex-direction:column;align-items:center}
.pd-stage{position:relative;flex:none;max-width:100%}
.pd-cv{width:100%;height:auto;display:block;background:#000;touch-action:none}
.pd-root .scr{position:absolute;inset:0;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:16px;box-sizing:border-box}
.pd-root h1{margin:0;font-size:46px;color:var(--ac);letter-spacing:3px;text-shadow:0 0 14px var(--ac)}
.pd-root h2{margin:0;color:var(--cy)}
.pd-root p{margin:0;color:#aab}
.pd-root button.b{font:bold 18px "Courier New",monospace;color:var(--tx);background:var(--pn);border:2px solid var(--bd);border-radius:10px;padding:12px 18px;width:280px;cursor:pointer}
.pd-root button.b:hover,.pd-root button.b:focus{background:var(--bd);outline:none}
.pd-root input{font:bold 18px "Courier New",monospace;width:240px;padding:8px;text-align:center;background:var(--pn);color:var(--tx);border:2px solid var(--bd);border-radius:8px}
.pd-root .sws{display:flex;gap:8px}
.pd-root .sw{width:34px;height:34px;border-radius:50%;border:3px solid transparent;cursor:pointer}
.pd-root .sw.on{border-color:#fff}
.pd-root .tg{font:bold 13px "Courier New",monospace;padding:6px 10px;border-radius:8px;border:2px solid var(--bd);background:var(--pn);color:var(--tx);cursor:pointer}
.pd-root .tg.on{background:var(--bd)}
.pd-root .run{font-size:34px;white-space:nowrap;width:100%;overflow:hidden}
.pd-root .run span{display:inline-block;animation:pd-go 4s linear infinite}
@keyframes pd-go{from{transform:translateX(-160px)}to{transform:translateX(480px)}}
.pd-root .blink{animation:pd-bl 1s steps(2) infinite;color:var(--cy)}
@keyframes pd-bl{50%{opacity:0}}
.pd-root .card{border:1px solid var(--bd);border-radius:10px;padding:10px 14px;text-align:left;font-size:13px;color:#cde}
.pd-side{flex:1 1 340px;min-width:0;max-width:600px;display:flex;flex-direction:column;gap:12px;font-size:clamp(14px,min(2vw,2.4vh),24px)}
.stk .pd-side{flex:none;font-size:15px}
.pd-pl-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pd-side .pl{border:3px solid;border-radius:14px;padding:.6em .8em;background:var(--pn);min-width:0}
.pd-side .pl.act{box-shadow:0 0 18px var(--bd)}
.pd-side .pn{font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pd-side .ps{font-size:2.4em;font-weight:bold;line-height:1.1;color:var(--tx)}
.pd-side .pv{font-size:1.25em;line-height:1.2}
.pd-side .pf{font-size:.85em;font-weight:bold;min-height:1.2em}
.pd-card-box{display:flex;flex-direction:column;gap:10px;flex:1;min-height:0}
.stk .pd-card-box{flex:none}
.pd-side .msg{font-size:1.2em;font-weight:bold;text-align:center;min-height:1.3em}
.pd-side .bar{height:.7em;border-radius:99px;background:rgba(255,255,255,.14);overflow:hidden;flex:none}
.pd-side .bar i{display:block;height:100%;width:100%;background:var(--ac)}
.pd-side .cards{display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1;min-height:0}
.stk .pd-side .cards{grid-template-columns:repeat(4,1fr);flex:none}
.pd-side .cd{font:bold 1em "Courier New",monospace;border:3px solid var(--bd);border-radius:14px;background:var(--pn);color:var(--tx);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4em;padding:.4em;min-height:5.5em}
.stk .pd-side .cd{min-height:90px}
.pd-side .cd .num{font-size:3.4em;line-height:1}
.pd-side .cd .cn{font-size:1.3em}
.pd-side .cd.dim{opacity:.3}
.pd-side .cd:disabled{cursor:default}
.pd-side .hint{text-align:center;font-size:.9em;min-height:1.2em}
.pd-norm{display:flex;flex-direction:column;gap:10px;flex:1;justify-content:center}
.stk .pd-norm{flex:none}
.stk .pd-norm .ctl:nth-child(-n+2){display:none}
.pd-side .ctl{border:2px solid var(--bd);border-radius:12px;background:var(--pn);padding:.7em 1em;color:var(--tx)}
.pd-side .ctl b{color:var(--ac)}
.pd-btns{display:flex;gap:10px;flex:none}
.pd-root .pd-side button.b{width:auto;flex:1;font-size:1em;padding:.7em .5em}
`;