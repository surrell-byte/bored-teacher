'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export type TrophyClimbMode = 'race' | 'cards';
export type TrophyClimbRole = 'red' | 'green';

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

const flowCss = `
.tcf,.tcf *{box-sizing:border-box}
.tcf{position:relative;isolation:isolate;display:grid;min-height:100dvh;place-items:center;overflow:hidden;padding:max(20px,env(safe-area-inset-top)) 20px max(20px,env(safe-area-inset-bottom));background:linear-gradient(180deg,#87d7f0 0%,#c4eff0 100%);color:#fff;font:700 16px "Trebuchet MS",sans-serif}
.tcf::before,.tcf::after{position:absolute;z-index:-1;inset:auto -5% -1px;content:"";clip-path:polygon(0 50%,10% 27%,20% 47%,31% 12%,43% 48%,55% 22%,67% 49%,80% 16%,91% 45%,100% 20%,100% 100%,0 100%)}
.tcf::before{height:38%;background:#6f9d83}
.tcf::after{height:25%;background:#477d62;clip-path:polygon(0 32%,12% 13%,25% 38%,38% 6%,52% 34%,66% 11%,80% 38%,91% 15%,100% 34%,100% 100%,0 100%)}
.tcf-card{position:relative;width:min(100%,620px);display:grid;gap:20px;justify-items:center;padding:clamp(24px,6vw,48px);border:3px solid #ffe58a;border-radius:20px;background:#234b4a;box-shadow:0 8px 0 #173534;text-align:center}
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
.tcf-form{display:grid;width:min(100%,460px);gap:14px;text-align:left}
.tcf-player{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tcf-field{display:grid;gap:6px;font-size:.84rem}
.tcf-field input,.tcf-field select{width:100%;min-height:44px;padding:9px 10px;border:2px solid #d5dced;border-radius:8px;background:#f7f0d7;color:#233b3d;font:inherit}
.tcf-error{min-height:1.25em;color:#ffe58a;text-align:center}
.tcf-actions{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
@media(max-width:560px){.tcf-player{grid-template-columns:1fr}}
`;

function isMode(value: unknown): value is TrophyClimbMode {
  return value === 'race' || value === 'cards';
}

function isRole(value: unknown): value is TrophyClimbRole {
  return value === 'red' || value === 'green';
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

  return (
    <main className="tcf">
      <style>{flowCss}</style>
      {screen === 'splash' && (
        <section className="tcf-card" aria-labelledby="tcf-title">
          <h1 id="tcf-title">🏆 Trophy Climb</h1>
          <button type="button" onClick={() => router.push('/games/trophyclimb/menu')}>Start</button>
        </section>
      )}
      {screen === 'menu' && (
        <section className="tcf-card" aria-labelledby="tcf-menu-title">
          <h1 id="tcf-menu-title">Trophy Climb</h1>
          <h2>Choose a mode</h2>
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
                <label className="tcf-field">
                  Choose climber
                  <select
                    value={roles[index]}
                    onChange={event => setRoles(previous => {
                      const next: [TrophyClimbRole, TrophyClimbRole] = [...previous];
                      next[index] = event.target.value === 'red' ? 'red' : 'green';
                      return next;
                    })}
                  >
                    <option value="red">Red climber</option>
                    <option value="green">Green climber</option>
                  </select>
                </label>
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
          <p>Red: A/D to move, W to jump. Green: arrow keys. Press M to toggle sound.</p>
          <button type="button" onClick={() => router.push('/games/trophyclimb/menu')}>Back to menu</button>
        </section>
      )}
    </main>
  );
}
