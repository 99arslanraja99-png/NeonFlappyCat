import React from 'react';
import { RotateCcw, Trophy, Flame, Star, Sparkles, Shirt } from 'lucide-react';
import { CatSkin, ColorTheme } from '../types';
import { CAT_SKINS } from '../game/constants';
import { synthAudio } from '../audio/SynthEngine';

interface GameOverModalProps {
  score: number;
  highScore: number;
  maxCombo: number;
  stars: number;
  perfectPasses: number;
  currentSkin: CatSkin;
  currentTheme: ColorTheme;
  onRestart: () => void;
  onOpenSkins: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  score,
  highScore,
  maxCombo,
  stars,
  perfectPasses,
  currentSkin,
  currentTheme,
  onRestart,
  onOpenSkins,
}) => {
  const isNewHighScore = score > 0 && score >= highScore;

  // Check if any new skins were unlocked
  const newlyUnlocked = CAT_SKINS.filter(
    (skin) => skin.unlockedAt > 0 && score >= skin.unlockedAt && highScore - score < skin.unlockedAt
  );

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in select-none">
      <div
        className="w-full max-w-md bg-slate-900/95 border-2 rounded-3xl p-6 md:p-8 text-center shadow-2xl relative overflow-hidden"
        style={{
          borderColor: isNewHighScore ? '#f59e0b' : currentTheme.primary,
          boxShadow: `0 0 40px ${isNewHighScore ? 'rgba(245, 158, 11, 0.4)' : currentTheme.primary + '40'}`,
        }}
      >
        {/* Glow ambient background */}
        <div
          className="absolute -top-24 -left-24 w-48 h-48 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ backgroundColor: currentTheme.primary }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full blur-3xl opacity-30 pointer-events-none"
          style={{ backgroundColor: currentTheme.secondary }}
        />

        {/* Top Header */}
        <div className="relative z-10">
          {isNewHighScore ? (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-cyber font-bold uppercase tracking-wider mb-2 animate-pulse">
              <Trophy className="w-4 h-4 text-amber-400" />
              NEW HIGH SCORE RECORD!
            </div>
          ) : (
            <div className="text-xs font-cyber uppercase tracking-widest text-slate-400 font-bold mb-1">
              SYSTEM OVERLOAD
            </div>
          )}

          <h2 className="text-3xl md:text-4xl font-black font-cyber text-white tracking-wider">
            {isNewHighScore ? 'LEGENDARY RUN!' : 'GAME OVER'}
          </h2>
        </div>

        {/* Big Score Showcase */}
        <div className="my-6 py-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 relative">
          <div className="text-[11px] font-cyber uppercase tracking-widest text-slate-400 font-bold">
            FINAL SCORE
          </div>
          <div
            className="text-6xl font-black font-cyber my-1"
            style={{
              color: '#ffffff',
              textShadow: `0 0 20px ${currentTheme.primary}, 0 0 35px ${currentTheme.secondary}`,
            }}
          >
            {score}
          </div>
          <div className="text-xs font-semibold text-slate-400 flex items-center justify-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            BEST RECORD: <span className="font-cyber font-bold text-amber-300">{highScore}</span>
          </div>
        </div>

        {/* Detailed Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-6 text-left">
          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800">
            <div className="text-[9px] uppercase font-cyber text-slate-400 flex items-center gap-1">
              <Flame className="w-3 h-3 text-rose-400" />
              Max Combo
            </div>
            <div className="text-base font-black font-cyber text-rose-300 mt-0.5">{maxCombo}x</div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800">
            <div className="text-[9px] uppercase font-cyber text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              Perfect Passes
            </div>
            <div className="text-base font-black font-cyber text-cyan-300 mt-0.5">{perfectPasses}</div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800">
            <div className="text-[9px] uppercase font-cyber text-slate-400 flex items-center gap-1">
              <Star className="w-3 h-3 text-amber-400" />
              Stars
            </div>
            <div className="text-base font-black font-cyber text-amber-300 mt-0.5">{stars}</div>
          </div>
        </div>

        {/* Newly Unlocked Skin Alert */}
        {newlyUnlocked.length > 0 && (
          <div className="mb-4 p-3 rounded-xl bg-gradient-to-r from-cyan-950/80 to-purple-950/80 border border-cyan-400/50 text-cyan-200 text-xs font-medium flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{newlyUnlocked[0].iconEmoji}</span>
              <div className="text-left">
                <span className="font-cyber font-bold block text-white">NEW SKIN UNLOCKED!</span>
                <span className="text-[11px] text-cyan-300">{newlyUnlocked[0].name}</span>
              </div>
            </div>
            <button
              onClick={() => {
                synthAudio.playUiClick();
                onOpenSkins();
              }}
              className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[10px] font-cyber transition cursor-pointer"
            >
              EQUIP
            </button>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          <button
            id="btn-restart-game"
            onClick={() => {
              synthAudio.playUiClick();
              onRestart();
            }}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-400 to-fuchsia-500 hover:from-cyan-400 hover:to-fuchsia-400 text-slate-950 font-black font-cyber text-base tracking-wider shadow-xl shadow-cyan-500/25 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            RESTART HYPERDRIVE
          </button>

          <button
            id="btn-open-skins-gameover"
            onClick={() => {
              synthAudio.playUiClick();
              onOpenSkins();
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold font-cyber text-xs tracking-wider transition flex items-center justify-center gap-2 cursor-pointer border border-slate-700"
          >
            <Shirt className="w-4 h-4 text-cyan-400" />
            SELECT NEON CAT SKIN ({currentSkin.name})
          </button>
        </div>

        <div className="mt-4 text-[11px] text-slate-500 font-cyber">
          PRESS <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-sans">SPACE</kbd> OR TAP TO RESTART
        </div>
      </div>
    </div>
  );
};
