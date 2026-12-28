'use client';
import { useState, useEffect, useCallback, useRef, type CSSProperties } from "react";
import { TIC_TAC_ROLL_THEMES, type TicTacRollTheme } from "./themes";
import { GameHelpText } from "@/engine/layout/GameTranslationContext";
import { getNextRoundStarter } from "./roundLogic.mjs";

const AVATARS = ["🎮","🦁","🐺","🦊","🐸","🐧","🦄","🌟","⚡","🔥","🌙","💎"];

const ESL_QUESTIONS = [
  { prompt: "She ___ to school every day.", options: ["go", "goes", "going"], answer: 1 },
  { prompt: "They ___ playing football now.", options: ["is", "are", "am"], answer: 1 },
  { prompt: "I have ___ apple in my bag.", options: ["a", "an", "the"], answer: 1 },
  { prompt: "We ___ dinner yesterday.", options: ["eat", "ate", "eating"], answer: 1 },
  { prompt: "There ___ two books on the table.", options: ["is", "are", "was"], answer: 1 },
  { prompt: "He is taller ___ his brother.", options: ["than", "then", "that"], answer: 0 },
  { prompt: "I ___ never seen a whale before.", options: ["has", "have", "had"], answer: 1 },
  { prompt: "This is ___ umbrella.", options: ["a", "an", "the"], answer: 1 },
  { prompt: "She is interested ___ art.", options: ["in", "on", "at"], answer: 0 },
  { prompt: "If it rains, we ___ inside.", options: ["stay", "stayed", "stays"], answer: 0 },
];

function winLen(n: number) { return n === 3 ? 3 : 4; }
function computeWinLines(n: number, w: number) {
  const lines: number[][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c <= n - w; c++) { const l: number[] = []; for (let k = 0; k < w; k++) l.push(r * n + c + k); lines.push(l); }
  for (let c = 0; c < n; c++) for (let r = 0; r <= n - w; r++) { const l: number[] = []; for (let k = 0; k < w; k++) l.push((r + k) * n + c); lines.push(l); }
  for (let r = 0; r <= n - w; r++) for (let c = 0; c <= n - w; c++) { const l: number[] = []; for (let k = 0; k < w; k++) l.push((r + k) * n + (c + k)); lines.push(l); }
  for (let r = 0; r <= n - w; r++) for (let c = w - 1; c < n; c++) { const l: number[] = []; for (let k = 0; k < w; k++) l.push((r + k) * n + (c - k)); lines.push(l); }
  return lines;
}

const DIE_PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function Die({ value, rolling, theme }: { value: number; rolling: boolean; theme: TicTacRollTheme }) {
  return (
    <div role="img" aria-label={`Die showing ${value}`} style={{ width: 64, height: 64, flexShrink: 0 }}>
      <div aria-hidden="true" style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gridTemplateRows: "repeat(3, 1fr)",
        gap: "8%",
        padding: "16%",
        borderRadius: 16,
        border: `1px solid color-mix(in srgb, ${theme.text} 35%, transparent)`,
        background: `linear-gradient(145deg, ${theme.surface}, ${theme.card})`,
        boxShadow: "inset 2px 2px 4px rgba(255,255,255,0.75), inset -3px -4px 7px rgba(0,0,0,0.12), 0 5px 10px rgba(0,0,0,0.2)",
        animation: rolling ? "diceTumble 0.32s ease-in-out infinite" : "diceSettle 0.25s ease-out",
      }}>
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index} style={{
            borderRadius: "50%",
            background: DIE_PIPS[value]?.includes(index) ? theme.text : "transparent",
            boxShadow: DIE_PIPS[value]?.includes(index) ? `0 1px 2px ${theme.text}66` : "none",
          }} />
        ))}
      </div>
    </div>
  );
}

type Screen = "welcome" | "setup" | "menu" | "difficulty" | "game" | "howtoplay";
type WindowWithWebkitAudioContext = Window & { webkitAudioContext?: typeof AudioContext };
interface Props {
  onComplete: (score: number, accuracy: number) => void;
  themeId?: string;
  onThemeChange?: (theme: TicTacRollTheme) => void;
  profileName?: string;
}

