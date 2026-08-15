import { ColorTheme, CatSkin, MilestoneEvent } from '../types';

export const THEMES: ColorTheme[] = [
  {
    name: 'Cyberpunk Neon',
    primary: '#06b6d4', // Cyan
    secondary: '#f43f5e', // Rose / Magenta
    accent: '#a855f7', // Purple
    glow: 'rgba(6, 182, 212, 0.8)',
    bgGradient: ['#020617', '#0f172a', '#1e1b4b'],
    pipeColor: '#06b6d4',
    pipeGlow: 'rgba(6, 182, 212, 0.6)',
    gridColor: 'rgba(6, 182, 212, 0.15)',
    starColor: '#e0e7ff',
  },
  {
    name: 'Sunset Synthwave',
    primary: '#f97316', // Orange
    secondary: '#ec4899', // Pink
    accent: '#fbbf24', // Amber
    glow: 'rgba(249, 115, 22, 0.8)',
    bgGradient: ['#18020c', '#310a26', '#4a044e'],
    pipeColor: '#ec4899',
    pipeGlow: 'rgba(236, 72, 153, 0.6)',
    gridColor: 'rgba(249, 115, 22, 0.18)',
    starColor: '#fef08a',
  },
  {
    name: 'Emerald Matrix',
    primary: '#10b981', // Emerald
    secondary: '#06b6d4', // Cyan
    accent: '#84cc16', // Lime
    glow: 'rgba(16, 185, 129, 0.8)',
    bgGradient: ['#022c22', '#064e3b', '#042f2e'],
    pipeColor: '#10b981',
    pipeGlow: 'rgba(16, 185, 129, 0.6)',
    gridColor: 'rgba(16, 185, 129, 0.2)',
    starColor: '#a7f3d0',
  },
  {
    name: 'Ultraviolet Void',
    primary: '#8b5cf6', // Violet
    secondary: '#d946ef', // Fuchsia
    accent: '#38bdf8', // Light sky
    glow: 'rgba(139, 92, 246, 0.8)',
    bgGradient: ['#0b021d', '#1e1035', '#2e1065'],
    pipeColor: '#d946ef',
    pipeGlow: 'rgba(217, 70, 239, 0.6)',
    gridColor: 'rgba(139, 92, 246, 0.22)',
    starColor: '#f5d0fe',
  },
  {
    name: 'Solar Hypernova',
    primary: '#ef4444', // Red
    secondary: '#f59e0b', // Amber
    accent: '#fbbf24', // Yellow
    glow: 'rgba(239, 68, 68, 0.8)',
    bgGradient: ['#230505', '#450a0a', '#7f1d1d'],
    pipeColor: '#f59e0b',
    pipeGlow: 'rgba(245, 158, 11, 0.7)',
    gridColor: 'rgba(239, 68, 68, 0.25)',
    starColor: '#fef3c7',
  },
  {
    name: 'Rainbow Overdrive',
    primary: '#38bdf8',
    secondary: '#ec4899',
    accent: '#eab308',
    glow: 'rgba(236, 72, 153, 0.9)',
    bgGradient: ['#0f051d', '#18072b', '#2c0b4d'],
    pipeColor: '#a855f7',
    pipeGlow: 'rgba(168, 85, 247, 0.8)',
    gridColor: 'rgba(236, 72, 153, 0.3)',
    starColor: '#ffffff',
  },
];

