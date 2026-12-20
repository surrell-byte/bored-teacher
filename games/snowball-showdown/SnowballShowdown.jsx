"use client";

import { useEffect, useRef, useState } from "react";
import { createSnowballTiles, MAX_HEARTS, resolveSnowballOutcome } from "./game-logic.mjs";

const TILE_COUNT = 12;
const RESULT_HOLD_MS = 1500;
const PLAYERS = [
  {
    label: "Player 1",
    sprite: "/assets/games/santa-run/santa-run-player-run-1.webp",
    throwSprite: "/assets/games/snowball-showdown/santa-throw.webp",
    hitSprite: "/assets/games/snowball-showdown/santa-hit.webp",
    celebrateSprite: "/assets/games/snowball-showdown/santa-celebrate.webp",
  },
  {
    label: "Player 2",
    sprite: "/assets/games/santa-run/santa-run-snowman-run-1.webp",
    throwSprite: "/assets/games/snowball-showdown/girl-throw.webp",
    hitSprite: "/assets/games/snowball-showdown/girl-hit.webp",
    celebrateSprite: "/assets/games/snowball-showdown/girl-celebrate.webp",
  },
];

export default function SnowballShowdown({ onComplete, profileName = "" }) {
  const [screen, setScreen] = useState("setup");
  const [howToReturn, setHowToReturn] = useState("setup");
  const [isFirstHowTo, setIsFirstHowTo] = useState(false);
  const [names, setNames] = useState([profileName.trim() || "Player 1", "Player 2"]);
  const [hearts, setHearts] = useState([MAX_HEARTS, MAX_HEARTS]);
  const [tiles, setTiles] = useState([]);
  const [revealed, setRevealed] = useState(() => new Set());
  const [turn, setTurn] = useState(0);
  const [locked, setLocked] = useState(false);
  const [result, setResult] = useState(null);
  const [action, setAction] = useState(null);
  const [winner, setWinner] = useState(null);
  const resultTimer = useRef(null);

  useEffect(() => () => {
    if (resultTimer.current !== null) window.clearTimeout(resultTimer.current);
  }, []);

  const startMatch = () => {
    const readyNames = names.map((name, index) => name.trim() || `Player ${index + 1}`);
    setNames(readyNames);
    setHearts([MAX_HEARTS, MAX_HEARTS]);
    setTiles(createSnowballTiles());
    setRevealed(new Set());
    setTurn(0);
    setLocked(false);
    setResult(null);
    setAction(null);
    setWinner(null);
    setHowToReturn("game");
    setIsFirstHowTo(true);
    setScreen("howto");
  };

  const openSetupHelp = () => {
    setHowToReturn("setup");
    setIsFirstHowTo(false);
    setScreen("howto");
  };

  const openGameHelp = () => {
    if (locked) return;
    setHowToReturn("game");
    setIsFirstHowTo(false);
    setScreen("howto");
  };

  const finishMatch = (finalHearts) => {
    const winningPlayer = finalHearts[0] === finalHearts[1]
      ? -1
      : finalHearts[0] > finalHearts[1] ? 0 : 1;
    setWinner(winningPlayer);
    setScreen("end");
    const score = winningPlayer === -1 ? 50 : winningPlayer === 0 ? 100 : 0;
    onComplete?.(score, 100);
  };

  const chooseTile = (number) => {
    if (locked || revealed.has(number) || screen !== "game") return;
    const tile = tiles.find((entry) => entry.number === number);
    if (!tile) return;

    const resolution = resolveSnowballOutcome(tile.outcome, turn, hearts, names);
    const nextRevealed = new Set(revealed).add(number);
    const matchOver = resolution.hearts.some((value) => value === 0) || nextRevealed.size === TILE_COUNT;

    setHearts(resolution.hearts);
    setRevealed(nextRevealed);
    setResult({ ...resolution, number });
    setAction(outcome === "cocoa"
      ? { type: "celebrate", attacker: turn, number }
      : outcome === "sneak"
        ? { type: "hit", attacker: 1 - turn, target: turn, number }
        : outcome === "hit"
          ? { type: "hit", attacker: turn, target: 1 - turn, number }
          : { type: "miss", attacker: turn, target: 1 - turn, number });
    setLocked(true);

    resultTimer.current = window.setTimeout(() => {
      resultTimer.current = null;
      if (matchOver) {
        finishMatch(resolution.hearts);
        return;
      }

      setTurn((currentTurn) => 1 - currentTurn);
      setResult(null);
      setAction(null);
      setLocked(false);
    }, RESULT_HOLD_MS);
  };

  const updateName = (playerIndex, value) => {
    setNames((currentNames) => currentNames.map((name, index) =>
      index === playerIndex ? value : name,
    ));
  };

  return (
    <main className="snowball-showdown" aria-label="Snowball Showdown two-player game">
      {screen === "setup" && (
        <section className="ss-panel ss-setup" aria-labelledby="ss-setup-title">
          <p className="ss-eyebrow">A CHRISTMAS DUEL FOR TWO</p>
          <h1 id="ss-setup-title">Snowball <span>Showdown</span></h1>
          <p className="ss-lead">Pick a number. Find out what the winter throws your way.</p>

          <div className="ss-setup-players">
            {PLAYERS.map((player, index) => (
              <label className={`ss-setup-player ss-player-${index + 1}`} key={player.label}>
                <img src={player.sprite} alt="" aria-hidden="true" />
                <span>{player.label} name</span>
                <input
                  autoComplete="off"
                  maxLength={18}
                  onChange={(event) => updateName(index, event.target.value)}
                  value={names[index]}
                />
              </label>
            ))}
          </div>

          <div className="ss-setup-actions">
            <button className="ss-button ss-button-secondary" onClick={openSetupHelp} type="button">
              How to play
            </button>
            <button className="ss-button ss-button-primary" onClick={startMatch} type="button">
              Start showdown <span aria-hidden="true">→</span>
            </button>
          </div>
          <p className="ss-small-note">Take turns on one screen. No questions, just snowy surprises!</p>
        </section>
      )}

      {screen === "howto" && (
        <section className="ss-panel ss-howto" aria-labelledby="ss-howto-title">
          <p className="ss-eyebrow">BEFORE THE SNOWBALLS FLY</p>
          <h1 id="ss-howto-title">How to play</h1>
          <p className="ss-lead">Twelve numbered tiles hide different winter surprises.</p>
          <ol className="ss-rules">
            <li><span>1</span><p><strong>Take turns.</strong> The player named at the top picks one number.</p></li>
            <li><span>2</span><p><strong>Reveal the surprise.</strong> Tiles can land a direct hit, trigger an enemy sneak attack, or be harmless.</p></li>
            <li><span>3</span><p><strong>Watch your hearts.</strong> A hit costs your opponent 1 heart; a sneak attack costs you 2. Cocoa restores 1.</p></li>
            <li><span>4</span><p><strong>Win the duel.</strong> Knock your opponent to zero hearts or have the most hearts when tiles run out.</p></li>
          </ol>
          <div className="ss-outcome-key" aria-label="Tile outcomes">
            <span>🎯 Hit: opponent −1</span>
            <span>💥 Sneak: you −2</span>
            <span>❄️ Harmless: no change</span>
            <span>☕ Cocoa: you +1</span>
          </div>
          <button
            className="ss-button ss-button-primary ss-howto-continue"
            onClick={() => setScreen(howToReturn)}
            type="button"
          >
            {howToReturn === "setup" ? "Back to setup" : isFirstHowTo ? "Let's play" : "Back to the game"}
            <span aria-hidden="true">→</span>
          </button>
        </section>
      )}

      {screen === "game" && (
        <section className="ss-game" aria-labelledby="ss-game-title">
          <header className="ss-game-header">
            <div>
              <p className="ss-eyebrow">THE NORTH POLE ARENA</p>
              <h1 id="ss-game-title">Snowball Showdown</h1>
            </div>
            <button className="ss-button ss-button-secondary ss-help-button" onClick={openGameHelp} type="button" disabled={locked}>
              How to play
            </button>
          </header>

          <div className="ss-player-status">
            {PLAYERS.map((player, index) => (
              <article
                className={`ss-player-card ss-player-${index + 1} ${turn === index ? "is-active" : ""} ${result?.affectedPlayer === index ? `ss-react-${result.label.toLowerCase().replaceAll(" ", "-")}` : ""}`}
                key={player.label}
                aria-label={`${names[index]}, ${hearts[index]} hearts${turn === index ? ", current turn" : ""}`}
              >
                <span
                  className="ss-character"
                  style={{ backgroundImage: `url("${player.throwSprite}")` }}
                  aria-hidden="true"
                />
                <div className="ss-player-info">
                  <p className="ss-player-turn">{turn === index ? "YOUR PICK" : player.label.toUpperCase()}</p>
                  <h2>{names[index]}</h2>
                  <div className="ss-hearts" aria-label={`${hearts[index]} of ${MAX_HEARTS} hearts`}>
                    {Array.from({ length: MAX_HEARTS }, (_, heartIndex) => (
                      <span key={heartIndex} aria-hidden="true">{heartIndex < hearts[index] ? "♥" : "♡"}</span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="ss-turn-prompt" aria-live="polite">
            {locked && result
              ? result.message
              : `${names[turn]}'s turn — choose a number!`}
          </p>

          <div className="ss-arena" aria-hidden="true">
            {PLAYERS.map((player, index) => {
              const isHit = action?.type === "hit" && action.target === index;
              const isThrowing = action?.attacker === index && action.type !== "celebrate";
              const isCelebrating = action?.attacker === index && action.type === "celebrate";
              const characterSprite = isHit
                ? player.hitSprite
                : isCelebrating ? player.celebrateSprite : player.throwSprite;
              const animationClass = isHit
                ? "ss-sprite-hit"
                : isThrowing ? "ss-sprite-throw"
                  : isCelebrating ? "ss-sprite-celebrate" : "";
              return (
                <div className={`ss-arena-player ss-arena-player-${index + 1}`} key={player.label}>
                  <div
                    className={`ss-arena-character ${animationClass}`}
                    key={`${index}-${action?.number ?? 0}`}
                    style={{ backgroundImage: `url("${characterSprite}")` }}
                  />
                </div>
              );
            })}
            {action && action.type !== "celebrate" && (
              <>
                <div className={`ss-projectile ss-projectile-from-${action.attacker + 1} ${action.type === "miss" ? "ss-projectile-miss" : ""}`}>
                  <span className="ss-projectile-sprite" />
                </div>
                {action.type === "hit" && (
                  <div className={`ss-impact ss-impact-at-${action.target + 1}`} />
                )}
              </>
            )}
            <div className="ss-arena-ground" />
          </div>

          <div className="ss-tile-board" role="group" aria-label="Choose one of twelve numbered tiles">
            {tiles.map(({ number, outcome }) => {
              const isRevealed = revealed.has(number);
              const outcomeInfo = isRevealed
                ? resolveSnowballOutcome(outcome, turn, hearts, names)
                : null;
              return (
                <button
                  aria-label={isRevealed ? `Tile ${number}: ${outcomeInfo.label}` : `Hidden tile ${number}`}
                  className={`ss-tile ${isRevealed ? `is-revealed ss-outcome-${outcome}` : ""}`}
                  disabled={locked || isRevealed}
                  key={number}
                  onClick={() => chooseTile(number)}
                  type="button"
                >
                  {isRevealed ? (
                    <>
                      <span className="ss-tile-icon" aria-hidden="true">{outcomeInfo.icon}</span>
                      <span className="ss-tile-label">{outcomeInfo.label}</span>
                    </>
                  ) : (
                    <>
                      <span className="ss-tile-number">{number}</span>
                      <span className="ss-tile-prompt">PICK ME</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <div className="ss-snow-ground" aria-hidden="true" />
          <p className="ss-tiles-left">{TILE_COUNT - revealed.size} tiles left</p>
        </section>
      )}

      {screen === "end" && (
        <section className="ss-panel ss-end" aria-labelledby="ss-end-title">
          <p className="ss-eyebrow">THE SNOW HAS SETTLED</p>
          <div className="ss-winner-sprite" aria-hidden="true">
            {winner === -1 ? "🤝" : (
              <span
                className="ss-sprite-celebrate"
                style={{ backgroundImage: `url("${PLAYERS[winner].celebrateSprite}")` }}
              />
            )}
          </div>
          <h1 id="ss-end-title">{winner === -1 ? "It's a draw!" : `${names[winner]} wins!`}</h1>
          <p className="ss-lead">
            {winner === -1
              ? "Both players finish with the same number of hearts."
              : `${names[winner]} wins the snowball showdown!`}
          </p>
          <div className="ss-final-score">
            {names.map((name, index) => (
              <span key={index}>{name}: <strong>{hearts[index]} hearts</strong></span>
            ))}
          </div>
          <div className="ss-setup-actions">
            <button className="ss-button ss-button-secondary" onClick={() => setScreen("setup")} type="button">
              Change players
            </button>
            <button className="ss-button ss-button-primary" onClick={startMatch} type="button">
              Play again <span aria-hidden="true">↻</span>
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
