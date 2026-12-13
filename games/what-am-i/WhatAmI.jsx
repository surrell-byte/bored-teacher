import React, { useEffect, useRef } from 'react';

/**
 * WhatAmI
 * Auto-converted from what-am-i__2_.html into a self-contained React component.
 * The original HTML markup is injected via a ref + innerHTML, the original
 * <style> block is scoped inside the component via a <style> tag, and the
 * original vanilla-JS game logic runs unmodified inside a useEffect after
 * mount (it manipulates the DOM directly, exactly as it did in the static
 * HTML page).
 */
const WhatAmI_HTML = `<div class="app">

  <!-- ================= HOME SCREEN ================= -->
  <section class="screen active" id="screen-home">
    <div class="home-hero">
      <div class="eyebrow">Naturalist's Handbook · Vol. 1</div>
      <h1>What Am I?</h1>
      <p class="sub">Read the field notes, study the silhouette, and name the specimen before your attempts run out.</p>
      <div class="stamp">10 specimens per expedition</div>
    </div>

    <div class="section-label">Choose a collection</div>
    <div class="cat-grid" id="catGrid"></div>

    <div class="section-label">Choose a difficulty</div>
    <div class="diff-row" id="diffRow">
      <button class="diff-btn" data-level="1"><span>Easy</span><small>obvious clues</small></button>
      <button class="diff-btn" data-level="2"><span>Medium</span><small>two‑three clues</small></button>
      <button class="diff-btn" data-level="3"><span>Hard</span><small>needs deduction</small></button>
      <button class="diff-btn selected" data-level="mixed"><span>Mixed</span><small>a bit of everything</small></button>
    </div>

    <button class="start-btn" id="startBtn">Begin Expedition →</button>
  </section>

  <!-- ================= GAME SCREEN ================= -->
  <section class="screen" id="screen-game">
    <div class="topbar">
      <button class="home-link" id="quitBtn">← End expedition</button>
      <div class="stat-cluster">
        <span class="badge" id="catBadge">Category</span>
        <span class="badge">⭐ <span id="starCount">0</span></span>
        <span class="badge">XP <span id="xpCount">0</span></span>
        <span class="lives" id="lives">🍃🍃🍃</span>
        <button class="mute-btn" id="muteBtn" title="Toggle sound">🔊</button>
      </div>
    </div>

    <div class="progress-wrap">
      <div class="progress-label"><span id="progText">Specimen 1 / 10</span><span id="progPct">0%</span></div>
      <div class="progress-track"><div class="progress-fill" id="progFill" style="width:0%"></div></div>
    </div>

    <div class="game-grid">
      <div class="notes-panel" id="notesPanel">
        <div class="notes-title">Field Notes</div>
        <div id="clueLines"></div>
        <div class="prompt">What am I?</div>
        <div class="hint-display" id="hintDisplay"></div>
        <div class="answer-row">
          <input id="answerInput" type="text" autocomplete="off" placeholder="type your answer…" />
          <button class="submit-btn" id="submitBtn">✓</button>
        </div>
        <div class="feedback" id="feedback"></div>
        <div class="keyboard" id="keyboard"></div>
      </div>

      <div class="specimen-panel" id="specimenPanel">
        <div class="notes-title">Specimen Card</div>
        <div class="stamp-id" id="stampId">IDENTIFIED</div>
        <div class="card-stage" id="cardStage">
          <div class="emoji-layer silhouette" id="emojiSil">❓</div>
          <div class="emoji-layer color" id="emojiColor">❓</div>
          <div class="qmark" id="qmark">?</div>
        </div>
        <div class="name-tag" id="nameTag">— — — — —</div>
      </div>
    </div>
  </section>

  <!-- ================= END SCREEN ================= -->
  <section class="screen" id="screen-end">
    <div class="end-wrap">
      <div class="eyebrow">Expedition Report</div>
      <h2 id="endTitle">Nice work!</h2>
      <div class="end-stats">
        <div class="stat-card"><div class="big" id="endCorrect">0/10</div><div class="lbl">Identified</div></div>
        <div class="stat-card"><div class="big" id="endAccuracy">0%</div><div class="lbl">Accuracy</div></div>
        <div class="stat-card"><div class="big" id="endStars">0</div><div class="lbl">Stars earned</div></div>
        <div class="stat-card"><div class="big" id="endXp">0</div><div class="lbl">XP earned</div></div>
      </div>
      <div class="end-buttons">
        <button class="primary" id="playAgainBtn">Play again</button>
        <button class="secondary" id="chooseTopicBtn">Choose new topic</button>
      </div>
    </div>
  </section>

</div>`;

