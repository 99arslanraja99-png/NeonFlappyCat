import React, { useEffect, useRef } from 'react';
import { synthAudio } from '../audio/SynthEngine';

interface AudioVisualizerProps {
  active: boolean;
  primaryColor?: string;
  secondaryColor?: string;
}

/**
 * High-performance hardware-accelerated audio visualizer bars.
 * Directly updates DOM element style transforms via requestAnimationFrame
 * without triggering React state updates or component re-renders.
 */
export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  active,
  primaryColor = '#06b6d4',
  secondaryColor = '#ec4899',
}) => {
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    let animId: number;

    const render = () => {
      if (active) {
        const energy = synthAudio.getAudioEnergy();
        const base = Math.max(15, Math.min(100, energy * 180 + Math.random() * 20));

        const heights = [
          Math.min(100, base * 0.7 + Math.random() * 15),
          Math.min(100, base * 0.9 + Math.random() * 20),
          Math.min(100, base * 1.1 + Math.random() * 25),
          Math.min(100, base * 0.8 + Math.random() * 15),
          Math.min(100, base * 1.2 + Math.random() * 30),
          Math.min(100, base * 1.0 + Math.random() * 20),
          Math.min(100, base * 0.6 + Math.random() * 15),
        ];

        for (let i = 0; i < barsRef.current.length; i++) {
          const bar = barsRef.current[i];
          if (bar) {
            bar.style.height = `${heights[i]}%`;
          }
        }
      } else {
        const idleHeights = [15, 25, 20, 30, 25, 18, 12];
        for (let i = 0; i < barsRef.current.length; i++) {
          const bar = barsRef.current[i];
          if (bar) {
            bar.style.height = `${idleHeights[i]}%`;
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [active]);

  return (
    <div
      id="audio-equalizer-bars"
      className="flex items-end gap-0.5 sm:gap-1 h-5 w-16 sm:w-20 px-1.5 py-0.5 rounded-lg bg-slate-950/70 border border-cyan-500/30 backdrop-blur-sm"
      title="Synthwave Audio Beat Equalizer"
    >
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <span
          key={i}
          ref={(el) => {
            barsRef.current[i] = el;
          }}
          className="flex-1 rounded-t-sm transition-all duration-75 ease-out origin-bottom will-change-[height]"
          style={{
            height: '25%',
            background: `linear-gradient(to top, ${primaryColor}, ${secondaryColor})`,
          }}
        />
      ))}
    </div>
  );
};
