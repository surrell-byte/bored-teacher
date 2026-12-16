'use client';

import { useEffect, useRef, useState } from 'react';
import './santasHiddenTreasure.css';

const HAT_COUNT = 28;
const CANE_COUNT = 7;
const TEAM_COLORS = ['#15ad5b', '#f4ad00', '#08a9e0'];
const TEAM_DEFAULTS = ['Team 1', 'Team 2', 'Team 3'];
const QUESTIONS = [
  { prompt: 'In which month is Christmas celebrated?', answers: ['December', 'June', 'September'], correct: 0 },
  { prompt: 'What do many people decorate at Christmas?', answers: ['A Christmas tree', 'A school bus', 'A mailbox'], correct: 0 },
  { prompt: 'What does Santa wear on his head?', answers: ['A red hat', 'A yellow helmet', 'A blue crown'], correct: 0 },
  { prompt: 'Which animals pull Santa’s sleigh?', answers: ['Reindeer', 'Tigers', 'Penguins'], correct: 0 },
  { prompt: 'What do people sometimes hang by the fireplace?', answers: ['Stockings', 'Gloves', 'Backpacks'], correct: 0 },
  { prompt: 'What colour is Rudolph’s nose?', answers: ['Red', 'Green', 'Purple'], correct: 0 },
  { prompt: 'What do people put on a Christmas tree to make it shine?', answers: ['Lights', 'Shoes', 'Spoons'], correct: 0 },
  { prompt: 'What is another word for a Christmas gift?', answers: ['A present', 'A blanket', 'A letter'], correct: 0 },
  { prompt: 'What do people sing together at Christmas?', answers: ['Carols', 'Lullabies', 'Anthems'], correct: 0 },
  { prompt: 'Which treat is shaped like a hook and often red and white?', answers: ['A candy cane', 'A cookie', 'A cupcake'], correct: 0 },
  { prompt: 'What does Santa ride in to travel through the sky?', answers: ['A sleigh', 'A bicycle', 'A boat'], correct: 0 },
  { prompt: 'Where does Santa live in many Christmas stories?', answers: ['The North Pole', 'The South Pole', 'The desert'], correct: 0 },
  { prompt: 'What do bells do?', answers: ['Ring', 'Melt', 'Whisper'], correct: 0 },
  { prompt: 'When is Christmas Eve?', answers: ['The day before Christmas', 'The day after Christmas', 'A week after Christmas'], correct: 0 },
  { prompt: 'What do people use to wrap a present?', answers: ['Wrapping paper', 'A towel', 'A map'], correct: 0 },
  { prompt: 'What is often placed at the top of a Christmas tree?', answers: ['A star', 'A shoe', 'A book'], correct: 0 },
  { prompt: 'What is a snowman usually made from?', answers: ['Snow', 'Sand', 'Leaves'], correct: 0 },
  { prompt: 'What can you send to wish someone a merry Christmas?', answers: ['A greeting card', 'A shopping list', 'A homework sheet'], correct: 0 },
  { prompt: 'Which warm drink do people often enjoy in winter?', answers: ['Hot chocolate', 'Lemonade', 'Iced tea'], correct: 0 },
  { prompt: 'What is a gingerbread house usually made from?', answers: ['Gingerbread', 'Cheese', 'Rice'], correct: 0 },
  { prompt: 'Which greeting do people use at Christmas?', answers: ['Merry Christmas!', 'Good morning only!', 'Happy Halloween!'], correct: 0 },
  { prompt: 'What does Santa carry presents in?', answers: ['A sack', 'A suitcase', 'A basket of flowers'], correct: 0 },
  { prompt: 'Where are presents often placed before they are opened?', answers: ['Under the tree', 'On the roof', 'In the bath'], correct: 0 },
  { prompt: 'What do many children open on Christmas morning?', answers: ['Presents', 'Classroom windows', 'Umbrellas'], correct: 0 },
  { prompt: 'What shape is a Christmas wreath?', answers: ['A circle', 'A square', 'A triangle'], correct: 0 },
  { prompt: 'What can you build outside when there is enough snow?', answers: ['A snowman', 'A sandcastle', 'A treehouse'], correct: 0 },
  { prompt: 'What colour are holly berries usually shown as?', answers: ['Red', 'Blue', 'White'], correct: 0 },
  { prompt: 'What do elves help Santa make in many stories?', answers: ['Toys', 'Cars', 'Sandwiches'], correct: 0 },
];

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function createQuestionDeck() {
  return shuffle(QUESTIONS).map((question) => {
    const answers = shuffle(question.answers.map((answer, index) => ({ answer, correct: index === question.correct })));
    return {
      ...question,
      answers: answers.map(({ answer }) => answer),
      correct: answers.findIndex(({ correct }) => correct),
    };
  });
}

