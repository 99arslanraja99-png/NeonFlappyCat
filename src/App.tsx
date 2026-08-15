/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameCanvas } from './components/GameCanvas';

export default function App() {
  return (
    <main className="w-screen h-screen overflow-hidden bg-slate-950 flex items-center justify-center relative select-none">
      {/* Game Window */}
      <div className="w-full h-full max-w-7xl max-h-[100dvh] relative shadow-2xl overflow-hidden flex flex-col">
        <GameCanvas />
      </div>

      {/* Subtle CRT Scanline overlay effect */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/[0.015] to-transparent opacity-40 mix-blend-overlay" />
    </main>
  );
}

