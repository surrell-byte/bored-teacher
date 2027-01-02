'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export type TrophyClimbMode = 'race' | 'cards';
export type TrophyClimbRole = 'red' | 'purple' | 'pink' | 'green' | 'blue';

export interface TrophyClimbSetup {
  mode: TrophyClimbMode;
  players: [
    { name: string; role: TrophyClimbRole },
    { name: string; role: TrophyClimbRole },
  ];
}

export const TROPHY_CLIMB_SETUP_KEY = 'trophy-climb-setup';
const MODE_KEY = 'trophy-climb-mode';

type Screen = 'splash' | 'menu' | 'players' | 'how-to-play';

const CLIMBERS: { role: TrophyClimbRole; name: string }[] = [
  { role: 'red', name: 'Red' },
  { role: 'purple', name: 'Purple' },
  { role: 'pink', name: 'Pink' },
  { role: 'green', name: 'Green' },
  { role: 'blue', name: 'Blue' },
];

const flowCss = `
.tcf,.tcf *{box-sizing:border-box}
.tcf{position:relative;isolation:isolate;display:grid;grid-template-rows:56px 1fr;min-height:100dvh;place-items:stretch;overflow-x:hidden;overflow-y:auto;padding:0 0 max(20px,env(safe-area-inset-bottom));background:#234b4a url('/assets/games/trophy-climb/game-background.webp') center/cover no-repeat fixed;color:#fff;font:700 16px "Trebuchet MS",sans-serif}
.tcf.tcf-splash{display:grid;grid-template-rows:1fr;height:100dvh;min-height:100dvh;overflow:hidden;padding:0;background:#20baf2 url('/assets/games/trophy-climb/splash-background.webp') center/cover no-repeat}
.tcf.tcf-splash .tc-navbar{position:absolute;top:0;left:0}
.tcf-splash-card{position:absolute;top:50%;left:50%;width:min(100vw,177.7778dvh);height:min(100dvh,56.25vw);margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;pointer-events:none;transform:translate(-50%,-50%)}
.tcf-splash-start{position:absolute;top:76.5%;left:50%;width:23%;height:15%;min-height:0;padding:0!important;border:0!important;border-radius:24px!important;background:transparent!important;box-shadow:none!important;color:transparent!important;font-size:0!important;transform:translate(-50%,-50%);pointer-events:auto}
.tcf.tcf-splash .tcf-splash-start:hover{background:transparent!important;box-shadow:none!important;transform:translate(-50%,-50%)}
.tcf.tcf-splash .tcf-splash-start:focus-visible{outline:4px solid #fff!important;outline-offset:4px}
.tcf.tcf-splash .tcf-splash-start:active{box-shadow:none!important;transform:translate(-50%,-50%)}
.tcf .tc-navbar{position:sticky;top:0;left:0;z-index:4;display:flex;grid-row:1;align-self:start;align-items:center;justify-content:space-between;width:100vw;height:56px;padding:0 clamp(12px,2vw,24px);border-bottom:1px solid rgba(255,255,255,.18);background:linear-gradient(110deg,#75444d,#9a5963);box-shadow:0 6px 16px rgba(0,0,0,.2);color:#fff}
.tcf .tc-navbar-brand{min-width:0;overflow:hidden;color:#fff;font-size:clamp(16px,2.1vw,21px);font-weight:800;text-overflow:ellipsis;white-space:nowrap}
.tcf .tc-navbar-actions{display:flex;align-items:center;gap:6px}
.tcf .tc-navbar button{display:grid;place-items:center;width:42px;min-height:42px;padding:8px;border:1px solid rgba(255,255,255,.28);border-radius:10px;background:rgba(255,255,255,.12);box-shadow:none;color:#fff;font:inherit;font-size:20px;cursor:pointer}
.tcf .tc-navbar button:hover{background:rgba(255,255,255,.24);box-shadow:none;transform:translateY(-1px)}
.tcf .tc-navbar button:active{box-shadow:none;transform:translateY(1px)}
.tcf .tc-navbar-actions>button svg{width:20px;height:20px}
.tcf .tc-options-wrap{position:relative}
.tcf .tc-options-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:10;display:grid;min-width:190px;gap:6px;padding:8px;border:1px solid rgba(255,255,255,.2);border-radius:12px;background:#693f47;box-shadow:0 8px 24px rgba(0,0,0,.3)}
.tcf .tc-options-menu[hidden]{display:none}
.tcf .tc-options-menu button{display:flex;justify-content:flex-start;width:100%;min-height:40px;padding:8px 12px;font-size:14px}
.tcf-card{position:relative;grid-row:2;align-self:center;width:min(calc(100% - 40px),620px);display:grid;gap:20px;justify-items:center;margin:20px auto;padding:clamp(24px,6vw,48px);border:3px solid #ffe58a;border-radius:20px;background:#234b4a;box-shadow:0 8px 0 #173534;text-align:center}
.tcf h1{color:#ffe58a;font-size:clamp(36px,8vw,64px)}
.tcf h2{color:#ffe58a;font-size:clamp(26px,5vw,40px)}
.tcf p{color:#d9f3dc;line-height:1.55}
.tcf button{min-height:48px;padding:12px 22px;border:2px solid #fff2c2;border-radius:10px;background:#f6c94b;color:#233b3d;font:inherit;cursor:pointer;box-shadow:0 3px 0 #92612e}
.tcf button:hover{background:#ffdf72;transform:translateY(-1px)}
.tcf button:active{transform:translateY(2px);box-shadow:0 1px 0 #92612e}
.tcf button:focus-visible,.tcf input:focus-visible,.tcf select:focus-visible{outline:3px solid #fff;outline-offset:3px}
.tcf-secondary{background:#f7f0d7!important}
.tcf-menu-options{display:grid;width:min(100%,420px);gap:12px}
.tcf-menu-option{display:grid;gap:4px;text-align:left}
.tcf-menu-option span{font-size:.84rem;font-weight:500}
.tcf-form{display:grid;width:min(100%,520px);gap:14px;text-align:left}
.tcf-player{display:grid;grid-template-columns:1fr 1fr;gap:10px;min-width:0}
.tcf-field{display:grid;gap:6px;font-size:.84rem}
.tcf-field input,.tcf-field select{width:100%;min-height:44px;padding:9px 10px;border:2px solid #d5dced;border-radius:8px;background:#f7f0d7;color:#233b3d;font:inherit}
.tcf-climber-picker{display:grid;gap:6px;min-width:0;margin:0;padding:0;border:0}
.tcf-climber-picker legend{padding:0;color:#fff;font-size:.84rem}
.tcf-climber-options{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.tcf-climber-option{position:relative;display:grid;place-items:center;aspect-ratio:1;min-width:0;min-height:0;padding:2px;border:2px solid #d5dced;border-radius:7px;background:#f7f0d7;color:#233b3d;cursor:pointer}
.tcf-climber-option.is-selected{border-color:#ffe58a;background:#3b625c;color:#fff}
.tcf-climber-option:focus-within{z-index:1;outline:3px solid #fff;outline-offset:2px}
.tcf-climber-option input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.tcf-climber-preview{display:block;width:70%;height:90%;background-position:left center;background-repeat:no-repeat;background-size:400% 100%}
.tcf-error{min-height:1.25em;color:#ffe58a;text-align:center}
.tcf-actions{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
@media(max-width:560px){.tcf-player{grid-template-columns:1fr}}
@media(orientation:portrait){.tcf.tcf-splash{background-image:url('/assets/games/trophy-climb/splash-background-mobile.webp')}.tcf-splash-card{width:100vw;height:100dvh}.tcf-splash-start{top:81.4%;width:max(50%,28.15dvh);height:9.5%}}
`;

