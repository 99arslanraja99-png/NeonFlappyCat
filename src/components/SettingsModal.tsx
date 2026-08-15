import React from 'react';
import { X, Volume2, Music, Zap, Gauge } from 'lucide-react';
import { AudioSettings, DifficultyMode } from '../types';
import { synthAudio } from '../audio/SynthEngine';

interface SettingsModalProps {
  audio: AudioSettings;
  difficulty: DifficultyMode;
  onUpdateAudio: (updated: Partial<AudioSettings>) => void;
  onUpdateDifficulty: (diff: DifficultyMode) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  audio,
  difficulty,
  onUpdateAudio,
  onUpdateDifficulty,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in select-none">
      <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-black font-cyber text-white tracking-wide">SETTINGS</h2>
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

        <div className="my-5 space-y-5">
          {/* Difficulty Selector */}
          <div>
            <label className="text-xs font-cyber font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2.5">
              <Gauge className="w-4 h-4 text-cyan-400" />
              Game Pace & Flight Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['chill', 'classic', 'hyper'] as DifficultyMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    synthAudio.playUiClick();
                    onUpdateDifficulty(mode);
                  }}
                  className={`py-2.5 px-2 rounded-xl text-xs font-cyber font-bold capitalize transition border cursor-pointer ${
                    difficulty === mode
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Audio Controls */}
          <div className="space-y-4 pt-2 border-t border-slate-800/80">
            {/* Music Toggle & Volume */}
            <div>
              <div className="flex items-center justify-between text-xs font-cyber font-bold text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-fuchsia-400" />
                  SYNTHWAVE MUSIC
                </span>
                <input
                  type="checkbox"
                  checked={audio.musicEnabled}
                  onChange={(e) => onUpdateAudio({ musicEnabled: e.target.checked })}
                  className="w-4 h-4 accent-fuchsia-500 cursor-pointer rounded"
                />
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audio.musicVolume}
                disabled={!audio.musicEnabled}
                onChange={(e) => onUpdateAudio({ musicVolume: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500 disabled:opacity-40"
              />
            </div>

            {/* SFX Toggle & Volume */}
            <div>
              <div className="flex items-center justify-between text-xs font-cyber font-bold text-slate-300 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-cyan-400" />
                  DOPAMINE SFX
                </span>
                <input
                  type="checkbox"
                  checked={audio.sfxEnabled}
                  onChange={(e) => onUpdateAudio({ sfxEnabled: e.target.checked })}
                  className="w-4 h-4 accent-cyan-500 cursor-pointer rounded"
                />
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audio.sfxVolume}
                disabled={!audio.sfxEnabled}
                onChange={(e) => onUpdateAudio({ sfxVolume: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-40"
              />
            </div>

            {/* Master Volume */}
            <div>
              <div className="flex items-center justify-between text-xs font-cyber font-bold text-slate-300 mb-1.5">
                <span>MASTER GAIN</span>
                <span className="text-slate-400">{Math.round(audio.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audio.masterVolume}
                onChange={(e) => onUpdateAudio({ masterVolume: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black font-cyber text-xs tracking-wider transition cursor-pointer"
        >
          SAVE & CLOSE
        </button>
      </div>
    </div>
  );
};
