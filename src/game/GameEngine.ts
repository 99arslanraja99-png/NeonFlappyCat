/**
 * Neon Cat Flappy Hyperdrive - 60 FPS HTML5 Canvas Game Engine
 */

import { CatSkin, ColorTheme, FloatingText, GameState, MilestoneEvent, Particle, Pipe, TrailPoint } from '../types';
import { CAT_SKINS, MILESTONES, PHYSICS, THEMES } from './constants';
import { synthAudio } from '../audio/SynthEngine';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  // Game State
  public state: GameState = 'idle';
  public score: number = 0;
  public highScore: number = 0;
  public combo: number = 0;
  public maxCombo: number = 0;
  public starsCollected: number = 0;
  public perfectPasses: number = 0;
  public totalFlaps: number = 0;

  // Settings & Customization
  public currentSkin: CatSkin = CAT_SKINS[0];
  public currentTheme: ColorTheme = THEMES[0];
  public difficulty: 'chill' | 'classic' | 'hyper' = 'classic';

  // Cat Physics
  public catX: number = 100;
  public catY: number = 250;
  public catVelocity: number = 0;
  public catRotation: number = 0;
  public catWidth: number = PHYSICS.CAT_WIDTH;
  public catHeight: number = PHYSICS.CAT_HEIGHT;
  private catAnimFrame: number = 0;
  private flapPulse: number = 0;

  // Obstacles & World
  public pipes: Pipe[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public trail: TrailPoint[] = [];

  // Parallax Multi-layer Stars
  private stars: Array<{
    x: number;
    y: number;
    size: number;
    speed: number;
    alpha: number;
    layer: 1 | 2 | 3;
    twinklePhase: number;
    twinkleSpeed: number;
    colorIndex: number;
  }> = [];

  // Animation & Loop
  private lastTime: number = 0;
  private animationFrameId: number | null = null;
  private pipeTimer: number = 0;
  private nextPipeId: number = 1;
  private gameSpeed: number = PHYSICS.BASE_SPEED;
  private lastPipeCenter: number | null = null;

  // Effects & Dopamine Timers
  public screenShake: number = 0;
  public hyperdriveTimer: number = 0; // Active for 3 seconds after 10pt milestone
  public grazePulse: number = 0; // Active when grazing a pipe edge
  public shockwaves: Array<{ x: number; y: number; radius: number; maxRadius: number; color: string; alpha: number }> = [];

  // Callbacks
  public onScoreUpdate?: (score: number, combo: number) => void;
  public onGameOver?: (score: number, stats: { stars: number; maxCombo: number; perfectPasses: number }) => void;
  public onMilestone?: (milestone: MilestoneEvent) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D context');
    this.ctx = context;

    this.initStars();
  }

  private initStars() {
    this.stars = [];
    const count = 90;
    for (let i = 0; i < count; i++) {
      // 3 Layers: 1 = Distant micro (slow), 2 = Mid glowing (medium), 3 = Speed streaks (fast)
      const layer = (i % 3 === 0 ? 3 : (i % 2 === 0 ? 2 : 1)) as 1 | 2 | 3;
      const size = layer === 1 ? Math.random() * 1.0 + 0.6 : (layer === 2 ? Math.random() * 1.6 + 1.2 : Math.random() * 2.2 + 1.8);
      const speed = layer === 1 ? Math.random() * 0.3 + 0.15 : (layer === 2 ? Math.random() * 0.5 + 0.45 : Math.random() * 0.9 + 0.9);

      this.stars.push({
        x: Math.random() * (this.canvas.width || 800),
        y: Math.random() * (this.canvas.height || 600),
        size,
        speed,
        alpha: Math.random() * 0.6 + 0.4,
        layer,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 3 + 1.5,
        colorIndex: Math.floor(Math.random() * 4),
      });
    }
  }

  public resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.catX = Math.min(width * 0.22, 140);
    this.initStars();
  }

  public setSkin(skin: CatSkin) {
    this.currentSkin = skin;
  }

  public setDifficulty(diff: 'chill' | 'classic' | 'hyper') {
    this.difficulty = diff;
  }

  public start() {
    this.reset();
    this.state = 'playing';
    synthAudio.startMusic();
    synthAudio.setScoreTier(0);
    this.flap();
  }

  public reset() {
    this.state = 'idle';
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.starsCollected = 0;
    this.perfectPasses = 0;
    this.totalFlaps = 0;
    this.catY = this.canvas.height * 0.45;
    this.catVelocity = 0;
    this.catRotation = 0;
    this.pipes = [];
    this.particles = [];
    this.floatingTexts = [];
    this.trail = [];
    this.shockwaves = [];
    this.pipeTimer = 0;
    this.nextPipeId = 1;
    this.lastPipeCenter = null;
    this.gameSpeed = this.getDifficultySpeed();
    this.hyperdriveTimer = 0;
    this.grazePulse = 0;
    this.currentTheme = THEMES[0];
    synthAudio.setScoreTier(0);
  }

  private getDifficultySpeed(): number {
    switch (this.difficulty) {
      case 'chill':
        return 2.2;
      case 'hyper':
        return 3.2;
      case 'classic':
      default:
        return PHYSICS.BASE_SPEED;
    }
  }

  public flap() {
    if (this.state === 'idle') {
      this.start();
      return;
    }
    if (this.state !== 'playing') return;

    this.totalFlaps++;
    const flapPower = this.difficulty === 'chill' ? -6.4 : (this.difficulty === 'hyper' ? -7.3 : PHYSICS.FLAP_FORCE);
    this.catVelocity = flapPower;
    this.flapPulse = 1.0;

    // Spawn flap jump ripples / sparkles
    const isMonkey = this.currentSkin.characterType === 'monkey_broom';
    this.createFlapShockwave();
    synthAudio.playFlap(isMonkey ? 'monkey_broom' : 'cat');
  }

  private createFlapShockwave() {
    const isMonkey = this.currentSkin.characterType === 'monkey_broom';

    // Shockwave ring
    this.shockwaves.push({
      x: this.catX - (isMonkey ? 20 : 6),
      y: this.catY + (isMonkey ? 6 : 6),
      radius: 4,
      maxRadius: isMonkey ? 40 : 36,
      color: isMonkey ? '#f59e0b' : this.currentSkin.auraColor,
      alpha: 0.85,
    });

    // Burst of sparkle & plasma flame particles
    const particleCount = isMonkey ? 9 : 6;
    for (let i = 0; i < particleCount; i++) {
      const angle = isMonkey
        ? Math.PI * 0.9 + (Math.random() - 0.5) * 1.2 // Thrust backwards from broom
        : Math.PI * 0.5 + (Math.random() - 0.5) * 1.5;
      const speed = Math.random() * 3.2 + 1.2;
      this.particles.push({
        x: this.catX - (isMonkey ? 24 : 10),
        y: this.catY + (isMonkey ? 6 : 8),
        vx: Math.cos(angle) * speed - this.gameSpeed * 0.4,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3.5 + 2,
        color: this.currentSkin.trailColors[i % this.currentSkin.trailColors.length],
        alpha: 0.95,
        decay: 0.035,
        type: 'spark',
      });
    }
  }

  public update(time: number) {
    if (!this.lastTime) this.lastTime = time;
    const rawDt = (time - this.lastTime) / 1000;
    // Tightly clamp delta-time to 0.001 - 0.033 (30-1000fps) to eliminate stutter, lag spikes, and physics glitches
    const dt = Math.max(0.001, Math.min(rawDt, 0.033));
    this.lastTime = time;

    // Update themes based on current score
    this.updateCurrentTheme();

    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'idle') {
      // Gentle floating animation while idle
      this.catAnimFrame += dt * 6;
      this.catY = this.canvas.height * 0.45 + Math.sin(this.catAnimFrame) * 10;
      this.catRotation = Math.sin(this.catAnimFrame * 0.8) * 0.05;
      this.updateTrail(dt);
    }

    // Always update visual particles and background
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateStars(dt);
    this.updateShockwaves(dt);

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 25);
    }
    if (this.hyperdriveTimer > 0) {
      this.hyperdriveTimer = Math.max(0, this.hyperdriveTimer - dt);
    }
    if (this.grazePulse > 0) {
      this.grazePulse = Math.max(0, this.grazePulse - dt * 3.5);
    }

    this.catAnimFrame += dt * (8 + (this.hyperdriveTimer > 0 ? 6 : 0));

    // Render current frame
    this.render();
  }

  private updateCurrentTheme() {
    const tierIndex = Math.min(Math.floor(this.score / 10), THEMES.length - 1);
    this.currentTheme = THEMES[tierIndex];
  }

  private updatePlaying(dt: number) {
    // 1. Gravity & Cat Physics
    const gravity = this.difficulty === 'chill' ? 0.28 : (this.difficulty === 'hyper' ? 0.38 : PHYSICS.GRAVITY);
    this.catVelocity += gravity;
    if (this.catVelocity > PHYSICS.MAX_VELOCITY) {
      this.catVelocity = PHYSICS.MAX_VELOCITY;
    }
    this.catY += this.catVelocity;

    // Smooth rotational tilt
    const targetRotation = Math.atan2(this.catVelocity, 9);
    this.catRotation += (targetRotation - this.catRotation) * 0.18;

    // Progressive dynamic speed scaling with smooth early onboarding and balanced ceiling
    this.gameSpeed = this.getEffectiveGameSpeed();

    // 2. Trail Physics
    this.updateTrail(dt);

    // 3. Pipe Generation
    this.pipeTimer += dt;
    const spacing = this.getEffectivePipeSpacing();
    const spawnInterval = spacing / (this.gameSpeed * 60);
    if (this.pipeTimer >= spawnInterval) {
      this.spawnPipe();
      this.pipeTimer = 0;
    }

    // 4. Update Pipes & Collision
    for (let i = this.pipes.length - 1; i >= 0; i--) {
      const pipe = this.pipes[i];
      pipe.x -= this.gameSpeed;
      pipe.pulsePhase += dt * 3;

      // Check Score Pass
      if (!pipe.passed && pipe.x + pipe.width < this.catX) {
        pipe.passed = true;
        this.addScore(pipe);
      }

      // Check Star collection
      if (pipe.special === 'has_star' && !pipe.collectedStar && pipe.starY !== undefined) {
        const dist = Math.hypot(this.catX - (pipe.x + pipe.width / 2), this.catY - pipe.starY);
        if (dist < 32) {
          pipe.collectedStar = true;
          this.collectStar(pipe.x + pipe.width / 2, pipe.starY);
        }
      }

      // Check Collision with pipe using dynamic bounds & Graze Shield
      if (this.checkPipeCollision(pipe)) {
        this.triggerGameOver();
        return;
      }

      // Remove offscreen pipes
      if (pipe.x + pipe.width < -50) {
        this.pipes.splice(i, 1);
      }
    }

    // 5. Ceiling / Floor Collision
    if (this.catY - this.catHeight / 2 <= 0) {
      this.catY = this.catHeight / 2;
      this.catVelocity = 0;
    }
    if (this.catY + this.catHeight / 2 >= this.canvas.height - 24) {
      this.triggerGameOver();
      return;
    }
  }

  /**
   * Balanced and enjoyable speed curve:
   * Smooth, hooking early game and challenging yet completely playable higher tiers!
   */
  private getEffectiveGameSpeed(): number {
    const baseDiffSpeed = this.getDifficultySpeed();
    let speed = baseDiffSpeed;

    if (this.score < 3) {
      speed = baseDiffSpeed * 0.88; // Gentle intro (score 0-2)
    } else if (this.score < 7) {
      speed = baseDiffSpeed * 0.94; // Smooth warmup (score 3-6)
    } else if (this.score < 15) {
      speed = baseDiffSpeed + (this.score - 7) * 0.012; // Very gentle ramp
    } else {
      // Balanced progression with comfortable ceiling (max ~3.05 - 3.10)
      const bonus = 0.096 + Math.min(this.score - 15, 30) * 0.008;
      speed = baseDiffSpeed + bonus;
    }

    return speed + (this.hyperdriveTimer > 0 ? 0.45 : 0);
  }

  /**
   * Dynamic pipe gap - stays comfortably open across all stages
   */
  private getEffectivePipeGap(): number {
    const baseGap = this.difficulty === 'chill' ? 160 : (this.difficulty === 'hyper' ? 138 : PHYSICS.PIPE_GAP);

    if (this.score < 3) {
      return baseGap + 24; // 172px early welcoming gate
    } else if (this.score < 7) {
      return baseGap + 14; // 162px transition gate
    } else if (this.score < 14) {
      return baseGap + 6;  // 154px comfortable challenge
    }

    return baseGap; // 148px stable, completely passable opening!
  }

  /**
   * Dynamic pipe spacing - generous reaction distance
   */
  private getEffectivePipeSpacing(): number {
    if (this.score < 3) return 280;
    if (this.score < 7) return 265;
    return PHYSICS.PIPE_SPACING;
  }

  private updateTrail(_dt: number) {
    // Add new point at player's rear
    const isMonkey = this.currentSkin.characterType === 'monkey_broom';
    const catRearX = this.catX - (isMonkey ? 20 : 16);
    const catRearY = this.catY + (isMonkey ? 6 : Math.sin(this.catAnimFrame * 2) * 2);

    this.trail.unshift({
      x: catRearX,
      y: catRearY,
      alpha: 1.0,
      colorIndex: 0,
      width: isMonkey ? 22 : 18,
    });

    const maxTrail = this.hyperdriveTimer > 0 ? 44 : PHYSICS.TRAIL_LENGTH;
    if (this.trail.length > maxTrail) {
      this.trail.pop();
    }

    // Update trail physics (wave & fade)
    for (let i = 0; i < this.trail.length; i++) {
      const pt = this.trail[i];
      pt.x -= this.gameSpeed * 0.9;
      pt.alpha = 1 - (i / this.trail.length);
    }
  }

  private spawnPipe() {
    const gap = this.getEffectivePipeGap();
    const minHeight = 70;
    const availableHeight = this.canvas.height - gap - minHeight * 2 - 40;

    let center: number;
    const minCenter = minHeight + gap / 2;
    const maxCenter = this.canvas.height - 40 - minHeight - gap / 2;

    if (this.score < 5) {
      // Early levels: gentle centered variation
      center = this.canvas.height * 0.48 + (Math.random() - 0.5) * 80;
    } else {
      // Clamp vertical change from previous pipe to maintain smooth flow & rhythmic playability
      if (this.lastPipeCenter !== null) {
        const maxDelta = 110;
        const delta = (Math.random() - 0.5) * 2 * maxDelta;
        center = Math.max(minCenter, Math.min(maxCenter, this.lastPipeCenter + delta));
      } else {
        center = minHeight + availableHeight * (0.3 + Math.random() * 0.4) + gap / 2;
      }
    }

    this.lastPipeCenter = center;
    const topHeight = Math.max(minHeight, center - gap / 2);
    const bottomY = topHeight + gap;
    const bottomHeight = this.canvas.height - bottomY;

    const hasStar = Math.random() > 0.45;

    this.pipes.push({
      id: this.nextPipeId++,
      x: this.canvas.width + 20,
      width: PHYSICS.PIPE_WIDTH,
      topHeight,
      bottomY,
      bottomHeight,
      passed: false,
      pulsePhase: Math.random() * Math.PI,
      special: hasStar ? 'has_star' : undefined,
      collectedStar: false,
      starY: topHeight + gap / 2,
      grazedTop: false,
      grazedBottom: false,
    });
  }

  /**
   * Dynamic Collision & Quantum Graze Shield (Active at Score >= 20):
   * When score >= 20, character can slightly graze pipe lip edges without crashing!
   */
  private checkPipeCollision(pipe: Pipe): boolean {
    const hasGrazeShield = this.score >= 20;
    // Fatal body radius: tight 7.5px when Graze Shield active, 11.5px early, 13.5px mid
    const fatalRadius = hasGrazeShield ? 7.5 : (this.score < 4 ? 11.5 : 13.5);
    const grazeRadius = 16.5;

    const catCenterX = this.catX;
    const catCenterY = this.catY;

    const pipeLeft = pipe.x;
    const pipeRight = pipe.x + pipe.width;

    // Check horizontal overlap with pipe column
    if (catCenterX + fatalRadius > pipeLeft && catCenterX - fatalRadius < pipeRight) {
      // Direct fatal crash into solid top pipe structure
      if (catCenterY - fatalRadius < pipe.topHeight) {
        // If Graze Shield is unlocked and player is just grazing near lip edge
        if (hasGrazeShield && !pipe.grazedTop && catCenterY >= pipe.topHeight - 6) {
          pipe.grazedTop = true;
          this.triggerGraze(pipe, true);
          return false;
        }
        return true;
      }

      // Direct fatal crash into solid bottom pipe structure
      if (catCenterY + fatalRadius > pipe.bottomY) {
        // If Graze Shield is unlocked and player is just grazing near lip edge
        if (hasGrazeShield && !pipe.grazedBottom && catCenterY <= pipe.bottomY + 6) {
          pipe.grazedBottom = true;
          this.triggerGraze(pipe, false);
          return false;
        }
        return true;
      }
    }

    // Additional Graze Lip Proximity Deflection
    if (hasGrazeShield && catCenterX + grazeRadius > pipeLeft && catCenterX - grazeRadius < pipeRight) {
      if (!pipe.grazedTop && Math.abs(catCenterY - pipe.topHeight) < 10) {
        pipe.grazedTop = true;
        this.triggerGraze(pipe, true);
      } else if (!pipe.grazedBottom && Math.abs(catCenterY - pipe.bottomY) < 10) {
        pipe.grazedBottom = true;
        this.triggerGraze(pipe, false);
      }
    }

    return false;
  }

  /**
   * Trigger Quantum Graze Shield energy deflection
   */
  private triggerGraze(pipe: Pipe, isTopLip: boolean) {
    this.grazePulse = 1.0;
    this.screenShake = 4;

    // Play crisp sci-fi graze zap
    synthAudio.playGraze();

    // Physics micro-deflection towards safe center of gap
    if (isTopLip) {
      this.catVelocity = Math.max(1.8, this.catVelocity + 2.2);
    } else {
      this.catVelocity = Math.min(-2.2, this.catVelocity - 2.4);
    }

    const contactY = isTopLip ? pipe.topHeight : pipe.bottomY;

    // Quantum shockwave ring at contact point
    this.shockwaves.push({
      x: this.catX,
      y: contactY,
      radius: 4,
      maxRadius: 36,
      color: '#10b981',
      alpha: 1.0,
    });

    // Electric deflection sparks
    for (let i = 0; i < 14; i++) {
      const angle = (Math.random() - 0.5) * Math.PI + (isTopLip ? Math.PI / 2 : -Math.PI / 2);
      const speed = Math.random() * 5 + 2;
      this.particles.push({
        x: this.catX,
        y: contactY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3 + 2,
        color: i % 2 === 0 ? '#34d399' : '#06b6d4',
        alpha: 1.0,
        decay: 0.035,
        type: 'spark',
      });
    }

    // Dopamine floating badge
    this.spawnFloatingText('⚡ GRAZE! SHIELD +1', this.catX + 15, contactY + (isTopLip ? 18 : -18), '#34d399', 15);

    // Increment combo & score
    this.combo++;
    this.score++;
    this.onScoreUpdate?.(this.score, this.combo);
    synthAudio.setScoreTier(this.score);
  }

  private addScore(pipe: Pipe) {
    this.combo++;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }

    // Check for "Perfect Pass" (cat passed right through center of gap)
    const gapCenter = (pipe.topHeight + pipe.bottomY) / 2;
    const isPerfect = Math.abs(this.catY - gapCenter) < 20;

    let pointsToAdd = 1;
    if (isPerfect) {
      pointsToAdd = 2;
      this.perfectPasses++;
      this.spawnFloatingText('PERFECT! +2', this.catX, this.catY - 24, '#38bdf8', 16);
      this.createBurst(pipe.x + pipe.width / 2, gapCenter, '#38bdf8', 12);
    } else {
      // Rewarding early gameplay cues
      if (this.score === 0) {
        this.spawnFloatingText('✨ NICE START! +1', this.catX, this.catY - 22, '#38bdf8', 15);
      } else if (this.score === 2) {
        this.spawnFloatingText('⚡ SMOOTH! +1', this.catX, this.catY - 22, '#22c55e', 15);
      } else if (this.score === 4) {
        this.spawnFloatingText('🔥 IN THE FLOW! +1', this.catX, this.catY - 22, '#f59e0b', 15);
      } else if (this.score === 7) {
        this.spawnFloatingText('🐒 NFT APE UNLOCKED!', this.catX, this.catY - 24, '#facc15', 16);
      } else {
        this.spawnFloatingText('+1', this.catX, this.catY - 20, '#ffffff', 14);
      }
    }

    this.score += pointsToAdd;

    // Update Synth Audio progression & pitch
    synthAudio.setScoreTier(this.score);
    synthAudio.playScore(this.combo);

    // Call score callback
    this.onScoreUpdate?.(this.score, this.combo);

    // Check 10-Point Milestone Dopamine Explosion!
    const isMilestone = (this.score % 10 === 0) || (this.score - pointsToAdd < Math.floor(this.score / 10) * 10 && this.score >= 10);
    const milestonePoints = Math.floor(this.score / 10) * 10;

    if (isMilestone && milestonePoints >= 10 && MILESTONES[milestonePoints]) {
      this.triggerMilestone(MILESTONES[milestonePoints]);
    }
  }

  private collectStar(x: number, y: number) {
    this.starsCollected++;
    this.score += 2;
    this.onScoreUpdate?.(this.score, this.combo);
    synthAudio.playStarCollect();
    this.spawnFloatingText('★ STAR +2 ★', x, y - 10, '#fbbf24', 16);
    this.createBurst(x, y, '#fbbf24', 18);
  }

  /**
   * SPECTACULAR 10-POINT MILESTONE DOPAMINE EXPLOSION
   */
  private triggerMilestone(milestone: MilestoneEvent) {
    this.hyperdriveTimer = 3.5;
    this.screenShake = 12;

    // 1. Play Massive Fanfare SFX & Sub Rumble
    synthAudio.playMilestone();

    // 2. Screen shockwave pulse
    this.shockwaves.push({
      x: this.catX,
      y: this.catY,
      radius: 10,
      maxRadius: this.canvas.width * 0.9,
      color: milestone.color,
      alpha: 1.0,
    });

    // 3. Supernova particle explosion around cat
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 3;
      const color = this.currentSkin.trailColors[i % this.currentSkin.trailColors.length];
      this.particles.push({
        x: this.catX,
        y: this.catY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 5 + 3,
        color: color,
        alpha: 1.0,
        decay: 0.015,
        type: 'confetti',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
      });
    }

    // 4. Milestone banner and top HUD alert are handled by React component
    this.onMilestone?.(milestone);
  }

  private triggerGameOver() {
    this.state = 'gameover';
    this.screenShake = 18;
    synthAudio.playCrash();
    synthAudio.stopMusic();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem('neon_cat_high_score', this.score.toString());
      } catch (e) {
        // LocalStorage access
      }
    }

    // Death explosion particles
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      this.particles.push({
        x: this.catX,
        y: this.catY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4 + 2,
        color: this.currentSkin.trailColors[i % this.currentSkin.trailColors.length],
        alpha: 1.0,
        decay: 0.02,
        type: 'spark',
      });
    }

    this.onGameOver?.(this.score, {
      stars: this.starsCollected,
      maxCombo: this.maxCombo,
      perfectPasses: this.perfectPasses,
    });
  }

  private spawnFloatingText(text: string, x: number, y: number, color: string, fontSize: number) {
    this.floatingTexts.push({
      id: Math.random().toString(),
      text,
      x,
      y,
      color,
      fontSize,
      alpha: 1.0,
      vy: -1.2,
      scale: 1.3,
    });
  }

  private createBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3 + 2,
        color,
        alpha: 1.0,
        decay: 0.03,
        type: 'spark',
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay * (dt * 60);

      if (p.rotation !== undefined && p.vRot !== undefined) {
        p.rotation += p.vRot;
      }

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * (dt * 60);
      ft.alpha -= 0.018 * (dt * 60);
      ft.scale = Math.max(1.0, ft.scale - 0.02);

      if (ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  /**
   * Compute dynamic cosmic colorways, speed scaling, and nebula glows
   * that shift harmoniously with score milestones and synthwave music progression.
   */
  private getScoreCosmicPalette(): {
    bgColors: [string, string, string];
    primaryStar: string;
    secondaryStar: string;
    accentStar: string;
    nebulaGlow: string;
    starSpeedMultiplier: number;
  } {
    const tier = Math.min(Math.floor(this.score / 10), 5);

    switch (tier) {
      case 0: // 0 - 9: Deep Cyber Blue & Ice Cyan
        return {
          bgColors: ['#020617', '#08142b', '#0f2347'],
          primaryStar: '#38bdf8',
          secondaryStar: '#818cf8',
          accentStar: '#cffafe',
          nebulaGlow: 'rgba(6, 182, 212, 0.12)',
          starSpeedMultiplier: 1.0,
        };
      case 1: // 10 - 19: Sunset Synthwave Magenta & Neon Orange
        return {
          bgColors: ['#160212', '#280525', '#45063e'],
          primaryStar: '#f43f5e',
          secondaryStar: '#fb923c',
          accentStar: '#fde047',
          nebulaGlow: 'rgba(236, 72, 153, 0.16)',
          starSpeedMultiplier: 1.25,
        };
      case 2: // 20 - 29: Matrix Quantum Emerald & Cyber Mint
        return {
          bgColors: ['#021f18', '#033327', '#064e3b'],
          primaryStar: '#10b981',
          secondaryStar: '#06b6d4',
          accentStar: '#a7f3d0',
          nebulaGlow: 'rgba(16, 185, 129, 0.20)',
          starSpeedMultiplier: 1.5,
        };
      case 3: // 30 - 39: Ultraviolet Cosmic Void & Electric Purple
        return {
          bgColors: ['#0b021d', '#1e0d38', '#3b0764'],
          primaryStar: '#d946ef',
          secondaryStar: '#a855f7',
          accentStar: '#38bdf8',
          nebulaGlow: 'rgba(217, 70, 239, 0.22)',
          starSpeedMultiplier: 1.75,
        };
      case 4: // 40 - 49: Solar Hypernova Fire & Radiant Amber
        return {
          bgColors: ['#200404', '#3d0808', '#661010'],
          primaryStar: '#ef4444',
          secondaryStar: '#f59e0b',
          accentStar: '#fde047',
          nebulaGlow: 'rgba(239, 68, 68, 0.25)',
          starSpeedMultiplier: 2.0,
        };
      case 5: // 50+: Supreme Rainbow Cosmic Singularity (dynamic rotating hue)
      default: {
        const hue = (Date.now() / 25) % 360;
        return {
          bgColors: [
            `hsl(${hue}, 60%, 4%)`,
            `hsl(${(hue + 35) % 360}, 65%, 8%)`,
            `hsl(${(hue + 70) % 360}, 70%, 14%)`,
          ],
          primaryStar: `hsl(${hue}, 100%, 75%)`,
          secondaryStar: `hsl(${(hue + 60) % 360}, 100%, 70%)`,
          accentStar: '#ffffff',
          nebulaGlow: `hsla(${hue}, 85%, 60%, 0.28)`,
          starSpeedMultiplier: 2.3,
        };
      }
    }
  }

  private updateStars(dt: number) {
    const palette = this.getScoreCosmicPalette();
    const isPlaying = this.state === 'playing';
    const effectiveSpeed = (isPlaying ? this.gameSpeed : 1.0) * palette.starSpeedMultiplier * (this.hyperdriveTimer > 0 ? 2.0 : 1.0);

    for (let star of this.stars) {
      star.x -= star.speed * effectiveSpeed;
      if (star.x < -30) {
        star.x = this.canvas.width + 10;
        star.y = Math.random() * this.canvas.height;
        star.alpha = Math.random() * 0.6 + 0.4;
      }
    }
  }

  private updateShockwaves(dt: number) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * 0.12 + 2.5;
      sw.alpha -= 0.025 * (dt * 60);

      if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }
  }

  // ==========================================
  // RENDER PIPELINE
  // ==========================================

  public render() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.save();

    // 1. Screen Shake
    if (this.screenShake > 0) {
      const shakeX = (Math.random() - 0.5) * this.screenShake;
      const shakeY = (Math.random() - 0.5) * this.screenShake;
      ctx.translate(shakeX, shakeY);
    }

    // 2. Dynamic Synthwave Background Gradient (Harmonized with Score & Audio Progression)
    const palette = this.getScoreCosmicPalette();
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, palette.bgColors[0]);
    bgGrad.addColorStop(0.5, palette.bgColors[1]);
    bgGrad.addColorStop(1, palette.bgColors[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 3. Dynamic Scrolling Starfield & Nebula Glow
    this.renderStars(ctx);

    // 4. 3D Cyber Grid Floor and Ceiling
    this.renderCyberGrid(ctx, width, height);

    // 5. Shockwaves
    this.renderShockwaves(ctx);

    // 6. Glowing Neon Laser Obstacles
    this.renderPipes(ctx);

    // 7. Rainbow / Cyber Trail
    this.renderCatTrail(ctx);

    // 8. Animated Player Character (Neon Cat or Bored Broom Ape NFT)
    if (this.currentSkin.characterType === 'monkey_broom' || this.currentSkin.id === 'ape_broom_nft') {
      this.renderMonkeyOnBroom(ctx);
    } else {
      this.renderNeonCat(ctx);
    }

    // 8b. Holographic Quantum Graze Shield (Score >= 20)
    if (this.score >= 20) {
      this.renderGrazeShield(ctx);
    }

    // 9. Particles (Sparks, Confetti, Rings)
    this.renderParticles(ctx);

    // 10. Floating Scores / Dopamine Texts
    this.renderFloatingTexts(ctx);

    // 11. Hyperdrive Screen Edge Glow
    if (this.hyperdriveTimer > 0) {
      this.renderHyperdriveBorder(ctx, width, height);
    }

    ctx.restore();
  }

  /**
   * RENDER MULTI-LAYER PARALLAX STARFIELD WITH DYNAMIC HUE & WARP SPEED STREAKS
   * Ultra-optimized: uses hardware-accelerated crisp arcs and alpha instead of expensive CPU Gaussian shadow blurs.
   */
  private renderStars(ctx: CanvasRenderingContext2D) {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const palette = this.getScoreCosmicPalette();
    const isHyper = this.hyperdriveTimer > 0;

    // 1. Soft Cosmic Nebula Cloud in Background
    const nebula = ctx.createRadialGradient(width * 0.72, height * 0.28, 20, width * 0.72, height * 0.28, width * 0.55);
    nebula.addColorStop(0, palette.nebulaGlow);
    nebula.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, width, height);

    // 2. Parallax Starfield & Speed Streaks
    for (let star of this.stars) {
      // Twinkle calculation
      const twinkle = Math.sin(this.catAnimFrame * star.twinkleSpeed + star.twinklePhase) * 0.35 + 0.65;
      const alpha = Math.min(1.0, star.alpha * twinkle);

      // Color selection based on dynamic palette & star color index
      let starColor = '#ffffff';
      if (star.colorIndex === 1) starColor = palette.primaryStar;
      else if (star.colorIndex === 2) starColor = palette.secondaryStar;
      else if (star.colorIndex === 3) starColor = palette.accentStar;

      ctx.save();
      ctx.globalAlpha = alpha;

      if (star.layer === 3) {
        // Foreground cosmic speed streak: horizontal motion tail
        const streakLength = Math.max(4, star.speed * (this.state === 'playing' ? this.gameSpeed : 1.0) * palette.starSpeedMultiplier * (isHyper ? 4.2 : 2.4));
        ctx.strokeStyle = starColor;
        ctx.lineWidth = Math.max(1, star.size * 0.75);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(star.x + streakLength, star.y);
        ctx.stroke();

        // Bright leading particle node
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (star.layer === 2) {
        // Mid glowing star with soft outer halo
        ctx.fillStyle = starColor;
        ctx.globalAlpha = alpha * 0.4;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Distant spherical sharp stars
        ctx.fillStyle = starColor;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * RENDER HOLOGRAPHIC QUANTUM GRAZE SHIELD (Unlocked at Score 20+)
   * Shows a rotating energy barrier and orbital photon nodes that visually confirm edge-skimming safety!
   */
  private renderGrazeShield(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.catX, this.catY);

    const time = this.catAnimFrame * 2.5;
    const isGrazeActive = this.grazePulse > 0;
    const pulse = Math.sin(time * 3) * 1.5;
    const radius = 27 + pulse;

    // 1. Quantum Hexagonal Energy Barrier
    ctx.strokeStyle = isGrazeActive ? 'rgba(52, 211, 153, 0.95)' : 'rgba(6, 182, 212, 0.75)';
    ctx.lineWidth = isGrazeActive ? 2.5 : 1.5;

    const sides = 6;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = (i * Math.PI * 2) / sides + time * 0.6;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * (radius * 0.85);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // 2. Inner Energy Ring
    ctx.strokeStyle = isGrazeActive ? 'rgba(167, 243, 208, 0.85)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.72, radius * 0.58, time * 0.8, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Revolving Orbital Photon Nodes
    for (let i = 0; i < 3; i++) {
      const nodeAngle = time * 1.8 + (i * Math.PI * 2) / 3;
      const nx = Math.cos(nodeAngle) * (radius + 2);
      const ny = Math.sin(nodeAngle) * (radius * 0.85 + 2);

      ctx.fillStyle = isGrazeActive ? '#fef08a' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderCyberGrid(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();
    ctx.strokeStyle = this.currentTheme.gridColor;
    ctx.lineWidth = 1;

    // Floor Grid
    const floorY = height - 24;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    // Floor Glowing Horizon Line
    ctx.strokeStyle = this.currentTheme.primary;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vertical Perspective Grid lines moving backwards
    const gridOffset = (this.catAnimFrame * 30) % 40;
    ctx.strokeStyle = this.currentTheme.gridColor;
    ctx.lineWidth = 1;

    for (let x = -gridOffset; x < width + 40; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, floorY);
      ctx.lineTo(x - 20, height);
      ctx.stroke();
    }

    // Ceiling line
    ctx.beginPath();
    ctx.strokeStyle = this.currentTheme.gridColor;
    ctx.moveTo(0, 8);
    ctx.lineTo(width, 8);
    ctx.stroke();

    ctx.restore();
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D) {
    for (let sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = sw.alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderPipes(ctx: CanvasRenderingContext2D) {
    for (let pipe of this.pipes) {
      ctx.save();

      // Top Pipe
      this.renderPipeSegment(ctx, pipe.x, 0, pipe.width, pipe.topHeight, true);

      // Bottom Pipe with dynamic exact gap height
      this.renderPipeSegment(ctx, pipe.x, pipe.bottomY, pipe.width, pipe.bottomHeight, false);

      // Pass-Through Laser Beam between pipe caps
      ctx.save();
      ctx.strokeStyle = this.currentTheme.primary;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.4 + Math.sin(pipe.pulsePhase * 2) * 0.3;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(pipe.x + pipe.width / 2, pipe.topHeight);
      ctx.lineTo(pipe.x + pipe.width / 2, pipe.bottomY);
      ctx.stroke();
      ctx.restore();

      // Bonus Collectible Star in middle of gate
      if (pipe.special === 'has_star' && !pipe.collectedStar && pipe.starY !== undefined) {
        this.renderCollectibleStar(ctx, pipe.x + pipe.width / 2, pipe.starY, pipe.pulsePhase);
      }

      ctx.restore();
    }
  }

  private renderPipeSegment(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    isTop: boolean
  ) {
    // Pipe Body (Glassy Cyber Conduit)
    const bodyGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    bodyGrad.addColorStop(0, 'rgba(15, 23, 42, 0.95)');
    bodyGrad.addColorStop(0.3, 'rgba(30, 41, 59, 0.85)');
    bodyGrad.addColorStop(0.7, 'rgba(51, 65, 85, 0.9)');
    bodyGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');

    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y, w, h);

    // Glowing Outer Neon Borders
    ctx.strokeStyle = this.currentTheme.pipeColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Futuristic Neon Cap
    const capHeight = 16;
    const capY = isTop ? y + h - capHeight : y;
    const capX = x - 3;
    const capW = w + 6;

    const capGrad = ctx.createLinearGradient(capX, 0, capX + capW, 0);
    capGrad.addColorStop(0, this.currentTheme.secondary);
    capGrad.addColorStop(0.5, this.currentTheme.primary);
    capGrad.addColorStop(1, this.currentTheme.secondary);

    ctx.fillStyle = capGrad;
    ctx.fillRect(capX, capY, capW, capHeight);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(capX, capY, capW, capHeight);

    // Inner Glowing Core Scanline
    ctx.fillStyle = this.currentTheme.accent;
    const coreX = x + w / 2 - 2;
    ctx.fillRect(coreX, y, 4, h);
  }

  private renderCollectibleStar(ctx: CanvasRenderingContext2D, x: number, y: number, pulse: number) {
    ctx.save();
    ctx.translate(x, y + Math.sin(pulse * 2) * 5);
    ctx.rotate(pulse);

    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#fef08a';

    const spikes = 5;
    const outerRadius = 12;
    const innerRadius = 5.5;

    ctx.beginPath();
    let rot = (Math.PI / 2) * 3;
    let step = Math.PI / spikes;

    ctx.moveTo(0, -outerRadius);
    for (let i = 0; i < spikes; i++) {
      let sx = Math.cos(rot) * outerRadius;
      let sy = Math.sin(rot) * outerRadius;
      ctx.lineTo(sx, sy);
      rot += step;

      sx = Math.cos(rot) * innerRadius;
      sy = Math.sin(rot) * innerRadius;
      ctx.lineTo(sx, sy);
      rot += step;
    }
    ctx.lineTo(0, -outerRadius);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * RENDER RAINBOW / NEON CAT TRAIL (Wave Ribbon)
   */
  private renderCatTrail(ctx: CanvasRenderingContext2D) {
    if (this.trail.length < 2) return;

    const colors = this.currentSkin.trailColors;
    const stripeCount = colors.length;
    const stripeHeight = 3.2;

    ctx.save();

    for (let s = 0; s < stripeCount; s++) {
      const color = colors[s];
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = stripeHeight;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.beginPath();
      for (let i = 0; i < this.trail.length; i++) {
        const pt = this.trail[i];
        // Sine wave offset for retro Nyan trail bounce
        const waveOffset = Math.sin(this.catAnimFrame * 3 - i * 0.4) * 3;
        const yOffset = (s - stripeCount / 2) * stripeHeight + waveOffset;

        if (i === 0) {
          ctx.moveTo(pt.x, pt.y + yOffset);
        } else {
          ctx.lineTo(pt.x, pt.y + yOffset);
        }
      }

      ctx.globalAlpha = 0.85;
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * RENDER ANIMATED NEON CAT PLAYER
   */
  private renderNeonCat(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.catX, this.catY);
    ctx.rotate(this.catRotation);

    const skin = this.currentSkin;
    const isHyper = this.hyperdriveTimer > 0;

    // 1. Hyperdrive Aura / Glow
    if (isHyper) {
      ctx.save();
      const auraGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 36);
      auraGrad.addColorStop(0, skin.auraColor);
      auraGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Animated Pop-Tart Body (Toast Chassis)
    const bodyW = 28;
    const bodyH = 20;
    const bodyX = -bodyW / 2 - 2;
    const bodyY = -bodyH / 2;

    // Pop-Tart Outer Crust
    ctx.fillStyle = skin.bodyColor;
    ctx.fillRect(bodyX, bodyY, bodyW, bodyH);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bodyX, bodyY, bodyW, bodyH);

    // Inner Frosting with Neon Circuitry / Sprinkles
    const frostX = bodyX + 2;
    const frostY = bodyY + 2;
    const frostW = bodyW - 4;
    const frostH = bodyH - 4;

    ctx.fillStyle = skin.earColor;
    ctx.fillRect(frostX, frostY, frostW, frostH);

    // Sprinkles / Flashing Neon Circuit Dots
    const sprinkleColors = ['#ffffff', '#38bdf8', '#f43f5e', '#facc15'];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const dotX = frostX + 3 + col * 5.5;
        const dotY = frostY + 3 + row * 4;
        const colIdx = (row + col + Math.floor(this.catAnimFrame)) % sprinkleColors.length;
        ctx.fillStyle = sprinkleColors[colIdx];
        ctx.fillRect(dotX, dotY, 2, 2);
      }
    }

    // 3. Animated Cat Head
    const headSize = 16;
    const headX = bodyX + bodyW - 6;
    const headY = bodyY - 3;

    ctx.fillStyle = skin.headColor;
    ctx.fillRect(headX, headY, headSize, headSize);
    ctx.strokeRect(headX, headY, headSize, headSize);

    // 4. Cat Ears (Pixel Triangles)
    ctx.fillStyle = skin.earColor;
    // Left Ear
    ctx.beginPath();
    ctx.moveTo(headX + 2, headY);
    ctx.lineTo(headX + 5, headY - 6);
    ctx.lineTo(headX + 8, headY);
    ctx.fill();
    ctx.stroke();

    // Right Ear
    ctx.beginPath();
    ctx.moveTo(headX + 9, headY);
    ctx.lineTo(headX + 12, headY - 6);
    ctx.lineTo(headX + 15, headY);
    ctx.fill();
    ctx.stroke();

    // 5. Cat Eyes (Glowing Neon Pixel Eyes with blinking/sparkle)
    ctx.fillStyle = skin.eyeColor;
    const eyeSize = 3;
    ctx.fillRect(headX + 5, headY + 5, eyeSize, eyeSize);
    ctx.fillRect(headX + 11, headY + 5, eyeSize, eyeSize);

    // Cheeks (Blushing Neon Pink)
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(headX + 3, headY + 9, 2, 2);
    ctx.fillRect(headX + 13, headY + 9, 2, 2);

    // Cute Nose
    ctx.fillStyle = '#000000';
    ctx.fillRect(headX + 9, headY + 8, 2, 2);

    // 6. Wagging Tail
    const tailAngle = Math.sin(this.catAnimFrame * 4) * 0.4;
    ctx.save();
    ctx.translate(bodyX, bodyY + bodyH / 2);
    ctx.rotate(tailAngle);
    ctx.fillStyle = skin.headColor;
    ctx.fillRect(-10, -2, 10, 4);
    ctx.strokeRect(-10, -2, 10, 4);
    ctx.restore();

    // 7. Animated Paws
    const pawOffset = Math.sin(this.catAnimFrame * 4) * 3;
    ctx.fillStyle = skin.pawsColor;
    // Front Paws
    ctx.fillRect(bodyX + bodyW - 8, bodyY + bodyH - 1 + pawOffset, 5, 4);
    // Back Paws
    ctx.fillRect(bodyX + 3, bodyY + bodyH - 1 - pawOffset, 5, 4);

    ctx.restore();
  }

  /**
   * RENDER BORED BROOM APE NFT PLAYER (Cyber Wizard Ape soaring on a turbojet plasma broom)
   */
  private renderMonkeyOnBroom(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.catX, this.catY);
    ctx.rotate(this.catRotation);

    const skin = this.currentSkin;
    const isHyper = this.hyperdriveTimer > 0;

    // 1. Hyperdrive / Magic Aura Glow
    if (isHyper) {
      ctx.save();
      const auraGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 42);
      auraGrad.addColorStop(0, skin.auraColor);
      auraGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.4)');
      auraGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.shadowColor = isHyper ? '#f59e0b' : 'rgba(245, 158, 11, 0.7)';
    ctx.shadowBlur = isHyper ? 22 : 12;

    // 2. Turbojet Rocket Broomstick
    const broomY = 6;
    const broomStartX = -26;
    const broomEndX = 24;

    // Broom Handle (Wood Shaft with golden highlights)
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(broomStartX, broomY);
    ctx.lineTo(broomEndX, broomY - 3);
    ctx.stroke();

    // Metallic Golden Rings along broom handle
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, broomY - 1);
    ctx.lineTo(-3, broomY - 1);
    ctx.moveTo(8, broomY - 2);
    ctx.lineTo(11, broomY - 2);
    ctx.stroke();

    // Front Crystal Headlight / Star Tip
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(broomEndX + 2, broomY - 3, 3, 0, Math.PI * 2);
    ctx.fill();

    // Rear Cyber Straw Bristles / Turbojet Engine Bundle
    ctx.save();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(broomStartX + 4, broomY);
    ctx.lineTo(broomStartX - 14, broomY - 7);
    ctx.lineTo(broomStartX - 18, broomY);
    ctx.lineTo(broomStartX - 14, broomY + 7);
    ctx.closePath();
    ctx.fill();

    // Turbo Thruster Nozzle
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 1.5;
    ctx.fillRect(broomStartX - 8, broomY - 4, 8, 8);
    ctx.strokeRect(broomStartX - 8, broomY - 4, 8, 8);

    // Dynamic Plasma Flame Thruster Exhaust
    const flamePulse = (Math.sin(this.catAnimFrame * 12) * 4) + (this.catVelocity < 0 ? 10 : 6);
    const flameGrad = ctx.createLinearGradient(broomStartX - 8, broomY, broomStartX - 8 - flamePulse * 1.6, broomY);
    flameGrad.addColorStop(0, '#fef08a');
    flameGrad.addColorStop(0.3, '#f97316');
    flameGrad.addColorStop(0.7, '#ef4444');
    flameGrad.addColorStop(1, 'transparent');

    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(broomStartX - 8, broomY - 3);
    ctx.lineTo(broomStartX - 12 - flamePulse * 1.5, broomY);
    ctx.lineTo(broomStartX - 8, broomY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Curly Monkey Tail Swishing in Wind
    const tailWave = Math.sin(this.catAnimFrame * 4) * 5;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-20, -6 + tailWave, -18, -14 + tailWave * 0.6);
    ctx.stroke();
    // Tail puff tip
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(-18, -14 + tailWave * 0.6, 3, 0, Math.PI * 2);
    ctx.fill();

    // 4. Ape Body (Cyber Hoodie / Bomber Jacket)
    const bodyX = -9;
    const bodyY = -6;
    const bodyW = 18;
    const bodyH = 14;

    ctx.fillStyle = '#1e1b4b'; // Cyber Indigo Hoodie
    ctx.fillRect(bodyX, bodyY, bodyW, bodyH);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bodyX, bodyY, bodyW, bodyH);

    // Neon Cyber Stripes / Zipper
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(bodyX + bodyW / 2 - 1, bodyY, 2, bodyH);

    // 5. Ape Head & Face
    const headX = bodyX + 6;
    const headY = bodyY - 13;
    const headW = 16;
    const headH = 15;

    // Ape Fur / Cranium
    ctx.fillStyle = '#78350f';
    ctx.fillRect(headX, headY, headW, headH);
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(headX, headY, headW, headH);

    // Ape Ears
    ctx.fillStyle = '#78350f';
    ctx.fillRect(headX - 4, headY + 3, 4, 6);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(headX - 3, headY + 4, 2, 4);

    // Golden Cyber Hoop Earring on ear
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(headX - 3, headY + 9, 2.5, 0, Math.PI);
    ctx.stroke();

    // Ape Snout (Muzzle)
    const snoutX = headX + 7;
    const snoutY = headY + 6;
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(snoutX, snoutY, 8, 8);
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(snoutX, snoutY, 8, 8);

    // Gold Tooth & Bored Smirk
    ctx.fillStyle = '#000000';
    ctx.fillRect(snoutX + 2, snoutY + 5, 5, 1.5);
    ctx.fillStyle = '#facc15'; // Gold Tooth
    ctx.fillRect(snoutX + 4, snoutY + 4.5, 2, 2);

    // Nostrils
    ctx.fillStyle = '#78350f';
    ctx.fillRect(snoutX + 3, snoutY + 2, 1.5, 1.5);
    ctx.fillRect(snoutX + 6, snoutY + 2, 1.5, 1.5);

    // 6. Cool Cyber Glasses / NFT Visor
    const glassesX = headX + 4;
    const glassesY = headY + 2;
    const glassesGrad = ctx.createLinearGradient(glassesX, glassesY, glassesX + 11, glassesY + 4);
    glassesGrad.addColorStop(0, '#06b6d4');
    glassesGrad.addColorStop(1, '#ec4899');

    ctx.fillStyle = glassesGrad;
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 6;
    ctx.fillRect(glassesX, glassesY, 11, 4.5);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(glassesX, glassesY, 11, 4.5);

    // Visor Glint Reflection
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(glassesX + 1, glassesY + 0.5, 2, 1.5);
    ctx.fillRect(glassesX + 7, glassesY + 0.5, 2, 1.5);

    // 7. Wizard Cap with Glowing Neon Star
    ctx.fillStyle = '#4338ca'; // Wizard Indigo Blue
    ctx.beginPath();
    ctx.moveTo(headX - 2, headY);
    ctx.lineTo(headX + 17, headY);
    ctx.lineTo(headX + 5, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Star on Hat
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(headX + 6, headY - 5, 2, 0, Math.PI * 2);
    ctx.fill();

    // 8. Ape Paws Grasping the Broom
    const pawBob = Math.sin(this.catAnimFrame * 4) * 1.5;
    ctx.fillStyle = '#b45309';
    // Front paw on broom
    ctx.fillRect(1, broomY - 4 + pawBob, 5, 4);
    ctx.strokeStyle = '#000000';
    ctx.strokeRect(1, broomY - 4 + pawBob, 5, 4);

    // Back paw
    ctx.fillRect(-6, broomY - 3 - pawBob, 5, 4);
    ctx.strokeRect(-6, broomY - 3 - pawBob, 5, 4);

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (let p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;

      if (p.type === 'confetti' && p.rotation !== undefined) {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D) {
    for (let ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.fillStyle = ft.color;
      ctx.font = `900 ${Math.floor(ft.fontSize * ft.scale)}px 'Orbitron', 'Press Start 2P', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private renderHyperdriveBorder(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();
    const borderPulse = Math.sin(this.catAnimFrame * 6) * 0.3 + 0.5;
    ctx.strokeStyle = this.currentTheme.accent;
    ctx.lineWidth = 4 * borderPulse;
    ctx.strokeRect(0, 0, width, height);

    // Vignette
    const vigGrad = ctx.createRadialGradient(width / 2, height / 2, width * 0.3, width / 2, height / 2, width * 0.65);
    vigGrad.addColorStop(0, 'transparent');
    vigGrad.addColorStop(1, 'rgba(236, 72, 153, 0.15)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
