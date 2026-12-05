'use client';

import { useState } from 'react';

const STORY_PAGES = [
  {
    title: 'The Lantern Takes Flight',
    paragraphs: [
      'Class 3T was preparing its Christmas Lantern Walk. Amira, Benji and Rosa carried a golden star lantern to the school gate. Teacher Mira explained, “The lantern will help families follow the snowy path to our fair.”',
      'A gust of wind lifted the lantern from Benji’s hands. It sailed over the garden wall toward Pine Hill. Then Rosa heard a soft mew. Their neighbor’s kitten, Mallow, had wandered after it.',
      'The friends told Teacher Mira right away. She called Park Keeper Ms. Reed, who brought a map and warm coats. “We will look together and stay on the safe path,” she said. The team set off while their classmates kept the fair ready.',
    ],
    question: 'What did the team go to look for?',
    options: ['A lost lantern and a kitten', 'A new classroom', 'A box of toy trains'],
    correctIndex: 0,
    illustrationAlt: 'Children outside a school as a star lantern blows toward a snowy hill.',
  },
  {
    title: 'Clues in the Snow',
    paragraphs: [
      'Ms. Reed studied the park map. Benji spotted tiny pawprints beside a strip of gold paper. The tracks pointed toward the pine path, so Amira held the map while Rosa carried a small hand lantern.',
      'They walked together behind Ms. Reed. Soon they found another piece of gold paper caught on a bush. The pawprints ended beside a little greenhouse at the edge of the park.',
      'A faint mew came from inside. Ms. Reed asked everyone to wait together while she checked the door. The kitten was close, but the greenhouse was locked.',
    ],
    question: 'Which clues helped the team find the greenhouse?',
    options: ['A trail of apples', 'Pawprints and gold paper', 'A red school bus'],
    correctIndex: 1,
    illustrationAlt: 'Children follow kitten pawprints and pieces of gold paper along a snowy pine path.',
  },
  {
    title: 'A Safe Plan',
    paragraphs: [
      'The wind grew stronger, and snow began to swirl between the trees. The star lantern glimmered high above them, caught on a low pine branch.',
      '“We should not climb or leave the path,” said Ms. Reed. She led the children to a covered park shelter and called the greenhouse caretaker on her radio.',
      'While they waited, Benji tied bright scarves to the shelter rail. The colorful markers showed the way back to the main path. Everyone stayed warm and together until the caretaker arrived with a key.',
    ],
    question: 'What was the safest choice during the storm?',
    options: ['Climb the pine tree alone', 'Run ahead through the snow', 'Stay with Ms. Reed and wait at the shelter'],
    correctIndex: 2,
    illustrationAlt: 'Children wait with a park keeper beneath a shelter while bright scarves mark the safe path.',
  },
  {
    title: 'Mallow Is Found',
    paragraphs: [
      'The caretaker unlocked the greenhouse door. Mallow was curled beside a tray of warm seedlings. The kitten hurried into Rosa’s arms and gave a happy purr.',
      'Outside, the star lantern was still caught on a low branch. The caretaker used a long garden pole to lift it down. No one needed to climb the tree.',
      'Ms. Reed checked the map, and the team followed their bright scarf markers back to the park gate. Mallow rode safely in the caretaker’s basket.',
    ],
    question: 'How did the caretaker safely reach the lantern?',
    options: ['By climbing the tree', 'With a long garden pole', 'By throwing a snowball'],
    correctIndex: 1,
    illustrationAlt: 'A kitten is reunited with a child beside a greenhouse as an adult lowers a lantern with a pole.',
  },
  {
    title: 'The Christmas Walk',
    paragraphs: [
      'Back at school, the children hung the star lantern above the gate. Its golden light shone across the snowy path, and families followed it to the Christmas fair.',
      'Mallow was safe at home, and the lantern was back where it belonged. Class 3T shared warm cocoa and told the story of their careful search.',
      '“We found our way by reading the clues, helping one another and listening to our grown-up,” said Amira. Everyone cheered as the lantern walk began.',
    ],
    question: 'Why did the team put the star lantern above the gate?',
    options: ['So it could blow away again', 'So families could find the safe path to the fair', 'So the greenhouse would be warmer'],
    correctIndex: 1,
    illustrationAlt: 'Families arrive at a Christmas fair beneath a bright star lantern while the children celebrate.',
  },
];