export default function TicTacRoll({ onComplete, themeId = "kalahari", onThemeChange, profileName = '' }: Props) {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [profile, setProfile] = useState({ name: profileName || "Player", avatar: "🎮", theme: themeId });
  const [player2, setPlayer2] = useState({ name: "Player 2", avatar: "🐺" });
  const [playerCount, setPlayerCount] = useState<1 | 2 | null>(null);
  const [burst, setBurst] = useState<{ id: number; x: number; y: number; color: string }[]>([]);
  const burstId = useRef(0);
  const [gridSize, setGridSize] = useState(3);
  const [gameMode, setGameMode] = useState<"classic" | "roll" | "esl">("classic");
  const [aiDiff, setAiDiff] = useState("easy");
  const [playerSymbol, setPlayerSymbol] = useState<"X" | "O">("X");
  const [roundStarter, setRoundStarter] = useState<"X" | "O">("X");
  const [nextRoundStarter, setNextRoundStarter] = useState<"X" | "O">("O");
  const [eslQuestionIndex, setEslQuestionIndex] = useState(0);
  const [eslUnlocked, setEslUnlocked] = useState(false);
  const [eslFeedback, setEslFeedback] = useState("");
  const [soundOn, setSoundOn] = useState(true);
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState<"X" | "O">("X");
  const [scores, setScores] = useState({ X: 0, O: 0, draw: 0 });
  const [gameActive, setGameActive] = useState(false);
  const [phase, setPhase] = useState<"play" | "roll" | "over">("play");
  const [rollVal, setRollVal] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [canConvert, setCanConvert] = useState(false);
  const [extraTurn, setExtraTurn] = useState(false);
  const [skipNext, setSkipNext] = useState({ X: 0, O: 0 });
  const [lastMove, setLastMove] = useState<string>("");
  const [status, setStatus] = useState({ main: "Your turn", hint: "Choose any empty tile" });
  const [wonLine, setWonLine] = useState<number[] | null>(null);
  const [htpTab, setHtpTab] = useState("classic");
  const rollTimer = useRef<number | null>(null);
  const rollTimeout = useRef<number | null>(null);
  const turnTimeout = useRef<number | null>(null);
  const aiTimeout = useRef<number | null>(null);
  const aiActionsRef = useRef<{ startNewGame: () => void; startRoll: () => void; doAiMove: () => void }>({
    startNewGame: () => {},
    startRoll: () => {},
    doAiMove: () => {},
  });
  const audioCtx = useRef<AudioContext | null>(null);

  const theme = TIC_TAC_ROLL_THEMES.find(t => t.id === profile.theme) || TIC_TAC_ROLL_THEMES[0];
  const X_COLOR = theme.xColor;
  const O_COLOR = theme.oColor;
  const winLines = computeWinLines(gridSize, winLen(gridSize));
  const totalCells = gridSize * gridSize;
  const canContinue = playerCount === 1
    ? profile.name.trim().length > 0
    : playerCount === 2 && profile.name.trim().length > 0 && player2.name.trim().length > 0;
  const isAiGame = playerCount === 1 && (gameMode === "classic" || gameMode === "roll" || gameMode === "esl");
  const clearGameTimers = useCallback(() => {
    if (rollTimer.current) { clearInterval(rollTimer.current); rollTimer.current = null; }
    if (rollTimeout.current) { clearTimeout(rollTimeout.current); rollTimeout.current = null; }
    if (turnTimeout.current) { clearTimeout(turnTimeout.current); turnTimeout.current = null; }
    if (aiTimeout.current) { clearTimeout(aiTimeout.current); aiTimeout.current = null; }
  }, []);

  function getCtx() {
    if (!soundOn) return null;
    if (!audioCtx.current) {
      const AudioContextConstructor = window.AudioContext || (window as WindowWithWebkitAudioContext).webkitAudioContext;
      if (!AudioContextConstructor) return null;
      try { audioCtx.current = new AudioContextConstructor(); } catch { return null; }
    }
    if (audioCtx.current.state === "suspended") audioCtx.current.resume().catch(() => {});
    return audioCtx.current;
  }
  function tone(f: number, dur = 0.12, vol = 0.08, type: OscillatorType = "sine") {
    const ctx = getCtx(); if (!ctx) return;
    const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.start(t0); o.stop(t0 + dur);
  }
  const snd = { move: () => tone(700, 0.08, 0.08), win: () => { tone(620, 0.12, 0.12); setTimeout(() => tone(840, 0.2, 0.15), 120); }, draw: () => tone(380, 0.4, 0.08), reset: () => { tone(540, 0.07, 0.07); setTimeout(() => tone(480, 0.06, 0.06), 80); }, start: () => tone(860, 0.04, 0.06), stop: () => tone(640, 0.06, 0.07), skip: () => tone(320, 0.3, 0.08) };

  useEffect(() => {
    if (themeId !== profile.theme) setProfile(current => ({ ...current, theme: themeId }));
  }, [profile.theme, themeId]);

  useEffect(() => {
    const selected = TIC_TAC_ROLL_THEMES.find(t => t.id === profile.theme) || TIC_TAC_ROLL_THEMES[0];
    onThemeChange?.(selected);
  }, [onThemeChange, profile.theme]);

  useEffect(() => {
    const handleNewGame = () => { if (screen === "game") aiActionsRef.current.startNewGame(); };
    const handleMainMenu = () => {
      clearGameTimers();
      setRolling(false);
      setScreen("menu");
    };
    window.addEventListener("tictacroll:new-game", handleNewGame);
    window.addEventListener("tictacroll:main-menu", handleMainMenu);
    return () => {
      window.removeEventListener("tictacroll:new-game", handleNewGame);
      window.removeEventListener("tictacroll:main-menu", handleMainMenu);
    };
  }, [screen, gameMode, aiDiff, playerSymbol, clearGameTimers]);

  useEffect(() => clearGameTimers, [clearGameTimers]);

  useEffect(() => {
    if (!gameActive || !isAiGame || currentPlayer === playerSymbol) return;

    setStatus({
      main: gameMode === "roll" ? "AI is rolling..." : gameMode === "esl" ? "AI is answering a grammar question..." : "AI is thinking...",
      hint: "",
    });
    aiTimeout.current = window.setTimeout(() => {
      aiTimeout.current = null;
      if (gameMode === "roll" && phase === "roll") {
        aiActionsRef.current.startRoll();
        return;
      }
      if (gameMode === "esl") {
        setEslQuestionIndex((index) => (index + 1) % ESL_QUESTIONS.length);
      }
      aiActionsRef.current.doAiMove();
    }, gameMode === "esl" ? 850 : 600);

    return () => {
      if (aiTimeout.current) {
        clearTimeout(aiTimeout.current);
        aiTimeout.current = null;
      }
    };
  }, [canConvert, currentPlayer, gameActive, gameMode, isAiGame, phase, playerSymbol]);

  const getName = (p: string) => isAiGame && p !== playerSymbol ? "AI" : p === "X" ? profile.name : player2.name;

  function buildBoard() {
    const newBoard: (string | null)[] = Array(totalCells).fill(null);
    setBoard(newBoard);
    setWonLine(null);
  }
  function resetGame(mode: "classic" | "roll" | "esl" = gameMode, starter: "X" | "O" = roundStarter) {
    clearGameTimers();
    setRolling(false);
    const b = Array(totalCells).fill(null);
    setBoard(b);
    setCurrentPlayer(starter);
    setRoundStarter(starter);
    setGameActive(true);
    setSkipNext({ X: 0, O: 0 });
    setCanConvert(false);
    setExtraTurn(false);
    setRollVal(1);
    setLastMove("");
    setWonLine(null);
    setEslQuestionIndex(0);
    setEslUnlocked(false);
    setEslFeedback("");
    if (mode === "roll") { setPhase("roll"); setStatus({ main: `${getName(starter)}'s turn`, hint: "Roll the dice to begin" }); }
    else {
      setPhase("play");
      const aiGame = playerCount === 1 && (mode === "classic" || mode === "esl");
      setStatus({ main: aiGame && starter !== playerSymbol ? "AI's turn" : `${getName(starter)}'s turn`, hint: "Choose a tile" });
    }
    snd.reset();
  }

  function spawnBurst(idx: number, player: "X" | "O") {
    const col = gridSize;
    const cx = ((idx % col) + 0.5) / col * 100;
    const cy = (Math.floor(idx / col) + 0.5) / col * 100;
    const color = player === "X" ? theme.xColor : theme.oColor;
    const id = burstId.current++;
    setBurst(b => [...b, { id, x: cx, y: cy, color }]);
    setTimeout(() => setBurst(b => b.filter(p => p.id !== id)), 700);
  }

  function placeMove(idx: number, player: "X" | "O") {
    if (gameMode === "esl" && (!isAiGame || player === playerSymbol)) {
      setEslQuestionIndex((index) => (index + 1) % ESL_QUESTIONS.length);
    }
    setEslUnlocked(false);
    const newBoard = [...board];
    newBoard[idx] = player;
    setBoard(newBoard);
    setLastMove(`${getName(player)} placed tile ${idx + 1}`);
    spawnBurst(idx, player);
    snd.move();
    const wl = getWinner(newBoard);
    if (wl) { setWonLine(wl); setGameActive(false); setPhase("over"); endGame("win", wl, player); return; }
    if (newBoard.every(v => v !== null)) { setGameActive(false); setPhase("over"); endGame("draw", null, player); return; }
    if (extraTurn) {
      setExtraTurn(false);
      setCanConvert(false);
      setPhase("roll");
      setRollVal(1);
      setStatus({ main: `${getName(player)} earned another turn!`, hint: "Roll again" });
      return;
    }
    nextTurn(player);
  }

  function nextTurn(from?: "X" | "O", pendingSkips = skipNext) {
    const prev = from || currentPlayer;
    const next = prev === "X" ? "O" : "X";
    setCurrentPlayer(next);
    if (pendingSkips[next] > 0) {
      const newSkip = { ...pendingSkips }; newSkip[next]--; setSkipNext(newSkip);
      setStatus({ main: `${getName(next)} loses this turn`, hint: "Skipped by a roll of 2" });
      snd.skip();
      turnTimeout.current = window.setTimeout(() => {
        turnTimeout.current = null;
        if (gameActive) nextTurn(next, newSkip);
      }, 900);
      return;
    }
    if (gameMode === "roll") {
      setPhase("roll"); setRollVal(1); setCanConvert(false); setExtraTurn(false);
      setStatus({ main: `${getName(next)}'s turn`, hint: "Roll the dice" });
    } else {
      setPhase("play");
      setStatus({ main: `${getName(next)}'s turn`, hint: "Choose a tile" });
    }
  }

  function handleCellClick(idx: number) {
    if (!gameActive || phase === "over" || phase === "roll") return;
    if (isAiGame && currentPlayer !== playerSymbol) return;
    if (gameMode === "esl" && !eslUnlocked) return;
    if (gameMode === "roll" && canConvert) {
      if (board[idx] !== (currentPlayer === "X" ? "O" : "X")) return;
      setCanConvert(false);
      placeMove(idx, currentPlayer);
      return;
    }
    if (board[idx] !== null) return;
    placeMove(idx, currentPlayer);
  }

  function getWinner(b: (string | null)[] = board) {
    for (const line of winLines) {
      const first = b[line[0]];
      if (first && line.every(i => b[i] === first)) return line;
    }
    return null;
  }

  function endGame(result: "win" | "draw", wl: number[] | null, winner: "X" | "O" | null = null) {
    const nextRoundWinner = result === "win" ? winner || currentPlayer : null;
    setNextRoundStarter(getNextRoundStarter(nextRoundWinner, roundStarter));
    if (result === "win") {
      const winningPlayer = winner || currentPlayer;
      const newScores = { ...scores }; newScores[winningPlayer]++; setScores(newScores);
      setStatus({ main: `${getName(winningPlayer)} wins!`, hint: "Congratulations!" });
      snd.win();
      if (isAiGame) { const sc = winningPlayer === playerSymbol ? 100 : 0; setTimeout(() => onComplete(sc, sc === 100 ? 100 : 0), 600); }
      else { setTimeout(() => onComplete(winningPlayer === "X" ? 50 : 50, 50), 600); }
    } else {
      const newScores = { ...scores }; newScores.draw++; setScores(newScores);
      setStatus({ main: "Draw!", hint: "Press New Game to play again" });
      snd.draw();
      setTimeout(() => onComplete(25, 25), 600);
    }
  }

  function doAiMove() {
    const aiSym = playerSymbol === "X" ? "O" : "X";
    if (gameMode === "roll" && canConvert) {
      const opponentTile = board.findIndex((mark) => mark === playerSymbol);
      if (opponentTile !== -1) {
        placeMove(opponentTile, aiSym);
        return;
      }
    }
    const empty = board.reduce((a, v, i) => v === null ? [...a, i] : a, [] as number[]);
    if (!empty.length) return;
    let move: number;
    if (aiDiff === "easy") {
      if (Math.random() < 0.2) { const b = findWinBlock(aiSym); if (b !== -1) move = b; else move = empty[Math.floor(Math.random() * empty.length)]; }
      else move = empty[Math.floor(Math.random() * empty.length)];
    } else if (aiDiff === "normal") {
      const w = findWinBlock(aiSym); if (w !== -1) move = w;
      else { const b = findWinBlock(playerSymbol); if (b !== -1) move = b; else move = empty[Math.floor(Math.random() * empty.length)]; }
    } else {
      if (gridSize === 3) move = minimax([...board], aiSym, 0).index;
      else {
        const best = heuristicBest(aiSym, playerSymbol);
        move = best;
      }
    }
    placeMove(move, aiSym);
  }

  function findWinBlock(sym: string) {
    const wl = winLen(gridSize);
    for (const line of winLines) {
      const vals = line.map(i => board[i]);
      const sc = vals.filter(v => v === sym).length;
      const nc = vals.filter(v => v === null).length;
      if (sc === wl - 1 && nc === 1) return line[vals.indexOf(null)];
    }
    return -1;
  }

  function minimax(b: (string | null)[], sym: string, depth: number) {
    for (const [a, c0, c1] of winLines as number[][]) { if (b[a] && b[a] === b[c0] && b[a] === b[c1]) return { score: b[a] === sym ? 10 - depth : depth - 10, index: a }; }
    const empty = b.reduce((a, v, i) => v === null ? [...a, i] : a, [] as number[]);
    if (!empty.length) return { score: 0, index: -1 };
    let best: { score: number; index: number } = { score: sym === currentPlayer ? -Infinity : Infinity, index: -1 };
    for (const idx of empty) {
      const nb = [...b]; nb[idx] = sym;
      const res = minimax(nb, sym === "X" ? "O" : "X", depth + 1);
      if (sym === currentPlayer) { if (res.score > best.score) best = { score: res.score, index: idx }; }
      else { if (res.score < best.score) best = { score: res.score, index: idx }; }
    }
    return best;
  }

  function heuristicBest(aiSym: string, plSym: string) {
    const empty = board.reduce((a, v, i) => v === null ? [...a, i] : a, [] as number[]);
    for (const i of empty) { board[i] = aiSym; if (getWinner()) { board[i] = null; return i; } board[i] = null; }
    for (const i of empty) { board[i] = plSym; if (getWinner()) { board[i] = null; return i; } board[i] = null; }
    let best = -1, bestScore = -Infinity;
    for (const i of empty) {
      let score = 0;
      for (const line of winLines) {
        if (!line.includes(i)) continue;
        const vals = line.map(j => board[j]);
        score += Math.pow(10, vals.filter(v => v === aiSym).length) + Math.pow(5, vals.filter(v => v === plSym).length);
      }
      if (score > bestScore) { bestScore = score; best = i; }
    }
    return best !== -1 ? best : empty[Math.floor(Math.random() * empty.length)];
  }

  function settleRoll(val: number) {
    if (rollTimer.current) { clearInterval(rollTimer.current); rollTimer.current = null; }
    if (rollTimeout.current) { clearTimeout(rollTimeout.current); rollTimeout.current = null; }
    setRolling(false);
    setRollVal(val);
    tone(640, 0.06, 0.07);
    switch (val) {
      case 1: case 3: case 5:
        setPhase("play"); setStatus({ main: `${getName(currentPlayer)} rolled ${val}`, hint: "Place your mark" }); break;
      case 2: {
        const skippedPlayer = currentPlayer === "X" ? "O" : "X";
        const pendingSkips = { ...skipNext, [skippedPlayer]: skipNext[skippedPlayer] + 1 };
        setSkipNext(pendingSkips);
        setPhase("play");
        setStatus({ main: `${getName(currentPlayer)} rolled 2`, hint: "Place your mark; opponent skips next turn" });
        snd.skip();
        break;
      }
      case 4: {
        const hasOpponentTile = board.some(mark => mark === (currentPlayer === "X" ? "O" : "X"));
        setCanConvert(hasOpponentTile);
        setPhase("play");
        setStatus({
          main: `${getName(currentPlayer)} rolled 4`,
          hint: hasOpponentTile ? "Convert an opponent tile" : "No opponent tile to convert; place your mark",
        });
        break;
      }
      case 6:
        setExtraTurn(true); setPhase("play");
        setStatus({ main: `${getName(currentPlayer)} rolled 6`, hint: "Extra turn after placing your mark" }); break;
    }
  }

  function startRoll() {
    if (!gameActive || phase !== "roll" || rolling) return;
    setRolling(true); tone(860, 0.04, 0.06);
    const result = Math.floor(Math.random() * 6) + 1;
    rollTimer.current = window.setInterval(() => {
      setRollVal(value => value === 6 ? 1 : value + 1);
    }, 90);
    rollTimeout.current = window.setTimeout(() => settleRoll(result), 900);
  }

  aiActionsRef.current = { startNewGame, startRoll, doAiMove };

  function launchGame(mode: "classic" | "roll" | "esl", opts?: { difficulty?: string; symbol?: "X" | "O" }) {
    setGameMode(mode);
    if (mode === "classic" && playerCount === 1) { setAiDiff(opts?.difficulty || "easy"); setPlayerSymbol(opts?.symbol || "X"); }
    setEslQuestionIndex(0);
    setEslUnlocked(false);
    setEslFeedback("");
    setScores({ X: 0, O: 0, draw: 0 });
    setRoundStarter("X");
    setNextRoundStarter("O");
    buildBoard();
    setScreen("game");
    setTimeout(() => { resetGame(mode, "X"); }, 50);
  }

  function startNewGame() {
    clearGameTimers();
    setRolling(false);
    setScores({ X: 0, O: 0, draw: 0 });
    setRoundStarter("X");
    setNextRoundStarter("O");
    buildBoard();
    setTimeout(() => { resetGame(gameMode, "X"); }, 50);
  }

  function playAgain() {
    clearGameTimers();
    setRolling(false);
    setTimeout(() => resetGame(gameMode, nextRoundStarter), 0);
  }

  function handleESLAnswer(answer: number) {
    if (eslUnlocked || !gameActive || gameMode !== "esl" || (isAiGame && currentPlayer !== playerSymbol)) return;
    if (answer === ESL_QUESTIONS[eslQuestionIndex].answer) {
      setEslUnlocked(true);
      setEslFeedback("Correct! Your move is unlocked.");
    } else {
      setEslFeedback("Not quite. Try another answer to unlock your move.");
    }
  }

  const boardDisplay = board.map((v, i) => {
    const isWin = wonLine ? wonLine.includes(i) : false;
    const convertible = gameMode === "roll" && canConvert && v === (currentPlayer === "X" ? "O" : "X");
    return { idx: i, val: v, isWin, num: i + 1, convertible };
  });

  const responsiveBoardStyle: React.CSSProperties = {
    position: "relative",
    width: "100%",
    maxWidth: "min(100%, 700px)",
    margin: "auto",
    aspectRatio: "1 / 1",
    display: "grid",
    gap: "clamp(5px, 1.4vw, 12px)",
    gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
    padding: "clamp(6px, 1.4vw, 12px)",
    borderRadius: "clamp(14px, 2vw, 22px)",
    background: `linear-gradient(160deg, ${theme.accent}, ${theme.accent2 || theme.accent})`,
    boxShadow: `0 0 40px ${theme.glow}, 0 12px 40px rgba(0,0,0,0.18)`,
    overflow: "hidden",
    boxSizing: "border-box",
  };

  const gameLayoutStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: window.innerWidth >= 1000 ? "340px 1fr" : "1fr",
    gap: "clamp(1rem, 2vw, 2rem)",
    width: "100%",
    minHeight: "100%",
    padding: "clamp(1.2rem, 2vw, 2.5rem)",
  };

  const isPortraitPhone = window.matchMedia("(max-width: 600px) and (orientation: portrait)").matches;
  const welcomeBackground = isPortraitPhone
    ? "/assets/games/tictacroll/tic-tac-roll-welcome-phone-bg.webp"
    : "/assets/games/tictacroll/tic-tac-roll-welcome-bg.webp";
  const inputBackground = isPortraitPhone
    ? "/assets/games/tictacroll/tic-tac-roll-general-phone-bg.webp"
    : "/assets/games/tictacroll/tic-tac-roll-user-input-screen-bg.webp";
  return (
    <div data-tictacroll-screen={screen} style={{ width: "100%", height: "100%", minHeight: 0, boxSizing: "border-box", backgroundColor: "transparent", color: theme.text, fontFamily: "'DM Sans', 'Segoe UI', sans-serif", transition: "color 0.4s" }}>

      {/* WELCOME SCREEN */}
      {screen === "welcome" && (
        <div style={{
            position: "relative",
            width: "100%",
            height: "100%",
            minHeight: "100%",
            backgroundImage: `url(${welcomeBackground})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
          }}>
            <button aria-label="Play Now" onClick={() => { tone(500, 0.08, 0.07); setScreen("setup"); }} style={{
              position: "absolute",
              left: isPortraitPhone ? "23.5%" : "37.2%",
              top: isPortraitPhone ? "53.5%" : "66.2%",
              width: isPortraitPhone ? "53%" : "25.8%",
              height: isPortraitPhone ? "9%" : "13.5%",
              border: 0,
              background: "transparent",
              cursor: "pointer",
              touchAction: "manipulation",
            }} />
            <button aria-label="How to Play" onClick={() => { tone(500, 0.08, 0.07); setScreen("howtoplay"); }} style={{
              position: "absolute",
              left: isPortraitPhone ? "26%" : "37.8%",
              top: isPortraitPhone ? "62.8%" : "82.5%",
              width: isPortraitPhone ? "48%" : "24.5%",
              height: isPortraitPhone ? "7.5%" : "10.5%",
              border: 0,
              background: "transparent",
              cursor: "pointer",
              touchAction: "manipulation",
            }} />
          </div>
      )}

      {/* SETUP SCREEN */}
      {screen === "setup" && (
        <div style={{ display: "flex", alignItems: "safe center", justifyContent: "center", boxSizing: "border-box", width: "100%", height: "100%", minHeight: "100%", overflowY: "auto", padding: "clamp(0.75rem, 2vw, 1.5rem)", backgroundImage: `url(${inputBackground})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}>
          <div style={{ width: "100%", maxWidth: 700, boxSizing: "border-box", margin: "auto", padding: "clamp(1.5rem, 3vw, 2.5rem)", backgroundColor: `${theme.surface}ee`, borderRadius: "clamp(16px, 3vw, 24px)", border: `1px solid ${theme.border}`, boxShadow: theme.shadow }}>
          <button onClick={() => { tone(500, 0.08, 0.07); setScreen("welcome"); }} style={{ background: "none", border: "none", color: theme.muted, cursor: "pointer", fontSize: "0.9rem", marginBottom: "1rem" }}>← Back</button>
          <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "clamp(1.5rem, 4vw, 2.5rem)", margin: "0 0 0.3rem" }}>Create Your Profile</h2>
          <p style={{ color: theme.muted, fontSize: "0.9rem", marginBottom: "1.5rem" }}>Personalise your experience</p>
          <label style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: theme.muted, display: "block", marginBottom: "0.5rem" }}>Players</label>
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
            {([1, 2] as const).map(count => <button key={count} onClick={() => setPlayerCount(count)} style={{ flex: 1, padding: "0.8rem", borderRadius: 12, border: playerCount === count ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`, background: playerCount === count ? theme.glow : theme.card, color: theme.text, cursor: "pointer", fontWeight: 600 }}>{count} Player{count === 2 ? "s" : ""}</button>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: window.innerWidth <= 600 ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            <div style={{ padding: "1rem", borderRadius: 12, border: `1px solid ${theme.border}`, background: theme.card }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: theme.muted, display: "block", marginBottom: "0.5rem" }}>Player 1</label>
              <input disabled={playerCount === null} value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} placeholder="Enter your name..." maxLength={18} style={{ width: "100%", padding: "0.8rem 1rem", borderRadius: 12, border: `1px solid ${theme.border}`, background: theme.bg, color: theme.text, fontSize: "1rem", outline: "none" }} />
              <div style={{ display: "grid", gridTemplateColumns: window.innerWidth <= 600 ? "repeat(4, 1fr)" : "repeat(6, 1fr)", gap: "0.5rem", marginTop: "0.9rem" }}>
                {AVATARS.map(av => <button key={av} type="button" disabled={playerCount === null} onClick={() => setProfile({ ...profile, avatar: av })} style={{ padding: "0.45rem", borderRadius: 10, border: profile.avatar === av ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`, background: profile.avatar === av ? theme.glow : theme.card, color: theme.text, cursor: playerCount === null ? "not-allowed" : "pointer", opacity: playerCount === null ? 0.5 : 1 }}>{av}</button>)}
              </div>
            </div>
            <div style={{ padding: "1rem", borderRadius: 12, border: `1px solid ${theme.border}`, background: theme.card, opacity: playerCount === 1 || playerCount === null ? 0.62 : 1 }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: theme.muted, display: "block", marginBottom: "0.5rem" }}>Player 2</label>
              <input disabled={playerCount !== 2} value={player2.name} onChange={e => setPlayer2({ ...player2, name: e.target.value })} placeholder={playerCount === 1 ? "AI opponent" : "Enter player 2 name..."} maxLength={18} style={{ width: "100%", padding: "0.8rem 1rem", borderRadius: 12, border: `1px solid ${theme.border}`, background: theme.bg, color: theme.text, fontSize: "1rem", outline: "none" }} />
              <div style={{ display: "grid", gridTemplateColumns: window.innerWidth <= 600 ? "repeat(4, 1fr)" : "repeat(6, 1fr)", gap: "0.5rem", marginTop: "0.9rem" }}>
                {AVATARS.map(av => <button key={av} type="button" disabled={playerCount !== 2} onClick={() => setPlayer2({ ...player2, avatar: av })} style={{ padding: "0.45rem", borderRadius: 10, border: player2.avatar === av ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`, background: player2.avatar === av ? theme.glow : theme.card, color: theme.text, cursor: playerCount === 2 ? "pointer" : "not-allowed", opacity: playerCount === 2 ? 1 : 0.5 }}>{av}</button>)}
              </div>
            </div>
          </div>
          <button disabled={!canContinue} onClick={() => { tone(500, 0.08, 0.07); setScreen("menu"); }} style={{ width: "100%", padding: "1rem", fontSize: "1rem", fontWeight: 600, borderRadius: 50, border: "none", background: `linear-gradient(160deg, ${theme.accent}, ${theme.accent}dd)`, color: "#fff", cursor: canContinue ? "pointer" : "not-allowed", opacity: canContinue ? 1 : 0.5, boxShadow: `0 4px 15px ${theme.glow}` }}>Continue →</button>
          </div>
        </div>
      )}

      {/* MENU SCREEN */}
      {screen === "menu" && (
        <div style={{ display: "flex", alignItems: "safe center", justifyContent: "center", boxSizing: "border-box", width: "100%", height: "100%", minHeight: "100%", overflowY: "auto", padding: "clamp(0.75rem, 2vw, 1.5rem)", backgroundImage: `url(${inputBackground})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}>
          <div style={{ width: "100%", maxWidth: 700, boxSizing: "border-box", margin: "auto", padding: "clamp(1.5rem, 3vw, 2.5rem)", backgroundColor: `${theme.surface}ee`, borderRadius: "clamp(16px, 3vw, 24px)", border: `1px solid ${theme.border}`, boxShadow: theme.shadow }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
            <span style={{ fontSize: "2rem" }}>{profile.avatar}</span>
            <div><div style={{ fontWeight: 600 }}>{profile.name}</div><div style={{ fontSize: "0.8rem", color: theme.muted }}>Player</div></div>
          </div>
          <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "clamp(1.5rem, 4vw, 2.5rem)", margin: "0 0 1.5rem" }}>Choose Your <em style={{ color: theme.accent }}>Mode</em></h2>
          <div style={{ display: "grid", gridTemplateColumns: window.innerWidth >= 600 ? "repeat(2, 1fr)" : "1fr", gap: "1rem", marginBottom: "1.5rem" }}>
            <button onClick={() => { tone(500, 0.08, 0.07); if (playerCount === 1) setScreen("difficulty"); else launchGame("classic"); }} style={{ padding: "1.5rem", borderRadius: 16, border: `1px solid ${theme.border}`, background: theme.card, cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}><div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>◈</div><div style={{ fontWeight: 600 }}>Classic</div><div style={{ fontSize: "0.8rem", color: theme.muted }}>{playerCount === 1 ? "Choose a difficulty and play the AI" : "Standard two-player tic-tac-toe"}</div></button>
            <button onClick={() => { tone(500, 0.08, 0.07); launchGame("roll"); }} style={{ padding: "1.5rem", borderRadius: 16, border: `1px solid ${theme.border}`, background: theme.card, cursor: "pointer", textAlign: "left" }}><div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>⚄</div><div style={{ fontWeight: 600 }}>Roll Mode</div><div style={{ fontSize: "0.8rem", color: theme.muted }}>Roll for special turn effects{playerCount === 1 ? " against the AI" : ""}</div></button>
            <button onClick={() => { tone(500, 0.08, 0.07); launchGame("esl"); }} style={{ padding: "1.5rem", borderRadius: 16, border: `1px solid ${theme.border}`, background: theme.card, cursor: "pointer", textAlign: "left" }}><div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>📚</div><div style={{ fontWeight: 600 }}>ESL Mode</div><div style={{ fontSize: "0.8rem", color: theme.muted }}>Answer a grammar question before each move</div></button>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem" }}>
            <button onClick={() => { tone(500, 0.08, 0.07); setScreen("setup"); }} style={{ flex: 1, padding: "0.8rem", borderRadius: 50, border: `1px solid ${theme.border}`, background: theme.card, color: theme.text, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem" }}>✎ Edit Profile</button>
            <button onClick={() => { tone(500, 0.08, 0.07); setSoundOn(!soundOn); }} style={{ flex: 1, padding: "0.8rem", borderRadius: 50, border: `1px solid ${theme.border}`, background: theme.card, color: theme.text, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem" }}>{soundOn ? "♪ Sound" : "♩ Muted"}</button>
          </div>
          <label style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: theme.muted, display: "block", marginBottom: "0.5rem" }}>Grid Size</label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {[3, 4, 5, 6, 7].map(s => (
              <button key={s} onClick={() => setGridSize(s)} style={{ flex: 1, padding: "0.6rem", borderRadius: 12, border: gridSize === s ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`, background: gridSize === s ? theme.glow : theme.card, cursor: "pointer", fontWeight: gridSize === s ? 700 : 400, color: theme.text, fontSize: "clamp(0.8rem, 2vw, 0.9rem)" }}>{s}×{s}</button>
            ))}
          </div>
          </div>
        </div>
      )}

      {/* DIFFICULTY SCREEN */}
      {screen === "difficulty" && (
        <div style={{ position: "relative", isolation: "isolate", display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", width: "100%", height: "100%", minHeight: "100%", overflowY: "auto", padding: "clamp(0.75rem, 2vw, 1.5rem)", backgroundImage: `url(${inputBackground})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}>
        <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 700, margin: "auto", padding: "clamp(1.5rem, 3vw, 2.5rem)", backgroundColor: `${theme.surface}ee`, borderRadius: "clamp(16px, 3vw, 24px)", border: `1px solid ${theme.border}`, boxShadow: theme.shadow }}>
          <button onClick={() => { tone(500, 0.08, 0.07); setScreen("menu"); }} style={{ background: "none", border: "none", color: theme.muted, cursor: "pointer", fontSize: "0.9rem", marginBottom: "1rem" }}>← Main Menu</button>
          <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "clamp(1.5rem, 4vw, 2.5rem)", margin: "0 0 0.3rem" }}>Classic vs AI</h2>
          <p style={{ color: theme.muted, fontSize: "0.9rem", marginBottom: "1.5rem" }}>Select difficulty and your symbol</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", marginBottom: "1.5rem" }}>
            {["easy", "normal", "hard"].map(d => (
              <button key={d} onClick={() => setAiDiff(d)} style={{ padding: "1rem", borderRadius: 16, border: aiDiff === d ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`, background: aiDiff === d ? theme.glow : theme.card, cursor: "pointer", textAlign: "center" }}>
                <div style={{ fontSize: "1.5rem", marginBottom: "0.3rem" }}>{d === "easy" ? "🌱" : d === "normal" ? "⚡" : "💀"}</div>
                <div style={{ fontWeight: 600, textTransform: "capitalize" }}>{d}</div>
              </button>
            ))}
          </div>
          <label style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: theme.muted, display: "block", marginBottom: "0.5rem" }}>Your Symbol</label>
          <div style={{ display: "flex", gap: "1rem", marginBottom: "2rem" }}>
            {(["X", "O"] as const).map(s => (
              <button key={s} onClick={() => setPlayerSymbol(s)} style={{ flex: 1, padding: "1rem", borderRadius: 16, border: playerSymbol === s ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`, background: playerSymbol === s ? theme.glow : theme.card, cursor: "pointer", fontSize: "1.5rem", fontWeight: 700, color: s === "X" ? X_COLOR : O_COLOR, boxShadow: playerSymbol === s ? `0 0 0 3px ${theme.glow}` : "none" }}>{s}</button>
            ))}
          </div>
          <button onClick={() => { tone(500, 0.08, 0.07); launchGame("classic", { difficulty: aiDiff, symbol: playerSymbol }); }} style={{ width: "100%", padding: "1rem", fontSize: "1rem", fontWeight: 600, borderRadius: 50, border: "none", background: `linear-gradient(160deg, ${theme.accent}, ${theme.accent}dd)`, color: "#fff", cursor: "pointer", boxShadow: `0 4px 15px ${theme.glow}` }}>Start Game →</button>
        </div>
        </div>
      )}

      {/* HOW TO PLAY */}
      {screen === "howtoplay" && (
        <div style={{ display: "flex", alignItems: "safe center", justifyContent: "center", boxSizing: "border-box", width: "100%", height: "100%", minHeight: "100%", overflowY: "auto", padding: "clamp(0.75rem, 2vw, 1.5rem)", backgroundImage: `url(${inputBackground})`, backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" }}>
          <div style={{ width: "100%", maxWidth: 700, boxSizing: "border-box", margin: "auto", padding: "clamp(1.5rem, 3vw, 2.5rem)", backgroundColor: `${theme.surface}ee`, borderRadius: "clamp(16px, 3vw, 24px)", border: `1px solid ${theme.border}`, boxShadow: theme.shadow }}>
          <button onClick={() => { tone(500, 0.08, 0.07); setScreen("welcome"); }} style={{ background: "none", border: "none", color: theme.muted, cursor: "pointer", fontSize: "0.9rem", marginBottom: "1rem" }}>← <GameHelpText english="Back" /></button>
          <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "clamp(1.5rem, 4vw, 2.5rem)", margin: "0 0 1rem" }}><GameHelpText english="How to Play" /></h2>
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            {["classic", "roll", "esl", "grid"].map(t => (
              <button key={t} onClick={() => setHtpTab(t)} style={{ flex: 1, padding: "0.5rem", borderRadius: 50, border: htpTab === t ? "none" : `1px solid ${theme.border}`, background: htpTab === t ? theme.accent : theme.card, color: htpTab === t ? "#fff" : theme.text, cursor: "pointer", fontSize: "0.75rem", fontWeight: 600, textTransform: "uppercase" }}>{t}</button>
            ))}
          </div>
          <div style={{ fontSize: "0.9rem", lineHeight: 1.7, color: theme.muted }}>
            {htpTab === "classic" && <><p><GameHelpText english="Take turns placing your mark on empty tiles. First player to get the required number in a row — horizontally, vertically, or diagonally — wins the round." /></p><p style={{ marginTop: "0.75rem" }}><GameHelpText english="On 3×3, get 3 in a row. On larger grids, get 4 in a row." /></p></>}
            {htpTab === "roll" && <><p><GameHelpText english="Roll before each turn. On 1, 3, or 5, place a mark. On 2, place a mark and your opponent skips their next turn. On 4, convert an opponent tile; if there is no opponent tile yet, place a normal mark. On 6, place a mark, then roll again for an extra turn." /></p></>}
            {htpTab === "esl" && <><p><GameHelpText english="Answer a grammar question correctly before each move. In one-player games the AI answers its own questions automatically; in two-player games both players answer before placing a mark." /></p></>}
            {htpTab === "grid" && <><p><GameHelpText english="Choose from 3×3 (classic, need 3), 5×5 (medium, need 4), 6×6 (large, need 4), or 7×7 (epic, need 4) in the main menu before starting." /></p></>}
          </div>
          <button type="button" onClick={() => { tone(500, 0.08, 0.07); setScreen("menu"); }} style={{ width: "100%", marginTop: "1.25rem", padding: "0.95rem", border: 0, borderRadius: 50, background: `linear-gradient(160deg, ${theme.accent}, ${theme.accent2 || theme.accent})`, color: "white", fontWeight: 800, cursor: "pointer" }}><GameHelpText english="Continue to Main Menu →" /></button>
          </div>
        </div>
      )}

      {/* GAME SCREEN */}
      {screen === "game" && (
        <div style={{ ...gameLayoutStyle, height: "100%", minHeight: 0, boxSizing: "border-box" }}>

          {/* SIDEBAR */}
          <div style={{ display: "grid", gridTemplateColumns: window.innerWidth < 700 ? "repeat(2, minmax(0, 1fr))" : "1fr", gap: "clamp(0.75rem, 1.5vw, 1.2rem)", alignSelf: "start", position: "sticky", top: "clamp(1rem, 2vw, 2rem)" }}>
            {/* Player X Card */}
            <div style={{ padding: "clamp(1rem, 2vw, 1.5rem)", background: theme.card, borderRadius: "clamp(12px, 2vw, 16px)", border: `1px solid ${theme.border}`, boxShadow: currentPlayer === "X" && gameActive ? `inset 4px 0 0 ${theme.accent}, ${theme.shadow}` : theme.shadow }}>
              <div style={{ fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.muted, marginBottom: "0.3rem" }}>Player X</div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "1.5rem" }}>{profile.avatar}</span>
                <span style={{ fontWeight: 600 }}>{getName("X")}</span>
              </div>
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: 700, color: X_COLOR, fontFamily: "'Cormorant Garamond', Georgia, serif" }}>{scores.X}</div>
              <div style={{ fontSize: "0.7rem", color: theme.muted }}>wins</div>
            </div>
            {/* Player O Card */}
            <div style={{ padding: "clamp(1rem, 2vw, 1.5rem)", background: theme.card, borderRadius: "clamp(12px, 2vw, 16px)", border: `1px solid ${theme.border}`, boxShadow: currentPlayer === "O" && gameActive ? `inset 4px 0 0 ${theme.accent}, ${theme.shadow}` : theme.shadow }}>
              <div style={{ fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.muted, marginBottom: "0.3rem" }}>Player O</div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "1.5rem" }}>{player2.avatar}</span>
                <span style={{ fontWeight: 600 }}>{getName("O")}</span>
              </div>
              <div style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)", fontWeight: 700, color: O_COLOR, fontFamily: "'Cormorant Garamond', Georgia, serif" }}>{scores.O}</div>
              <div style={{ fontSize: "0.7rem", color: theme.muted }}>wins</div>
            </div>
            {/* Status Card */}
            <div style={{ gridColumn: window.innerWidth < 700 ? "1 / -1" : undefined, padding: "clamp(1rem, 2vw, 1.5rem)", background: theme.card, borderRadius: "clamp(12px, 2vw, 16px)", border: `1px solid ${theme.border}`, boxShadow: theme.shadow }}>
              <div style={{ fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.muted, marginBottom: "0.5rem" }}>Status</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", marginBottom: "0.25rem" }}>
                <div style={{ fontWeight: 600 }}>{status.main}</div>
                {gameMode === "roll" && gameActive && <Die value={rollVal} rolling={rolling} theme={theme} />}
              </div>
              <div style={{ fontSize: "0.85rem", color: theme.muted }}>{status.hint}</div>
              {lastMove && <div style={{ fontSize: "0.75rem", color: theme.muted, marginTop: "0.5rem", fontStyle: "italic" }}>Last move: {lastMove}</div>}
              {gameMode === "roll" && phase === "roll" && gameActive && (
                <div style={{ marginTop: "0.75rem" }}>
                  <button onClick={startRoll} disabled={rolling} style={{ width: "100%", padding: "0.9rem", borderRadius: 50, border: "none", background: `linear-gradient(160deg, ${theme.accent}, ${theme.accent}dd)`, color: "#fff", fontWeight: 600, fontSize: "0.9rem", cursor: rolling ? "wait" : "pointer", boxShadow: "0 3px 0 rgba(0,0,0,0.15)", opacity: rolling ? 0.72 : 1 }}>{rolling ? "🎲 Rolling…" : "🎲 Roll Dice"}</button>
                </div>
              )}
              {phase === "over" && (
                <div style={{ marginTop: "0.9rem" }}>
                  <div role="group" aria-label="Choose who starts the next round">
                    <div style={{ marginBottom: "0.55rem", fontSize: "0.8rem", fontWeight: 700 }}>Who starts the next round?</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.5rem" }}>
                      {(["X", "O"] as const).map(symbol => (
                        <button
                          key={symbol}
                          type="button"
                          aria-pressed={nextRoundStarter === symbol}
                          onClick={() => setNextRoundStarter(symbol)}
                          style={{
                            minWidth: 0,
                            padding: "0.65rem 0.4rem",
                            borderRadius: 12,
                            border: nextRoundStarter === symbol ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                            background: nextRoundStarter === symbol ? theme.glow : theme.surface,
                            color: theme.text,
                            font: "inherit",
                            fontSize: "0.85rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {getName(symbol)} ({symbol})
                        </button>
                      ))}
                    </div>
                    <div style={{ marginTop: "0.45rem", color: theme.muted, fontSize: "0.7rem" }}>
                      {status.main === "Draw!" ? "After a draw, the starting player alternates by default." : "The loser starts by default."}
                    </div>
                  </div>
                  <button type="button" onClick={playAgain} style={{ marginTop: "0.75rem", width: "100%", padding: "0.85rem 2rem", border: "none", borderRadius: 999, background: `linear-gradient(160deg, ${theme.accent}, ${theme.accent2 || theme.accent})`, color: "#fff", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 15px ${theme.glow}` }}>↻ Play Again</button>
                </div>
              )}
            </div>
          </div>

          {/* MAIN BOARD AREA */}
          <div style={{ display: "flex", flexDirection: "column", gap: "clamp(0.75rem, 1.5vw, 1.2rem)" }}>
            {gameMode === "esl" && gameActive && (!isAiGame || currentPlayer === playerSymbol) && (
              <section aria-label="English grammar question" style={{ width: "100%", maxWidth: 700, margin: "0 auto", padding: "clamp(0.75rem, 2vw, 1.1rem)", borderRadius: 16, border: `1px solid ${theme.border}`, background: theme.card, boxShadow: theme.shadow, boxSizing: "border-box" }}>
                <h3 style={{ margin: "0 0 0.5rem", fontSize: "0.95rem", color: theme.accent }}>English check · {getName(currentPlayer)}&apos;s turn</h3>
                <p style={{ margin: "0 0 0.75rem", fontWeight: 700 }}>{ESL_QUESTIONS[eslQuestionIndex].prompt}</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
                  {ESL_QUESTIONS[eslQuestionIndex].options.map((option, index) => (
                    <button key={option} type="button" disabled={eslUnlocked} onClick={() => handleESLAnswer(index)} style={{ minWidth: 0, padding: "0.65rem 0.35rem", borderRadius: 10, border: `1px solid ${theme.border}`, background: eslUnlocked && index === ESL_QUESTIONS[eslQuestionIndex].answer ? theme.glow : theme.surface, color: theme.text, font: "inherit", fontWeight: 700, cursor: eslUnlocked ? "default" : "pointer", overflowWrap: "anywhere" }}>{option}</button>
                  ))}
                </div>
                <p role="status" style={{ minHeight: "1.25em", margin: "0.5rem 0 0", color: eslFeedback.startsWith("Correct") ? theme.accent : theme.muted, fontSize: "0.82rem" }}>{eslFeedback || "Answer correctly to unlock your move."}</p>
              </section>
            )}
            {/* Board */}
            <div style={responsiveBoardStyle}>
              {boardDisplay.map(cell => (
                <button
                  key={cell.idx}
                  onClick={() => handleCellClick(cell.idx)}
                  disabled={!gameActive || phase === "roll" || (isAiGame && currentPlayer !== playerSymbol) || (gameMode === "esl" && !eslUnlocked) || (canConvert ? !cell.convertible : cell.val !== null)}
                  aria-label={cell.convertible ? `Convert opponent tile ${cell.num}` : cell.val ? `Player ${cell.val} on tile ${cell.num}` : `Place a mark on tile ${cell.num}`}
                  style={{
                  position: "relative",
                  borderRadius: "clamp(8px, 1.5vw, 14px)",
                  border: cell.isWin ? `2px solid ${theme.accent}` : `1px solid rgba(0,0,0,0.12)`,
                  background: `linear-gradient(155deg, ${theme.sand}, ${theme.sand}cc)`,
                  cursor: (!gameActive || (canConvert ? !cell.convertible : cell.val !== null)) ? "default" : "pointer",
                  boxShadow: cell.isWin
                    ? `0 0 0 3px ${theme.glow}, inset 0 2px 6px rgba(0,0,0,0.18), inset 0 0 0 1px rgba(255,255,255,0.15)`
                    : `inset 0 2px 6px rgba(0,0,0,0.18), inset 0 0 0 1px rgba(255,255,255,0.15)`,
                  transition: "all 0.15s",
                  animation: cell.isWin ? "winPulse 1.2s ease-in-out infinite" : "none",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  overflow: "hidden",
                }}>
                  {cell.val === "X" && (
                    <span style={{
                      position: "relative",
                      width: "clamp(2rem, 7vw, 4rem)",
                      height: "clamp(2rem, 7vw, 4rem)",
                      display: "inline-block",
                      animation: "pieceIn 0.25s ease-out",
                    }}>
                      <span style={{ position: "absolute", inset: 0, background: X_COLOR, clipPath: "polygon(20% 0%, 0% 20%, 30% 50%, 0% 80%, 20% 100%, 50% 70%, 80% 100%, 100% 80%, 70% 50%, 100% 20%, 80% 0%, 50% 30%)", boxShadow: `0 0 12px ${X_COLOR}, 0 0 24px ${X_COLOR}88`, filter: "brightness(1.15)" }} />
                    </span>
                  )}
                  {cell.val === "O" && (
                    <span style={{
                      width: "clamp(1.9rem, 6.5vw, 3.7rem)",
                      height: "clamp(1.9rem, 6.5vw, 3.7rem)",
                      borderRadius: "50%",
                      display: "inline-block",
                      border: `clamp(5px, 1.2vw, 9px) solid ${O_COLOR}`,
                      background: `radial-gradient(circle, ${O_COLOR}22 40%, transparent 70%)`,
                      boxShadow: `0 0 14px ${O_COLOR}, 0 0 26px ${O_COLOR}77`,
                      animation: "pieceIn 0.25s ease-out",
                    }} />
                  )}
                  {!cell.val && <span style={{ opacity: 0.92, fontSize: "clamp(1rem, 3vw, 1.65rem)", fontWeight: 800, color: theme.text, textShadow: `0 1px 0 ${theme.card}, 0 0 8px ${theme.card}` }}>{cell.num}</span>}
                </button>
              ))}

              {/* Magical dust burst on move */}
              {burst.map(p => (
                <div key={p.id} style={{ position: "absolute", left: `${p.x}%`, top: `${p.y}%`, width: 0, height: 0, pointerEvents: "none", zIndex: 5 }}>
                  {Array.from({ length: 8 }).map((_, i) => {
                    const ang = (i / 8) * Math.PI * 2;
                    const dist = 34;
                    return (
                      <span key={i} style={{
                        position: "absolute",
                        left: 0, top: 0,
                        width: 6, height: 6,
                        borderRadius: "50%",
                        background: p.color,
                        boxShadow: `0 0 8px ${p.color}`,
                        transform: `translate(-50%,-50%)`,
                        animation: `dustFly 0.6s ease-out forwards`,
                        ["--dx" as string]: `${Math.cos(ang) * dist}px`,
                        ["--dy" as string]: `${Math.sin(ang) * dist}px`,
                      } as CSSProperties} />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes winPulse { 0%,100% { box-shadow: 0 0 0 3px ${theme.glow}, inset 0 2px 4px rgba(0,0,0,0.05); } 50% { box-shadow: 0 0 0 8px ${theme.glow.replace("0.15","0.08")}, 0 0 20px ${theme.glow}; } }
        @keyframes diceTumble { 0%,100% { transform: translateY(0) rotate(-8deg) scale(0.98); } 50% { transform: translateY(-5px) rotate(8deg) scale(1.04); } }
        @keyframes diceSettle { 0% { transform: rotate(7deg) scale(1.05); } 100% { transform: rotate(0) scale(1); } }
        @keyframes pieceIn { 0% { transform: scale(0.3); opacity: 0; } 60% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes dustFly { 0% { transform: translate(-50%,-50%) translate(0,0) scale(1); opacity: 1; } 100% { transform: translate(-50%,-50%) translate(var(--dx), var(--dy)) scale(0.2); opacity: 0; } }
      `}</style>
    </div>
  );
}