const WhatAmI_CSS = `.whatami-root{
    --paper:#F3EAD3;
    --paper-dark:#E7D9AE;
    --ink:#1F3D2B;
    --ink-soft:#3C5C46;
    --kraft:#8B5E3C;
    --mustard:#D9A441;
    --rust:#C1502E;
    --teal:#2F7A6D;
    --cream-card:#FBF6E7;
    --shadow: rgba(31,61,43,0.28);
    --font-display:'Baloo 2', sans-serif;
    --font-body:'Nunito', sans-serif;
    --font-mono:'Space Mono', monospace;
  }
  .whatami-root, .whatami-root *{box-sizing:border-box;}
  .whatami-root{
    font-family:var(--font-body);
    background:
      radial-gradient(circle at 15% 10%, rgba(217,164,65,0.10), transparent 40%),
      radial-gradient(circle at 90% 85%, rgba(193,80,46,0.10), transparent 40%),
      var(--paper);
    color:var(--ink);
    min-height:100vh;
    display:flex;
    justify-content:center;
    padding: clamp(10px, 2vw, 28px);
  }
  .whatami-root .app{
    width:min(96vw,1500px);
    max-width:none;
    background: var(--cream-card);
    border-radius:22px;
    border:2px solid var(--ink);
    box-shadow: 0 10px 0 var(--kraft), 0 18px 30px var(--shadow);
    overflow:hidden;
    position:relative;
  }
  /* torn paper texture strip */
  .whatami-root .app::before{
    content:"";
    position:absolute; inset:0;
    background-image:
      repeating-linear-gradient(0deg, rgba(139,94,60,0.035) 0px, rgba(139,94,60,0.035) 1px, transparent 1px, transparent 26px);
    pointer-events:none;
  }
  .whatami-root .screen{ display:none; padding: clamp(16px,3vw,34px); position:relative; z-index:1;}
  .whatami-root .screen.active{ display:block; }

  .whatami-root h1,.whatami-root h2,.whatami-root h3{ font-family:var(--font-display); margin:0; color:var(--ink); }
  .eyebrow{
    font-family:var(--font-mono);
    letter-spacing:.18em;
    text-transform:uppercase;
    font-size:12px;
    color:var(--rust);
    font-weight:700;
  }

  /* ---------- HOME ---------- */
  .home-hero{ text-align:center; padding: 10px 6px 26px; border-bottom:2px dashed var(--kraft); margin-bottom:24px;}
  .home-hero h1{ font-size:clamp(32px,6vw,52px); line-height:1.05; margin-top:6px;}
  .home-hero .stamp{
    display:inline-block; margin-top:14px; padding:6px 16px;
    border:2px solid var(--teal); color:var(--teal); border-radius:999px;
    font-family:var(--font-mono); font-size:12.5px; letter-spacing:.08em;
    transform:rotate(-2deg);
  }
  .home-hero p.sub{ margin-top:14px; font-size:16px; color:var(--ink-soft); max-width:520px; margin-left:auto; margin-right:auto;}

  .section-label{ font-family:var(--font-mono); font-size:12px; letter-spacing:.14em; text-transform:uppercase; color:var(--kraft); margin-bottom:10px; display:flex; align-items:center; gap:8px;}
  .section-label::after{ content:""; flex:1; height:1px; background:var(--kraft); opacity:.4;}

  .cat-grid{
    display:grid;
    grid-template-columns:repeat(auto-fill, minmax(122px,1fr));
    gap:10px;
    margin-bottom:26px;
  }
  .tile{
    font-family:var(--font-display);
    font-size:15px;
    background:var(--paper);
    border:2px solid var(--ink);
    border-radius:14px;
    padding:14px 8px 10px;
    text-align:center;
    cursor:pointer;
    box-shadow:0 3px 0 var(--ink);
    transition: transform .12s ease, box-shadow .12s ease;
    user-select:none;
  }
  .tile .ic{ font-size:28px; display:block; margin-bottom:6px;}
  .tile:hover{ transform:translateY(-2px); }
  .tile:active{ transform:translateY(2px); box-shadow:0 1px 0 var(--ink);}
  .tile.selected{ background:var(--teal); color:#fff; border-color:var(--teal); box-shadow:0 3px 0 var(--ink-soft);}

  .diff-row{ display:flex; gap:10px; flex-wrap:wrap; margin-bottom:30px;}
  .diff-btn{
    flex:1; min-width:110px;
    font-family:var(--font-display); font-size:16px;
    padding:12px 10px; border-radius:14px; border:2px solid var(--ink);
    background:var(--paper); cursor:pointer; box-shadow:0 3px 0 var(--ink);
    transition: transform .12s ease;
  }
  .diff-btn small{ display:block; font-family:var(--font-mono); font-size:10.5px; font-weight:400; letter-spacing:.05em; margin-top:3px; opacity:.75;}
  .diff-btn:hover{ transform:translateY(-2px);}
  .diff-btn.selected{ background:var(--rust); color:#fff; border-color:var(--rust);}

  .start-btn{
    display:block; width:100%; text-align:center;
    font-family:var(--font-display); font-size:22px; letter-spacing:.02em;
    padding:16px; border-radius:16px; border:2px solid var(--ink);
    background:var(--mustard); color:var(--ink); cursor:pointer;
    box-shadow:0 5px 0 var(--kraft);
    transition: transform .12s ease, box-shadow .12s ease;
  }
  .start-btn:hover{ transform:translateY(-2px);}
  .start-btn:active{ transform:translateY(4px); box-shadow:0 1px 0 var(--kraft);}

  /* ---------- GAME TOPBAR ---------- */
  .topbar{
    display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;
    margin-bottom:18px; padding-bottom:14px; border-bottom:2px dashed var(--kraft);
  }
  .home-link{
    font-family:var(--font-mono); font-size:12.5px; letter-spacing:.06em;
    background:none; border:none; color:var(--ink-soft); cursor:pointer; padding:6px 0;
  }
  .home-link:hover{ color:var(--rust);}
  .badge{
    font-family:var(--font-mono); font-size:12px; padding:5px 12px; border-radius:999px;
    border:1.5px solid var(--ink); background:var(--paper);
  }
  .stat-cluster{ display:flex; gap:8px; align-items:center; flex-wrap:wrap;}
  .lives{ font-size:18px; letter-spacing:2px;}
  .mute-btn{ border:1.5px solid var(--ink); background:var(--paper); border-radius:999px; width:34px; height:34px; cursor:pointer; font-size:15px;}

  .progress-wrap{ margin-bottom:22px;}
  .progress-label{ font-family:var(--font-mono); font-size:18px; color:var(--ink-soft); margin-bottom:6px; display:flex; justify-content:space-between;}
  .progress-track{ height:16px; border-radius:999px; background:var(--paper-dark); border:1.5px solid var(--ink); overflow:hidden;}
  .progress-fill{ height:100%; background:var(--teal); transition:width .4s ease;}

  /* ---------- GAME BODY ---------- */
  .game-grid{ display:grid; grid-template-columns:60% 40%; gap:30px; align-items:stretch;}

  .notes-panel{
    background:var(--paper); border:2px solid var(--ink); border-radius:16px; padding:20px;
    position:relative;
  }
  .notes-title{ font-family:var(--font-display); font-size:14px; letter-spacing:.08em; color:var(--kraft); text-transform:uppercase; margin-bottom:12px;}
  .clue-line{
    font-size:22px; line-height:1.7; padding:12px 0 12px 24px; border-bottom:1px dotted rgba(31,61,43,.35);
    position:relative;
  }
  .clue-line::before{ content:"—"; position:absolute; left:0; color:var(--rust);}
  .clue-line:last-child{ border-bottom:none;}
  .prompt{ font-family:var(--font-display); font-size:32px; margin-top:30px; margin-bottom:6px; color:var(--ink);}

  .hint-display{
    font-family:var(--font-mono); font-size:24px; letter-spacing:6px; margin:14px 0 16px; color:var(--ink); word-break:break-all;
  }

  .answer-row{ display:flex; gap:8px; margin-bottom:10px;}
  #answerInput{
    flex:1; font-family:var(--font-mono); font-size:28px; height:70px; padding:18px;
    border-radius:12px; border:2px solid var(--ink); background:#fff; color:var(--ink);
    letter-spacing:2px; text-transform:lowercase;
  }
  #answerInput:focus{ outline:3px solid var(--mustard); outline-offset:1px;}
  .submit-btn{
    font-family:var(--font-display); width:78px; font-size:30px; padding:0 20px; border-radius:12px;
    border:2px solid var(--ink); background:var(--teal); color:#fff; cursor:pointer;
  }
  .submit-btn:active{ transform:translateY(2px);}

  .feedback{
    min-height:24px; font-family:var(--font-body); font-weight:700; font-size:14.5px; margin-bottom:10px;
  }
  .feedback.bad{ color:var(--rust);}
  .feedback.good{ color:var(--teal);}

  .keyboard{ display:flex; flex-direction:column; gap:6px; margin-top:6px;}
  .kb-row{ display:flex; gap:6px; justify-content:center;}
  .key{
    font-family:var(--font-mono); font-size:15px; min-width:34px; height:44px; flex:1; max-width:44px;
    border-radius:8px; border:1.5px solid var(--ink); background:#fff; cursor:pointer;
  }
  .key:active{ background:var(--paper-dark);}
  .key.wide{ max-width:120px; flex:2;}
  .key.action{ background:var(--mustard);}
  .key.enter{ background:var(--teal); color:#fff;}

  .shake{ animation: shake .35s ease;}
  @keyframes shake{
    10%,90%{ transform:translateX(-4px);}
    20%,80%{ transform:translateX(6px);}
    30%,50%,70%{ transform:translateX(-8px);}
    40%,60%{ transform:translateX(8px);}
  }

  /* ---------- SPECIMEN CARD ---------- */
  .specimen-panel{
    background:var(--paper); border:2px solid var(--ink); border-radius:16px; padding:20px;
    display:flex; flex-direction:column; align-items:center; text-align:center; position:relative;
    min-height:650px; justify-content:flex-start;
  }
  .specimen-panel .notes-title{ align-self:flex-start; }
  .card-stage{
    width:100%; max-width:420px; margin-top:25px; aspect-ratio:1; border-radius:14px; border:2.5px dashed var(--kraft);
    background:var(--cream-card); display:flex; align-items:center; justify-content:center; position:relative;
    overflow:hidden; transition: transform .5s cubic-bezier(.34,1.56,.64,1);
  }
  .card-stage.reveal{ transform:scale(1.08); border-style:solid; border-color:var(--teal);}
  .emoji-layer{ font-size:190px; position:absolute; transition:opacity .6s ease; line-height:1;}
  .emoji-layer.silhouette{ filter:brightness(0) opacity(0.82); opacity:1;}
  .emoji-layer.color{ opacity:0; }
  .card-stage.reveal .emoji-layer.silhouette{ opacity:0;}
  .card-stage.reveal .emoji-layer.color{ opacity:1;}

  .qmark{ position:absolute; bottom:8px; right:12px; font-family:var(--font-display); font-size:22px; color:var(--kraft); opacity:.6;}

  .name-tag{
    margin-top:16px; font-family:var(--font-mono); font-size:13px; letter-spacing:.1em;
    padding:8px 14px; border-radius:8px; border:1.5px dashed var(--kraft); min-height:16px; text-transform:uppercase;
    background:var(--cream-card); min-width:240px; min-height:60px;
    display:flex; align-items:center; justify-content:center; font-size:24px;
  }
  .stamp-id{
    position:absolute; top:14px; right:14px; font-family:var(--font-display); font-size:13px;
    color:var(--rust); border:2px solid var(--rust); border-radius:8px; padding:4px 10px;
    transform:rotate(8deg); opacity:0; transition:opacity .3s ease .3s, transform .3s ease .3s;
  }
  .card-stage.reveal ~ .stamp-id, .specimen-panel.correct .stamp-id{ opacity:1; transform:rotate(8deg) scale(1);}

  .confetti-dot{ position:absolute; border-radius:50%; opacity:0; }
  @keyframes pop{
    0%{ transform:translateY(0) scale(0); opacity:1;}
    70%{ opacity:1;}
    100%{ transform:translateY(-70px) scale(1); opacity:0;}
  }

  .next-btn{
    margin-top:14px; font-family:var(--font-display); font-size:15px; padding:8px 18px;
    border-radius:10px; border:2px solid var(--ink); background:var(--mustard); cursor:pointer;
    display:none;
  }

  /* ---------- END SCREEN ---------- */
  .end-wrap{ text-align:center; max-width:480px; margin:0 auto; }
  .end-wrap h2{ font-size:clamp(26px,5vw,36px); margin-bottom:6px;}
  .end-stats{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:26px 0;}
  .stat-card{ background:var(--paper); border:2px solid var(--ink); border-radius:14px; padding:16px; box-shadow:0 3px 0 var(--ink);}
  .stat-card .big{ font-family:var(--font-display); font-size:30px; color:var(--teal);}
  .stat-card .lbl{ font-family:var(--font-mono); font-size:11px; letter-spacing:.08em; color:var(--ink-soft); text-transform:uppercase; margin-top:4px;}
  .end-stars{ font-size:34px; margin:10px 0 24px;}
  .end-buttons{ display:flex; gap:10px; flex-wrap:wrap; justify-content:center;}
  .end-buttons button{
    font-family:var(--font-display); font-size:16px; padding:12px 22px; border-radius:12px;
    border:2px solid var(--ink); cursor:pointer; box-shadow:0 3px 0 var(--ink);
  }
  .end-buttons .primary{ background:var(--teal); color:#fff;}
  .end-buttons .secondary{ background:var(--paper);}

  .visually-hidden{ position:absolute; left:-9999px;}

  @media (min-width:1200px){
    .keyboard{ display:none; }
  }

  @media (max-width:1200px){
    .card-stage{ max-width:340px; }
  }

  @media (max-width:900px){
    .game-grid{ grid-template-columns:1fr; }
    .specimen-panel{ min-height:420px; }
    .card-stage{ max-width:280px; }
  }

  @media (max-width:600px){
    .whatami-root{ min-height:100%; padding:10px; }
    .whatami-root .app{ width:100%; overflow:visible; }
    .screen{ padding:12px; }
    .game-grid{ grid-template-columns:minmax(0,1fr); gap:12px; }
    .notes-panel,.specimen-panel{ min-width:0; padding:12px; }
    .specimen-panel{ min-height:0; }
    .answer-row{ flex-direction:row; }
    #answerInput{ min-width:0; height:54px; padding:10px; font-size:20px; }
    .submit-btn{ flex:0 0 58px; width:58px; height:54px; padding:0; }
    .hint-display{ font-size:20px; letter-spacing:4px; }
    .clue-line{ font-size:18px; line-height:1.45; }
    .prompt{ margin-top:14px; font-size:26px; }
    .card-stage{ width:min(100%,190px); max-width:190px; margin-top:12px; }
    .emoji-layer{ font-size:clamp(80px,25vw,110px); }
    .name-tag{ min-width:0; width:100%; min-height:44px; font-size:18px; }
  }`;