function PineTree({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 -88 32 -40 17 -40 43 -5 22 -5 48 32 -48 32 -22 -5 -43 -5 -17 -40 -32 -40Z" fill="#28765a" />
      <rect x="-7" y="30" width="14" height="24" rx="3" fill="#805d43" />
    </g>
  );
}

function Child({ x, y, coat, hat }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-12 -15 12 -15 17 13 -17 13Z" fill={coat} />
      <circle cx="0" cy="-28" r="11" fill="#efc7a6" />
      <path d="M-12 -29Q0 -43 12 -29L10 -35H-10Z" fill={hat} />
      <path d="M-12 -8 -23 2M12 -8 23 0M-9 13 -12 28M9 13 12 28" fill="none" stroke="#394a54" strokeWidth="5" />
      <circle cx="-4" cy="-28" r="1.2" fill="#3c302b" />
      <circle cx="4" cy="-28" r="1.2" fill="#3c302b" />
    </g>
  );
}

function StoryIllustration({ chapterIndex }) {
  const sceneId = `lantern-story-scene-${chapterIndex}`;
  const scenes = [
    <>
      <rect x="45" y="142" width="176" height="131" rx="6" fill="#fff4dd" stroke="#546c73" strokeWidth="4" />
      <path d="M35 147 133 80 232 147Z" fill="#bf5b49" stroke="#546c73" strokeWidth="4" />
      <rect x="67" y="176" width="38" height="39" rx="4" fill="#9dd8e4" />
      <rect x="157" y="176" width="38" height="39" rx="4" fill="#9dd8e4" />
      <rect x="113" y="222" width="38" height="51" fill="#8a6148" />
      <text x="133" y="164" textAnchor="middle" fill="#315c52" fontSize="14" fontWeight="bold">CLASS 3T</text>
      <PineTree x={293} y={275} scale={0.9} />
      <path d="M404 102 413 120 433 123 418 137 422 157 404 147 386 157 390 137 375 123 395 120Z" fill="#f6c94a" stroke="#ae7826" strokeWidth="3" />
      <path d="M339 147Q369 127 387 133M339 158Q366 145 381 148" fill="none" stroke="#91aeb4" strokeWidth="4" strokeLinecap="round" />
      <Child x={292} y={298} coat="#ee8065" hat="#d65448" />
      <Child x={356} y={298} coat="#5892b4" hat="#39769b" />
      <Child x={420} y={298} coat="#d9a83b" hat="#b88227" />
    </>,
    <>
      <PineTree x={84} y={278} scale={1.05} />
      <PineTree x={433} y={276} scale={0.88} />
      <path d="M114 303Q214 276 319 300T490 291" fill="none" stroke="#d4c5a5" strokeWidth="17" strokeLinecap="round" />
      {[155, 207, 258, 311, 358].map((x) => <g key={x} fill="#b77955"><ellipse cx={x} cy="284" rx="5" ry="8" /><circle cx={x + 7} cy="279" r="3" /><circle cx={x + 12} cy="282" r="3" /></g>)}
      <path d="M353 187 362 205 382 208 367 222 371 242 353 232 335 242 339 222 324 208 344 205Z" fill="#f6c94a" />
      <path d="M329 248Q354 233 377 248" fill="none" stroke="#a98a48" strokeWidth="3" strokeDasharray="5 6" />
      <Child x={205} y={299} coat="#ee8065" hat="#d65448" />
      <Child x={265} y={299} coat="#5892b4" hat="#39769b" />
      <Child x={325} y={299} coat="#d9a83b" hat="#b88227" />
      <rect x="31" y="318" width="457" height="7" rx="4" fill="#fff" />
    </>,
    <>
      <PineTree x={68} y={282} scale={1.15} />
      <PineTree x={451} y={281} scale={1} />
      <path d="M185 161 335 161 376 292 147 292Z" fill="#a9c5bf" stroke="#496b63" strokeWidth="5" />
      <path d="M201 178 319 178 349 269 174 269Z" fill="#d7ece3" />
      <path d="M258 166V289M161 236H357" stroke="#718c7e" strokeWidth="4" />
      <path d="M206 180 214 197 233 200 219 214 222 233 206 224 189 233 193 214 179 200 198 197Z" fill="#f3ce58" />
      <path d="M87 265H125M104 247V283M402 265H440M421 247V283" stroke="#bc574b" strokeWidth="5" />
      <path d="M87 247Q104 238 121 247M402 247Q421 238 438 247" fill="none" stroke="#bc574b" strokeWidth="4" />
      <Child x={205} y={303} coat="#ee8065" hat="#d65448" />
      <Child x={266} y={303} coat="#5892b4" hat="#39769b" />
      <Child x={327} y={303} coat="#d9a83b" hat="#b88227" />
    </>,
    <>
      <rect x="191" y="104" width="230" height="177" rx="12" fill="#c6e1d7" stroke="#53776b" strokeWidth="5" />
      <path d="M207 122H405V259H207Z" fill="#eaf4e9" />
      <path d="M273 123V259M340 123V259M208 190H405" stroke="#83a99b" strokeWidth="5" />
      <path d="M344 237Q365 208 386 237Q386 254 365 254Q344 254 344 237Z" fill="#ce945d" />
      <path d="M346 225 348 208 361 218M370 218 384 207 383 229" fill="#ce945d" stroke="#9d6848" strokeWidth="3" />
      <circle cx="359" cy="234" r="2" fill="#382d26" />
      <circle cx="371" cy="234" r="2" fill="#382d26" />
      <path d="M102 200Q157 171 216 185" fill="none" stroke="#8a694b" strokeWidth="7" strokeLinecap="round" />
      <path d="M91 204 117 181" stroke="#ad8054" strokeWidth="5" strokeLinecap="round" />
      <Child x={108} y={301} coat="#ee8065" hat="#d65448" />
      <Child x={151} y={301} coat="#5892b4" hat="#39769b" />
      <Child x={442} y={301} coat="#d9a83b" hat="#b88227" />
      <path d="M92 264H450" stroke="#c3d6cc" strokeWidth="5" />
    </>,
    <>
      <PineTree x={66} y={280} scale={0.9} />
      <PineTree x={456} y={281} scale={0.95} />
      <rect x="187" y="149" width="146" height="135" rx="6" fill="#fff1d2" stroke="#526d66" strokeWidth="5" />
      <path d="M176 154 260 91 344 154Z" fill="#bd5c4c" stroke="#526d66" strokeWidth="5" />
      <rect x="245" y="201" width="31" height="83" fill="#886247" />
      <path d="M260 104 267 119 284 121 271 133 274 150 260 142 246 150 249 133 236 121 253 119Z" fill="#f6c94a" />
      <path d="M92 225 111 231M408 221 427 227M125 182 139 190M381 181 395 189" stroke="#d5aa45" strokeWidth="4" strokeLinecap="round" />
      <Child x={191} y={302} coat="#ee8065" hat="#d65448" />
      <Child x={236} y={302} coat="#5892b4" hat="#39769b" />
      <Child x={284} y={302} coat="#d9a83b" hat="#b88227" />
      <Child x={329} y={302} coat="#71996d" hat="#4f7950" />
    </>,
  ];

  return (
    <svg className="winter-story-art" viewBox="0 0 520 360" role="img" aria-labelledby={sceneId}>
      <title id={sceneId}>{STORY_PAGES[chapterIndex].illustrationAlt}</title>
      <rect width="520" height="360" rx="18" fill="#dcecf0" />
      <circle cx="441" cy="50" r="25" fill="#fff7d9" />
      <path d="M0 278Q98 243 198 274T396 266T520 274V360H0Z" fill="#f8fcfb" />
      <path d="M0 312Q110 282 220 310T440 305T520 310V360H0Z" fill="#eaf4f1" />
      <g fill="#fff" opacity="0.9">
        <circle cx="42" cy="47" r="3" /><circle cx="118" cy="82" r="4" /><circle cx="204" cy="48" r="3" />
        <circle cx="300" cy="74" r="3" /><circle cx="380" cy="97" r="4" /><circle cx="482" cy="131" r="3" />
        <circle cx="73" cy="143" r="3" /><circle cx="468" cy="190" r="4" />
      </g>
      {scenes[chapterIndex]}
    </svg>
  );
}

