'use client';

import { useEffect, useRef } from 'react';
import { isSoundEnabled } from '@/lib/sound/beep';
import { createMovementDeck, createPlatformLayout } from './trophyClimbLogic.mjs';

const css = `
.tc-game,.tc-game *{box-sizing:border-box}
.tc-game{position:relative;z-index:1;width:100%;height:100%;min-height:0;overflow:hidden;background:#8dd8f3;color:#fff;font:bold 15px "Trebuchet MS",system-ui,sans-serif}
.tc-game button{min-height:42px;padding:9px 14px;border:2px solid #fff2c2;border-radius:9px;background:#f6c94b;color:#233b3d;font:inherit;cursor:pointer;touch-action:manipulation;box-shadow:0 3px 0 #92612e}
.tc-game button:hover{background:#ffdf72;transform:translateY(-1px)}
.tc-game button:active{transform:translateY(2px);box-shadow:0 1px 0 #92612e}
.tc-game button:focus-visible{outline:3px solid #fff;outline-offset:3px}
.tc-stage{position:absolute;inset:0;width:100%;height:100%}
.tc-canvas{display:block;width:100%;height:100%;border:0;touch-action:none;image-rendering:pixelated}
.tc-cards{position:absolute;z-index:2;bottom:max(14px,env(safe-area-inset-bottom));left:50%;display:flex;flex-direction:column;align-items:center;gap:7px;width:min(520px,calc(100% - 24px));max-width:calc(100% - 20px);padding:10px 14px;border:2px solid #ffe58a;border-radius:14px;background:#234b4a;box-shadow:0 5px 0 #173534;transform:translateX(-50%)}
.tc-turn-label{color:#ffe58a;font-size:13px;text-align:center}
.tc-turn-message{min-height:1em;color:#d9f3dc;font-size:12px;text-align:center}
.tc-cards[hidden],.tc-controls[hidden],.tc-result[hidden]{display:none}
.tc-hand{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));justify-content:center;gap:6px;width:100%}
.tc-hand button{position:relative;width:100%;min-width:0;height:60px;padding:2px;background:#f7f0d7;border:3px solid var(--card-color);border-radius:8px;color:#274545;font-family:Georgia,serif;font-size:clamp(20px,3vw,28px);box-shadow:0 3px 0 #173534}
.tc-hand button small{display:block;margin-top:3px;color:#607775;font:700 10px "Trebuchet MS",system-ui,sans-serif}
.tc-hand button.picked{background:#ffe58a;border-color:#fff}
.tc-hand button:disabled{cursor:default;color:#274545}
.tc-controls{position:absolute;inset:auto 0 max(12px,env(safe-area-inset-bottom));display:flex;justify-content:space-between;padding-inline:max(12px,env(safe-area-inset-left)) max(12px,env(safe-area-inset-right));pointer-events:none}
.tc-controls>div{display:flex;gap:5px;padding:5px;border:2px solid #fff2c2;border-radius:12px;background:#234b4a;box-shadow:0 4px 0 #173534;pointer-events:auto}
.tc-controls button{width:52px;height:52px;padding:0;color:#fff;font-size:20px}
.tc-controls .tc-red button{background:#d94b43}.tc-controls .tc-green button{background:#3b9c68}
.tc-result{position:absolute;inset:0;display:grid;place-items:center;padding:20px;pointer-events:none}
.tc-result-card{display:grid;justify-items:center;gap:14px;width:min(100%,420px);padding:28px;border:3px solid #ffe58a;border-radius:18px;background:#234b4a;box-shadow:0 8px 0 #173534;text-align:center;pointer-events:auto}
.tc-result-card h1{color:#ffe58a;font-size:clamp(30px,7vw,48px)}
.tc-result-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.tc-game-loading{display:grid;min-height:100dvh;place-items:center;background:#1d2b53;color:#fff;font:700 18px "Trebuchet MS",sans-serif}
@media(hover:hover) and (pointer:fine){.tc-controls{display:none}}
@media(min-width:1001px){.tc-cards{top:50%;right:max(12px,env(safe-area-inset-right));bottom:auto;left:auto;width:min(300px,25vw);transform:translateY(-50%)}.tc-hand{grid-template-columns:repeat(2,minmax(0,1fr))}.tc-hand button{height:70px}}
@media(max-width:480px){.tc-hand{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:720px){.tc-controls button{width:44px;height:48px}.tc-cards{bottom:max(8px,env(safe-area-inset-bottom));padding:7px}.tc-hand{gap:4px}}
`;

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 640;
const PLAYER_HEIGHT = 30;
const PALETTE = {
  skyTop: '#87d7f0',
  skyBottom: '#c4eff0',
  cloudShadow: '#9dcbd2',
  mountainFar: '#8bb8a4',
  mountainNear: '#6f9d83',
  foliage: '#477d62',
  foliageLight: '#70aa70',
  trunk: '#72513c',
  trunkLight: '#a16b46',
  earth: '#72513c',
  earthShadow: '#493b34',
  grass: '#50a85a',
  grassLight: '#8bd260',
  grassDark: '#347548',
  gold: '#ffd45c',
  goldLight: '#fff0a0',
  outline: '#243c42',
};

