/**
 * Types and interfaces for Neon Cat Flappy Hyperdrive
 */

export type GameState = 'idle' | 'playing' | 'paused' | 'gameover';

export type DifficultyMode = 'chill' | 'classic' | 'hyper';

export interface ColorTheme {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  bgGradient: [string, string, string];
  pipeColor: string;
  pipeGlow: string;
  gridColor: string;
  starColor: string;
}

export interface CatSkin {
  id: string;
  name: string;
  description: string;
  unlockedAt: number; // score threshold
  headColor: string;
  bodyColor: string;
  earColor: string;
  eyeColor: string;
  pawsColor: string;
  trailColors: string[];
  auraColor: string;
  trailType: 'rainbow' | 'cyber' | 'fire' | 'galaxy' | 'matrix' | 'gold' | 'magic';
  iconEmoji: string;
  characterType?: 'cat' | 'monkey_broom';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  type: 'spark' | 'ring' | 'star' | 'confetti' | 'pop' | 'treat';
  rotation?: number;
  vRot?: number;
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  fontSize: number;
  alpha: number;
  vy: number;
  scale: number;
}

export interface Pipe {
  id: number;
  x: number;
  width: number;
  topHeight: number;
  bottomY: number; // canvas height - bottom height
  bottomHeight: number;
  passed: boolean;
  pulsePhase: number;
  special?: 'has_star' | 'narrow' | 'moving';
  collectedStar?: boolean;
  starY?: number;
  grazedTop?: boolean;
  grazedBottom?: boolean;
}

export interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
  colorIndex: number;
  width: number;
}

export interface MilestoneEvent {
  points: number;
  title: string;
  subtitle: string;
  color: string;
  themeIndex: number;
}

export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

export interface GameStats {
  score: number;
  highScore: number;
  bestCombo: number;
  currentCombo: number;
  starsCollected: number;
  totalFlaps: number;
  perfectPasses: number;
  milestonesHit: number;
  gamesPlayed: number;
}
