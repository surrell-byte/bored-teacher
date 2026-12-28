'use client';

import { useEffect, useState } from 'react';
import { resolveESLAnswerAttempt } from './grinchGoldenGiftLogic.mjs';
import './grinchGoldenGift.css';

type Prize = 'cane' | 'empty' | 'grinch';
type Stocking = { id: number; prize: Prize; opened: boolean };
type Player = { name: string; canes: number; color: string };
type GameMode = 'regular' | 'esl';
type SetupStep = 'mode' | 'how-to-play' | 'players' | null;
type TranslationLanguage = 'zh-CN' | 'th';
type ESLTranslation = { question: string; options: [string, string, string] };
type ESLQuestion = {
  question: string;
  options: [string, string, string];
  answer: number;
  translations: Record<TranslationLanguage, ESLTranslation>;
};

const TARGET_CANES = 4;
const ESL_RESULT_PAUSE_MS = 2500;

const ESL_QUESTIONS: ESLQuestion[] = [
  {
    question: 'What do people decorate at Christmas?',
    options: ['A Christmas tree', 'A beach ball', 'A bicycle'],
    answer: 0,
    translations: {
      'zh-CN': { question: '圣诞节人们会装饰什么？', options: ['圣诞树', '沙滩球', '自行车'] },
      th: { question: 'ผู้คนตกแต่งอะไรในวันคริสต์มาส?', options: ['ต้นคริสต์มาส', 'ลูกบอลชายหาด', 'จักรยาน'] },
    },
  },
  {
    question: 'What do people hang by the fireplace?',
    options: ['A raincoat', 'A stocking', 'A backpack'],
    answer: 1,
    translations: {
      'zh-CN': { question: '人们会在壁炉旁挂什么？', options: ['雨衣', '圣诞袜', '背包'] },
      th: { question: 'ผู้คนแขวนอะไรไว้ข้างเตาผิง?', options: ['เสื้อกันฝน', 'ถุงเท้าคริสต์มาส', 'กระเป๋าเป้'] },
    },
  },
  {
    question: 'Which treat is shaped like a hook?',
    options: ['A sandwich', 'A pancake', 'A candy cane'],
    answer: 2,
    translations: {
      'zh-CN': { question: '哪种甜食的形状像钩子？', options: ['三明治', '煎饼', '拐杖糖'] },
      th: { question: 'ขนมชนิดใดมีรูปร่างเหมือนตะขอ?', options: ['แซนด์วิช', 'แพนเค้ก', 'ลูกกวาดรูปไม้เท้า'] },
    },
  },
  {
    question: 'What do people give to one another at Christmas?',
    options: ['Presents', 'Homework', 'Tickets'],
    answer: 0,
    translations: {
      'zh-CN': { question: '圣诞节人们会互相送什么？', options: ['礼物', '作业', '票'] },
      th: { question: 'ผู้คนมอบอะไรให้กันในวันคริสต์มาส?', options: ['ของขวัญ', 'การบ้าน', 'ตั๋ว'] },
    },
  },
  {
    question: 'Which drink is often served hot in winter?',
    options: ['Lemonade', 'Hot chocolate', 'Iced tea'],
    answer: 1,
    translations: {
      'zh-CN': { question: '冬天常喝哪种热饮？', options: ['柠檬水', '热巧克力', '冰茶'] },
      th: { question: 'เครื่องดื่มชนิดใดมักเสิร์ฟแบบร้อนในฤดูหนาว?', options: ['น้ำมะนาว', 'ช็อกโกแลตร้อน', 'ชาเย็น'] },
    },
  },
  {
    question: 'What season is Christmas in for many countries?',
    options: ['Summer', 'Winter', 'Autumn'],
    answer: 1,
    translations: {
      'zh-CN': { question: '在许多国家，圣诞节处于哪个季节？', options: ['夏天', '冬天', '秋天'] },
      th: { question: 'ในหลายประเทศ คริสต์มาสอยู่ในฤดูใด?', options: ['ฤดูร้อน', 'ฤดูหนาว', 'ฤดูใบไม้ร่วง'] },
    },
  },
  {
    question: 'Which animal is said to pull Santa’s sleigh?',
    options: ['A penguin', 'A zebra', 'A reindeer'],
    answer: 2,
    translations: {
      'zh-CN': { question: '据说哪种动物会拉圣诞老人的雪橇？', options: ['企鹅', '斑马', '驯鹿'] },
      th: { question: 'สัตว์ชนิดใดที่เชื่อกันว่าลากเลื่อนของซานตาคลอส?', options: ['นกเพนกวิน', 'ม้าลาย', 'กวางเรนเดียร์'] },
    },
  },
  {
    question: 'What do people sing together at Christmas?',
    options: ['Football chants', 'Lullabies only', 'Carols'],
    answer: 2,
    translations: {
      'zh-CN': { question: '圣诞节人们会一起唱什么？', options: ['足球助威歌', '只有摇篮曲', '圣诞颂歌'] },
      th: { question: 'ผู้คนร้องเพลงอะไรร่วมกันในวันคริสต์มาส?', options: ['เพลงเชียร์ฟุตบอล', 'เพลงกล่อมเด็กเท่านั้น', 'เพลงคริสต์มาสแบบดั้งเดิม'] },
    },
  },
  {
    question: 'Which word means “happy and celebratory”?',
    options: ['Sleepy', 'Festive', 'Empty'],
    answer: 1,
    translations: {
      'zh-CN': { question: '哪个词的意思是“快乐而喜庆”？', options: ['困倦的', '喜庆的', '空的'] },
      th: { question: 'คำใดหมายถึง “มีความสุขและเฉลิมฉลอง”?', options: ['ง่วงนอน', 'รื่นเริง', 'ว่างเปล่า'] },
    },
  },
  {
    question: 'Where does Santa put presents?',
    options: ['In the fridge', 'Under the tree', 'In the bath'],
    answer: 1,
    translations: {
      'zh-CN': { question: '圣诞老人把礼物放在哪里？', options: ['在冰箱里', '在圣诞树下', '在浴缸里'] },
      th: { question: 'ซานตาคลอสวางของขวัญไว้ที่ไหน?', options: ['ในตู้เย็น', 'ใต้ต้นคริสต์มาส', 'ในอ่างอาบน้ำ'] },
    },
  },
];