const DEFAULT_PLAYERS = [
  { name: 'Player 1', role: 'red' },
  { name: 'Player 2', role: 'green' },
];

export default function TrophyClimb({
  mode: initialMode = 'race',
  players: initialPlayers = DEFAULT_PLAYERS,
  onComplete,
  onMainMenu,
}) {
  const rootRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  const onMainMenuRef = useRef(onMainMenu);
  const initialModeRef = useRef(initialMode);
  const initialPlayersRef = useRef(initialPlayers);
  onCompleteRef.current = onComplete;
  onMainMenuRef.current = onMainMenu;

  useEffect(() => {
    const root = rootRef.current;
    const controller = new AbortController();
    const { signal } = controller;
    const cv = root.querySelector('#c');
    const g = cv.getContext('2d');
    const gameBackground = new Image();
    gameBackground.src = '/assets/games/trophy-climb/game-background.webp';
    const spriteSheets = {};
    ['red', 'purple', 'pink', 'green', 'blue'].forEach(role => {
      const image = new Image();
      image.src = `/assets/games/trophy-climb/${role}-climber-sheet.webp`;
      spriteSheets[role] = image;
    });
    const propsSheet = new Image();
    propsSheet.src = '/assets/games/trophy-climb/props-sheet.webp';
    const $ = id => root.querySelector('#' + id);
    const DEFAULT_GROUND = 580;
    const BACKGROUND_GROUND_RATIO = 700 / 768;
    function drawArtBackground(x,y,width,height) {
      const sourceWidth=gameBackground.naturalWidth;
      const sourceHeight=gameBackground.naturalHeight;
      const sourceRatio=sourceWidth/sourceHeight;
      const targetRatio=width/height;
      let cropX=0,cropY=0,cropWidth=sourceWidth,cropHeight=sourceHeight;
      if(sourceRatio>targetRatio){
        cropWidth=sourceHeight*targetRatio;
        cropX=(sourceWidth-cropWidth)/2;
      }else{
        cropHeight=sourceWidth/targetRatio;
        cropY=(sourceHeight-cropHeight)/2;
      }
      g.save();
      g.imageSmoothingEnabled=true;
      g.drawImage(gameBackground,cropX,cropY,cropWidth,cropHeight,x,y,width,height);
      g.restore();
    }
    let worldScale = 1, worldOffsetX = 0, worldOffsetY = 0;
    let worldWidth = WORLD_WIDTH, horizontalFactor = 1, groundY = DEFAULT_GROUND;
    let players, running = false, ac, wins = [0,0];
    let selectedPlayers = initialPlayersRef.current;
    let mode = initialModeRef.current;
    let plats = [], trophy;

    function getGroundY() {
      const sourceWidth = gameBackground.naturalWidth;
      const sourceHeight = gameBackground.naturalHeight;
      if (!sourceWidth || !sourceHeight) return DEFAULT_GROUND;

      const sourceRatio = sourceWidth / sourceHeight;
      const targetRatio = worldWidth / WORLD_HEIGHT;
      let cropY = 0, cropHeight = sourceHeight;
      if (sourceRatio <= targetRatio) {
        cropHeight = sourceWidth / targetRatio;
        cropY = (sourceHeight - cropHeight) / 2;
      }
      return (sourceHeight * BACKGROUND_GROUND_RATIO - cropY) * WORLD_HEIGHT / cropHeight;
    }

    function layoutWorld() {
      const layout = createPlatformLayout(worldWidth, groundY);
      horizontalFactor = layout.horizontalFactor;
      plats = layout.platforms;
      trophy = layout.trophy;
    }

    function spot(level, playerIndex) {
      if (level <= 0) {
        return { x: worldWidth * (playerIndex === 0 ? .06 : .13), y: groundY - PLAYER_HEIGHT };
      }
      const platform = plats[level - 1];
      return {
        x: platform.x + platform.w / 2 - 24 + playerIndex * 26,
        y: platform.y - PLAYER_HEIGHT,
      };
    }

    function resizeCanvas() {
      const bounds = cv.getBoundingClientRect();
      const previousWorldWidth = worldWidth;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(bounds.width * pixelRatio));
      cv.height = Math.max(1, Math.round(bounds.height * pixelRatio));
      const cardBounds = $('cards').getBoundingClientRect();
      const controlsBounds = $('pads').getBoundingClientRect();
      const hasCardSidebar = mode === 'cards' && bounds.width > 1000;
      const reserveRight = hasCardSidebar ? cardBounds.width + 24 : 0;
      const reserveBottom = mode === 'cards' && !hasCardSidebar && !$('cards').hidden
        ? cardBounds.height + 24
        : mode !== 'cards' ? controlsBounds.height + (controlsBounds.height ? 24 : 0) : 0;
      const boardWidth = Math.max(1, bounds.width - reserveRight);
      const boardHeight = Math.max(1, bounds.height - reserveBottom);
      worldScale = boardHeight * pixelRatio / WORLD_HEIGHT;
      worldWidth = boardWidth * pixelRatio / worldScale;
      worldOffsetX = (boardWidth * pixelRatio - worldWidth * worldScale) / 2;
      worldOffsetY = (boardHeight * pixelRatio - WORLD_HEIGHT * worldScale) / 2;
      const previousGroundY = groundY;
      groundY = getGroundY();
      layoutWorld();
      if (players && previousWorldWidth > 0) {
        players.forEach(player => {
          if (mode === 'cards') {
            const index = players.indexOf(player);
            const landing = spot(player.best, index);
            player.x = landing.x;
            player.y = landing.y;
            player.vx = 0;
            player.vy = 0;
            player.on = true;
          } else {
            player.x = Math.min(worldWidth - player.w, player.x * worldWidth / previousWorldWidth);
            if (player.on && player.y + player.h >= previousGroundY - 1) {
              player.y = groundY - player.h;
            }
          }
        });
      }
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { signal });
    if (gameBackground.complete) resizeCanvas();
    else gameBackground.addEventListener('load', resizeCanvas, { once: true, signal });
    const keys = {};
    window.addEventListener('esl-game-session', event => {
      const { gameId, event: sessionEvent } = event.detail ?? {};
      if (gameId !== 'trophyclimb') return;
      if (sessionEvent === 'paused') {
        running = false;
        Object.keys(keys).forEach(key => { keys[key] = false; });
      } else if (sessionEvent === 'resumed') {
        running = true;
      }
    }, { signal });

    function beep(f,d=.1,delay=0) {
      if (!isSoundEnabled()) return;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      ac = ac || new AudioContextClass();
      void ac.resume();
      const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + delay;
      o.type = 'square'; o.frequency.value = f;
      v.gain.setValueAtTime(.06,t); v.gain.exponentialRampToValueAtTime(.001,t+d);
      o.connect(v).connect(ac.destination); o.start(t); o.stop(t+d);
    }
    function reset() {
      const make = ({ name, role }, index) => {
        const isRed = role === 'red';
        const start = spot(0, index);
        return {
          x: start.x, y: start.y, w: 22, h: PLAYER_HEIGHT, vx: 0, vy: 0,
          color: isRed ? '#e63946' : '#2a9d4a', name, role,
          l: isRed ? 'KeyA' : 'ArrowLeft', r: isRed ? 'KeyD' : 'ArrowRight',
          j: isRed ? 'KeyW' : 'ArrowUp', on: true, stun: 0, best: 0, face: 1,
          held: false, landTimer: 0, bounceFlash: 0, celebrate: false,
        };
      };
      players = selectedPlayers.map(make);
    }
    let turn = 0, deck = [], picked = -1, hops = [], t = 0, pause = 0;
    let cardPhase = 'none', phaseFrame = 0, energyBall = null;
    const label = v => v>0 ? `+${v}` : v<0 ? `${v}` : 'stay';

    function deal() {
      cardPhase='none';
      phaseFrame=0;
      energyBall=null;
      deck = createMovementDeck();
      $('turnText').textContent = `${players[turn].name}’s turn: pick a card`;
      $('hand').style.setProperty('--card-color',players[turn].color);
      $('turnMessage').textContent = 'Choose a card to reveal your move.';
      [...$('hand').children].forEach((b,i) => { b.textContent=i+1; b.className=''; b.disabled=false; });
      picked = -1;
    }
    function pick(i) {
      if (mode!=='cards'||!running||picked>=0) return;
      picked=i;
      const p=players[turn],v=deck[i],to=Math.max(0,Math.min(20,p.best+v));
      [...$('hand').children].forEach((b,k) => { b.disabled=true;b.innerHTML=`${k+1}<small>${label(deck[k])}</small>`; });
      $('hand').children[i].className='picked';
      $('turnMessage').textContent=`${p.name}: ${v>0?'jump forward '+v:v<0?(to<p.best?'jump back '+(p.best-to):'already at the bottom'):'stay in place'}`;
      hops=[];
      for (let n=p.best;n!==to;) { n+=Math.sign(to-n);hops.push(n); }
      t=0;pause=60;phaseFrame=0;energyBall=null;
      cardPhase=to<p.best?'hit':to===p.best?'idle':'boost';
      if(cardPhase==='hit'){
        const direction=p.x+p.w/2<worldWidth/2?1:-1;
        energyBall={
          fromX:direction>0?-24:worldWidth+24,
          fromY:p.y+p.h/2-24,
          targetX:p.x+p.w/2,
          targetY:p.y+p.h/2,
          direction,
          frame:0,
        };
      }
      p.on=hops.length===0||cardPhase==='hit';beep(v>0?700:v<0?180:400,.15);
    }
    function updateCards() {
      if (picked<0) return;
      const p=players[turn];
      players.forEach(player=>{if(player.bounceFlash)player.bounceFlash--;});
      if(cardPhase==='hit'){
        phaseFrame++;
        if(energyBall)energyBall.frame=phaseFrame;
        if(phaseFrame===18)beep(190,.16);
        if(phaseFrame>=26){
          energyBall=null;
          cardPhase='fall';
          phaseFrame=0;
          p.on=false;
          p.bounceFlash=10;
        }
        return;
      }
      if(cardPhase==='idle'){
        phaseFrame++;
        const current=spot(p.best,turn);
        p.x=current.x;
        const bounce=Math.sin(phaseFrame*Math.PI/12);
        p.y=current.y-Math.max(0,bounce)*16;
        p.on=bounce<=0;
        if(phaseFrame>=60){
          p.x=current.x;
          p.y=current.y;
          p.vx=0;
          p.vy=0;
          p.on=true;
          cardPhase='none';
          phaseFrame=0;
        }
      }
      if (hops.length) {
        p.on=false;
        const a=spot(p.best,turn),b=spot(hops[0],turn),step=++t,k=step/22;
        const goingUp=b.y<a.y;
        const progress=goingUp?1-Math.pow(1-k,3):k*k;
        cardPhase=goingUp?'boost':'fall';
        phaseFrame=step;
        p.face=b.x<a.x?-1:1;
        p.x=a.x+(b.x-a.x)*progress;
        p.y=a.y+(b.y-a.y)*progress+Math.sin(Math.PI*k)*(goingUp?-48:18);
        if(step===22){
          p.best=hops.shift();
          const landing=spot(p.best,turn);
          p.x=landing.x;p.y=landing.y;p.vx=0;p.vy=0;
          t=0;beep(600+p.best*30,.06);
          if(!hops.length){p.on=true;p.landTimer=8;cardPhase='none';phaseFrame=0;}
        }
      } else if (p.best===20) win(`${p.name} wins!`,turn);
      else if (--pause<=0) {turn=1-turn;deal();}
    }
    for (let i=0;i<6;i++) {
      const b=document.createElement('button');
      b.onclick=()=>{b.blur();pick(i);};
      $('hand').append(b);
    }
    function start() {
      mode=initialModeRef.current;
      selectedPlayers=initialPlayersRef.current;
      $('cards').hidden=mode!=='cards';
      $('pads').hidden=mode==='cards';
      resizeCanvas();
      reset();
      cardPhase='none';
      phaseFrame=0;
      energyBall=null;
      picked=-1;
      hops=[];
      t=0;
      pause=0;
      if(mode==='cards'){turn=0;deal();}
      $('result').hidden=true;
      running=true;beep(520);beep(780,.15,.1);
    }
    function win(message,i) {
      running=false;
      energyBall=null;
      cardPhase='none';
      if(i!==null)wins[i]++;
      players.forEach((p,index)=>{p.celebrate=i===null||index===i;});
      $('resultTitle').textContent=message;
      $('resultMessage').textContent=`Wins: ${players[0].name} ${wins[0]} · ${players[1].name} ${wins[1]}`;
      $('result').hidden=false;
      [523,659,784,1047].forEach((f,k)=>beep(f,.2,k*.13));
      if (typeof onCompleteRef.current === 'function') onCompleteRef.current(i===null?50:100,i===null?50:100);
    }
    function update() {
      if(mode==='cards') return updateCards();
      for (const p of players) {
        const wasOn=p.on;
        const dir=p.stun?0:(keys[p.r]?1:0)-(keys[p.l]?1:0);
        if(p.stun)p.stun--;
        if(p.landTimer)p.landTimer--;
        if(p.bounceFlash)p.bounceFlash--;
        p.vx=dir*4*horizontalFactor;if(dir)p.face=dir;
        if(keys[p.j]&&!p.held&&p.on&&!p.stun){p.vy=-10.5;p.on=false;p.landTimer=0;beep(p.color==='#e63946'?330:440);}
        p.held=keys[p.j];
        p.x=Math.max(0,Math.min(worldWidth-p.w,p.x+p.vx));
        const feet=p.y+p.h;
        p.vy=Math.min(p.vy+.5,11);p.y+=p.vy;p.on=false;
        if(p.vy>=0){
          for(const q of plats){
            if(p.x+p.w>q.x&&p.x<q.x+q.w&&feet<=q.y&&p.y+p.h>=q.y){
              p.y=q.y-p.h;p.vy=0;p.on=true;
              if(q.n>p.best){p.best=q.n;beep(600+q.n*30,.06);}
            }
          }
          if(p.y+p.h>=groundY){p.y=groundY-p.h;p.vy=0;p.on=true;}
        }
        if(!wasOn&&p.on)p.landTimer=8;
      }
      players.forEach((p,i)=>{
        const o=players[1-i];
        if(p.vy>1&&!o.stun&&Math.abs(p.x-o.x)<p.w&&p.y+p.h>o.y&&p.y+p.h<o.y+14){
          p.vy=-8;p.on=false;p.bounceFlash=10;o.stun=45;o.vy=2;beep(130,.2);
        }
      });
      const got=players.map(p=>Math.abs(p.x+p.w/2-trophy.x)<26&&Math.abs(p.y+p.h/2-trophy.y)<30);
      if(got[0]&&got[1])win('It’s a tie!',null);
      else if(got[0])win(`${players[0].name} wins!`,0);
      else if(got[1])win(`${players[1].name} wins!`,1);
    }
    const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
    function polygon(color,points) {
      g.fillStyle=color;
      g.beginPath();
      points.forEach(([x,y],index)=>{
        const scaledX=x*worldWidth/WORLD_WIDTH;
        if(index===0)g.moveTo(scaledX,y);else g.lineTo(scaledX,y);
      });
      g.closePath();
      g.fill();
    }
    function drawCloud(x,y,size=1) {
      if(propsSheet.complete){
        g.drawImage(propsSheet,1028,310,365,207,x,y,365*size*.22,207*size*.22);
      }
    }
    function drawBackground(now) {
      if(mode==='cards'&&gameBackground.complete&&gameBackground.naturalWidth)return;
      if(gameBackground.complete&&gameBackground.naturalWidth){
        drawArtBackground(0,0,worldWidth,WORLD_HEIGHT);
        return;
      }
      const sky=g.createLinearGradient(0,0,0,WORLD_HEIGHT);
      sky.addColorStop(0,PALETTE.skyTop);
      sky.addColorStop(1,PALETTE.skyBottom);
      box(sky,0,0,worldWidth,WORLD_HEIGHT);

      const sunX=worldWidth*835/WORLD_WIDTH;
      g.fillStyle='#ffe891';
      g.beginPath();g.arc(sunX,123,36,0,Math.PI*2);g.fill();
      g.fillStyle='#fff5bd';
      g.beginPath();g.arc(sunX,123,27,0,Math.PI*2);g.fill();
      for(let ray=0;ray<8;ray++){
        const angle=ray*Math.PI/4;
        const inner=43,outer=52;
        box('#ffe891',sunX+Math.cos(angle)*inner-2,123+Math.sin(angle)*inner-2,4,4);
        box('#ffe891',sunX+Math.cos(angle)*outer-1,123+Math.sin(angle)*outer-1,2,2);
      }

      polygon(PALETTE.mountainFar,[[0,475],[68,410],[123,446],[208,352],[280,429],[365,376],[448,450],[545,354],[625,426],[716,367],[807,447],[890,388],[960,444],[960,610],[0,610]]);
      polygon(PALETTE.mountainNear,[[0,515],[80,458],[154,484],[244,420],[324,487],[412,438],[503,496],[600,425],[692,486],[784,438],[866,497],[930,453],[960,471],[960,610],[0,610]]);
      polygon(PALETTE.foliage,[[0,560],[120,520],[214,548],[332,514],[450,552],[564,519],[680,550],[794,513],[900,552],[960,532],[960,610],[0,610]]);

      const drift=(now*0.008)%(worldWidth+100);
      [[.08,155,1],[.38,280,.75],[.69,195,.9],[.9,350,.65]].forEach(([baseX,y,size],i)=>{
        const x=(baseX*worldWidth+drift+i*worldWidth*.22)%(worldWidth+100)-70;
        drawCloud(x,y+Math.sin(now*.0008+i)*3,size);
      });

      const decorScale=worldWidth/WORLD_WIDTH;
      for(let x=14*decorScale;x<worldWidth;x+=42*decorScale){
        const leafY=570+(x%3)*3;
        box(PALETTE.foliageLight,x,leafY,8*decorScale,5);
        box(PALETTE.grassDark,x+7*decorScale,leafY+4,7*decorScale,4);
      }
      box(PALETTE.grassDark,0,groundY,worldWidth,8);
      box(PALETTE.grassLight,0,groundY,worldWidth,3);
      box(PALETTE.earth,0,groundY+8,worldWidth,22);
      box(PALETTE.earthShadow,0,groundY+25,worldWidth,5);
      for(let x=8*decorScale;x<worldWidth;x+=38*decorScale){
        box(PALETTE.trunkLight,x,groundY+13+(x%2)*4,9*decorScale,2);
        box(PALETTE.earthShadow,x+18*decorScale,groundY+20,5*decorScale,2);
      }
    }
    function drawPlatform(q) {
      if(propsSheet.complete){
        g.drawImage(propsSheet,31,336,495,159,q.x-4,q.y-20,q.w+8,34);
        g.fillStyle='#fff1bd';
        g.textAlign='center';
        g.font='bold 10px "Trebuchet MS",system-ui,sans-serif';
        g.fillText(q.n,q.x+q.w/2,q.y+11);
        if(q.n%5===0){
          box('#f6d46b',q.x+8,q.y-5,3,3);
          box('#fff3bc',q.x+7,q.y-9,5,4);
        }
        return;
      }
      box(PALETTE.outline,q.x-2,q.y+1,q.w+4,16);
      box(PALETTE.earthShadow,q.x+2,q.y+9,q.w-4,6);
      box(PALETTE.earth,q.x,q.y+4,q.w,9);
      box(PALETTE.trunkLight,q.x+3,q.y+5,q.w-6,2);
      box(PALETTE.grassDark,q.x-1,q.y+1,q.w+2,5);
      box(PALETTE.grass,q.x,q.y-2,q.w,5);
      box(PALETTE.grassLight,q.x+3,q.y-2,q.w-6,2);
      for(let x=q.x+12;x<q.x+q.w-8;x+=22){
        box(PALETTE.earthShadow,x,q.y+8,2,4);
        box(PALETTE.trunkLight,x+5,q.y+6,3,2);
      }
      box(PALETTE.outline,q.x+q.w/2-13,q.y+2,26,12);
      box('#c68a4e',q.x+q.w/2-11,q.y+3,22,9);
      g.fillStyle='#fff1bd';
      g.textAlign='center';
      g.font='bold 10px "Trebuchet MS",system-ui,sans-serif';
      g.fillText(q.n,q.x+q.w/2,q.y+11);
      if(q.n%5===0){
        box('#f6d46b',q.x+8,q.y-5,3,3);
        box('#fff3bc',q.x+7,q.y-9,5,4);
      }
    }
    function drawTrophy(now) {
      const {x,y}=trophy;
      if(propsSheet.complete){
        g.save();
        g.imageSmoothingEnabled=true;
        g.drawImage(propsSheet,589,212,356,343,x-24,y-38,48,46);
        g.restore();
        return;
      }
      box(PALETTE.outline,x-16,y-10,32,28);
      box('#d79a2e',x-13,y-12,26,15);
      box(PALETTE.goldLight,x-10,y-12,20,3);
      box(PALETTE.gold,x-11,y-9,22,11);
      box('#fff0a0',x-4,y-8,5,8);
      box('#b87c29',x-19,y-9,7,8);box('#b87c29',x+12,y-9,7,8);
      box(PALETTE.gold,x-3,y+3,6,6);
      box('#b87c29',x-10,y+9,20,4);
      box(PALETTE.outline,x-13,y+13,26,4);
      box(PALETTE.goldLight,x-10,y+13,20,2);
      for(let i=0;i<4;i++){
        const sparkle=(now/130+i*19)%28;
        const sx=x-28+i*18+(i%2?7:-5);
        const sy=y-20+sparkle;
        box(PALETTE.goldLight,sx,sy,2,2);
        if(i%2===0)box(PALETTE.gold,sx-2,sy+1,6,1);
      }
    }
    function drawPlayer(p,now) {
      const sheet=spriteSheets[p.role];
      if(sheet?.complete){
        const moving=p.on&&p.vx!==0&&!p.stun;
        const airborne=!p.on;
        const frame=p.celebrate?3:p.stun?3:airborne?2:moving?1:0;
        const frameWidth=Math.floor(sheet.naturalWidth/4);
        const bob=moving?Math.abs(Math.sin(now*.035))*-1:p.on?Math.round(Math.sin(now*.004)):0;
        g.save();
        if(p.on){
          g.fillStyle='rgba(22,49,49,.28)';
          g.beginPath();
          g.ellipse(p.x+p.w/2,p.y+p.h+1,11,2.5,0,0,Math.PI*2);
          g.fill();
        }
        g.imageSmoothingEnabled=true;
        g.drawImage(sheet,frameWidth*frame,0,frameWidth,sheet.naturalHeight,
          Math.round(p.x-13),Math.round(p.y-25+bob),48,64);
        g.restore();
        if(p.bounceFlash){
          box(PALETTE.goldLight,p.x-4,p.y+12,3,3);
          box(PALETTE.goldLight,p.x+23,p.y+12,3,3);
        }
        return;
      }
      const moving=p.on&&p.vx!==0&&!p.stun;
      const stride=moving?Math.sin(now*.035)*2:0;
      const bob=moving?Math.abs(Math.sin(now*.035))*-1:p.on?Math.round(Math.sin(now*.004)):0;
      const x=Math.round(p.x),y=Math.round(p.y+bob);
      box('#547f82',x+2,p.y+29,19,2);

      if(p.landTimer){
        const spread=(8-p.landTimer)*1.5;
        box('#fff1bd',x-3-spread,p.y+27,4,2);
        box('#fff1bd',x+20+spread,p.y+27,4,2);
        box('#d5e7c2',x-1-spread,p.y+25,3,2);
        box('#d5e7c2',x+20+spread,p.y+25,3,2);
      }
      if(p.bounceFlash){
        box(PALETTE.goldLight,x-4,p.y+12,3,3);
        box(PALETTE.goldLight,x+23,p.y+12,3,3);
      }

      const airborne=!p.on;
      const legShift=moving?Math.round(stride):0;
      box(PALETTE.outline,x+2,y+5,18,15);
      box('#f0b788',x+4,y+7,14,10);
      box('#ce8e68',x+4,y+13,14,4);
      box('#4a342d',x+4,y+5,14,3);
      box('#4a342d',x+3,y+7,3,5);
      box(p.color,x+4,y+2,14,4);
      box(p.color==='#e63946'?'#ffaaa0':'#a7ed8a',x+7,y+3,7,2);
      box(PALETTE.goldLight,x+10,y,3,2);

      if(airborne||p.celebrate){
        box(PALETTE.outline,x+1,y+14,4,7);
        box(p.color,x-1,y+11,4,5);
        box('#f0b788',x-2,y+8,3,4);
        box(PALETTE.outline,x+17,y+14,4,7);
        box(p.color,x+19,y+11,4,5);
        box('#f0b788',x+21,y+8,3,4);
      }else{
        box(PALETTE.outline,x+1,y+15,4,5);
        box(p.color,x+2,y+16,3,4);
        box(PALETTE.outline,x+17,y+15,4,5);
        box(p.color,x+17,y+16,3,4);
      }

      box(PALETTE.outline,x+3,y+16,16,9);
      box(p.color,x+4,y+17,14,7);
      box(p.color==='#e63946'?'#ffaaa0':'#a7ed8a',x+6,y+18,10,2);
      box(PALETTE.goldLight,x+10,y+21,3,3);
      box('#284e76',x+4,y+24,14,4);
      box('#4778a0',x+6,y+24,4,3);
      box('#173844',x+3,y+26+Math.max(0,legShift),6,3);
      box('#173844',x+13,y+26+Math.max(0,-legShift),6,3);
      box('#f0b788',x+3,y+26+Math.max(0,legShift),2,1);
      box('#f0b788',x+13,y+26+Math.max(0,-legShift),2,1);
      const eyeX=p.face>0?x+15:x+6;
      box('#fff8df',eyeX,y+9,3,4);
      if(p.stun){
        box(PALETTE.outline,eyeX,y+9,3,4);
        box(PALETTE.goldLight,x+4,y-4,4,4);
        box(PALETTE.gold,x+15,y-6,4,4);
        box(PALETTE.goldLight,x+20,y-1,3,3);
      }else{
        box(PALETTE.outline,eyeX+(p.face>0?1:0),y+10,1,2);
        if(!airborne&&!moving&&Math.floor(now/2200)%6===0)box('#ce8e68',eyeX,y+10,3,1);
      }
    }
    function drawBoostEffect(p) {
      const pulse=phaseFrame%6;
      g.save();
      g.globalAlpha=.72;
      g.fillStyle='#b9fff4';
      g.fillRect(p.x-4,p.y-4,p.w+8,p.h+8);
      for(let i=-2;i<=2;i++){
        const trailX=Math.round(p.x+p.w/2+i*4);
        const trailY=Math.round(p.y+p.h-3);
        const trailLength=10+(pulse+i*3+12)%10;
        g.fillStyle=i%2===0?'#fff0a0':'#b9fff4';
        g.fillRect(trailX,trailY,2,trailLength);
      }
      g.restore();
    }
    function drawEnergyBall() {
      if(!energyBall)return;
      const travelFrames=18;
      g.save();
      if(energyBall.frame<travelFrames){
        const progress=energyBall.frame/travelFrames;
        const eased=1-Math.pow(1-progress,2);
        const x=energyBall.fromX+(energyBall.targetX-energyBall.fromX)*eased;
        const y=energyBall.fromY+(energyBall.targetY-energyBall.fromY)*eased;
        g.lineCap='round';
        g.lineWidth=7;
        g.strokeStyle='rgba(236,120,255,.72)';
        g.beginPath();
        g.moveTo(x-energyBall.direction*22,y);
        g.lineTo(x,y);
        g.stroke();
        const glow=g.createRadialGradient(x,y,1,x,y,15);
        glow.addColorStop(0,'#fff');
        glow.addColorStop(.28,'#ffd7ff');
        glow.addColorStop(.62,'#d94cff');
        glow.addColorStop(1,'rgba(217,76,255,0)');
        g.fillStyle=glow;
        g.beginPath();
        g.arc(x,y,15,0,Math.PI*2);
        g.fill();
        g.fillStyle='#fff';
        g.beginPath();
        g.arc(x,y,4,0,Math.PI*2);
        g.fill();
      }else{
        const impactFrame=energyBall.frame-travelFrames;
        const progress=impactFrame/8;
        g.globalAlpha=1-progress;
        g.strokeStyle='#ffe58a';
        g.lineWidth=3;
        for(let ray=0;ray<8;ray++){
          const angle=ray*Math.PI/4;
          const inner=4+progress*5;
          const outer=13+progress*13;
          g.beginPath();
          g.moveTo(energyBall.targetX+Math.cos(angle)*inner,energyBall.targetY+Math.sin(angle)*inner);
          g.lineTo(energyBall.targetX+Math.cos(angle)*outer,energyBall.targetY+Math.sin(angle)*outer);
          g.stroke();
        }
        g.fillStyle='#f3a5ff';
        g.beginPath();
        g.arc(energyBall.targetX,energyBall.targetY,8*(1-progress),0,Math.PI*2);
        g.fill();
      }
      g.restore();
    }
    function drawExtendedBackdrop(now) {
      if(gameBackground.complete&&gameBackground.naturalWidth){
        drawArtBackground(0,0,cv.width,cv.height);
        return;
      }
      const sky=g.createLinearGradient(0,0,0,cv.height);
      sky.addColorStop(0,PALETTE.skyTop);
      sky.addColorStop(1,PALETTE.skyBottom);
      box(sky,0,0,cv.width,cv.height);

      const screenPolygon=(color,points)=>{
        g.fillStyle=color;
        g.beginPath();
        points.forEach(([x,y],index)=>index===0
          ?g.moveTo(x*cv.width,y*cv.height)
          :g.lineTo(x*cv.width,y*cv.height));
        g.closePath();
        g.fill();
      };
      screenPolygon(PALETTE.mountainFar,[[0,.72],[.12,.59],[.23,.68],[.37,.51],[.5,.65],[.63,.54],[.76,.68],[.88,.55],[1,.69],[1,1],[0,1]]);
      screenPolygon(PALETTE.mountainNear,[[0,.82],[.14,.68],[.29,.76],[.43,.63],[.58,.78],[.72,.65],[.87,.77],[1,.66],[1,1],[0,1]]);
      drawCloud(cv.width*.84,cv.height*(.22+Math.sin(now*.0005)*.01),1.1);
    }
    function draw(now) {
      g.setTransform(1,0,0,1,0,0);
      drawExtendedBackdrop(now);
      g.save();
      g.translate(worldOffsetX,worldOffsetY);
      g.scale(worldScale,worldScale);
      g.imageSmoothingEnabled=false;
      drawBackground(now);
      for(const q of plats)drawPlatform(q);
      drawTrophy(now);
      if(cardPhase==='boost'&&players[turn])drawBoostEffect(players[turn]);
      for(const p of players)drawPlayer(p,now);
      drawEnergyBall();

      players.forEach((p,i)=>{
        const panelY=12+i*44;
        const panelWidth=112;
        const barWidth=88;
        const panelX=Math.max(12,worldWidth-panelWidth-12);
        box(PALETTE.outline,panelX,panelY,panelWidth,38);
        box('#315d57',panelX+3,panelY+3,panelWidth-6,32);
        g.fillStyle=p.color==='#e63946'?'#ffd0ba':'#c4f6a4';
        g.textAlign='left';
        g.font='bold 12px "Trebuchet MS",system-ui,sans-serif';
        g.fillText(`${p.name}: ${p.best}/20`,panelX+7,panelY+17,panelWidth-14);
        box('#1b3d3d',panelX+12,panelY+23,barWidth,5);
        box(p.color,panelX+12,panelY+23,barWidth*p.best/20,5);
      });
      g.restore();
    }
    addEventListener('keydown',e=>{
      if(e.code.startsWith('Arrow'))e.preventDefault();
      keys[e.code]=true;
      if(!e.repeat&&/^(Digit|Numpad)[1-6]$/.test(e.code))pick(+e.code.slice(-1)-1);
    },{signal});
    addEventListener('keyup',e=>keys[e.code]=false,{signal});
    addEventListener('blur',()=>{for(const k in keys)keys[k]=false;},{signal});
    root.querySelectorAll('[data-k]').forEach(b=>{
      b.onpointerdown=e=>{e.preventDefault();keys[b.dataset.k]=true;};
      b.onpointerup=b.onpointercancel=b.onpointerleave=()=>keys[b.dataset.k]=false;
    });
    $('playAgain').onclick=()=>start();
    $('resultMenu').onclick=()=>{running=false;if(typeof onMainMenuRef.current==='function')onMainMenuRef.current();};

    let frame,last=performance.now(),acc=0;
    function loop(now){
      acc+=Math.min(now-last,100);last=now;
      while(acc>=1000/60){if(running)update();acc-=1000/60;}
      draw(now);frame=requestAnimationFrame(loop);
    }
    start();
    frame=requestAnimationFrame(loop);

    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      if(ac)void ac.close();
      $('hand').replaceChildren();
    };
  }, []);

  return (
    <div className="tc-game" ref={rootRef}>
      <style>{css}</style>
      <div className="tc-stage">
        <canvas id="c" className="tc-canvas" width="960" height="640" aria-label="Trophy Climb game board" />
        <section id="cards" className="tc-cards" hidden aria-label="Choose a movement card">
          <p id="turnText" className="tc-turn-label" aria-live="polite"></p>
          <p id="turnMessage" className="tc-turn-message"></p>
          <div id="hand" className="tc-hand"></div>
        </section>
        <div id="pads" className="tc-controls" hidden>
          <div className="tc-red" aria-label="Red climber controls">
            <button data-k="KeyA" type="button" aria-label="Red move left">◀</button>
            <button data-k="KeyD" type="button" aria-label="Red move right">▶</button>
            <button data-k="KeyW" type="button" aria-label="Red jump">▲</button>
          </div>
          <div className="tc-green" aria-label="Green climber controls">
            <button data-k="ArrowLeft" type="button" aria-label="Green move left">◀</button>
            <button data-k="ArrowRight" type="button" aria-label="Green move right">▶</button>
            <button data-k="ArrowUp" type="button" aria-label="Green jump">▲</button>
          </div>
        </div>
        <div id="result" className="tc-result" hidden>
          <section className="tc-result-card" role="dialog" aria-modal="true" aria-labelledby="resultTitle">
            <h1 id="resultTitle">Trophy Climb</h1>
            <p id="resultMessage"></p>
            <div className="tc-result-actions">
              <button id="resultMenu" type="button">Main menu</button>
              <button id="playAgain" type="button">Play again</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
