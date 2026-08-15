import React from 'react';
import { X, Lock, Check, Sparkles } from 'lucide-react';
import { CatSkin } from '../types';
import { CAT_SKINS } from '../game/constants';
import { synthAudio } from '../audio/SynthEngine';

interface SkinSelectorProps {
  currentSkin: CatSkin;
  highScore: number;
  onSelectSkin: (skin: CatSkin) => void;
  onClose: () => void;
}

export const SkinSelector: React.FC<SkinSelectorProps> = ({
  currentSkin,
  highScore,
  onSelectSkin,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in select-none">
      <div className="w-full max-w-lg bg-slate-900/95 border border-cyan-500/40 rounded-3xl p-6 shadow-2xl relative flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-black font-cyber text-white tracking-wide">CHARACTERS & SKINS</h2>
          </div>
          <button
            onClick={() => {
              synthAudio.playUiClick();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Skins Grid */}
        <div className="flex-1 overflow-y-auto my-4 space-y-3 pr-1">
          {CAT_SKINS.map((skin) => {
            const isUnlocked = highScore >= skin.unlockedAt;
            const isSelected = currentSkin.id === skin.id;
            const isNFT = skin.characterType === 'monkey_broom';

            return (
              <div
                key={skin.id}
                onClick={() => {
                  if (isUnlocked) {
                    synthAudio.playUiClick();
                    onSelectSkin(skin);
                  }
                }}
                className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
                  isSelected
                    ? isNFT
                      ? 'bg-amber-950/40 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                      : 'bg-slate-800/90 border-cyan-400 glow-box-cyan'
                    : isUnlocked
                    ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 cursor-pointer hover:bg-slate-800/40'
                    : 'bg-slate-950/30 border-slate-900 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  {/* Skin Avatar Preview */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border shadow-md relative overflow-hidden"
                    style={{
                      backgroundColor: skin.headColor,
                      borderColor: isNFT ? '#fbbf24' : skin.earColor,
                    }}
                  >
                    <span>{skin.iconEmoji}</span>
                    {/* Mini trail preview line */}
                    <div className="absolute bottom-1 inset-x-1.5 flex h-1 rounded-full overflow-hidden">
                      {skin.trailColors.map((c, i) => (
                        <div key={i} className="flex-1" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>

                  {/* Skin Info */}
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-cyber font-bold text-sm text-white">{skin.name}</span>
                      {isNFT && (
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-cyber font-bold bg-amber-500/20 text-amber-300 border border-amber-400/50">
                          NFT EDITION
                        </span>
                      )}
                      {isSelected && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-cyber font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                          EQUIPPED
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{skin.description}</p>
                    {!isUnlocked && (
                      <div className="text-[11px] font-cyber text-amber-400 mt-1 flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Unlocks at {skin.unlockedAt} High Score ({highScore}/{skin.unlockedAt})
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Action */}
                <div>
                  {isSelected ? (
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${isNFT ? 'bg-amber-500/20 border border-amber-400 text-amber-300' : 'bg-cyan-500/20 border border-cyan-400 text-cyan-300'}`}>
                      <Check className="w-4 h-4" />
                    </div>
                  ) : isUnlocked ? (
                    <button className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 font-cyber text-xs font-bold text-slate-300 transition">
                      SELECT
                    </button>
                  ) : (
                    <div className="p-2 text-slate-600">
                      <Lock className="w-5 h-5" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="pt-3 border-t border-slate-800 text-center text-xs text-slate-400 font-cyber">
          HIGHEST RECORD: <span className="text-amber-400 font-bold">{highScore} PTS</span>
        </div>
      </div>
    </div>
  );
};
