import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { MilestoneEvent } from '../types';
import { Sparkles, Zap, Flame } from 'lucide-react';

interface MilestoneBannerProps {
  milestone: MilestoneEvent | null;
  onDismiss: () => void;
}

export const MilestoneBanner: React.FC<MilestoneBannerProps> = ({ milestone, onDismiss }) => {
  useEffect(() => {
    if (!milestone) return;

    // Fire confetti from the very top edge so it doesn't block the cat in the center
    try {
      confetti({
        particleCount: 60,
        spread: 120,
        origin: { y: 0.02, x: 0.5 },
        colors: ['#06b6d4', '#f43f5e', '#fbbf24', '#a855f7', '#10b981', '#ffffff'],
        disableForReducedMotion: false,
      });
    } catch (e) {
      // Confetti fallback
    }

    const timer = setTimeout(() => {
      onDismiss();
    }, 2600);

    return () => clearTimeout(timer);
  }, [milestone, onDismiss]);

  if (!milestone) return null;

  return (
    <div className="absolute top-2.5 sm:top-3 inset-x-0 pointer-events-none z-40 flex justify-center px-3">
      <div
        className="relative flex items-center gap-3 px-4 py-2 sm:px-6 sm:py-2.5 rounded-full bg-slate-950/95 border-2 shadow-2xl backdrop-blur-md animate-slide-down transform transition-all duration-300 max-w-xl w-auto"
        style={{
          borderColor: milestone.color,
          boxShadow: `0 0 25px ${milestone.color}70, inset 0 0 12px ${milestone.color}30`,
        }}
      >
        {/* Subtle glow aura */}
        <div
          className="absolute -inset-0.5 rounded-full blur-md opacity-50"
          style={{ backgroundColor: milestone.color }}
        />

        <div className="relative z-10 flex items-center gap-1.5 shrink-0">
          <Sparkles className="w-4 h-4 animate-spin text-amber-300" />
          <span
            className="text-[10px] sm:text-xs font-cyber tracking-widest uppercase font-bold px-2 py-0.5 rounded-full bg-slate-900 border"
            style={{ borderColor: milestone.color, color: milestone.color }}
          >
            {milestone.points} PTS
          </span>
        </div>

        <div className="relative z-10 flex items-center gap-2 overflow-hidden">
          <h2
            className="text-xs sm:text-sm md:text-base font-black font-cyber tracking-wider text-white whitespace-nowrap"
            style={{ textShadow: `0 0 12px ${milestone.color}` }}
          >
            ★ {milestone.title} ★
          </h2>
          <span className="text-[11px] font-semibold text-slate-300 hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
            <Flame className="w-3 h-3 text-orange-400 shrink-0" />
            {milestone.subtitle}
          </span>
        </div>

        <Zap className="relative z-10 w-4 h-4 animate-pulse text-cyan-400 shrink-0 ml-auto hidden xs:block" />
      </div>
    </div>
  );
};