function isMode(value: unknown): value is TrophyClimbMode {
  return value === 'race' || value === 'cards';
}

function isRole(value: unknown): value is TrophyClimbRole {
  return value === 'red' || value === 'purple' || value === 'pink' || value === 'green' || value === 'blue';
}

export function readSavedSetup(): TrophyClimbSetup | null {
  const saved = window.sessionStorage.getItem(TROPHY_CLIMB_SETUP_KEY);
  if (!saved) return null;
  try {
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return null;
    const setup = parsed as Partial<TrophyClimbSetup>;
    if (!isMode(setup.mode) || !Array.isArray(setup.players) || setup.players.length !== 2) return null;
    const [first, second] = setup.players;
    if (
      !first || !second
      || typeof first.name !== 'string' || typeof second.name !== 'string'
      || !isRole(first.role) || !isRole(second.role)
      || first.role === second.role
    ) return null;
    return {
      mode: setup.mode,
      players: [
        { name: first.name.slice(0, 20), role: first.role },
        { name: second.name.slice(0, 20), role: second.role },
      ],
    };
  } catch (error) {
    console.error('Could not read the saved Trophy Climb setup.', error);
    return null;
  }
}

export default function TrophyClimbFlow({ screen }: { screen: Screen }) {
  const router = useRouter();
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [mode, setMode] = useState<TrophyClimbMode>('race');
  const [names, setNames] = useState<[string, string]>(['', '']);
  const [roles, setRoles] = useState<[TrophyClimbRole, TrophyClimbRole]>(['red', 'green']);
  const [error, setError] = useState('');
  const [setupReady, setSetupReady] = useState(screen !== 'players');

  useEffect(() => {
    if (screen !== 'players') return;
    setSetupReady(false);
    const savedMode = window.sessionStorage.getItem(MODE_KEY);
    const savedSetup = readSavedSetup();
    if (savedSetup) {
      if (!isMode(savedMode)) setMode(savedSetup.mode);
      setNames([savedSetup.players[0].name, savedSetup.players[1].name]);
      setRoles([savedSetup.players[0].role, savedSetup.players[1].role]);
    }
    if (isMode(savedMode)) setMode(savedMode);
    setSetupReady(true);
  }, [screen]);

  function chooseMode(nextMode: TrophyClimbMode) {
    window.sessionStorage.setItem(MODE_KEY, nextMode);
    router.push('/games/trophyclimb/players');
  }

  function startGame() {
    if (roles[0] === roles[1]) {
      setError('Choose a different climber for each player.');
      return;
    }
    const setup: TrophyClimbSetup = {
      mode,
      players: [
        { name: names[0].trim().slice(0, 20) || 'Player 1', role: roles[0] },
        { name: names[1].trim().slice(0, 20) || 'Player 2', role: roles[1] },
      ],
    };
    window.sessionStorage.setItem(TROPHY_CLIMB_SETUP_KEY, JSON.stringify(setup));
    router.push('/games/trophyclimb/game');
  }

  function restartFlow() {
    setNavMenuOpen(false);
    router.push(screen === 'splash' ? '/games/trophyclimb/menu' : '/games/trophyclimb');
  }

  return (
    <main className={`tcf${screen === 'splash' ? ' tcf-splash' : ''}`}>
      <style>{flowCss}</style>
      <header className="tc-navbar">
        <div className="tc-navbar-brand">🏆 Trophy Climb</div>
        <div className="tc-navbar-actions">
          <button type="button" aria-label="How to play" title="How to play" onClick={() => router.push('/games/trophyclimb/how-to-play')}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
            </svg>
          </button>
          <button type="button" aria-label="Restart" title="Restart" onClick={restartFlow}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
          <div className="tc-options-wrap">
            <button type="button" aria-label="More game options" aria-controls="tcf-options" aria-expanded={navMenuOpen} title="More game options" onClick={() => setNavMenuOpen(open => !open)}>⋮</button>
            <div id="tcf-options" className="tc-options-menu" role="group" aria-label="Game options" hidden={!navMenuOpen}>
              <button type="button" onClick={() => { setNavMenuOpen(false); router.push('/games/trophyclimb/menu'); }}>Main menu</button>
              <button type="button" onClick={restartFlow}>Start over</button>
            </div>
          </div>
        </div>
      </header>
      {screen === 'splash' && (
        <section className="tcf-splash-card" aria-label="Start Trophy Climb">
          <button className="tcf-splash-start" type="button" aria-label="Start Trophy Climb" onClick={() => router.push('/games/trophyclimb/menu')}>Start</button>
        </section>
      )}
      {screen === 'menu' && (
        <section className="tcf-card" aria-labelledby="tcf-menu-title">
          <h1 id="tcf-menu-title">Choose a mode</h1>
          <div className="tcf-menu-options">
            <button type="button" className="tcf-menu-option" onClick={() => chooseMode('race')}>
              <strong>🏃 Race Mode</strong>
              <span>Jump up the platforms and reach the trophy first.</span>
            </button>
            <button type="button" className="tcf-menu-option" onClick={() => chooseMode('cards')}>
              <strong>🃏 Hidden Cards</strong>
              <span>Take turns choosing cards to climb toward the trophy.</span>
            </button>
          </div>
          <button type="button" className="tcf-secondary" onClick={() => router.push('/games/trophyclimb/how-to-play')}>How to play</button>
        </section>
      )}
      {screen === 'players' && (
        <section className="tcf-card" aria-labelledby="tcf-players-title">
          <h1 id="tcf-players-title">Player setup</h1>
          <p>Mode: {mode === 'race' ? 'Race Mode' : 'Hidden Cards'}</p>
          <div className="tcf-form">
            {[0, 1].map(index => (
              <div className="tcf-player" key={index}>
                <label className="tcf-field">
                  Player {index + 1} name
                  <input
                    type="text"
                    maxLength={20}
                    autoComplete="off"
                    value={names[index]}
                    placeholder={`Player ${index + 1}`}
                    onChange={event => setNames(previous => {
                      const next: [string, string] = [...previous];
                      next[index] = event.target.value;
                      return next;
                    })}
                  />
                </label>
                <fieldset className="tcf-climber-picker">
                  <legend>Choose climber</legend>
                  <div className="tcf-climber-options">
                    {CLIMBERS.map(climber => (
                      <label
                        className={`tcf-climber-option${roles[index] === climber.role ? ' is-selected' : ''}`}
                        key={climber.role}
                      >
                        <input
                          type="radio"
                          name={`player-${index + 1}-climber`}
                          value={climber.role}
                          aria-label={`${climber.name} climber`}
                          checked={roles[index] === climber.role}
                          onChange={() => setRoles(previous => {
                            const next: [TrophyClimbRole, TrophyClimbRole] = [...previous];
                            next[index] = climber.role;
                            return next;
                          })}
                        />
                        <span
                          className="tcf-climber-preview"
                          aria-hidden="true"
                          style={{ backgroundImage: `url('/assets/games/trophy-climb/${climber.role}-climber-sheet.webp')` }}
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            ))}
            <p className="tcf-error" role="alert">{error}</p>
            <div className="tcf-actions">
              <button type="button" className="tcf-secondary" onClick={() => router.push('/games/trophyclimb/menu')}>Back</button>
              <button type="button" onClick={startGame} disabled={!setupReady}>Start game</button>
            </div>
          </div>
        </section>
      )}
      {screen === 'how-to-play' && (
        <section className="tcf-card" aria-labelledby="tcf-help-title">
          <h1 id="tcf-help-title">How to play</h1>
          <p><strong>Race Mode:</strong> Move and jump up the platforms. Reach the trophy first. Jump on the other climber to stun them.</p>
          <p><strong>Hidden Cards:</strong> Take turns choosing a card to move forward, back, or stay in place. First to platform 20 wins.</p>
          <p>Red: A/D to move, W to jump. Green: arrow keys. Adjust sound from the game menu.</p>
          <button type="button" onClick={() => router.push('/games/trophyclimb/menu')}>Back to menu</button>
        </section>
      )}
    </main>
  );
}
