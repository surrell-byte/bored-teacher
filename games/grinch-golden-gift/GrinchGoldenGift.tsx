'use client';

import { useMemo, useState } from 'react';
import './grinchGoldenGift.css';

type Prize = 'cane' | 'empty' | 'grinch';
type Stocking = { id: number; prize: Prize; opened: boolean };
type Player = { name: string; canes: number; color: string };
type GameMode = 'regular' | 'esl';
type SetupStep = 'mode' | 'players' | null;
type ESLQuestion = { question: string; options: string[]; answer: number };

const ESL_QUESTIONS: ESLQuestion[] = [
  { question: 'What do people decorate at Christmas?', options: ['A Christmas tree', 'A beach ball', 'A bicycle'], answer: 0 },
  { question: 'What do people hang by the fireplace?', options: ['A raincoat', 'A stocking', 'A backpack'], answer: 1 },
  { question: 'Which treat is shaped like a hook?', options: ['A sandwich', 'A pancake', 'A candy cane'], answer: 2 },
  { question: 'What do people give to one another at Christmas?', options: ['Presents', 'Homework', 'Tickets'], answer: 0 },
  { question: 'Which drink is often served hot in winter?', options: ['Lemonade', 'Hot chocolate', 'Iced tea'], answer: 1 },
  { question: 'What season is Christmas in for many countries?', options: ['Summer', 'Winter', 'Autumn'], answer: 1 },
  { question: 'Which animal is said to pull Santa’s sleigh?', options: ['A penguin', 'A zebra', 'A reindeer'], answer: 2 },
  { question: 'What do people sing together at Christmas?', options: ['Football chants', 'Lullabies only', 'Carols'], answer: 2 },
  { question: 'Which word means “happy and celebratory”?', options: ['Sleepy', 'Festive', 'Empty'], answer: 1 },
  { question: 'Where does Santa put presents?', options: ['In the fridge', 'Under the tree', 'In the bath'], answer: 1 },
];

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
  const [players, setPlayers] = useState<Player[]>([
    { name: 'Player 1', canes: 0, color: 'mint' },
    { name: 'Player 2', canes: 0, color: 'berry' },
  ]);
  const [board, setBoard] = useState<Stocking[]>(makeBoard);
  const [turn, setTurn] = useState(0);
  const [message, setMessage] = useState('Pick a stocking. There are 2 Grinch traps hiding!');
  const [winner, setWinner] = useState<number | null>(null);
  const [picks, setPicks] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [questionUnlocked, setQuestionUnlocked] = useState(false);
  const [questionFeedback, setQuestionFeedback] = useState<'correct' | 'wrong' | null>(null);

  const unopened = useMemo(() => board.filter((stocking) => !stocking.opened).length, [board]);
  const question = ESL_QUESTIONS[questionIndex % ESL_QUESTIONS.length];

  function chooseMode(mode: GameMode) {
    setGameMode(mode);
    setSetupStep('players');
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
    setQuestionFeedback(null);
    setMessage(gameMode === 'esl'
      ? 'Answer a Christmas question to earn your stocking pick!'
      : 'Pick a stocking. There are 2 Grinch traps hiding!');
    setSetupStep(null);
  }

  function answerESLQuestion(answerIndex: number) {
    if (questionFeedback === 'correct') return;
    if (answerIndex === question.answer) {
      setQuestionUnlocked(true);
      setQuestionFeedback('correct');
    } else {
      setQuestionFeedback('wrong');
    }
  }

  function continueToBoard() {
    setQuestionOpen(false);
    setQuestionFeedback(null);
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

    if (current.canes >= 6) {
      setWinner(turn);
      setMessage(`${current.name} found all 6 candy canes and wins the Golden Gift!`);
      onComplete?.(current.canes, Math.round((nextPlayers.reduce((sum, player) => sum + player.canes, 0) / (picks + 1)) * 100));
      return;
    }

    if (gameMode === 'esl') {
      setQuestionIndex((index) => (index + 1) % ESL_QUESTIONS.length);
      setQuestionUnlocked(false);
      setQuestionFeedback(null);
      setQuestionOpen(true);
    }

    if (!nextBoard.some((stocking) => !stocking.opened)) {
      // A fresh stocking round keeps play moving if both players are still below six.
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
    setQuestionFeedback(null);
    setMessage(gameMode === 'esl'
      ? 'Answer a Christmas question to earn your stocking pick!'
      : 'Pick a stocking. There are 2 Grinch traps hiding!');
  }

  function renamePlayer(index: number, name: string) {
    setPlayers((current) => current.map((player, playerIndex) => playerIndex === index
      ? { ...player, name }
      : player));
  }

  return (
    <main className="ggg-root">
      <div className="ggg-snow" aria-hidden="true">
        <img src="/assets/games/grinch-golden-gift/snowy-pine-small.webp" alt="" />
        <img src="/assets/games/grinch-golden-gift/snow-drift.webp" alt="" />
        <img src="/assets/games/grinch-golden-gift/snowy-pine-medium.webp" alt="" />
        <img src="/assets/games/grinch-golden-gift/gold-sparkles.webp" alt="" />
      </div>
      <header className="ggg-header">
        <p className="ggg-subtitle">Find six candy canes before the Grinch catches you!</p>
      </header>

      <section className="ggg-scoreboard" aria-label="Player scores">
        {players.map((player, index) => (
          <div className={`ggg-player-card ${player.color} ${turn === index && winner === null ? 'active' : ''}`} key={player.color}>
            <div className="ggg-player-info"><label htmlFor={`ggg-name-${index}`}>PLAYER {index + 1}</label><input id={`ggg-name-${index}`} value={player.name} onChange={(event) => renamePlayer(index, event.target.value)} disabled={winner !== null} maxLength={16} /></div>
            <div className="ggg-score"><strong>{player.canes}</strong><img src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /><small>/ 6</small></div>
            {turn === index && winner === null && <span className="ggg-turn-tag">YOUR TURN</span>}
          </div>
        ))}
      </section>

      <section className="ggg-scene" aria-label="Stocking game board">
        <div className="ggg-cave-glow" aria-hidden="true" />
        <div className="ggg-fireplace" aria-hidden="true"><small>GRINCH’S LAIR</small></div>
        <div className="ggg-board-meta"><img src="/assets/games/grinch-golden-gift/snowy-holly.webp" alt="" /><span>STOCKING WALL · {gameMode === 'esl' ? 'ESL MODE' : 'REGULAR MODE'}</span><span>{unopened} stockings left</span></div>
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
        <div className="ggg-scene-floor" aria-hidden="true" />
      </section>

      <footer className="ggg-footer">
        <div className="ggg-feedback" role="status"><img src="/assets/games/grinch-golden-gift/gold-sparkles.webp" alt="" aria-hidden="true" />{message}</div>
        <div className="ggg-rules">
          <span><img src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /> Cane = +1</span>
          <span><img src="/assets/games/grinch-golden-gift/grinch-stock-smoke.webp" alt="" /> Grinch = −2</span>
          <span><img src="/assets/games/grinch-golden-gift/grinch-stock-top.webp" alt="" /> Empty = no change</span>
        </div>
        <button type="button" className="ggg-reset" onClick={resetGame}>{winner === null ? '↻  New game' : '↻  Play again'}</button>
      </footer>
      {setupStep !== null && (
        <div className="ggg-modal-backdrop">
          <section className="ggg-modal-card" role="dialog" aria-modal="true" aria-labelledby="ggg-setup-title">
            {setupStep === 'mode' ? (
              <>
                <div className="ggg-modal-kicker">🎄 The Grinch’s Golden Gift</div>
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
        </div>
      )}
      {questionOpen && setupStep === null && gameMode === 'esl' && winner === null && (
        <div className="ggg-modal-backdrop">
          <section className="ggg-modal-card ggg-question-modal" role="dialog" aria-modal="true" aria-labelledby="ggg-question-title">
            <div className="ggg-modal-kicker">{players[turn].name} · CHRISTMAS QUESTION</div>
            <h2 id="ggg-question-title">{question.question}</h2>
            <div className="ggg-question-options">
              {question.options.map((option, index) => (
                <button
                  type="button"
                  key={option}
                  className={questionFeedback === 'wrong' ? 'is-wrong' : ''}
                  onClick={() => answerESLQuestion(index)}
                  disabled={questionFeedback === 'correct'}
                >
                  <span>{String.fromCharCode(65 + index)}</span>{option}
                </button>
              ))}
            </div>
            {questionFeedback === 'wrong' && <p className="ggg-question-feedback is-wrong">Not quite. Try another answer.</p>}
            {questionFeedback === 'correct' && (
              <div className="ggg-question-feedback is-correct">
                <p>Correct! Now choose a stocking.</p>
                <button type="button" className="ggg-modal-start" onClick={continueToBoard}>Choose a stocking</button>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
