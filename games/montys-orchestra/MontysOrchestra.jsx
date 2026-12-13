import { useEffect, useRef, useState } from 'react';
import { advanceSpellingAfterCorrectChoice } from './spelling.mjs';

const INSTRUMENTS = ['piano', 'cello', 'violin', 'triangle', 'xylophone', 'drum', 'clarinet', 'guitar', 'flute', 'recorder'];
const NAMES = ['Mr Sheep', 'Mr Sloth', 'Miss Brown', 'Bella', 'June', 'Alice', 'Ben'];
const SUBJECTS = {
  piano: 'The woman',
  cello: 'The man',
  violin: 'The girl',
  triangle: 'The boy',
  xylophone: 'The girl',
  drum: 'The boy',
  clarinet: 'The boy',
  guitar: 'The boy',
  flute: 'The boy',
  recorder: 'The girl',
};
const TOTAL_QUESTIONS = 15;
const randomIndex = length => (Math.random() * length) | 0;
const shuffle = items => {
  const shuffled = items.slice();
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = randomIndex(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
};
const otherInstruments = (instrument, count) => shuffle(INSTRUMENTS.filter(item => item !== instrument)).slice(0, count);

function InstrumentIcon({ children }) {
  return <svg className="mo-icon" viewBox="0 0 64 64" aria-hidden="true">{children}</svg>;
}

const INSTRUMENT_ICONS = {
  piano: <InstrumentIcon><rect x="6" y="22" width="52" height="26" rx="3" fill="#fff" stroke="#2b1a26" strokeWidth="3" /><path d="M15 22v16M24 22v16M33 22v16M42 22v16M51 22v16" stroke="#2b1a26" strokeWidth="2" /><g fill="#2b1a26"><rect x="12" y="22" width="6" height="16" /><rect x="21" y="22" width="6" height="16" /><rect x="39" y="22" width="6" height="16" /><rect x="48" y="22" width="6" height="16" /></g><path d="M10 48v8M54 48v8" stroke="#2b1a26" strokeWidth="4" /></InstrumentIcon>,
  cello: <InstrumentIcon><path d="M32 4v20" stroke="#4a2a14" strokeWidth="4" /><path d="M32 22c-9 0-12 6-8 11-5 4-6 14 2 19 4 2 9 2 12 0 8-5 7-15 2-19 4-5 1-11-8-11z" fill="#b8581f" stroke="#4a2a14" strokeWidth="2.5" /><path d="M28 36q-2 5 0 9M36 36q2 5 0 9" stroke="#4a2a14" strokeWidth="2" fill="none" /><path d="M32 52v10M14 40L56 30" stroke="#2b1a26" strokeWidth="2.5" /></InstrumentIcon>,
  violin: <InstrumentIcon><g transform="rotate(-35 32 32)"><path d="M32 6v18" stroke="#4a2a14" strokeWidth="3.5" /><path d="M32 22c-7 0-9 5-6 9-4 3-4 11 2 15 3 2 7 2 8 0 6-4 6-12 2-15 3-4 1-9-6-9z" fill="#c8602a" stroke="#4a2a14" strokeWidth="2.5" /><path d="M26 56L58 30" stroke="#2b1a26" strokeWidth="2.5" /></g></InstrumentIcon>,
  triangle: <InstrumentIcon><path d="M32 10L12 50h40z" fill="none" stroke="#c3d3de" strokeWidth="5" strokeLinejoin="round" /><path d="M32 10V3M44 6l10 36" stroke="#2b1a26" strokeWidth="2.5" /></InstrumentIcon>,
  xylophone: <InstrumentIcon><g stroke="#2b1a26" strokeWidth="2"><rect x="7" y="14" width="8" height="36" rx="2" fill="#6a4cc4" /><rect x="17" y="17" width="8" height="32" rx="2" fill="#2d7dd2" /><rect x="27" y="20" width="8" height="28" rx="2" fill="#2fb54a" /><rect x="37" y="23" width="8" height="24" rx="2" fill="#f2d21b" /><rect x="47" y="26" width="8" height="20" rx="2" fill="#e8442c" /></g><path d="M8 58h48" stroke="#8a5a1d" strokeWidth="4" /></InstrumentIcon>,
  drum: <InstrumentIcon><ellipse cx="32" cy="24" rx="20" ry="7" fill="#fde7b0" stroke="#2b1a26" strokeWidth="2.5" /><path d="M12 24v18c0 4 9 7 20 7s20-3 20-7V24" fill="#c8323c" stroke="#2b1a26" strokeWidth="2.5" /><path d="M22 31l4 16M32 32v17M42 31l-4 16" stroke="#fde7b0" strokeWidth="2" /><path d="M8 6l18 14M56 6L38 20" stroke="#8a5a1d" strokeWidth="3.5" strokeLinecap="round" /></InstrumentIcon>,
  clarinet: <InstrumentIcon><g transform="rotate(35 32 32)"><rect x="29" y="4" width="6" height="46" rx="2" fill="#1f1a1d" /><path d="M27 50h10l4 10H23z" fill="#1f1a1d" /><g fill="#c7ccd1"><circle cx="32" cy="16" r="2" /><circle cx="32" cy="26" r="2" /><circle cx="32" cy="36" r="2" /></g><rect x="30" y="1" width="4" height="6" fill="#4a2a14" /></g></InstrumentIcon>,
  guitar: <InstrumentIcon><g transform="rotate(-40 32 32)"><circle cx="32" cy="43" r="12" fill="#e0a030" stroke="#4a2a14" strokeWidth="2.5" /><circle cx="32" cy="31" r="8" fill="#e0a030" stroke="#4a2a14" strokeWidth="2.5" /><rect x="29.5" y="6" width="5" height="30" fill="#4a2a14" /><rect x="27" y="1" width="10" height="8" rx="2" fill="#2b1a26" /><circle cx="32" cy="39" r="4" fill="#2b1a26" /></g></InstrumentIcon>,
  flute: <InstrumentIcon><g transform="rotate(-30 32 32)"><rect x="4" y="28" width="56" height="8" rx="4" fill="#c9d1d9" stroke="#2b1a26" strokeWidth="2.5" /><g fill="#2b1a26"><circle cx="22" cy="32" r="1.8" /><circle cx="32" cy="32" r="1.8" /><circle cx="42" cy="32" r="1.8" /><circle cx="51" cy="32" r="1.8" /></g></g></InstrumentIcon>,
  recorder: <InstrumentIcon><g transform="rotate(30 32 32)"><rect x="28" y="4" width="8" height="52" rx="3" fill="#d9a85c" stroke="#4a2a14" strokeWidth="2.5" /><rect x="26" y="2" width="12" height="9" rx="2" fill="#4a2a14" /><g fill="#4a2a14"><circle cx="32" cy="20" r="2" /><circle cx="32" cy="28" r="2" /><circle cx="32" cy="36" r="2" /><circle cx="32" cy="44" r="2" /></g></g></InstrumentIcon>,
};

function makeQuestion(questionIndex) {
  const type = Math.random() < 0.25 ? randomIndex(4) : questionIndex % 4;
  const instrument = INSTRUMENTS[randomIndex(INSTRUMENTS.length)];
  if (type === 0) return { type: 'name', instrument, options: shuffle([instrument, ...otherInstruments(instrument, 2)]) };
  if (type === 1) {
    return {
      type: 'listen',
      instrument,
      options: shuffle([instrument, ...otherInstruments(instrument, 2)]),
      sentence: `${SUBJECTS[instrument]} is playing the ${instrument}.`,
    };
  }
  if (type === 2) {
    const truth = Math.random() < 0.5;
    return {
      type: 'judge',
      instrument,
      name: NAMES[randomIndex(NAMES.length)],
      truth,
      sentenceInstrument: truth ? instrument : otherInstruments(instrument, 1)[0],
    };
  }

  const letters = instrument.split('');
  const indexes = [];
  while (indexes.length < 2) {
    const index = randomIndex(letters.length);
    if (!indexes.includes(index)) indexes.push(index);
  }
  indexes.sort((left, right) => left - right);
  const needed = indexes.map(index => letters[index]);
  const extras = shuffle('abcdefghilmnoprstuvxyz'.split('').filter(letter => !needed.includes(letter))).slice(0, 4);
  return { type: 'spell', instrument, letters, indexes, needed, pool: shuffle([...needed, ...extras]) };
}

const STYLES = `
.mo{--curtain:#8e1b3a;--curtain-dark:#5c0f26;--gold:#ffc83d;--card:#fff8ec;--ok:#1f9d55;--bad:#d6334a;--blue:#2d7dd2;--ink:#2b1a26;box-sizing:border-box;min-height:100%;width:100%;font-family:"Trebuchet MS",Verdana,sans-serif;color:var(--ink);background:radial-gradient(ellipse at 50% 0,#b8325a 0,var(--curtain) 40%,var(--curtain-dark) 100%);display:flex;justify-content:center;position:relative;overflow-x:hidden}
.mo *{box-sizing:border-box}
.mo .curtain{position:absolute;top:0;bottom:0;width:7vw;max-width:70px;background:repeating-linear-gradient(90deg,#6d1229 0 10px,#9c2145 10px 22px)}
.mo .curtain.left{left:0}.mo .curtain.right{right:0}
.mo main{position:relative;width:100%;max-width:560px;padding:12px 16px 28px;display:flex;flex-direction:column;gap:12px}
.mo header{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;color:#fff;font-weight:700}
.mo .stat{background:rgba(0,0,0,.28);border-radius:999px;padding:2px 14px;font-size:1.05rem}
.mo .baton{height:12px;background:rgba(0,0,0,.3);border-radius:9px;overflow:hidden}
.mo .baton i{display:block;height:100%;background:linear-gradient(90deg,var(--gold),#fff1a8);transition:width .4s}
.mo .card{background:var(--card);border:6px solid var(--gold);border-radius:22px;padding:18px;text-align:center;flex:1;display:flex;flex-direction:column;gap:14px;justify-content:center;align-items:center;box-shadow:0 10px 0 rgba(0,0,0,.25)}
.mo h1{font-size:clamp(2.2rem,9vw,3.4rem);line-height:1;margin:0;color:var(--curtain)}
.mo h2{font-size:1.25rem;margin:0;color:var(--curtain-dark)}
.mo p{margin:0;font-size:1.1rem}
.mo .mo-icon{width:min(46vw,190px);height:min(46vw,190px)}
.mo .sentence{font-size:1.5rem;font-weight:700}
.mo .options{display:grid;gap:10px;width:100%}
.mo .options.words{grid-template-columns:1fr}
.mo .options.icons,.mo .options.letters{grid-template-columns:repeat(3,1fr)}
.mo .options.yes-no{grid-template-columns:1fr 1fr}
.mo .tiny{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;width:100%}
.mo .tiny div{width:18%}
.mo .tiny .mo-icon{width:100%;height:auto}
.mo button{font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:16px;padding:12px 10px;font-size:1.3rem;background:var(--blue);color:#fff;box-shadow:0 5px 0 rgba(0,0,0,.25);min-height:52px}
.mo button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.25)}
.mo button:focus-visible{outline:4px solid var(--gold);outline-offset:2px}
.mo button.go{background:var(--ok);font-size:1.6rem;padding:14px 34px}
.mo button.icon-button{background:#fff;border:3px solid #e8d3b4;padding:6px}
.mo button.icon-button svg{width:100%;height:auto;max-height:84px}
.mo button.yes{background:var(--ok)}.mo button.no{background:var(--bad)}
.mo button.correct{background:var(--ok)!important}.mo button.icon-button.correct{border-color:var(--ok)}
.mo button.incorrect{background:var(--bad)!important;animation:mo-shake .35s}.mo button.icon-button.incorrect{border-color:var(--bad)}
.mo button.silent-toggle{min-height:0;padding:2px 14px;font-size:1rem;background:rgba(0,0,0,.4);box-shadow:none;border-radius:999px}
.mo button:disabled{cursor:default}
.mo .slots{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.mo .slots span{min-width:34px;height:48px;border-bottom:5px solid var(--curtain-dark);font-size:2rem;font-weight:800;line-height:48px}
.mo .slots span.blank{border-bottom-color:var(--gold);background:#fff0c4;border-radius:8px 8px 0 0}
.mo .message{min-height:1.6em;font-weight:700;font-size:1.15rem}
.mo .stars{font-size:2.6rem;letter-spacing:6px;color:var(--gold);text-shadow:0 2px 0 #b07d00}
@keyframes mo-shake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
@media (prefers-reduced-motion:reduce){.mo button.incorrect{animation:none}.mo .baton i{transition:none}}
@media (max-width:420px){.mo main{padding:10px 12px 20px}.mo .curtain{width:5vw}.mo .card{padding:14px}.mo .stat{padding:2px 10px;font-size:.95rem}}
`;

export default function MontysOrchestra({ onComplete }) {
  const [screen, setScreen] = useState('start');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [question, setQuestion] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [silent, setSilent] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [spelling, setSpelling] = useState({ position: 0, hadWrongGuess: false, wrong: [], used: [] });
  const stats = useRef({ score: 0, streak: 0, correct: 0 });
  const silentRef = useRef(false);
  const timer = useRef(null);
  const audioContext = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { silentRef.current = silent; }, [silent]);

  const tone = (frequency, delay, duration, type = 'triangle') => {
    if (silentRef.current) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioContext.current = audioContext.current || new AudioContextClass();
      const context = audioContext.current;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + delay;
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
    } catch {
      return;
    }
  };
  const playSound = kind => {
    if (kind === 'correct') {
      tone(523, 0, 0.15);
      tone(659, 0.12, 0.15);
      tone(784, 0.24, 0.25);
    } else if (kind === 'incorrect') {
      tone(196, 0, 0.25, 'sawtooth');
    } else {
      [523, 659, 784, 1047].forEach((frequency, index) => tone(frequency, index * 0.15, 0.3));
    }
  };

  const begin = () => {
    stats.current = { score: 0, streak: 0, correct: 0 };
    setScore(0);
    setStreak(0);
    setQuestionIndex(0);
    setFeedback(null);
    setSpelling({ position: 0, hadWrongGuess: false, wrong: [], used: [] });
    setQuestion(makeQuestion(0));
    setScreen('play');
  };

  const advance = from => {
    const nextIndex = from + 1;
    setFeedback(null);
    setSpelling({ position: 0, hadWrongGuess: false, wrong: [], used: [] });
    setQuestionIndex(nextIndex);
    if (nextIndex >= TOTAL_QUESTIONS) {
      setBest(previous => Math.max(previous, stats.current.score));
      setScreen('end');
      onComplete?.(stats.current.score, Math.round((stats.current.correct / TOTAL_QUESTIONS) * 100));
      playSound('end');
    } else {
      setQuestion(makeQuestion(nextIndex));
    }
  };

  const answer = (isCorrect, key, correctKey, wrongMessage, wait = 1300) => {
    if (feedback) return;
    const current = stats.current;
    current.streak = isCorrect ? current.streak + 1 : 0;
    if (isCorrect) {
      current.score += 1 + (current.streak >= 3 ? 1 : 0);
      current.correct += 1;
    }
    setScore(current.score);
    setStreak(current.streak);
    playSound(isCorrect ? 'correct' : 'incorrect');
    setFeedback({
      key,
      correct: correctKey,
      isCorrect,
      message: isCorrect ? (current.streak >= 3 ? 'Great! Streak bonus!' : 'Well done!') : wrongMessage,
    });
    timer.current = setTimeout(() => advance(questionIndex), wait);
  };

  const answerClass = (key, extra = '') => {
    let className = extra;
    if (feedback) {
      if (key === feedback.correct) className += ' correct';
      else if (key === feedback.key && !feedback.isCorrect) className += ' incorrect';
    }
    return className.trim();
  };

  const chooseLetter = (letter, index) => {
    if (feedback || spelling.used.includes(index) || spelling.wrong.includes(index)) return;
    if (letter === question.needed[spelling.position]) {
      const nextSpelling = advanceSpellingAfterCorrectChoice(spelling, index, question.pool, question.needed);
      setSpelling(nextSpelling);
      if (nextSpelling.position === question.needed.length) {
        if (spelling.hadWrongGuess) {
          setFeedback({ key: null, isCorrect: false, correct: null, message: `Good try: ${question.instrument}` });
          timer.current = setTimeout(() => advance(questionIndex), 1300);
        } else {
          answer(true, null, null);
        }
      }
    } else {
      stats.current.streak = 0;
      setStreak(0);
      playSound('incorrect');
      setSpelling({ ...spelling, hadWrongGuess: true, wrong: [...spelling.wrong, index] });
    }
  };

  const toggleSilent = () => {
    const nextSilent = !silent;
    silentRef.current = nextSilent;
    setSilent(nextSilent);
    if (!nextSilent) playSound('correct');
  };

  const renderQuestion = () => {
    if (!question) return null;
    const message = <div className="message" aria-live="polite">{feedback ? feedback.message : question.type === 'spell' && spelling.hadWrongGuess ? 'Try again.' : ''}</div>;
    if (question.type === 'name') {
      return (
        <>
          <h2>What is it?</h2>{INSTRUMENT_ICONS[question.instrument]}
          <div className="options words">{question.options.map(instrument => (
            <button type="button" key={instrument} className={answerClass(instrument)} disabled={!!feedback} onClick={() => answer(instrument === question.instrument, instrument, question.instrument, `It’s the ${question.instrument}.`)}>{instrument}</button>
          ))}</div>{message}
        </>
      );
    }
    if (question.type === 'listen') {
      return (
        <>
          <h2>Read. Which instrument?</h2><p className="sentence">{question.sentence}</p>
          <div className="options icons">{question.options.map(instrument => (
            <button type="button" key={instrument} aria-label={instrument} className={answerClass(instrument, 'icon-button')} disabled={!!feedback} onClick={() => answer(instrument === question.instrument, instrument, question.instrument, `It was the ${question.instrument}.`)}>{INSTRUMENT_ICONS[instrument]}</button>
          ))}</div>{message}
        </>
      );
    }
    if (question.type === 'judge') {
      return (
        <>
          <h2>Read and judge.</h2>{INSTRUMENT_ICONS[question.instrument]}
          <p><b>{question.name}</b></p><p className="sentence">{question.name} is playing the {question.sentenceInstrument}.</p>
          <div className="options yes-no">
            <button type="button" className={answerClass('yes', 'yes')} disabled={!!feedback} onClick={() => answer(question.truth, 'yes', question.truth ? 'yes' : 'no', `No. ${question.name} is playing the ${question.instrument}.`, 1800)}>Yes</button>
            <button type="button" className={answerClass('no', 'no')} disabled={!!feedback} onClick={() => answer(!question.truth, 'no', question.truth ? 'yes' : 'no', `No. ${question.name} is playing the ${question.instrument}.`, 1800)}>No</button>
          </div>{message}
        </>
      );
    }
    return (
      <>
        <h2>Spell the word.</h2>{INSTRUMENT_ICONS[question.instrument]}
        <div className="slots">{question.letters.map((letter, index) => {
          const blankIndex = question.indexes.indexOf(index);
          return blankIndex < 0 || blankIndex < spelling.position
            ? <span key={index}>{letter}</span>
            : <span key={index} className="blank">&nbsp;</span>;
        })}</div>
        <div className="options letters">{question.pool.map((letter, index) => (
          <button type="button" key={index} className={spelling.used.includes(index) ? 'correct' : spelling.wrong.includes(index) ? 'incorrect' : ''} disabled={spelling.used.includes(index) || spelling.wrong.includes(index) || !!feedback} onClick={() => chooseLetter(letter, index)}>{letter}</button>
        ))}</div>{message}
      </>
    );
  };

  const stars = score / (TOTAL_QUESTIONS * 1.5) > 0.7 ? 3 : score / (TOTAL_QUESTIONS * 1.5) > 0.4 ? 2 : 1;

  return (
    <div className="mo">
      <style>{STYLES}</style>
      <div className="curtain left" /><div className="curtain right" />
      <main>
        <header>
          <span className="stat">Stars {score}</span>
          <span className="stat">Streak {streak}</span>
          <span className="stat">{Math.min(questionIndex + 1, TOTAL_QUESTIONS)}/{TOTAL_QUESTIONS}</span>
          <button type="button" className="silent-toggle" aria-pressed={silent} onClick={toggleSilent}>Silent mode: {silent ? 'on' : 'off'}</button>
        </header>
        <div className="baton" aria-label={`Progress ${Math.min(questionIndex, TOTAL_QUESTIONS)} of ${TOTAL_QUESTIONS}`}>
          <i style={{ width: `${screen === 'end' ? 100 : (questionIndex / TOTAL_QUESTIONS) * 100}%` }} />
        </div>
        <section className="card">
          {screen === 'start' && (
            <>
              <h1>Monty’s Orchestra</h1>
              <p>Help Monty the Conductor. Learn the instruments and earn stars.</p>
              <div className="tiny">{INSTRUMENTS.map(instrument => <div key={instrument}>{INSTRUMENT_ICONS[instrument]}</div>)}</div>
              <button type="button" className="go" onClick={begin}>Play</button>
              <p>Best: {best} stars</p>
            </>
          )}
          {screen === 'play' && renderQuestion()}
          {screen === 'end' && (
            <>
              <h1>Bravo!</h1>
              <div className="stars" aria-label={`${stars} stars earned`}>{'★'.repeat(stars)}<span style={{ opacity: 0.3 }}>{'★'.repeat(3 - stars)}</span></div>
              <p>You earned {score} stars.</p><p>Best: {best} stars</p>
              <button type="button" className="go" onClick={begin}>Play again</button>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