function createHatBoard() {
  const caneIds = new Set(shuffle(Array.from({ length: HAT_COUNT }, (_, index) => index)).slice(0, CANE_COUNT));
  return Array.from({ length: HAT_COUNT }, (_, index) => ({
    id: index,
    hasCane: caneIds.has(index),
    revealed: false,
  }));
}

function SantaHat({ revealed, hasCane, hatId }) {
  if (revealed && hasCane) {
    return <CandyCaneIcon className="sht-candy-cane" hatId={hatId} />;
  }

  if (revealed) {
    return <span className="sht-empty-hat" aria-hidden="true">✦</span>;
  }

  const hatSprite = `/assets/games/santa-hidden-treasure/santa-hat-${(hatId % 3) + 1}.webp`;
  return (
    <img className="sht-hat-art" src={hatSprite} alt="" draggable="false" />
  );
}

function CandyCaneIcon({ className = '', hatId = 0 }) {
  const caneSprite = `/assets/games/santa-hidden-treasure/candy-cane-${(hatId % 2) + 1}.webp`;
  return (
    <img className={className} src={caneSprite} alt="" draggable="false" />
  );
}

export default function SantasHiddenTreasure({ onComplete }) {
  const [screen, setScreen] = useState('welcome');
  const [playMode, setPlayMode] = useState('esl');
  const [teamNames, setTeamNames] = useState(TEAM_DEFAULTS);
  const [teams, setTeams] = useState(TEAM_DEFAULTS.map((name) => ({ name, score: 0 })));
  const [board, setBoard] = useState([]);
  const [activeTeam, setActiveTeam] = useState(0);
  const [questionDeck, setQuestionDeck] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [phase, setPhase] = useState('question');
  const [feedback, setFeedback] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [activePanel, setActivePanel] = useState('questions');
  const [winner, setWinner] = useState(null);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState(0);
  const timerRef = useRef(null);
  const completionSentRef = useRef(false);

  const currentQuestion = questionDeck[questionIndex];
  const foundCanes = teams.reduce((total, team) => total + team.score, 0);
  const revealedCount = board.filter((hat) => hat.revealed).length;

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (winner === null || completionSentRef.current) return;
    completionSentRef.current = true;
    const accuracy = answeredQuestions > 0 ? Math.round((correctAnswers / answeredQuestions) * 100) : 0;
    onComplete?.(teams[winner]?.score ?? CANE_COUNT, accuracy);
  }, [answeredQuestions, correctAnswers, onComplete, teams, winner]);

  function startGame() {
    window.clearTimeout(timerRef.current);
    const names = teamNames.map((name, index) => name.trim() || `Team ${index + 1}`);
    const deck = createQuestionDeck();
    setTeamNames(names);
    setTeams(names.map((name) => ({ name, score: 0 })));
    setBoard(createHatBoard());
    setActiveTeam(0);
    setQuestionDeck(deck);
    setQuestionIndex(0);
    setPhase(playMode === 'esl' ? 'question' : 'pick');
    setFeedback(playMode === 'esl' ? 'Answer correctly to choose a Santa hat.' : 'Choose any covered Santa hat.');
    setSelectedAnswer(null);
    setWinner(null);
    setCorrectAnswers(0);
    setAnsweredQuestions(0);
    setActivePanel(playMode === 'esl' ? 'questions' : null);
    completionSentRef.current = false;
    setScreen('game');
  }

  function advanceTurn() {
    const nextTeam = (activeTeam + 1) % teams.length;
    const nextQuestion = questionIndex + 1;
    setActiveTeam(nextTeam);
    if (nextQuestion >= questionDeck.length) {
      setQuestionDeck(createQuestionDeck());
      setQuestionIndex(0);
    } else {
      setQuestionIndex(nextQuestion);
    }
    setSelectedAnswer(null);
    setPhase(playMode === 'esl' ? 'question' : 'pick');
    setFeedback(playMode === 'esl'
      ? `${teams[nextTeam].name}, answer the question to earn a hat pick.`
      : `${teams[nextTeam].name}, choose a covered Santa hat.`);
    setActivePanel(playMode === 'esl' ? 'questions' : null);
  }

  function chooseAnswer(answerIndex) {
    if (playMode !== 'esl' || phase !== 'question' || selectedAnswer !== null || !currentQuestion) return;
    const isCorrect = answerIndex === currentQuestion.correct;
    setSelectedAnswer(answerIndex);
    setAnsweredQuestions((count) => count + 1);
    if (isCorrect) {
      setCorrectAnswers((count) => count + 1);
      setPhase('pick');
      setFeedback('Correct! Choose one of the Santa hats.');
      setActivePanel(null);
      return;
    }

    setPhase('waiting');
    setFeedback(`The answer was “${currentQuestion.answers[currentQuestion.correct]}”. Next team is up.`);
    timerRef.current = window.setTimeout(advanceTurn, 1500);
  }

  function revealHat(hat) {
    if (phase !== 'pick' || hat.revealed || winner !== null) return;
    const hasCane = hat.hasCane;
    const nextScore = teams[activeTeam].score + Number(hasCane);
    setBoard((current) => current.map((item) => item.id === hat.id ? { ...item, revealed: true } : item));
    setTeams((current) => current.map((team, index) => (
      index === activeTeam ? { ...team, score: team.score + Number(hasCane) } : team
    )));
    setSelectedAnswer(null);

    if (hasCane && nextScore === CANE_COUNT) {
      setWinner(activeTeam);
      setPhase('won');
      setFeedback(`${teams[activeTeam].name} found the seventh candy cane!`);
      return;
    }

    setPhase('waiting');
    setFeedback(hasCane ? `${teams[activeTeam].name} found a candy cane!` : 'No candy cane under this hat.');
    timerRef.current = window.setTimeout(advanceTurn, 1450);
  }

  function editName(index, value) {
    setTeamNames((current) => current.map((name, teamIndex) => teamIndex === index ? value : name));
  }

  function returnToWelcome() {
    window.clearTimeout(timerRef.current);
    setScreen('welcome');
  }

  return (
    <main className="sht-root">
      <div className="sht-sky-art" aria-hidden="true">
        <img className="sht-tree sht-tree-left" src="/assets/games/santa-hidden-treasure/snowy-pine-medium.webp" alt="" />
        <img className="sht-tree sht-tree-right" src="/assets/games/santa-hidden-treasure/snowy-pine-small.webp" alt="" />
        <img className="sht-snowflake sht-flake-one" src="/assets/games/santa-hidden-treasure/winter-sparkles-blue.webp" alt="" />
        <img className="sht-snowflake sht-flake-two" src="/assets/games/santa-hidden-treasure/winter-sparkles.webp" alt="" />
        <img className="sht-snow-drift" src="/assets/games/santa-hidden-treasure/snow-drift.webp" alt="" />
        <img className="sht-holly" src="/assets/games/santa-hidden-treasure/snowy-holly.webp" alt="" />
      </div>

      {screen === 'welcome' ? (
        <section className="sht-welcome sht-glass-panel" aria-labelledby="sht-title">
          <div className="sht-eyebrow">A festive team treasure hunt</div>
          <h1 id="sht-title">Santa’s Hidden Treasure</h1>
          <p className="sht-welcome-copy">
            Choose a mode, then help your team find all seven candy canes hiding under Santa hats.
          </p>
          <div className="sht-welcome-hats" aria-hidden="true">
            <img src="/assets/games/santa-hidden-treasure/santa-hat-1.webp" alt="" />
            <img src="/assets/games/santa-hidden-treasure/candy-cane-1.webp" alt="" />
            <img src="/assets/games/santa-hidden-treasure/santa-hat-3.webp" alt="" />
          </div>
          <div className="sht-mode-picker" role="group" aria-label="Choose game mode">
            <button type="button" className={`sht-mode-card${playMode === 'esl' ? ' is-selected' : ''}`} aria-pressed={playMode === 'esl'} onClick={() => setPlayMode('esl')}>
              <strong>ESL mode</strong><span>Answer a Christmas question before each hat pick.</span>
            </button>
            <button type="button" className={`sht-mode-card${playMode === 'regular' ? ' is-selected' : ''}`} aria-pressed={playMode === 'regular'} onClick={() => setPlayMode('regular')}>
              <strong>Regular mode</strong><span>Take turns picking hats without questions.</span>
            </button>
          </div>
          <div className="sht-team-setup">
            {teamNames.map((name, index) => (
              <label className="sht-name-field" key={index} style={{ '--team-color': TEAM_COLORS[index] }}>
                <span>Team {index + 1}</span>
                <input
                  value={name}
                  maxLength={18}
                  aria-label={`Team ${index + 1} name`}
                  onChange={(event) => editName(index, event.target.value)}
                />
              </label>
            ))}
          </div>
          <button className="sht-start-button" type="button" onClick={startGame}>Start the hunt <span aria-hidden="true">→</span></button>
        </section>
      ) : (
        <div className="sht-game-layout">
          <header className="sht-header">
            <div>
              <div className="sht-eyebrow">{playMode === 'esl' ? 'ESL mode · answer · discover' : 'Regular mode · pick · discover'}</div>
              <h1>Santa’s Hidden Treasure</h1>
            </div>
            <button className="sht-reset-button" type="button" onClick={returnToWelcome}>New game</button>
          </header>

          <section className="sht-scoreboard" aria-label="Team scores">
            {teams.map((team, index) => (
              <article
                className={`sht-team-card${activeTeam === index && winner === null ? ' is-active' : ''}`}
                key={`${team.name}-${index}`}
                style={{ '--team-color': TEAM_COLORS[index] }}
                aria-current={activeTeam === index && winner === null ? 'step' : undefined}
              >
                <div className="sht-team-title">TEAM {index + 1}</div>
                <div className="sht-team-name">{team.name}</div>
                <div className="sht-team-score"><CandyCaneIcon className="sht-score-cane" /> {team.score}</div>
                <div className="sht-team-goal">of {CANE_COUNT} canes</div>
              </article>
            ))}
          </section>

          <section className="sht-hunt-status" aria-live="polite">
            <div className="sht-current-turn">
              {winner === null ? <><span className="sht-turn-dot" style={{ '--team-color': TEAM_COLORS[activeTeam] }} />{teams[activeTeam]?.name}’s turn</> : `${teams[winner]?.name} wins!`}
            </div>
            <div className="sht-cane-progress">
              <span>{foundCanes} / {CANE_COUNT} candy canes found</span>
              <div className="sht-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax={CANE_COUNT} aria-valuenow={foundCanes}>
                <span style={{ width: `${(foundCanes / CANE_COUNT) * 100}%` }} />
              </div>
              <small>{revealedCount} of {HAT_COUNT} hats checked</small>
            </div>
          </section>

          <section className="sht-hat-field" aria-label={playMode === 'esl' ? 'Santa hats. Choose one after answering correctly.' : 'Santa hats. Choose one on your team’s turn.'}>
            {board.map((hat, index) => (
              <button
                className={`sht-hat-button${hat.revealed ? ' is-revealed' : ''}${phase === 'pick' && !hat.revealed ? ' can-pick' : ''}`}
                type="button"
                key={hat.id}
                style={{ '--hat-index': index, '--hat-tilt': `${((index % 5) - 2) * 2}deg` }}
                onClick={() => revealHat(hat)}
                disabled={hat.revealed || phase !== 'pick' || winner !== null}
                aria-label={hat.revealed ? `Hat ${index + 1} revealed${hat.hasCane ? ', candy cane found' : ', empty'}` : `Choose Santa hat ${index + 1}`}
              >
                <SantaHat revealed={hat.revealed} hasCane={hat.hasCane} hatId={hat.id} />
              </button>
            ))}
          </section>

          <p className="sht-feedback" aria-live="polite">{feedback}</p>

          <div className="sht-tab-buttons" aria-label="Game information">
            {playMode === 'esl' && <button type="button" className={activePanel === 'questions' ? 'is-selected' : ''} onClick={() => setActivePanel(activePanel === 'questions' ? null : 'questions')}>QUESTIONS</button>}
            <button type="button" className={activePanel === 'rules' ? 'is-selected' : ''} onClick={() => setActivePanel(activePanel === 'rules' ? null : 'rules')}>RULES</button>
          </div>

          {activePanel && (
            <aside className="sht-side-panel sht-glass-panel" aria-label={activePanel === 'questions' ? 'Question panel' : 'Game rules'}>
              <button className="sht-panel-close" type="button" aria-label="Close panel" onClick={() => setActivePanel(null)}>×</button>
              {activePanel === 'questions' ? (
                <>
                  <div className="sht-panel-kicker">{teams[activeTeam]?.name} · YOUR TURN</div>
                  <h2>Answer to earn a hat pick</h2>
                  {currentQuestion && <p className="sht-question-text">{currentQuestion.prompt}</p>}
                  <div className="sht-answer-list">
                    {currentQuestion?.answers.map((answer, index) => (
                      <button
                        key={`${questionIndex}-${index}`}
                        type="button"
                        className={`sht-answer-button${selectedAnswer === index ? (index === currentQuestion.correct ? ' is-correct' : ' is-wrong') : phase === 'waiting' && index === currentQuestion.correct ? ' is-correct' : ''}`}
                        onClick={() => chooseAnswer(index)}
                        disabled={phase !== 'question'}
                      >
                        <span>{String.fromCharCode(65 + index)}</span>{answer}
                      </button>
                    ))}
                  </div>
                  <p className="sht-panel-hint">{phase === 'pick' ? 'Correct! Tap any covered hat.' : phase === 'waiting' ? 'Passing the turn…' : 'One question, then one hat.'}</p>
                </>
              ) : (
                <>
                  <div className="sht-panel-kicker">HOW TO PLAY</div>
                  <h2>Find all seven candy canes</h2>
                  <ol className="sht-rules-list">
                    {playMode === 'esl' ? <li>Answer a Christmas question to earn one hat pick.</li> : <li>Teams take turns picking one covered Santa hat.</li>}
                    <li>Find a candy cane to add it to your score. Empty hats leave the board.</li>
                    <li>The first team to find 7 candy canes wins.</li>
                  </ol>
                  <p className="sht-panel-hint">Empty hats are removed from play. Keep taking turns until all seven are found.</p>
                </>
              )}
            </aside>
          )}

          {winner !== null && (
            <div className="sht-winner-backdrop">
              <section className="sht-winner-card sht-glass-panel" role="dialog" aria-modal="true" aria-labelledby="sht-winner-title">
                <div className="sht-win-canes" aria-hidden="true">
                  <img src="/assets/games/santa-hidden-treasure/candy-cane-1.webp" alt="" />
                  <img src="/assets/games/santa-hidden-treasure/winter-sparkles.webp" alt="" />
                  <img src="/assets/games/santa-hidden-treasure/candy-cane-2.webp" alt="" />
                </div>
                <div className="sht-eyebrow">All seven found!</div>
                <h2 id="sht-winner-title">{teams[winner]?.name} wins the treasure hunt!</h2>
                <p>Your team found all {CANE_COUNT} hidden candy canes.</p>
                <button className="sht-start-button" type="button" onClick={startGame}>Play again <span aria-hidden="true">↻</span></button>
              </section>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