const STYLES = `
.winter-story{box-sizing:border-box;width:100%;height:100%;min-height:0;overflow-y:auto;padding:clamp(12px,2.4vw,28px);background:#f5faf8;color:#23483d;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.winter-story *{box-sizing:border-box}
.winter-story-inner{display:flex;min-height:100%;flex-direction:column;max-width:1120px;margin:0 auto}
.winter-story-header{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px}
.winter-story-header strong{font-size:clamp(14px,2vw,18px)}
.winter-story-exit,.winter-story-nav button,.winter-story-choice,.winter-story-restart{min-height:44px;border:2px solid #d5e5dc;border-radius:12px;background:#fff;color:#23483d;font:inherit;font-weight:750;cursor:pointer}
.winter-story-exit{padding:9px 14px}
.winter-story-exit:hover,.winter-story-nav button:not(:disabled):hover,.winter-story-choice:hover{border-color:#53836a;background:#f0f8f2}
.winter-story-progress{height:8px;margin-bottom:20px;overflow:hidden;border-radius:99px;background:#dce9e1}
.winter-story-progress span{display:block;height:100%;border-radius:inherit;background:#d59a38;transition:width .25s ease}
.winter-story-content{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);align-items:start;gap:clamp(14px,2.3vw,26px)}
.winter-story-illustration{display:flex;align-items:center;min-width:0;overflow:hidden;border:1px solid #c8dcd0;border-radius:18px;background:#dcecf0}
.winter-story-art{display:block;width:100%;height:auto}
.winter-story-reading,.winter-story-question,.winter-story-finale{padding:clamp(16px,1.8vw,22px);border:1px solid #dce7dc;border-radius:18px;background:#fff}
.winter-story-reading small{color:#a46b1c;font-size:12px;font-weight:850;letter-spacing:.1em;text-transform:uppercase}
.winter-story-reading h1,.winter-story-finale h1{margin:8px 0 12px;color:#245444;font-size:clamp(24px,2.4vw,32px);line-height:1.12}
.winter-story-reading p,.winter-story-finale p{margin:0 0 10px;color:#394e45;font-size:clamp(15px,1.15vw,17px);line-height:1.55}
.winter-story-question{margin-top:16px}
.winter-story-question h2{margin:0 0 10px;color:#245444;font-size:clamp(18px,1.8vw,21px)}
.winter-story-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.winter-story-choice{padding:11px 12px;text-align:left;line-height:1.35}
.winter-story-choice[aria-pressed="true"]{border-color:#568a66;background:#e9f5e9}
.winter-story-choice:focus-visible,.winter-story-exit:focus-visible,.winter-story-nav button:focus-visible,.winter-story-restart:focus-visible{outline:3px solid #d59a38;outline-offset:2px}
.winter-story-feedback{min-height:22px;margin:9px 0 0;color:#52675b;font-weight:700}
.winter-story-feedback[data-correct="true"]{color:#287244}
.winter-story-feedback[data-correct="false"]{color:#9e4b31}
.winter-story-nav{display:flex;justify-content:space-between;gap:12px;margin-top:16px}
.winter-story-nav button,.winter-story-restart{padding:10px 18px}
.winter-story-nav button:last-child,.winter-story-restart{border-color:#266348;background:#266348;color:#fff}
.winter-story-nav button:disabled{opacity:.48;cursor:not-allowed}
.winter-story-finale{display:grid;margin-block:auto;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:center;gap:22px}
.winter-story-finale .winter-story-art{border:1px solid #c8dcd0;border-radius:16px}
.winter-story-restart{margin-top:8px}
@media(max-width:760px){.winter-story-content,.winter-story-finale{grid-template-columns:1fr;gap:12px}.winter-story-finale{margin-block:0}.winter-story-illustration{max-height:34vh}.winter-story-art{max-height:34vh}.winter-story-reading,.winter-story-question{padding:18px}.winter-story-choices{grid-template-columns:1fr}.winter-story-nav button{flex:1}}
@media(max-width:420px){.winter-story-header{align-items:flex-start}.winter-story-exit{padding:8px 10px}.winter-story-illustration{max-height:28vh}.winter-story-art{max-height:28vh}.winter-story-nav button{padding:9px 10px}}
`;

