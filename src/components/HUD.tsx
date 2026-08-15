import React from 'react';
import { Volume2, VolumeX, Pause, Play, Settings, Sparkles, Trophy, Flame, Shield } from 'lucide-react';
import { AudioVisualizer } from './AudioVisualizer';
import { CatSkin, ColorTheme } from '../types';
import { synthAudio } from '../audio/SynthEngine';

interface HUDProps {
  score: number;
  highScore: number;
  combo: number;
  stars: number;
  currentSkin: CatSkin;
  currentTheme: ColorTheme;
  isPlaying: boolean;
  isPaused: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTogglePause: () => void;
  onOpenSettings: () => void;
  onOpenSkins: () => void;
}

export const HUD: React.FC<HUDProps> = React.memo(({
  score,
  highScore,
  combo,
  stars,
  currentSkin,
  currentTheme,
  isPlaying,
  isPaused,
  soundEnabled,
  onToggleSound,
  onTogglePause,
  onOpenSettings,
  onOpenSkins,
}) => {
  const levelTier = Math.floor(score / 10) + 1;

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 md:p-6 select-none">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between w-full">
        {/* Left: Skin & High Score */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            id="btn-skin-select"
            onClick={() => {
              synthAudio.playUiClick();
              onOpenSkins();
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-white shadow-lg backdrop-blur-md hover:border-cyan-400/80 transition active:scale-95 group cursor-pointer"
            title="Choose Neon Cat Skin"
          >
            <span className="text-xl group-hover:scale-125 transition-transform">{currentSkin.iconEmoji}</span>
            <div className="text-left hidden sm:block">
              <div className="text-[10px] uppercase font-bold text-slate-400 font-cyber">Skin</div>
              <div className="text-xs font-bold text-cyan-300 font-ui leading-tight">{currentSkin.name}</div>
            </div>
          </button>

          {/* High Score Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-amber-500/30 text-amber-300 shadow-lg backdrop-blur-md">
            <Trophy className="w-4 h-4 text-amber-400" />
            <div className="text-left">
              <span className="text-[9px] uppercase font-bold text-amber-400/80 block font-cyber">Best</span>
              <span className="text-xs font-black font-cyber text-amber-300 leading-tight">{highScore}</span>
            </div>
          </div>
        </div>

        {/* Center: Main Score Display */}
        <div className="flex flex-col items-center">
          <div
            className="text-4xl md:text-5xl font-black font-cyber text-white tracking-widest drop-shadow-[0_0_15px_rgba(6,182,212,0.8)] transition-transform duration-100"
            style={{
              color: '#ffffff',
              textShadow: `0 0 16px ${currentTheme.primary}, 0 0 32px ${currentTheme.secondary}`,
            }}
          >
            {score}
          </div>

          {/* Level / Biome Pill */}
          <div
            className="mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-cyber font-bold uppercase tracking-wider bg-slate-900/90 border shadow"
            style={{ borderColor: currentTheme.primary, color: currentTheme.primary }}
          >
            {currentTheme.name} • LVL {levelTier}
          </div>
        </div>

        {/* Right: Audio Visualizer & Action Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Zero-Overhead Hardware-Accelerated Audio Visualizer */}
          <AudioVisualizer
            active={isPlaying && !isPaused && soundEnabled}
            primaryColor={currentTheme.primary}
            secondaryColor={currentTheme.secondary}
          />

          {/* Sound Toggle */}
          <button
            id="btn-sound-toggle"
            onClick={() => {
              synthAudio.playUiClick();
              onToggleSound();
            }}
            className="p-2 rounded-xl bg-slate-900/80 border border-slate-700/80 text-slate-300 hover:text-white hover:border-cyan-400 transition active:scale-95 backdrop-blur-md shadow-lg cursor-pointer"
            title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-cyan-400" /> : <VolumeX className="w-5 h-5 text-rose-400" />}
          </button>

          {/* Pause Toggle */}
          {isPlaying && (
            <button
              id="btn-pause-toggle"
              onClick={() => {
                synthAudio.playUiClick();
                onTogglePause();
              }}
              className="p-2 rounded-xl bg-slate-900/80 border border-slate-700/80 text-slate-300 hover:text-white hover:border-cyan-400 transition active:scale-95 backdrop-blur-md shadow-lg cursor-pointer"
              title={isPaused ? 'Resume Game' : 'Pause Game'}
            >
              {isPaused ? <Play className="w-5 h-5 text-emerald-400" /> : <Pause className="w-5 h-5 text-amber-400" />}
            </button>
          )}

          {/* Settings Button */}
          <button
            id="btn-settings-open"
            onClick={() => {
              synthAudio.playUiClick();
              onOpenSettings();
            }}
            className="p-2 rounded-xl bg-slate-900/80 border border-slate-700/80 text-slate-300 hover:text-white hover:border-cyan-400 transition active:scale-95 backdrop-blur-md shadow-lg cursor-pointer"
            title="Game Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bottom Floating Stats Bar */}
      <div className="flex items-end justify-between w-full">
        {/* Left: Combo / Status */}
        <div className="flex items-center gap-2">
          {combo > 1 ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/85 border border-rose-500/50 text-rose-400 backdrop-blur-md shadow-lg animate-pulse">
              <Flame className="w-4 h-4 text-orange-400" />
              <span className="text-xs font-cyber font-black tracking-wider text-white">
                COMBO <span className="text-rose-400 font-extrabold">{combo}x</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs font-cyber">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>HYPERDRIVE VIBES</span>
            </div>
          )}

          {/* Quantum Graze Matrix Active Pill (Unlocked at 20+ Points) */}
          {score >= 20 && (
            <div
              id="hud-graze-indicator"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/80 border border-emerald-400/60 text-emerald-300 backdrop-blur-md shadow-[0_0_12px_rgba(16,185,129,0.3)] animate-pulse"
              title="Quantum Graze Shield is Active: Skim pipe lip edges safely!"
            >
              <Shield className="w-3.5 h-3.5 text-emerald-400 animate-spin" style={{ animationDuration: '4s' }} />
              <span className="text-[10px] font-cyber font-black tracking-wider text-emerald-200">GRAZE SHIELD ACTIVE</span>
            </div>
          )}
        </div>

        {/* Right: Stars Collected */}
        {stars > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/85 border border-amber-500/40 text-amber-300 backdrop-blur-md shadow-lg">
            <span className="text-amber-400 text-sm">★</span>
            <span className="text-xs font-cyber font-bold">{stars} STARS</span>
          </div>
        )}
      </div>
    </div>
  );
});
HUD.displayName = 'HUD';

