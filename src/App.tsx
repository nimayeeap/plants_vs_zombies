import { useRef, useEffect, useState, useCallback } from 'react';
import { createGame, startGame, updateGame, clickGame, selectPlant, toggleShovel } from './game/engine';
import { renderGame } from './game/renderer';
import { type GameData, type PlantType, PLANT_DEFS } from './game/types';

const PLANT_ROWS: PlantType[][] = [
  ['peashooter', 'sunflower', 'wallnut', 'snowpea', 'repeater', 'cherrybomb'],
  ['tallnut', 'potatomine', 'spikeweed', 'firepea', 'cabbage', 'magnetshroom'],
];

const KEY_MAP: Record<PlantType, string> = {
  peashooter: '1',
  sunflower: '2',
  wallnut: '3',
  snowpea: '4',
  repeater: '5',
  cherrybomb: '6',
  tallnut: '7',
  potatomine: '8',
  spikeweed: '9',
  firepea: 'W',
  cabbage: 'E',
  magnetshroom: 'R',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameData>(createGame());
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const [, forceUpdate] = useState(0);
  const [showHighScores, setShowHighScores] = useState(false);

  const rerender = useCallback(() => forceUpdate((n) => n + 1), []);
  const hoverRef = useRef<{ col: number; lane: number; visible: boolean }>({ col: 0, lane: 0, visible: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = (time: number) => {
      const dt = lastTimeRef.current ? (time - lastTimeRef.current) / 1000 : 0.016;
      lastTimeRef.current = time;

      const g = gameRef.current;
      updateGame(g, dt);
      renderGame(ctx, g, {
        hoverCol: hoverRef.current.col,
        hoverLane: hoverRef.current.lane,
        hoverVisible: hoverRef.current.visible,
        selectedPlantType: g.selectedPlant,
        shovelMode: g.shovelMode,
      });

      if (Math.floor(time / 200) !== Math.floor((time - dt * 1000) / 200)) rerender();
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [rerender]);

  const handleStart = useCallback(() => {
    startGame(gameRef.current);
    lastTimeRef.current = 0;
    rerender();
  }, [rerender]);

  const handlePause = useCallback(() => {
    const g = gameRef.current;
    if (g.state === 'playing') g.state = 'paused';
    else if (g.state === 'paused') g.state = 'playing';
    rerender();
  }, [rerender]);

  const handleRestart = useCallback(() => {
    startGame(gameRef.current);
    lastTimeRef.current = 0;
    rerender();
  }, [rerender]);

  const handleToMenu = useCallback(() => {
    gameRef.current.state = 'menu';
    rerender();
  }, [rerender]);

  const handleSelectPlant = useCallback((type: PlantType | null) => {
    selectPlant(gameRef.current, type);
    rerender();
  }, [rerender]);

  const handleToggleShovel = useCallback(() => {
    toggleShovel(gameRef.current);
    rerender();
  }, [rerender]);

  const getCanvasCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { mx: 0, my: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { mx: (clientX - rect.left) * scaleX, my: (clientY - rect.top) * scaleY };
  }, []);

  const handleCanvasMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { mx, my } = getCanvasCoords(e.clientX, e.clientY);
    const col = Math.floor((mx - 56) / 140);
    const lane = Math.floor(my / 140);
    hoverRef.current = { col, lane, visible: col >= 0 && col < 9 && lane >= 0 && lane < 5 };
  }, [getCanvasCoords]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { mx, my } = getCanvasCoords(e.clientX, e.clientY);
    clickGame(gameRef.current, mx, my);
    rerender();
  }, [getCanvasCoords, rerender]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const g = gameRef.current;

      if (e.key === 'Escape') {
        if (g.state === 'playing') g.state = 'paused';
        else if (g.state === 'paused') g.state = 'playing';
        rerender();
        return;
      }

      if (g.state !== 'playing') return;

      const k = e.key.toLowerCase();
      const entry = Object.entries(KEY_MAP).find(([, key]) => key.toLowerCase() === k);
      if (entry) {
        handleSelectPlant(entry[0] as PlantType);
        return;
      }
      if (k === '0') handleSelectPlant(null);
      if (k === 'x') handleToggleShovel();
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleSelectPlant, handleToggleShovel, rerender]);

  const g = gameRef.current;
  const isPlaying = g.state === 'playing';
  const isPaused = g.state === 'paused';
  const isMenu = g.state === 'menu';
  const isGameOver = g.state === 'gameover';
  const nextWaveTimer = (g as { _nextWaveDelay?: number })._nextWaveDelay;
  const waveIncoming = g.waveZombiesRemaining <= 0 && g.zombies.length === 0;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#0f172a] via-[#1e3a5f] to-[#14532d] p-2 select-none">
      <h1 className="mb-2 text-center font-extrabold tracking-tight">
        <span className="bg-gradient-to-r from-green-300 via-yellow-200 to-green-300 bg-clip-text text-4xl text-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)] sm:text-5xl">
          🌻 Plants vs Zombies 🌻
        </span>
      </h1>

      <div className="relative overflow-hidden rounded-2xl border-[6px] border-amber-800/70 shadow-[0_0_60px_rgba(0,0,0,0.6),0_0_0_4px_rgba(120,53,15,0.4)]">
        {!isMenu && (
          <div className="pointer-events-none absolute left-0 right-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/60 to-black/30 px-5 py-2 text-sm font-semibold text-white backdrop-blur-sm border-b border-white/10">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1"><span className="text-lg text-yellow-400">☀️</span><span className="text-base text-yellow-200">{g.sunCount}</span></span>
              <span>Wave <span className="text-orange-300">{g.wave || 1}</span></span>
            </div>
            <div className="flex items-center gap-4">
              <span>Score: <span className="text-green-300">{g.score}</span></span>
              <span>Kills: <span className="text-red-300">{g.zombiesKilled}</span></span>
            </div>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={1260}
          height={700}
          className={`block ${g.shovelMode ? 'cursor-not-allowed' : g.selectedPlant ? 'cursor-pointer' : 'cursor-crosshair'}`}
          style={{ width: '100%', maxWidth: 1260, height: 'auto', aspectRatio: '1260/700' }}
          onMouseMove={handleCanvasMove}
          onMouseLeave={() => { hoverRef.current.visible = false; }}
          onClick={handleCanvasClick}
          onTouchEnd={(e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            const { mx, my } = getCanvasCoords(touch.clientX, touch.clientY);
            clickGame(gameRef.current, mx, my);
            rerender();
          }}
        />

        {isMenu && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-black/80 via-black/70 to-black/80 backdrop-blur-md">
            <div className="animate-bounce-in space-y-6 text-center">
              <div className="mb-2 text-8xl drop-shadow-[0_0_30px_rgba(34,197,94,0.5)]">🧟‍♂️</div>
              <h2 className="text-6xl font-black text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)] tracking-tight">
                PLANTS <span className="text-green-400">VS</span> ZOMBIES
              </h2>
              <p className="text-xl text-green-300/90 font-semibold">Defend your garden!</p>
              <div className="space-y-3">
                <button onClick={handleStart} className="rounded-full bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 px-12 py-4 text-xl font-bold text-white shadow-[0_0_30px_rgba(34,197,94,0.4)] transition-all duration-150 hover:scale-105 hover:shadow-[0_0_45px_rgba(34,197,94,0.6)] active:scale-95">🌱 START GAME</button>
                <br />
                <button onClick={() => setShowHighScores(true)} className="rounded-full bg-amber-500/80 px-6 py-2 text-sm font-semibold text-amber-100 transition-colors hover:bg-amber-400/90">🏆 High Scores</button>
              </div>
              <div className="mt-4 max-w-md text-sm text-white/70 bg-black/30 rounded-xl px-5 py-3">
                <p className="mb-2 font-bold text-white/90">How to Play:</p>
                <p>Pick seeds, plant defenses, collect suns, and shovel plants away.</p>
                <p>Stronger zombies start showing up every few waves.</p>
                <p className="mt-2 text-white/50">1-9, Q/W/E/R select plants • X shovel • ESC pause</p>
              </div>
            </div>
          </div>
        )}

        {isPaused && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/70 backdrop-blur-md">
            <div className="space-y-6 text-center">
              <div className="text-7xl drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">⏸️</div>
              <h2 className="text-5xl font-black text-white tracking-tight">PAUSED</h2>
              <div className="space-x-4">
                <button onClick={handlePause} className="rounded-full bg-green-500 px-8 py-3 text-lg font-bold text-white transition-all hover:scale-105 active:scale-95">▶ Resume</button>
                <button onClick={handleToMenu} className="rounded-full bg-gray-500 px-8 py-3 text-lg font-bold text-white transition-all hover:scale-105 active:scale-95">🏠 Menu</button>
              </div>
            </div>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-red-950/80 via-black/80 to-black/80 backdrop-blur-md">
            <div className="animate-shake-in space-y-6 text-center">
              <div className="text-8xl drop-shadow-[0_0_30px_rgba(239,68,68,0.5)]">💀</div>
              <h2 className="text-6xl font-black text-red-400 drop-shadow-[0_4px_20px_rgba(239,68,68,0.4)] tracking-tight">GAME OVER</h2>
              <div className="text-xl text-white space-y-1 bg-black/30 rounded-xl px-8 py-4">
                <p>Score: <span className="font-bold text-yellow-300 text-2xl">{g.score.toLocaleString()}</span></p>
                <p>Wave: <span className="text-orange-300 font-bold">{g.wave}</span></p>
                <p>Zombies Defeated: <span className="text-green-300 font-bold">{g.zombiesKilled}</span></p>
              </div>
              <div className="space-x-4">
                <button onClick={handleRestart} className="rounded-full bg-gradient-to-r from-green-500 to-emerald-600 px-10 py-4 text-xl font-bold text-white shadow-[0_0_25px_rgba(34,197,94,0.4)] transition-all hover:scale-105 active:scale-95">🔄 Play Again</button>
                <button onClick={handleToMenu} className="rounded-full bg-amber-600 px-8 py-4 text-lg font-bold text-white transition-all hover:scale-105 active:scale-95 shadow-lg">🏠 Menu</button>
              </div>
            </div>
          </div>
        )}

        {isPlaying && waveIncoming && nextWaveTimer !== undefined && (
          <div className="absolute left-1/2 top-16 z-20 -translate-x-1/2 animate-pulse rounded-full bg-red-600/90 px-6 py-2 text-lg font-bold text-white shadow-lg shadow-red-500/50">⚠️ Wave {g.wave + 1} incoming in {Math.ceil(nextWaveTimer / 1000)}s!</div>
        )}
        {isPlaying && !waveIncoming && g.wave > 0 && g.waveZombiesRemaining > 0 && (
          <div className="absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full bg-orange-600/80 px-4 py-1.5 text-sm font-bold text-white">🌊 Wave {g.wave} — {g.waveZombiesRemaining} zombies left</div>
        )}
      </div>

      {isPlaying && (
        <div className="mt-2 w-full max-w-[1300px] space-y-2 px-1">
          {PLANT_ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="flex flex-nowrap justify-center gap-1.5 overflow-x-auto pb-1 sm:gap-2">
              {row.map((type) => {
                const def = PLANT_DEFS[type];
                const isSelected = g.selectedPlant === type;
                const canAfford = g.sunCount >= def.cost;
                return (
                  <button
                    key={type}
                    onClick={() => handleSelectPlant(isSelected ? null : type)}
                    disabled={!canAfford}
                    className={`relative flex min-w-[86px] flex-col items-center rounded-xl border-2 px-3 py-2 transition-all duration-150 sm:min-w-[102px] ${isSelected ? 'scale-105 border-yellow-400 bg-green-700/80 shadow-lg shadow-yellow-400/30' : canAfford ? 'border-green-600/50 bg-green-800/60 hover:border-green-400 hover:bg-green-700/60' : 'cursor-not-allowed border-gray-600/50 bg-gray-800/40 opacity-50'}`}
                  >
                    <span className="text-2xl">{def.emoji}</span>
                    <span className="mt-0.5 text-xs font-bold text-white">{def.name}</span>
                    <span className={`text-xs font-bold ${canAfford ? 'text-yellow-300' : 'text-red-400'}`}>☀️{def.cost}</span>
                    <span className="hidden text-[10px] text-white/40 sm:inline">[{KEY_MAP[type]}]</span>
                  </button>
                );
              })}
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={handleToggleShovel}
              className={`flex min-w-[110px] flex-col items-center rounded-xl border-2 px-3 py-2 text-xs font-bold text-white transition-all ${g.shovelMode ? 'scale-105 border-red-400 bg-red-700/80 shadow-lg shadow-red-400/30' : 'border-red-700/50 bg-red-900/40 hover:bg-red-800/50'}`}
            >
              <span className="text-xl">🪓</span>
              <span>Shovel</span>
              <span className="text-[10px] text-white/40">[X]</span>
            </button>
            <button
              onClick={() => handleSelectPlant(null)}
              className="flex min-w-[86px] flex-col items-center rounded-xl border-2 border-slate-700/60 bg-slate-900/50 px-3 py-2 text-xs font-bold text-white transition-all hover:bg-slate-800/60"
            >
              <span className="text-xl">❌</span>
              <span>Deselect</span>
              <span className="text-[10px] text-white/40">[0]</span>
            </button>
          </div>
        </div>
      )}

      {isPlaying && (
        <button onClick={handlePause} className="mt-2 rounded-full bg-black/40 px-4 py-1.5 text-sm text-white/80 transition-colors hover:bg-black/60">⏸ Pause [ESC]</button>
      )}

      {showHighScores && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowHighScores(false)}>
          <div className="mx-4 w-full max-w-sm rounded-2xl border-2 border-amber-600 bg-gray-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-4 text-center text-2xl font-black text-amber-400">🏆 High Scores</h3>
            {g.highScores.length === 0 ? (
              <p className="py-4 text-center text-gray-400">No scores yet. Go play!</p>
            ) : (
              <ol className="space-y-2">
                {g.highScores.map((score, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-lg bg-gray-800 px-4 py-2 text-white">
                    <span className={`w-8 text-lg font-bold ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-gray-500'}`}>#{i + 1}</span>
                    <span className="flex-1 text-lg font-mono">{score.toLocaleString()}</span>
                  </li>
                ))}
              </ol>
            )}
            <button onClick={() => setShowHighScores(false)} className="mt-4 w-full rounded-lg bg-amber-600 py-2 font-bold text-white transition-colors hover:bg-amber-500">Close</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce-in {
          0% { transform: scale(0.3); opacity: 0; }
          50% { transform: scale(1.05); }
          70% { transform: scale(0.95); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes shake-in {
          0% { transform: translateX(-20px); opacity: 0; }
          10% { transform: translateX(20px); }
          20% { transform: translateX(-15px); }
          30% { transform: translateX(15px); }
          40% { transform: translateX(-8px); }
          60% { transform: translateX(8px); }
          80% { transform: translateX(-3px); }
          100% { transform: translateX(0); opacity: 1; }
        }
        .animate-bounce-in { animation: bounce-in 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) forwards; }
        .animate-shake-in { animation: shake-in 0.6s ease-out forwards; }
        canvas { image-rendering: auto; touch-action: manipulation; }
      `}</style>
    </div>
  );
}
