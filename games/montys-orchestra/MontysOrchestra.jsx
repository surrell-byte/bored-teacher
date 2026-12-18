import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { INSTRUMENTS, INSTRUMENT_LESSONS, makeQuestion } from './questions.mjs';
import { advanceSpellingAfterCorrectChoice } from './spelling.mjs';

const TOTAL_QUESTIONS = 15;

function InstrumentIcon({ instrument }) {
  return (
    <span className="mo-icon-frame" aria-hidden="true">
      <Image
        className="mo-icon"
        src={`/assets/games/montys-orchestra/${instrument}-cropped.webp`}
        alt=""
        draggable="false"
        width={512}
        height={512}
        unoptimized
      />
    </span>
  );
}

const INSTRUMENT_ICONS = Object.fromEntries(
  ['piano', 'cello', 'violin', 'triangle', 'xylophone', 'drum', 'clarinet', 'guitar', 'flute', 'recorder'].map(
    instrument => [instrument, <InstrumentIcon key={instrument} instrument={instrument} />],
  ),
);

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
.mo .mo-icon-frame{display:inline-flex;align-items:center;justify-content:center;width:min(46vw,190px);height:min(46vw,190px);flex:0 0 auto;overflow:hidden}
.mo .mo-icon{width:100%;height:100%;object-fit:contain}
.mo .sentence{font-size:1.5rem;font-weight:700}
.mo .options{display:grid;gap:10px;width:100%}
.mo .options.words{grid-template-columns:1fr}
.mo .options.icons,.mo .options.letters{grid-template-columns:repeat(3,1fr)}
.mo .options.yes-no{grid-template-columns:1fr 1fr}
.mo .tiny{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;width:100%}
.mo .tiny div{width:18%}
.mo .tiny .mo-icon-frame{width:100%;height:auto;aspect-ratio:1}
.mo .tiny .mo-icon{width:100%;height:100%;object-fit:contain}
.mo button{font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:16px;padding:12px 10px;font-size:1.3rem;background:var(--blue);color:#fff;box-shadow:0 5px 0 rgba(0,0,0,.25);min-height:52px}
.mo button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.25)}
.mo button:focus-visible{outline:4px solid var(--gold);outline-offset:2px}
.mo button.go{background:var(--ok);font-size:1.6rem;padding:14px 34px}
.mo button.icon-button{background:#fff;border:3px solid #e8d3b4;padding:6px}
.mo button.icon-button svg,.mo button.icon-button img{width:100%;height:auto;max-height:84px;object-fit:contain}
.mo button.icon-button .mo-icon-frame{width:100%;height:84px}
.mo button.yes,.mo button.no{background:var(--blue)}
.mo button.correct{background:var(--ok)!important}.mo button.icon-button.correct{border-color:var(--ok)}
.mo button.incorrect{background:var(--bad)!important;animation:mo-shake .35s}.mo button.icon-button.incorrect{border-color:var(--bad)}
.mo button:disabled{cursor:default}
.mo .mode-buttons{display:grid;gap:8px;width:100%}
.mo button.mode-button{font-size:1.1rem}
.mo .lesson-text{max-width:38ch;line-height:1.5}
.mo .sentence-blank{display:inline-block;min-width:5.5ch;border-bottom:3px solid var(--curtain-dark);color:var(--curtain-dark)}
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
  const [mode, setMode] = useState('challenge');
  const [learnIndex, setLearnIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [spelling, setSpelling] = useState({ position: 0, hadWrongGuess: false, wrong: [], used: [] });
  const stats = useRef({ score: 0, streak: 0, correct: 0 });
  const timer = useRef(null);
  const audioContext = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const tone = (frequency, delay, duration, type = 'triangle') => {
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

  const begin = (nextMode = 'challenge') => {
    stats.current = { score: 0, streak: 0, correct: 0 };
    setScore(0);
    setStreak(0);
    setQuestionIndex(0);
    setMode(nextMode);
    setFeedback(null);
    setSpelling({ position: 0, hadWrongGuess: false, wrong: [], used: [] });
    setQuestion(makeQuestion(0, nextMode));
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
      setQuestion(makeQuestion(nextIndex, mode));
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

  const renderQuestion = () => {
    if (!question) return null;
    const message = <div className="message" aria-live="polite">{feedback ? feedback.message : question.type === 'spell' && spelling.hadWrongGuess ? 'Try again.' : ''}</div>;
    if (question.type === 'name') {
      return (
        <>
          <h2>Which instrument is shown?</h2>{INSTRUMENT_ICONS[question.instrument]}
          <div className="options words">{question.options.map(instrument => (
            <button type="button" key={instrument} className={answerClass(instrument)} disabled={!!feedback} onClick={() => answer(instrument === question.instrument, instrument, question.instrument, `It’s the ${question.instrument}.`)}>{instrument}</button>
          ))}</div>{message}
        </>
      );
    }
    if (question.type === 'complete') {
      return (
        <>
          <h2>Complete the sentence.</h2>{INSTRUMENT_ICONS[question.instrument]}
          <p className="sentence">Monty is playing the <span className="sentence-blank">_____</span>.</p>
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
  const lessonInstrument = INSTRUMENTS[learnIndex];

  return (
    <div className="mo">
      <style>{STYLES}</style>
      <div className="curtain left" /><div className="curtain right" />
      <main>
        {(screen === 'play' || screen === 'end') && (
          <>
            <header>
              <span className="stat">Stars {score}</span>
              <span className="stat">Streak {streak}</span>
              <span className="stat">{Math.min(questionIndex + 1, TOTAL_QUESTIONS)}/{TOTAL_QUESTIONS}</span>
            </header>
            <div className="baton" aria-label={`Progress ${Math.min(questionIndex, TOTAL_QUESTIONS)} of ${TOTAL_QUESTIONS}`}>
              <i style={{ width: `${screen === 'end' ? 100 : (questionIndex / TOTAL_QUESTIONS) * 100}%` }} />
            </div>
          </>
        )}
        <section className="card">
          {screen === 'start' && (
            <>
              <h1>Monty’s Orchestra</h1>
              <p>Meet the instruments or test what you know.</p>
              <div className="tiny">{INSTRUMENTS.map(instrument => <div key={instrument}>{INSTRUMENT_ICONS[instrument]}</div>)}</div>
              <div className="mode-buttons">
                <button type="button" className="go mode-button" onClick={() => { setLearnIndex(0); setScreen('learn'); }}>Learn the instruments</button>
                <button type="button" className="go mode-button" onClick={() => begin('practice')}>Practice quiz</button>
                <button type="button" className="mode-button" onClick={() => begin('challenge')}>Classic challenge</button>
              </div>
              <p>Best: {best} stars</p>
            </>
          )}
          {screen === 'learn' && (
            <>
              <h2>Instrument {learnIndex + 1} of {INSTRUMENTS.length}</h2>
              {INSTRUMENT_ICONS[lessonInstrument]}
              <h1>{lessonInstrument}</h1>
              <p className="lesson-text">{INSTRUMENT_LESSONS[lessonInstrument]}</p>
              <div className="options yes-no">
                <button type="button" disabled={learnIndex === 0} onClick={() => setLearnIndex(index => index - 1)}>Previous</button>
                <button type="button" onClick={() => {
                  if (learnIndex === INSTRUMENTS.length - 1) setScreen('start');
                  else setLearnIndex(index => index + 1);
                }}>{learnIndex === INSTRUMENTS.length - 1 ? 'Finish' : 'Next'}</button>
              </div>
              <button type="button" onClick={() => setScreen('start')}>Back to modes</button>
            </>
          )}
          {screen === 'play' && renderQuestion()}
          {screen === 'end' && (
            <>
              <h1>Bravo!</h1>
              <div className="stars" aria-label={`${stars} stars earned`}>{'★'.repeat(stars)}<span style={{ opacity: 0.3 }}>{'★'.repeat(3 - stars)}</span></div>
              <p>You earned {score} stars.</p><p>Best: {best} stars</p>
              <button type="button" className="go" onClick={() => begin(mode)}>Play again</button>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