export default function WhatAmI() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = WhatAmI_HTML;
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.text = `(function() {
const root = document.currentScript?.parentElement;
const timeouts = new Set();
function scheduleTimeout(callback, delay) {
  const timer = window.setTimeout(() => {
    timeouts.delete(timer);
    callback();
  }, delay);
  timeouts.add(timer);
  return timer;
}
/* ============ DATA ============ */
const CATEGORIES = [
  {id:'food', label:'Food', icon:'🍎'},
  {id:'animals', label:'Animals', icon:'🦁'},
  {id:'drinks', label:'Drinks', icon:'🥤'},
  {id:'jobs', label:'Jobs', icon:'🧑‍⚕️'},
  {id:'transport', label:'Transport', icon:'🚗'},
  {id:'sports', label:'Sports', icon:'⚽'},
  {id:'school', label:'School', icon:'🎒'},
  {id:'nature', label:'Nature', icon:'🌳'},
  {id:'ocean', label:'Ocean', icon:'🌊'},
  {id:'space', label:'Space', icon:'🚀'},
  {id:'random', label:'Random', icon:'🎲'},
];

const WORDS = [
  {answer:'apple', category:'food', level:1, emoji:'🍎', clues:['I am a fruit.','I can be red or green.','People bake me in pies.']},
  {answer:'banana', category:'food', level:1, emoji:'🍌', clues:['I am yellow.','Monkeys love me.','You peel me before eating.']},
  {answer:'lemon', category:'food', level:2, emoji:'🍋', clues:['I am a fruit.','I am yellow.','I taste very sour.']},
  {answer:'pizza', category:'food', level:1, emoji:'🍕', clues:['I am round and flat.','I have melted cheese.','People add pepperoni on me.']},
  {answer:'watermelon', category:'food', level:2, emoji:'🍉', clues:['I am green outside.','I am red and juicy inside.','I have tiny black seeds.']},
  {answer:'bread', category:'food', level:3, emoji:'🍞', clues:['I am made from flour.','I am baked in an oven.','You slice me for sandwiches.']},

  {answer:'lion', category:'animals', level:1, emoji:'🦁', clues:['I live in Africa.','I have a big mane.','I roar very loudly.']},
  {answer:'penguin', category:'animals', level:2, emoji:'🐧', clues:['I cannot fly.','I live where it is very cold.','I am an excellent swimmer.']},
  {answer:'elephant', category:'animals', level:1, emoji:'🐘', clues:['I am the biggest land animal.','I have a long trunk.','I have huge flapping ears.']},
  {answer:'zebra', category:'animals', level:2, emoji:'🦓', clues:['I look like a horse.','I have black and white stripes.','I live on the African plains.']},
  {answer:'owl', category:'animals', level:3, emoji:'🦉', clues:['I am awake at night.','I can turn my head almost all the way around.','I say "hoo hoo".']},
  {answer:'fish', category:'animals', level:1, emoji:'🐟', clues:['I live in water.','I breathe through gills.','I have fins and a tail.']},

  {answer:'milk', category:'drinks', level:1, emoji:'🥛', clues:['I am white.','I come from cows.','Children drink me to grow strong.']},
  {answer:'juice', category:'drinks', level:2, emoji:'🧃', clues:['I come from fruit.','I am sweet and cold.','I come in a small box or carton.']},
  {answer:'tea', category:'drinks', level:3, emoji:'☕', clues:['I am usually served hot.','People put me in a cup.','I am made from dried leaves.']},
  {answer:'water', category:'drinks', level:1, emoji:'💧', clues:['I have no color.','I have no taste.','Every living thing needs me.']},

  {answer:'doctor', category:'jobs', level:1, emoji:'🧑‍⚕️', clues:['I help sick people feel better.','I work in a hospital.','I use a stethoscope.']},
  {answer:'teacher', category:'jobs', level:1, emoji:'👩‍🏫', clues:['I help children learn.','I work in a school.','I write on the whiteboard.']},
  {answer:'chef', category:'jobs', level:2, emoji:'👨‍🍳', clues:['I cook delicious food.','I work in a kitchen.','I wear a tall white hat.']},
  {answer:'firefighter', category:'jobs', level:3, emoji:'👩‍🚒', clues:['I wear a heavy helmet.','I ride in a big red truck.','I put out dangerous flames.']},

  {answer:'bike', category:'transport', level:1, emoji:'🚲', clues:['I have two wheels.','You wear a helmet to ride me.','You pedal to make me move.']},
  {answer:'car', category:'transport', level:1, emoji:'🚗', clues:['I have four wheels.','I drive on roads.','I need fuel or electricity to run.']},
  {answer:'bus', category:'transport', level:2, emoji:'🚌', clues:['I am very long.','I carry many passengers.','I stop at bus stops.']},
  {answer:'airplane', category:'transport', level:2, emoji:'✈️', clues:['I fly high in the sky.','I have wings and engines.','I take you on long trips.']},
  {answer:'boat', category:'transport', level:1, emoji:'⛵', clues:['I float on water.','I can have a sail or a motor.','Fishermen use me to catch fish.']},
  {answer:'train', category:'transport', level:3, emoji:'🚆', clues:['I travel along metal tracks.','I have many connected carriages.','I stop at stations to pick people up.']},

  {answer:'soccer', category:'sports', level:1, emoji:'⚽', clues:['I am played with a round ball.','Players use their feet, not hands.','Teams try to score in a net.']},
  {answer:'basketball', category:'sports', level:2, emoji:'🏀', clues:['I am played with an orange ball.','Players bounce me on the floor.','You score by shooting me into a hoop.']},
  {answer:'tennis', category:'sports', level:3, emoji:'🎾', clues:['I am played with rackets.','A net divides the court.','Players hit a small fuzzy ball back and forth.']},
  {answer:'swimming', category:'sports', level:2, emoji:'🏊', clues:['I take place in water.','You move your arms and legs to glide.','I am fun to do in a pool.']},

  {answer:'pencil', category:'school', level:1, emoji:'✏️', clues:['I am long and thin.','I have a point at one end.','You use me to write and draw.']},
  {answer:'book', category:'school', level:1, emoji:'📖', clues:['I am full of pages.','I can tell you a story.','You read me from front to back.']},
  {answer:'backpack', category:'school', level:2, emoji:'🎒', clues:['I have straps for your shoulders.','I carry your books and lunch.','You wear me on your back.']},
  {answer:'scissors', category:'school', level:3, emoji:'✂️', clues:['I have two sharp blades.','I open and close like a mouth.','You use me to cut paper.']},

  {answer:'sun', category:'nature', level:1, emoji:'☀️', clues:['I am a giant ball of fire.','I rise in the morning.','I give the Earth light and warmth.']},
  {answer:'tree', category:'nature', level:1, emoji:'🌳', clues:['I have roots, a trunk, and leaves.','Birds build nests in me.','I grow taller every year.']},
  {answer:'rainbow', category:'nature', level:2, emoji:'🌈', clues:['I appear after it rains.','I have seven colors.','I curve across the sky.']},
  {answer:'mountain', category:'nature', level:2, emoji:'🏔️', clues:['I am very tall.','I am made of rock.','Some of me are covered in snow.']},

  {answer:'whale', category:'ocean', level:2, emoji:'🐳', clues:['I am the biggest animal in the ocean.','I breathe air through a blowhole.','I sing songs underwater.']},
  {answer:'octopus', category:'ocean', level:3, emoji:'🐙', clues:['I have eight arms.','I can squeeze into tiny spaces.','I squirt ink when I am scared.']},
  {answer:'crab', category:'ocean', level:1, emoji:'🦀', clues:['I walk sideways.','I have a hard shell.','I have two big pincers.']},
  {answer:'shark', category:'ocean', level:2, emoji:'🦈', clues:['I am a fish with sharp teeth.','I never stop swimming.','Some people are afraid of me.']},

  {answer:'star', category:'space', level:1, emoji:'⭐', clues:['I twinkle in the night sky.','I am a giant ball of burning gas.','You wish upon me.']},
  {answer:'moon', category:'space', level:1, emoji:'🌙', clues:['I orbit around the Earth.','I glow at night.','I change shape through the month.']},
  {answer:'rocket', category:'space', level:2, emoji:'🚀', clues:['I blast off into space.','I have a trail of fire behind me.','Astronauts ride inside me.']},
  {answer:'planet', category:'space', level:3, emoji:'🪐', clues:['I orbit around the sun.','I am round like a ball.','Earth is one of me.']},
];

/* ============ STATE ============ */
let state = {
  category:'random',
  level:'mixed',
  queue:[],
  index:0,
  lives:3,
  livesMax:3,
  stars:0,
  xp:0,
  correctCount:0,
  hintRevealed:0,
  answered:false,
  soundOn:true,
};

/* ============ SOUND (tiny WebAudio blips) ============ */
let audioCtx = null;
function beep(freqs, dur){
  if(!state.soundOn) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    let t = audioCtx.currentTime;
    freqs.forEach((f,i)=>{
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type='sine'; o.frequency.value=f;
      g.gain.setValueAtTime(0.08, t+i*dur);
      g.gain.exponentialRampToValueAtTime(0.001, t+i*dur+dur*0.9);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t+i*dur); o.stop(t+i*dur+dur);
    });
  }catch(e){}
}
const soundCorrect = ()=>beep([523,659,784], .12);
const soundWrong = ()=>beep([200], .18);
const soundClick = ()=>beep([440], .04);

/* ============ HOME SCREEN SETUP ============ */
const catGrid = document.getElementById('catGrid');
CATEGORIES.forEach(c=>{
  const btn = document.createElement('div');
  btn.className = 'tile' + (c.id==='random' ? ' selected' : '');
  btn.dataset.cat = c.id;
  const icon = document.createElement('span');
  icon.className = 'ic';
  icon.textContent = c.icon;
  const label = document.createElement('span');
  label.textContent = c.label;
  btn.appendChild(icon);
  btn.appendChild(label);
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.tile').forEach(t=>t.classList.remove('selected'));
    btn.classList.add('selected');
    state.category = c.id;
  });
  catGrid.appendChild(btn);
});

document.querySelectorAll('.diff-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.diff-btn').forEach(b=>b.classList.remove('selected'));
    btn.classList.add('selected');
    state.level = btn.dataset.level;
  });
});

document.getElementById('startBtn').addEventListener('click', startGame);

/* ============ SCREEN SWITCHING ============ */
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

/* ============ GAME SETUP ============ */
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function buildQueue(){
  let pool = WORDS.slice();
  if(state.category !== 'random'){
    pool = pool.filter(w=>w.category===state.category);
  }
  if(state.level !== 'mixed'){
    const lvl = parseInt(state.level,10);
    pool = pool.filter(w=>w.level===lvl);
  }
  if(pool.length === 0){
    // fallback: relax difficulty filter if a category+level combo is empty
    pool = WORDS.filter(w=> state.category==='random' || w.category===state.category);
  }
  pool = shuffle(pool);
  const count = Math.min(10, pool.length);
  const chosen = [];
  while(chosen.length < count){
    chosen.push(pool[chosen.length % pool.length]);
  }
  return shuffle(chosen).slice(0,count);
}

function startGame(){
  state.queue = buildQueue();
  state.index = 0;
  state.stars = 0;
  state.xp = 0;
  state.correctCount = 0;
  showScreen('screen-game');
  const cat = CATEGORIES.find(c=>c.id===state.category);
  document.getElementById('catBadge').textContent = (cat? cat.icon+' '+cat.label : 'Random') + ' · ' + (state.level==='mixed' ? 'Mixed' : ({1:'Easy',2:'Medium',3:'Hard'}[state.level]));
  updateStatBar();
  buildKeyboard();
  loadQuestion();
}

/* ============ KEYBOARD ============ */
function buildKeyboard(){
  const rows = ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
  const kb = document.getElementById('keyboard');
  kb.replaceChildren();
  rows.forEach(row=>{
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    row.split('').forEach(letter=>{
      const key = document.createElement('button');
      key.className = 'key';
      key.textContent = letter;
      key.addEventListener('click', ()=>{
        soundClick();
        const inp = document.getElementById('answerInput');
        inp.value += letter.toLowerCase();
        inp.focus();
      });
      rowEl.appendChild(key);
    });
    kb.appendChild(rowEl);
  });
  const lastRow = document.createElement('div');
  lastRow.className = 'kb-row';
  const back = document.createElement('button');
  back.className = 'key action wide';
  back.textContent = '⌫';
  back.addEventListener('click', ()=>{
    const inp = document.getElementById('answerInput');
    inp.value = inp.value.slice(0,-1);
    inp.focus();
  });
  const enter = document.createElement('button');
  enter.className = 'key enter wide';
  enter.textContent = '✓ Enter';
  enter.addEventListener('click', submitAnswer);
  lastRow.appendChild(back);
  lastRow.appendChild(enter);
  kb.appendChild(lastRow);
}

/* ============ QUESTION RENDER ============ */
function loadQuestion(){
  const q = state.queue[state.index];
  state.lives = state.livesMax;
  state.hintRevealed = 0;
  state.answered = false;

  document.getElementById('progText').textContent = \`Specimen \${state.index+1} / \${state.queue.length}\`;
  const pct = Math.round((state.index)/state.queue.length*100);
  document.getElementById('progPct').textContent = pct+'%';
  document.getElementById('progFill').style.width = pct+'%';

  const clueWrap = document.getElementById('clueLines');
  clueWrap.replaceChildren();
  q.clues.forEach(c=>{
    const line = document.createElement('div');
    line.className = 'clue-line';
    line.textContent = c;
    clueWrap.appendChild(line);
  });

  document.getElementById('answerInput').value = '';
  document.getElementById('answerInput').disabled = false;
  document.getElementById('feedback').textContent = '';
  document.getElementById('feedback').className = 'feedback';
  document.getElementById('nameTag').textContent = '— '.repeat(q.answer.length).trim();

  renderLives();
  renderHint(q.answer);

  const stage = document.getElementById('cardStage');
  const sil = document.getElementById('emojiSil');
  const colour = document.getElementById('emojiColor');

  stage.style.visibility = 'hidden';

  // Kill the opacity transition so the reveal→silhouette state change below
  // is applied instantly instead of mid-fade (that mid-fade is what let the
  // new emoji show through in colour for a moment).
  sil.style.transition = 'none';
  colour.style.transition = 'none';

  stage.classList.remove('reveal');
  document.getElementById('specimenPanel').classList.remove('correct');
  sil.textContent = q.emoji;
  colour.textContent = q.emoji;

  // Force the browser to apply the instant (no-transition) state now,
  // before we restore the transition for the next reveal animation.
  void stage.offsetWidth;
  sil.style.transition = '';
  colour.style.transition = '';

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      stage.style.visibility = 'visible';
    });
  });

  document.getElementById('qmark').style.display = 'block';

  document.getElementById('answerInput').focus();
}

function renderLives(){
  document.getElementById('lives').textContent = '🍃'.repeat(state.lives) + '🥀'.repeat(state.livesMax-state.lives);
}

function renderHint(answer){
  let out = '';
  for(let i=0;i<answer.length;i++){
    out += (i < state.hintRevealed) ? answer[i].toUpperCase() : '_';
    out += ' ';
  }
  document.getElementById('hintDisplay').textContent = out.trim();
}

function updateStatBar(){
  document.getElementById('starCount').textContent = state.stars;
  document.getElementById('xpCount').textContent = state.xp;
}

/* ============ ANSWER SUBMISSION ============ */
document.getElementById('submitBtn').addEventListener('click', submitAnswer);
document.getElementById('answerInput').addEventListener('keydown', e=>{
  if(e.key === 'Enter') submitAnswer();
});

function submitAnswer(){
  if(state.answered) return;
  const q = state.queue[state.index];
  const inp = document.getElementById('answerInput');
  const guess = inp.value.trim().toLowerCase();
  if(!guess) return;

  if(guess === q.answer){
    handleCorrect(q);
  } else {
    handleWrong(q);
  }
}

function handleCorrect(q){
  state.answered = true;
  state.correctCount++;
  const starsEarned = state.lives === state.livesMax ? 3 : (state.lives === 2 ? 2 : 1);
  state.stars += starsEarned;
  state.xp += starsEarned * 5;
  updateStatBar();
  soundCorrect();

  const fb = document.getElementById('feedback');
  fb.className = 'feedback good';
  fb.textContent = starsEarned===3 ? '⭐⭐⭐ Perfect!' : (starsEarned===2 ? '⭐⭐ Nicely done!' : '⭐ Got it!');

  document.getElementById('answerInput').disabled = true;
  document.getElementById('cardStage').classList.add('reveal');
  document.getElementById('specimenPanel').classList.add('correct');
  document.getElementById('nameTag').textContent = q.answer.toUpperCase();
  document.getElementById('qmark').style.display = 'none';
  launchConfetti();

  scheduleTimeout(()=>{ if(state.answered) advance(); }, 2200);
}

function handleWrong(q){
  state.lives--;
  renderLives();
  soundWrong();

  const inp = document.getElementById('answerInput');
  inp.value = '';
  const notes = document.getElementById('notesPanel');
  notes.classList.remove('shake'); void notes.offsetWidth; notes.classList.add('shake');

  const fb = document.getElementById('feedback');
  fb.className = 'feedback bad';

  if(state.lives <= 0){
    state.answered = true;
    fb.textContent = \`Not quite — the answer was \${q.answer.toUpperCase()}.\`;
    document.getElementById('answerInput').disabled = true;
    document.getElementById('cardStage').classList.add('reveal');
    document.getElementById('nameTag').textContent = q.answer.toUpperCase();
    document.getElementById('qmark').style.display = 'none';
    scheduleTimeout(()=>{ if(state.answered) advance(); }, 2400);
  } else {
    fb.textContent = \`❌ Not quite! \${state.lives} attempt\${state.lives===1?'':'s'} remaining.\`;
    state.hintRevealed = Math.min(q.answer.length-1, state.hintRevealed+1);
    renderHint(q.answer);
  }
}

function advance(){
  state.answered = true;
  if(state.index === state.queue.length-1){
    endGame();
  } else {
    state.index++;
    loadQuestion();
  }
}

/* ============ CONFETTI ============ */
function launchConfetti(){
  const stage = document.getElementById('cardStage');
  const colors = ['#D9A441','#C1502E','#2F7A6D','#1F3D2B'];
  for(let i=0;i<14;i++){
    const dot = document.createElement('div');
    dot.className = 'confetti-dot';
    const size = 5 + Math.random()*5;
    dot.style.width = size+'px';
    dot.style.height = size+'px';
    dot.style.background = colors[i%colors.length];
    dot.style.left = (40+Math.random()*20)+'%';
    dot.style.bottom = '40%';
    dot.style.animation = \`pop \${0.6+Math.random()*0.5}s ease-out forwards\`;
    dot.style.animationDelay = (Math.random()*0.15)+'s';
    stage.appendChild(dot);
    scheduleTimeout(()=>dot.remove(), 1300);
  }
}

/* ============ SOUND TOGGLE / QUIT ============ */
document.getElementById('muteBtn').addEventListener('click', ()=>{
  state.soundOn = !state.soundOn;
  document.getElementById('muteBtn').textContent = state.soundOn ? '🔊' : '🔇';
});
document.getElementById('quitBtn').addEventListener('click', ()=>{
  showScreen('screen-home');
});

/* ============ END SCREEN ============ */
function endGame(){
  showScreen('screen-end');
  const total = state.queue.length;
  const accuracy = Math.round((state.correctCount/total)*100);
  document.getElementById('endCorrect').textContent = \`\${state.correctCount}/\${total}\`;
  document.getElementById('endAccuracy').textContent = \`\${accuracy}%\`;
  document.getElementById('endStars').textContent = \`⭐ \${state.stars}\`;
  document.getElementById('endXp').textContent = state.xp;

  let title = 'Keep exploring!';
  if(accuracy >= 90) title = 'Master Naturalist! 🏆';
  else if(accuracy >= 70) title = 'Skilled Explorer! 🧭';
  else if(accuracy >= 50) title = 'Budding Naturalist 🌱';
  document.getElementById('endTitle').textContent = title;
}

document.getElementById('playAgainBtn').addEventListener('click', startGame);
document.getElementById('chooseTopicBtn').addEventListener('click', ()=>showScreen('screen-home'));
if (root) {
  root.__whatAmICleanup = () => {
    timeouts.forEach(timer => window.clearTimeout(timer));
    timeouts.clear();
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close().catch(error => console.error('Unable to close What Am I audio.', error));
    }
    audioCtx = null;
  };
}
})();`;
    container.appendChild(script);

    return () => {
      container.__whatAmICleanup?.();
      delete container.__whatAmICleanup;
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, []);

  return (
    <>
      <style>{WhatAmI_CSS}</style>
      <div
        ref={containerRef}
        className="whatami-root"
        dangerouslySetInnerHTML={{ __html: WhatAmI_HTML }}
      />
    </>
  );
}