const ESL_UI_COPY = {
  'zh-CN': {
    questionLabel: '圣诞节问题',
    retry: '不太对，再试一次。',
    reveal: (answer: string) => `不太对。正确答案是${answer}。`,
    correct: '答对了！现在选择一只圣诞袜。',
    chooseStocking: '选择一只圣诞袜',
  },
  th: {
    questionLabel: 'คำถามวันคริสต์มาส',
    retry: 'ยังไม่ถูก ลองอีกครั้งนะ',
    reveal: (answer: string) => `ยังไม่ถูก คำตอบที่ถูกต้องคือ${answer}`,
    correct: 'ถูกต้อง! ตอนนี้เลือกถุงเท้าคริสต์มาสได้เลย',
    chooseStocking: 'เลือกถุงเท้าคริสต์มาส',
  },
};

const makeBoard = (): Stocking[] => {
  const prizes: Prize[] = [
    ...Array.from({ length: 12 }, () => 'cane' as const),
    ...Array.from({ length: 6 }, () => 'empty' as const),
    'grinch', 'grinch',
  ];
  return prizes
    .map((prize, id) => ({ prize, id, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ prize, id }) => ({ prize, id, opened: false }));
};

export default function GrinchGoldenGift({ onComplete }: { onComplete?: (score: number, accuracy: number) => void }) {
  const [setupStep, setSetupStep] = useState<SetupStep>('mode');
  const [gameMode, setGameMode] = useState<GameMode>('regular');
  const [translationLanguage, setTranslationLanguage] = useState<TranslationLanguage>('zh-CN');
  const [players, setPlayers] = useState<Player[]>([
    { name: 'Player 1', canes: 0, color: 'mint' },
    { name: 'Player 2', canes: 0, color: 'berry' },
  ]);
  const [board, setBoard] = useState<Stocking[]>(makeBoard);
  const [turn, setTurn] = useState(0);
  const [message, setMessage] = useState('');
  const [winner, setWinner] = useState<number | null>(null);
  const [picks, setPicks] = useState(0);
  const [seenInstructions, setSeenInstructions] = useState<GameMode[]>([]);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [questionUnlocked, setQuestionUnlocked] = useState(false);
  const [nextQuestionPending, setNextQuestionPending] = useState(false);
  const [questionFeedback, setQuestionFeedback] = useState<'correct' | 'retry' | 'reveal' | null>(null);
  const [wrongAttemptCount, setWrongAttemptCount] = useState(0);
  const [wrongAnswers, setWrongAnswers] = useState<number[]>([]);

  const question = ESL_QUESTIONS[questionIndex % ESL_QUESTIONS.length];
  const questionTranslation = question.translations[translationLanguage];
  const eslCopy = ESL_UI_COPY[translationLanguage];

  useEffect(() => {
    if (!nextQuestionPending) return;
    const timer = window.setTimeout(() => {
      setQuestionOpen(true);
      setNextQuestionPending(false);
    }, ESL_RESULT_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [nextQuestionPending]);

  function chooseMode(mode: GameMode) {
    setGameMode(mode);
    setSetupStep(seenInstructions.includes(mode) ? 'players' : 'how-to-play');
  }

  function continueFromHowToPlay() {
    setSeenInstructions((current) => current.includes(gameMode) ? current : [...current, gameMode]);
    if (setupStep === 'how-to-play') {
      setSetupStep('players');
    } else {
      setHowToPlayOpen(false);
    }
  }

  function startGame() {
    const nextPlayers = players.map((player, index) => ({
      ...player,
      name: player.name.trim() || `Player ${index + 1}`,
      canes: 0,
    }));
    setPlayers(nextPlayers);
    setBoard(makeBoard());
    setTurn(0);
    setWinner(null);
    setPicks(0);
    setQuestionIndex(0);
    setQuestionUnlocked(gameMode === 'regular');
    setQuestionOpen(gameMode === 'esl');
    setNextQuestionPending(false);
    setQuestionFeedback(null);
    setWrongAttemptCount(0);
    setWrongAnswers([]);
    setMessage('');
    setSetupStep(null);
  }

  function answerESLQuestion(answerIndex: number) {
    if (questionFeedback === 'correct' || questionFeedback === 'reveal') return;
    const attempt = resolveESLAnswerAttempt(answerIndex, question.answer, wrongAttemptCount);
    setWrongAttemptCount(attempt.wrongAttemptCount);
    if (attempt.outcome === 'correct') {
      setQuestionUnlocked(true);
      setQuestionFeedback('correct');
    } else {
      setQuestionFeedback(attempt.outcome);
      setWrongAnswers((current) => current.includes(answerIndex) ? current : [...current, answerIndex]);
      if (attempt.outcome === 'reveal') setQuestionUnlocked(true);
    }
  }

  function continueToBoard() {
    setQuestionOpen(false);
    setQuestionFeedback(null);
    setWrongAttemptCount(0);
    setWrongAnswers([]);
  }

  function pickStocking(id: number) {
    if (winner !== null || setupStep !== null || (gameMode === 'esl' && (!questionUnlocked || questionOpen))) return;
    const picked = board.find((stocking) => stocking.id === id);
    if (!picked || picked.opened) return;
    const nextPlayers = players.map((player) => ({ ...player }));
    const current = nextPlayers[turn];
    const nextTurn = (turn + 1) % nextPlayers.length;
    let nextMessage = '';

    if (picked.prize === 'cane') {
      current.canes += 1;
      nextMessage = `${current.name} found a candy cane! Sweet!`;
    } else if (picked.prize === 'grinch') {
      current.canes = Math.max(0, current.canes - 2);
      nextMessage = `Oh no! The Grinch woke up. ${current.name} lost 2 candy canes (minimum 0).`;
    } else {
      nextMessage = `Just fluff! ${current.name} found an empty stocking.`;
    }

    const nextBoard = board.map((stocking) => stocking.id === id ? { ...stocking, opened: true } : stocking);
    setBoard(nextBoard);
    setPlayers(nextPlayers);
    setPicks((count) => count + 1);

    if (current.canes >= TARGET_CANES) {
      setWinner(turn);
      setMessage(`${current.name} found all ${TARGET_CANES} candy canes and wins the Golden Gift!`);
      onComplete?.(current.canes, Math.round((nextPlayers.reduce((sum, player) => sum + player.canes, 0) / (picks + 1)) * 100));
      return;
    }

    if (gameMode === 'esl') {
      setQuestionIndex((index) => (index + 1) % ESL_QUESTIONS.length);
      setQuestionUnlocked(false);
      setQuestionFeedback(null);
      setWrongAttemptCount(0);
      setWrongAnswers([]);
      setNextQuestionPending(true);
    }

    if (!nextBoard.some((stocking) => !stocking.opened)) {
      // A fresh stocking round keeps play moving if both players are still below the target.
      setBoard(makeBoard());
      nextMessage += ' New stockings have been hung!';
    }
    setTurn(nextTurn);
    setMessage(`${nextMessage} ${nextPlayers[nextTurn].name}, you’re up!`);
  }

  function resetGame() {
    setPlayers((current) => current.map((player) => ({ ...player, canes: 0 })));
    setBoard(makeBoard());
    setTurn(0);
    setWinner(null);
    setPicks(0);
    setQuestionIndex(0);
    setQuestionUnlocked(gameMode === 'regular');
    setQuestionOpen(gameMode === 'esl');
    setNextQuestionPending(false);
    setQuestionFeedback(null);
    setWrongAttemptCount(0);
    setWrongAnswers([]);
    setMessage('');
  }

  function renamePlayer(index: number, name: string) {
    setPlayers((current) => current.map((player, playerIndex) => playerIndex === index
      ? { ...player, name }
      : player));
  }

  function renderHowToPlay() {
    return (
      <section className="ggg-modal-card ggg-how-to-play-card" role="dialog" aria-modal="true" aria-labelledby="ggg-how-to-play-title">
        <div className="ggg-modal-kicker">{gameMode === 'esl' ? 'ESL MODE' : 'REGULAR MODE'}</div>
        <h1 id="ggg-how-to-play-title">How to play</h1>
        <p>Take turns choosing a stocking. Collect {TARGET_CANES} candy canes to win the Golden Gift.</p>
        <div className="ggg-how-to-play-rules">
          <span><img src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" />Candy cane: +1</span>
          <span><img src="/assets/games/grinch-golden-gift/grinch-stock-smoke.webp" alt="" />Grinch trap: −2 (your score cannot go below 0)</span>
          <span><img src="/assets/games/grinch-golden-gift/grinch-stock-top.webp" alt="" />Empty stocking: no change</span>
        </div>
        {gameMode === 'esl' && <p>In ESL mode, answer a Christmas question correctly before each stocking pick. If you miss, try another answer.</p>}
        {gameMode === 'esl' && (
          <label className="ggg-language-picker">
            <span>Question translations</span>
            <select
              value={translationLanguage}
              onChange={(event) => {
                const language = event.currentTarget.value;
                if (language === 'zh-CN' || language === 'th') setTranslationLanguage(language);
              }}
            >
              <option value="zh-CN">English + Chinese (简体中文)</option>
              <option value="th">English + Thai (ภาษาไทย)</option>
            </select>
          </label>
        )}
        <button type="button" className="ggg-modal-start" onClick={continueFromHowToPlay}>
          {setupStep === 'how-to-play' ? 'Continue to players' : 'Back to game'}
        </button>
      </section>
    );
  }

  return (
    <main className="ggg-root">
      <section className="ggg-scoreboard" aria-label="Player scores">
        {players.map((player, index) => (
          <div className={`ggg-player-card ${player.color} ${turn === index && winner === null ? 'active' : ''}`} key={player.color}>
            <div className="ggg-player-info"><label htmlFor={`ggg-name-${index}`}>PLAYER {index + 1}</label><input id={`ggg-name-${index}`} value={player.name} onChange={(event) => renamePlayer(index, event.target.value)} disabled={winner !== null} maxLength={16} /></div>
            <div className="ggg-score"><strong>{player.canes}</strong><img src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /><small>/ {TARGET_CANES}</small></div>
            {turn === index && winner === null && <span className="ggg-turn-tag">YOUR TURN</span>}
          </div>
        ))}
      </section>

      <section className="ggg-scene" aria-label="Stocking game board">
        <div className="ggg-cave-glow" aria-hidden="true" />
        <div className="ggg-fireplace" aria-hidden="true"><small>GRINCH’S LAIR</small></div>
        <div className="ggg-feedback" role="status">{message}</div>
        <div className="ggg-stockings">
          {board.map((stocking, index) => (
            <button
              className={`ggg-stocking ${stocking.opened ? `revealed ${stocking.prize}` : ''}`}
              key={stocking.id}
              type="button"
              onClick={() => pickStocking(stocking.id)}
              disabled={stocking.opened || winner !== null || setupStep !== null || (gameMode === 'esl' && (!questionUnlocked || questionOpen))}
              aria-label={stocking.opened ? `Stocking ${index + 1}: ${stocking.prize === 'cane' ? 'candy cane' : stocking.prize === 'grinch' ? 'Grinch trap' : 'empty'}` : `Choose covered stocking ${index + 1}`}
            >
              {stocking.opened ? (
                stocking.prize === 'cane' ? (
                  <><img className="ggg-reveal-sprite" src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /><small>CANE!</small></>
                ) : stocking.prize === 'grinch' ? (
                  <><span className="ggg-reveal-trap"><img src="/assets/games/grinch-golden-gift/grinch-stock-smoke.webp" alt="" /><img src="/assets/games/grinch-golden-gift/broken-candy-canes.webp" alt="" /></span><small>GRINCH!</small></>
                ) : (
                  <><img className="ggg-reveal-sprite ggg-reveal-empty" src="/assets/games/grinch-golden-gift/grinch-stock-top.webp" alt="" /><small>EMPTY</small></>
                )
              ) : (
                <>
                  <img
                    className="ggg-covered-sprite"
                    src={`/assets/games/grinch-golden-gift/${['red', 'green', 'gold'][index % 3]}-stocking.webp`}
                    alt=""
                  />
                  <small>{String(index + 1).padStart(2, '0')}</small>
                </>
              )}
            </button>
          ))}
        </div>
        <footer className="ggg-footer">
          <div className="ggg-footer-actions">
            <button type="button" className="ggg-help" onClick={() => setHowToPlayOpen(true)}>How to play</button>
            <button type="button" className="ggg-reset" onClick={resetGame}>{winner === null ? '↻  New game' : '↻  Play again'}</button>
          </div>
        </footer>
        <div className="ggg-scene-floor" aria-hidden="true" />
      </section>

      {setupStep !== null && (
        <div className="ggg-modal-backdrop">
          {setupStep === 'how-to-play' ? renderHowToPlay() : (
            <section className="ggg-modal-card" role="dialog" aria-modal="true" aria-labelledby="ggg-setup-title">
              {setupStep === 'mode' ? (
                <>
                  <div className="ggg-modal-kicker">The Grinch’s Golden Gift</div>
                  <h1 id="ggg-setup-title">Choose a game mode</h1>
                  <div className="ggg-mode-choices">
                    <button type="button" className="ggg-mode-choice" onClick={() => chooseMode('regular')}>
                      <strong>Regular mode</strong>
                      <span>Pick a stocking whenever it is your turn. No questions first.</span>
                    </button>
                    <button type="button" className="ggg-mode-choice" onClick={() => chooseMode('esl')}>
                      <strong>ESL mode</strong>
                      <span>Answer a Christmas question before each stocking pick.</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="ggg-modal-kicker">{gameMode === 'esl' ? '📚 ESL MODE' : '🎁 REGULAR MODE'}</div>
                  <h1 id="ggg-setup-title">Enter player names</h1>
                  <div className="ggg-name-fields">
                    {players.map((player, index) => (
                      <label key={player.color} htmlFor={`ggg-setup-name-${index}`}>
                        Player {index + 1}
                        <input
                          id={`ggg-setup-name-${index}`}
                          value={player.name}
                          onChange={(event) => renamePlayer(index, event.target.value)}
                          maxLength={16}
                          autoComplete="off"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="ggg-modal-actions">
                    <button type="button" className="ggg-modal-back" onClick={() => setSetupStep('mode')}>Back</button>
                    <button type="button" className="ggg-modal-start" onClick={startGame}>Start game</button>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}
      {howToPlayOpen && setupStep === null && (
        <div className="ggg-modal-backdrop">
          {renderHowToPlay()}
        </div>
      )}
      {questionOpen && setupStep === null && gameMode === 'esl' && winner === null && (
        <div className="ggg-modal-backdrop">
          <section className="ggg-modal-card ggg-question-modal" role="dialog" aria-modal="true" aria-labelledby="ggg-question-title">
            <div className="ggg-modal-kicker">
              {players[turn].name} · CHRISTMAS QUESTION
              <span className="ggg-translated-copy" lang={translationLanguage}>{eslCopy.questionLabel}</span>
            </div>
            <h2 id="ggg-question-title">
              <span>{question.question}</span>
              <span className="ggg-translated-copy" lang={translationLanguage}>{questionTranslation.question}</span>
            </h2>
            <div className="ggg-question-options">
              {question.options.map((option, index) => (
                <button
                  type="button"
                  key={option}
                  className={(questionFeedback === 'correct' || questionFeedback === 'reveal') && index === question.answer ? 'is-correct' : wrongAnswers.includes(index) ? 'is-wrong' : ''}
                  onClick={() => answerESLQuestion(index)}
                  disabled={questionFeedback === 'correct' || questionFeedback === 'reveal'}
                >
                  <span className="ggg-answer-letter">{String.fromCharCode(65 + index)}</span>
                  <span className="ggg-answer-copy">
                    <span>{option}</span>
                    <span className="ggg-translated-copy" lang={translationLanguage}>{questionTranslation.options[index]}</span>
                  </span>
                </button>
              ))}
            </div>
            {questionFeedback === 'retry' && (
              <p className="ggg-question-feedback is-wrong">
                <span>Not quite. Try another answer.</span>
                <span className="ggg-translated-copy" lang={translationLanguage}>{eslCopy.retry}</span>
              </p>
            )}
            {questionFeedback === 'reveal' && (
              <div className="ggg-question-feedback is-wrong">
                <p>
                  <span>Not quite. The correct answer is {question.options[question.answer]}.</span>
                  <span className="ggg-translated-copy" lang={translationLanguage}>{eslCopy.reveal(questionTranslation.options[question.answer])}</span>
                </p>
                <button type="button" className="ggg-modal-start ggg-bilingual-control" onClick={continueToBoard}>
                  <span>Choose a stocking</span>
                  <span lang={translationLanguage}>{eslCopy.chooseStocking}</span>
                </button>
              </div>
            )}
            {questionFeedback === 'correct' && (
              <div className="ggg-question-feedback is-correct">
                <p>
                  <span>Correct! Now choose a stocking.</span>
                  <span className="ggg-translated-copy" lang={translationLanguage}>{eslCopy.correct}</span>
                </p>
                <button type="button" className="ggg-modal-start ggg-bilingual-control" onClick={continueToBoard}>
                  <span>Choose a stocking</span>
                  <span lang={translationLanguage}>{eslCopy.chooseStocking}</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}
      {winner !== null && (
        <div className="ggg-modal-backdrop">
          <section className="ggg-modal-card ggg-victory-card" role="dialog" aria-modal="true" aria-labelledby="ggg-victory-title">
            <div className="ggg-victory-kicker">GOLDEN GIFT CLAIMED</div>
            <div className="ggg-victory-icon" aria-hidden="true">🏆</div>
            <h1 id="ggg-victory-title">{players[winner].name} wins!</h1>
            <p>Found all {TARGET_CANES} candy canes and claimed the Golden Gift!</p>
            <button type="button" className="ggg-modal-start" onClick={resetGame}>Play again</button>
          </section>
        </div>
      )}
    </main>
  );
}