export default function WinterLanternStory({ onExit }) {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [complete, setComplete] = useState(false);
  const chapter = STORY_PAGES[chapterIndex];
  const isCorrect = answers[chapterIndex] === chapter.correctIndex;
  const isIncorrect = answers[chapterIndex] !== undefined && !isCorrect;

  function chooseAnswer(optionIndex) {
    if (isCorrect) return;
    setAnswers((current) => {
      const next = [...current];
      next[chapterIndex] = optionIndex;
      return next;
    });
  }

  function restart() {
    setChapterIndex(0);
    setAnswers([]);
    setComplete(false);
  }

  return (
    <div className="winter-story">
      <style>{STYLES}</style>
      <div className="winter-story-inner">
        <header className="winter-story-header">
          <button type="button" className="winter-story-exit" onClick={onExit}>← Mini Games</button>
          <strong>{complete ? 'Story complete!' : `Chapter ${chapterIndex + 1} of ${STORY_PAGES.length}`}</strong>
        </header>
        <div
          className="winter-story-progress"
          role="progressbar"
          aria-label="Story progress"
          aria-valuemin={0}
          aria-valuemax={STORY_PAGES.length}
          aria-valuenow={complete ? STORY_PAGES.length : chapterIndex + 1}
        >
          <span style={{ width: `${(complete ? 1 : (chapterIndex + 1) / STORY_PAGES.length) * 100}%` }} />
        </div>
        {complete ? (
          <main className="winter-story-finale">
            <StoryIllustration chapterIndex={STORY_PAGES.length - 1} />
            <div>
              <small>THE END</small>
              <h1>The Christmas Walk Begins!</h1>
              <p>Mallow is safe at home, and the golden lantern guides families to the fair. The team found the way by reading clues, helping one another and staying with a trusted grown-up.</p>
              <button type="button" className="winter-story-restart" onClick={restart}>Read the story again</button>
            </div>
          </main>
        ) : (
          <>
            <main className="winter-story-content">
              <div className="winter-story-illustration">
                <StoryIllustration chapterIndex={chapterIndex} />
              </div>
              <article className="winter-story-reading">
                <small>Chapter {chapterIndex + 1} · Read the story</small>
                <h1>{chapter.title}</h1>
                {chapter.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </article>
            </main>
            <section className="winter-story-question" aria-labelledby="winter-story-question-title">
              <h2 id="winter-story-question-title">{chapter.question}</h2>
              <div className="winter-story-choices">
                {chapter.options.map((option, index) => (
                  <button
                    type="button"
                    className="winter-story-choice"
                    key={option}
                    aria-pressed={answers[chapterIndex] === index}
                    disabled={isCorrect}
                    onClick={() => chooseAnswer(index)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="winter-story-feedback" aria-live="polite" data-correct={isCorrect ? 'true' : isIncorrect ? 'false' : undefined}>
                {isCorrect ? 'That’s right! You understood this chapter.' : isIncorrect ? 'Not quite. Read the chapter again and try another answer.' : 'Choose the answer that matches the story.'}
              </p>
            </section>
            <nav className="winter-story-nav" aria-label="Story chapters">
              <button type="button" disabled={chapterIndex === 0} onClick={() => setChapterIndex((current) => current - 1)}>Previous chapter</button>
              <button
                type="button"
                disabled={!isCorrect}
                onClick={() => chapterIndex < STORY_PAGES.length - 1 ? setChapterIndex((current) => current + 1) : setComplete(true)}
              >
                {chapterIndex < STORY_PAGES.length - 1 ? 'Next chapter' : 'Finish story'}
              </button>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}
