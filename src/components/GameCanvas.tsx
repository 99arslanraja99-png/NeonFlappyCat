import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';
import { HUD } from './HUD';
import { MilestoneBanner } from './MilestoneBanner';
import { GameOverModal } from './GameOverModal';
import { SkinSelector } from './SkinSelector';
import { SettingsModal } from './SettingsModal';
import { AudioSettings, CatSkin, DifficultyMode, MilestoneEvent } from '../types';
import { CAT_SKINS, THEMES } from '../game/constants';
import { synthAudio } from '../audio/SynthEngine';
import { Sparkles, Play, Zap } from 'lucide-react';

export const GameCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // React State for HUD & UI
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [stars, setStars] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [perfectPasses, setPerfectPasses] = useState<number>(0);

  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [currentSkin, setCurrentSkin] = useState<CatSkin>(CAT_SKINS[0]);
  const [currentTheme, setCurrentTheme] = useState(THEMES[0]);
  const [activeMilestone, setActiveMilestone] = useState<MilestoneEvent | null>(null);

  // Modals state
  const [showSkins, setShowSkins] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [difficulty, setDifficulty] = useState<DifficultyMode>('classic');

  // Audio Settings State
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    masterVolume: 0.8,
    musicVolume: 0.7,
    sfxVolume: 0.85,
    musicEnabled: true,
    sfxEnabled: true,
  });

  // Load High Score from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('neon_cat_high_score');
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val)) setHighScore(val);
      }
    } catch (e) {
      // LocalStorage access
    }
  }, []);

  // Initialize Canvas & Engine
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const engine = new GameEngine(canvas);
    engineRef.current = engine;

    // Load High Score into engine
    try {
      const saved = localStorage.getItem('neon_cat_high_score');
      if (saved) engine.highScore = parseInt(saved, 10) || 0;
    } catch (e) {}

    // Attach callbacks
    engine.onScoreUpdate = (newScore, newCombo) => {
      setScore(newScore);
      setCombo(newCombo);
      setStars(engine.starsCollected);
      setCurrentTheme(engine.currentTheme);
    };

    engine.onMilestone = (milestone) => {
      setActiveMilestone(milestone);
    };

    engine.onGameOver = (finalScore, stats) => {
      setGameState('gameover');
      setScore(finalScore);
      setHighScore(engine.highScore);
      setMaxCombo(stats.maxCombo);
      setStars(stats.stars);
      setPerfectPasses(stats.perfectPasses);
    };

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          engine.resize(width, height);
        }
      }
    });

    resizeObserver.observe(containerRef.current);

    // Initial resize
    const rect = containerRef.current.getBoundingClientRect();
    engine.resize(rect.width, rect.height);

    // Game loop
    let animationId: number;
    const loop = (time: number) => {
      engine.update(time);
      animationId = requestAnimationFrame(loop);
    };
    animationId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
    };
  }, []);

  // Sync Skin & Difficulty changes to Engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setSkin(currentSkin);
    }
  }, [currentSkin]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setDifficulty(difficulty);
    }
  }, [difficulty]);

  // Sync Audio Settings
  useEffect(() => {
    synthAudio.setVolumes(
      audioSettings.masterVolume,
      audioSettings.musicVolume,
      audioSettings.sfxVolume,
      audioSettings.musicEnabled,
      audioSettings.sfxEnabled
    );
  }, [audioSettings]);

  // Keyboard controls
  const handleFlap = useCallback(() => {
    if (!engineRef.current) return;

    if (gameState === 'gameover') {
      // Don't auto-flap on gameover unless handled by button or space
      return;
    }

    if (gameState === 'idle') {
      setGameState('playing');
      engineRef.current.start();
    } else if (gameState === 'playing') {
      engineRef.current.flap();
    }
  }, [gameState]);

  const handleRestart = useCallback(() => {
    if (!engineRef.current) return;
    setScore(0);
    setCombo(0);
    setGameState('playing');
    engineRef.current.start();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (gameState === 'gameover') {
          handleRestart();
        } else {
          handleFlap();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameState === 'playing') {
          setGameState('paused');
          synthAudio.stopMusic();
        } else if (gameState === 'paused') {
          setGameState('playing');
          synthAudio.startMusic();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleFlap, handleRestart]);

  const toggleSound = () => {
    const nextMusic = !audioSettings.musicEnabled;
    const nextSfx = !audioSettings.sfxEnabled;
    setAudioSettings((prev) => ({
      ...prev,
      musicEnabled: nextMusic,
      sfxEnabled: nextSfx,
    }));
  };

  const togglePause = () => {
    if (gameState === 'playing') {
      setGameState('paused');
      synthAudio.stopMusic();
    } else if (gameState === 'paused') {
      setGameState('playing');
      synthAudio.startMusic();
    }
  };

  // Touch / Pointer controls for instant zero-latency reactivity
  const handlePointerDown = (e: React.PointerEvent) => {
    // Avoid triggering flap if user tapped an interactive UI button/input/modal
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('kbd') ||
      showSkins ||
      showSettings
    ) {
      return;
    }

    handleFlap();
  };

  return (
    <div
      ref={containerRef}
      id="game-container"
      onPointerDown={handlePointerDown}
      className="relative w-full h-full overflow-hidden select-none touch-none cursor-pointer bg-slate-950 flex items-center justify-center"
      style={{ touchAction: 'none' }}
    >
      {/* HTML5 Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Modern HUD Overlay */}
      <HUD
        score={score}
        highScore={highScore}
        combo={combo}
        stars={stars}
        currentSkin={currentSkin}
        currentTheme={currentTheme}
        isPlaying={gameState === 'playing'}
        isPaused={gameState === 'paused'}
        soundEnabled={audioSettings.musicEnabled || audioSettings.sfxEnabled}
        onToggleSound={toggleSound}
        onTogglePause={togglePause}
        onOpenSettings={() => setShowSettings(true)}
        onOpenSkins={() => setShowSkins(true)}
      />

      {/* 10-Point Milestone Celebratory Banner */}
      <MilestoneBanner
        milestone={activeMilestone}
        onDismiss={() => setActiveMilestone(null)}
      />

      {/* Idle / Launch Screen Overlay */}
      {gameState === 'idle' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 bg-slate-950/40 backdrop-blur-[2px] pointer-events-none">
          <div className="text-center max-w-md mx-auto animate-pulse-glow">
            {/* Subtitle badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-cyan-400/50 text-cyan-300 text-xs font-cyber font-bold tracking-widest uppercase mb-4 shadow-lg">
              <Zap className="w-4 h-4 text-cyan-400" />
              SYNTHWAVE CYBER ARCADE
            </div>

            {/* Glowing Main Title */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black font-cyber text-white tracking-wider mb-2 drop-shadow-[0_0_20px_rgba(6,182,212,0.8)]">
              NEON CAT
            </h1>
            <h2 className="text-xl md:text-2xl font-black font-cyber text-fuchsia-400 tracking-widest mb-6 drop-shadow-[0_0_15px_rgba(244,63,94,0.8)]">
              ★ HYPERDRIVE ★
            </h2>

            {/* Tap To Launch CTA */}
            <div className="py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500/20 via-sky-500/30 to-fuchsia-500/20 border border-cyan-400/60 backdrop-blur-md shadow-2xl inline-flex items-center gap-3">
              <Play className="w-5 h-5 text-cyan-400 fill-cyan-400 animate-pulse" />
              <span className="text-sm md:text-base font-black font-cyber text-white tracking-wider">
                CLICK OR TAP TO LAUNCH
              </span>
            </div>

            <div className="mt-6 flex items-center justify-center gap-4 text-xs font-cyber text-slate-400">
              <span className="flex items-center gap-1.5">
                <kbd className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700 font-sans">SPACE</kbd>
                TO JUMP
              </span>
              <span>•</span>
              <span className="text-cyan-300 font-bold">10 PTS = HYPERDRIVE</span>
            </div>
          </div>
        </div>
      )}

      {/* Paused Overlay */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="text-center p-8 rounded-3xl bg-slate-900/95 border border-cyan-500/50 shadow-2xl max-w-sm w-full">
            <h2 className="text-3xl font-black font-cyber text-white mb-2">GAME PAUSED</h2>
            <p className="text-xs text-slate-400 font-cyber mb-6">TAKE A BREATHER & RESUME</p>
            <button
              onClick={togglePause}
              className="w-full py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black font-cyber tracking-wider transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              RESUME GAME
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameState === 'gameover' && (
        <GameOverModal
          score={score}
          highScore={highScore}
          maxCombo={maxCombo}
          stars={stars}
          perfectPasses={perfectPasses}
          currentSkin={currentSkin}
          currentTheme={currentTheme}
          onRestart={handleRestart}
          onOpenSkins={() => setShowSkins(true)}
        />
      )}

      {/* Skin Selector Modal */}
      {showSkins && (
        <SkinSelector
          currentSkin={currentSkin}
          highScore={highScore}
          onSelectSkin={(skin) => {
            setCurrentSkin(skin);
            setShowSkins(false);
          }}
          onClose={() => setShowSkins(false)}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          audio={audioSettings}
          difficulty={difficulty}
          onUpdateAudio={(updated) => setAudioSettings((prev) => ({ ...prev, ...updated }))}
          onUpdateDifficulty={(diff) => setDifficulty(diff)}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};