export const CAT_SKINS: CatSkin[] = [
  {
    id: 'classic_nyan',
    name: 'Neon Nyan',
    description: 'The legendary cyber pop-tart feline of deep cosmos.',
    unlockedAt: 0,
    headColor: '#94a3b8',
    bodyColor: '#fed7aa', // Pop-tart toast
    earColor: '#f43f5e',
    eyeColor: '#38bdf8',
    pawsColor: '#cbd5e1',
    trailColors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6'],
    auraColor: 'rgba(6, 182, 212, 0.6)',
    trailType: 'rainbow',
    iconEmoji: '🌈',
    characterType: 'cat',
  },
  {
    id: 'cyber_pink',
    name: 'Cyberpunk Rose',
    description: 'Electrified neon feline radiating hot synthwave magenta.',
    unlockedAt: 4,
    headColor: '#1e1b4b',
    bodyColor: '#ec4899',
    earColor: '#06b6d4',
    eyeColor: '#f43f5e',
    pawsColor: '#06b6d4',
    trailColors: ['#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#8b5cf6', '#6366f1'],
    auraColor: 'rgba(236, 72, 153, 0.7)',
    trailType: 'cyber',
    iconEmoji: '💖',
    characterType: 'cat',
  },
  {
    id: 'ape_broom_nft',
    name: 'Bored Broom Ape NFT',
    description: 'Cyber Ape wizard soaring on a turbojet plasma broomstick.',
    unlockedAt: 8,
    headColor: '#78350f',
    bodyColor: '#b45309',
    earColor: '#fbbf24',
    eyeColor: '#38bdf8',
    pawsColor: '#d97706',
    trailColors: ['#f59e0b', '#fbbf24', '#f97316', '#ef4444', '#a855f7', '#38bdf8'],
    auraColor: 'rgba(245, 158, 11, 0.85)',
    trailType: 'magic',
    iconEmoji: '🐒',
    characterType: 'monkey_broom',
  },
  {
    id: 'matrix_hacker',
    name: 'Matrix Phantom',
    description: 'Glitches through cyber gates with green phosphor trails.',
    unlockedAt: 15,
    headColor: '#022c22',
    bodyColor: '#052e16',
    earColor: '#22c55e',
    eyeColor: '#4ade80',
    pawsColor: '#10b981',
    trailColors: ['#4ade80', '#22c55e', '#16a34a', '#10b981', '#059669', '#047857'],
    auraColor: 'rgba(74, 222, 128, 0.7)',
    trailType: 'matrix',
    iconEmoji: '📟',
    characterType: 'cat',
  },
  {
    id: 'galactic_void',
    name: 'Cosmic Supernova',
    description: 'Channel celestial energy from distant galaxy clusters.',
    unlockedAt: 25,
    headColor: '#1e1035',
    bodyColor: '#581c87',
    earColor: '#c084fc',
    eyeColor: '#e879f9',
    pawsColor: '#c084fc',
    trailColors: ['#c084fc', '#a855f7', '#9333ea', '#7e22ce', '#6b21a8', '#3b0764'],
    auraColor: 'rgba(192, 132, 252, 0.8)',
    trailType: 'galaxy',
    iconEmoji: '✨',
    characterType: 'cat',
  },
  {
    id: 'golden_god',
    name: 'Golden Hyper-Cat',
    description: 'Supreme radiant feline wrapped in pure golden overdrive.',
    unlockedAt: 40,
    headColor: '#451a03',
    bodyColor: '#f59e0b',
    earColor: '#fef08a',
    eyeColor: '#fbbf24',
    pawsColor: '#fde047',
    trailColors: ['#fef08a', '#fde047', '#facc15', '#eab308', '#ca8a04', '#a16207'],
    auraColor: 'rgba(250, 204, 21, 0.9)',
    trailType: 'gold',
    iconEmoji: '👑',
    characterType: 'cat',
  },
];

export const MILESTONES: Record<number, MilestoneEvent> = {
  10: {
    points: 10,
    title: '★ HYPERDRIVE ACTIVATED ★',
    subtitle: 'TEMPO BOOST & SUNSET VIBES',
    color: '#f97316',
    themeIndex: 1,
  },
  20: {
    points: 20,
    title: '★ QUANTUM GRAZE MATRIX UNLOCKED ★',
    subtitle: '⚡ PIPE GRAZING ACTIVE: SKIM EDGES SAFELY!',
    color: '#10b981',
    themeIndex: 2,
  },
  30: {
    points: 30,
    title: '★ ULTRAVIOLET TRANSCENDENCE ★',
    subtitle: 'SUPERCHARGED SYNTH FEVER',
    color: '#d946ef',
    themeIndex: 3,
  },
  40: {
    points: 40,
    title: '★ SOLAR SUPERNOVA ★',
    subtitle: 'HYPER-SPEED MAXIMUM ADRENALINE',
    color: '#ef4444',
    themeIndex: 4,
  },
  50: {
    points: 50,
    title: '★ GODLIKE RAINBOW OVERDRIVE ★',
    subtitle: 'SUPREME COSMIC CHAMPION',
    color: '#eab308',
    themeIndex: 5,
  },
};

export const PHYSICS = {
  GRAVITY: 0.33,
  FLAP_FORCE: -6.8,
  MAX_VELOCITY: 8.2,
  BASE_SPEED: 2.6,
  SPEED_INCREMENT: 0.04, // Smooth, balanced progression
  PIPE_SPACING: 252,
  PIPE_GAP: 148,
  PIPE_WIDTH: 64,
  CAT_WIDTH: 46,
  CAT_HEIGHT: 30,
  TRAIL_LENGTH: 32,
};
