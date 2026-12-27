import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface CosmicBackdropProps {
  /** Optional controlled dark-mode flag. Falls back to observing `<html class="dark">`. */
  isDark?: boolean;
  /**
   * - `'page'`: Fixed full-viewport backdrop behind the entire site.
   * - `'hero-light'`: Dedicated cosmic starry sky layer strictly for the dark zenith of HeroSection in Light Mode.
   */
  variant?: 'page' | 'hero-light';
  className?: string;
}

interface StarParticle {
  /** Normalized position [0, 1] so resize keeps uniform distribution */
  nx: number;
  ny: number;
  /** 0 = far, 1 = mid, 2 = near/bright */
  tier: 0 | 1 | 2;
  radius: number;
  color: string;
  baseAlpha: number;
  twinkleAmp: number;
  twinkleSpeed: number;
  phase: number;
  driftX: number;
  driftY: number;
  parallax: number;
  isCrossStar: boolean;
  /** Gravitational displacement & spiral velocity caused by Gargantua Black Hole */
  bhOffsetX: number;
  bhOffsetY: number;
  bhVx: number;
  bhVy: number;
  bhVisibility: number;
  bhSwallowed: boolean;
  bhRespawnFade: number;
}

interface LightSparkleParticle {
  nx: number;
  ny: number;
  radius: number;
  color: string;
  baseAlpha: number;
  speed: number;
  phase: number;
  driftX: number;
  driftY: number;
  isDiamond: boolean;
}

interface ShootingStar {
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  length: number;
  elapsed: number;
  duration: number;
}

interface ShowerMeteor {
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  length: number;
  width: number;
  delay: number;
  elapsed: number;
  duration: number;
  brightness: number;
  tintRgb: readonly [number, number, number];
  intensity: number;
}

interface MeteorShowerEventDetail {
  count: number;
  handled: boolean;
}

interface CosmicActionEventDetail {
  handled: boolean;
}

interface BolidePoint {
  x: number;
  y: number;
}

interface GreatBolide {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSpeed: number;
  coreRadius: number;
  bloomRadius: number;
  tailLength: number;
  elapsed: number;
  duration: number;
  intensity: number;
  sparkAccumulator: number;
  sparkInterval: number;
  sparksSpawned: number;
  maxSparks: number;
  trail: BolidePoint[];
}

interface BolideSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  colorRgb: readonly [number, number, number];
  elapsed: number;
  duration: number;
  baseAlpha: number;
  twinklePhase: number;
}

interface AccretionFilament {
  /** Normalized radial band inside the accretion disk [0..1] */
  orbitFrac: number;
  angleOffset: number;
  arcLength: number;
  /** Keplerian angular speed multiplier (inner bands orbit faster) */
  speed: number;
  width: number;
  colorRgb: readonly [number, number, number];
  alpha: number;
}

interface BlackHoleState {
  nx: number;
  ny: number;
  maxRadius: number;
  tiltRad: number;
  elapsed: number;
  holdEndMs: number;
  totalMs: number;
  spinAngle: number;
  pulseEnergy: number;
  intensity: number;
  isLightGhost: boolean;
  filaments: AccretionFilament[];
}

interface CosmicBadgeState {
  id: number;
  label: string;
  durationMs: number;
  accentColor: string;
}

const TWO_PI = Math.PI * 2;
const METEOR_SHOWER_EVENT = 'bwan:meteor-shower';
const GREAT_BOLIDE_EVENT = 'bwan:great-bolide';
const BLACK_HOLE_EVENT = 'bwan:black-hole';

const SHOWER_STAGGER_WINDOW_MS = 3200;
const SHOWER_BADGE_DURATION_MS = 2800;
const BOLIDE_BADGE_DURATION_MS = 2600;
const BLACK_HOLE_BADGE_DURATION_MS = 2800;

const EASTER_EGG_COOLDOWN_MS = 1200;
const BOLIDE_COOLDOWN_MS = 650;
const BLACK_HOLE_COOLDOWN_MS = 350;

const NATURAL_BOLIDE_MIN_MS = 32000;
const NATURAL_BOLIDE_SPAN_MS = 16000; // 32–48s

const BLACK_HOLE_OPEN_MS = 900;
const BLACK_HOLE_HOLD_MS = 5500;
const BLACK_HOLE_CLOSE_MS = 1100;
const BLACK_HOLE_INFLUENCE_RADIUS = 360;
const BLACK_HOLE_TILT_RAD = (-18 * Math.PI) / 180;

const BOLIDE_SPARK_PALETTE: readonly (readonly [number, number, number])[] = [
  [255, 255, 255], // bright white
  [255, 255, 255],
  [196, 181, 253], // soft violet
  [139, 133, 255], // BWAN cosmic purple
  [254, 240, 138], // pale gold ember
  [254, 249, 195], // warm pale starlight
  [186, 230, 253], // crisp ice blue
];

const ACCRETION_FILAMENT_PALETTE: readonly (readonly [number, number, number])[] = [
  [255, 255, 255], // #FFFFFF
  [186, 230, 253], // #BAE6FD
  [196, 181, 253], // #C4B5FD
  [139, 92, 246], // #8B5CF6
  [79, 70, 229], // #4F46E5
];

// Reusable single-threaded scratch buffers for zero per-frame GC in tapered cone rendering
const coneLeftX: number[] = [];
const coneLeftY: number[] = [];
const coneRightX: number[] = [];
const coneRightY: number[] = [];
const tailSampleX: number[] = [];
const tailSampleY: number[] = [];
const tailSampleDist: number[] = [];

const SHOWER_TINT_PALETTE: readonly (readonly [number, number, number])[] = [
  [255, 255, 255], // #FFFFFF bright white
  [255, 255, 255], // #FFFFFF weighted slightly higher for natural starlight crispness
  [196, 181, 253], // #C4B5FD soft lavender
  [186, 230, 253], // #BAE6FD ice blue
];

const NON_BACKGROUND_DBLCLICK_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  'option',
  'label',
  'summary',
  'details',
  'form',
  'table',
  'article',
  'nav',
  'header',
  'footer',
  'pre',
  'code',
  'img',
  'video',
  'audio',
  'iframe',
  'canvas',
  'svg',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'li',
  'blockquote',
  '[role="button"]',
  '[role="switch"]',
  '[role="link"]',
  '[role="dialog"]',
  '[role="menu"]',
  '[role="tab"]',
  '[role="tablist"]',
  '[role="textbox"]',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '.google-one-tonal-card',
  '.google-one-subcard',
  '.google-one-subcard-pill',
  '.google-one-chem-btn',
  '[class*="rounded-xl"]',
  '[class*="rounded-2xl"]',
  '[class*="rounded-3xl"]',
  '[class*="rounded-full"]',
].join(', ');

const STAR_COLORS = [
  '#FFFFFF',
  '#FFFFFF',
  '#FFFFFF',
  '#FFFFFF',
  '#FFFFFF',
  '#C4B5FD',
  '#C4B5FD',
  '#BAE6FD',
  '#BAE6FD',
  '#FEF08A',
] as const;

const LIGHT_SPARKLE_COLORS = [
  '#8B85FF',
  '#A78BFA',
  '#F59E0B',
  '#38BDF8',
] as const;

/** Deterministic PRNG (Mulberry32) so star layout feels organically balanced without clumping */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateStarfield(count: number, seed: number, crossCount: number): StarParticle[] {
  const rand = createSeededRandom(seed);
  const stars: StarParticle[] = [];

  for (let i = 0; i < count; i++) {
    const roll = rand();
    let tier: 0 | 1 | 2;
    let radius: number;
    let baseAlpha: number;
    let parallax: number;
    let driftScale: number;

    if (roll < 0.62) {
      tier = 0;
      radius = 0.6 + rand() * 0.45;
      baseAlpha = 0.32 + rand() * 0.3;
      parallax = 0.016;
      driftScale = 0.0000045;
    } else if (roll < 0.9) {
      tier = 1;
      radius = 1.05 + rand() * 0.5;
      baseAlpha = 0.48 + rand() * 0.34;
      parallax = 0.038;
      driftScale = 0.0000075;
    } else {
      tier = 2;
      radius = 1.55 + rand() * 0.65;
      baseAlpha = 0.68 + rand() * 0.28;
      parallax = 0.068;
      driftScale = 0.000011;
    }

    const color = STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)];
    const driftAngle = -Math.PI * 0.65 + (rand() - 0.5) * 0.85;

    stars.push({
      nx: rand(),
      ny: rand(),
      tier,
      radius,
      color,
      baseAlpha,
      twinkleAmp: 0.2 + rand() * 0.35,
      twinkleSpeed: 0.42 + rand() * 0.95,
      phase: rand() * Math.PI * 2,
      driftX: Math.cos(driftAngle) * driftScale,
      driftY: Math.sin(driftAngle) * driftScale,
      parallax,
      isCrossStar: false,
      bhOffsetX: 0,
      bhOffsetY: 0,
      bhVx: 0,
      bhVy: 0,
      bhVisibility: 1,
      bhSwallowed: false,
      bhRespawnFade: 1,
    });
  }

  // Pick the largest stars (~8) for delicate 4-point astronomical diffraction gleams
  const sortedIndices = stars
    .map((s, idx) => ({ idx, r: s.radius }))
    .sort((a, b) => b.r - a.r)
    .slice(0, crossCount);

  for (const entry of sortedIndices) {
    stars[entry.idx].isCrossStar = true;
    stars[entry.idx].radius = Math.max(stars[entry.idx].radius, 1.75);
    stars[entry.idx].baseAlpha = Math.max(stars[entry.idx].baseAlpha, 0.78);
  }

  return stars;
}

function generateLightSparkles(count: number, seed: number): LightSparkleParticle[] {
  const rand = createSeededRandom(seed);
  const sparkles: LightSparkleParticle[] = [];

  for (let i = 0; i < count; i++) {
    sparkles.push({
      nx: rand(),
      ny: rand(),
      radius: 0.8 + rand() * 0.9,
      color: LIGHT_SPARKLE_COLORS[Math.floor(rand() * LIGHT_SPARKLE_COLORS.length)],
      baseAlpha: 0.08 + rand() * 0.14,
      speed: 0.5 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      driftX: (rand() - 0.5) * 0.000005,
      driftY: -0.000004 - rand() * 0.000006,
      isDiamond: i % 3 === 0,
    });
  }

  return sparkles;
}

function readDocumentDarkClass(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function randomIntInclusive(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(
    target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')
  );
}

function isEmptyBackgroundTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(NON_BACKGROUND_DBLCLICK_SELECTOR)) return false;
  const selection = typeof window !== 'undefined' ? window.getSelection() : null;
  if (selection && selection.toString().trim().length > 0) return false;
  return true;
}

function createMeteorShowerBatch(
  width: number,
  height: number,
  count: number,
  isHeroSky: boolean,
  intensity: number
): ShowerMeteor[] {
  const safeCount = Math.max(1, count);
  // Consistent parallel radiant angle (~28°–35°) across the whole shower
  const baseAngleDeg = 28 + Math.random() * 7;
  const dirX = Math.random() > 0.35 ? 1 : -1;

  // Stratified horizontal lanes shuffled so streaks distribute evenly across the sky
  const laneOrder = Array.from({ length: safeCount }, (_, idx) => idx);
  for (let i = laneOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = laneOrder[i];
    laneOrder[i] = laneOrder[j];
    laneOrder[j] = tmp;
  }

  const xMin = dirX === 1 ? -0.04 : 0.16;
  const xSpan = 0.88;
  const maxYFrac = isHeroSky ? 0.34 : 0.56;
  const baseTravel = isHeroSky
    ? Math.min(Math.max(width * 0.24, 175), 360)
    : Math.min(Math.max(width * 0.3, 220), 470);
  const maxLength = width * (isHeroSky ? 0.32 : 0.36);

  const batch: ShowerMeteor[] = [];
  for (let i = 0; i < safeCount; i++) {
    const lane = laneOrder[i];
    const laneNorm = (lane + 0.18 + Math.random() * 0.64) / safeCount;
    const startX = width * (xMin + laneNorm * xSpan);
    const startY = height * (-0.03 + Math.random() * maxYFrac);

    const angleRad = ((baseAngleDeg + (Math.random() - 0.5) * 2.2) * Math.PI) / 180;
    const travelDistance = baseTravel * (0.76 + Math.random() * 0.48);
    const duration = 680 + Math.random() * 440;
    const vx = (Math.cos(angleRad) * travelDistance * dirX) / duration;
    const vy = (Math.sin(angleRad) * travelDistance) / duration;

    // Immediate opening streak, then staggered organically across ~3.2s
    let delay: number;
    if (i === 0) {
      delay = 0;
    } else if (i === 1) {
      delay = 85 + Math.random() * 140;
    } else {
      const remaining = Math.max(1, safeCount - 2);
      const step = (SHOWER_STAGGER_WINDOW_MS - 220) / remaining;
      const jitter = (Math.random() - 0.5) * step * 0.72;
      delay = Math.max(130, Math.min(SHOWER_STAGGER_WINDOW_MS, 220 + (i - 2) * step + jitter));
    }

    const rawLength = isHeroSky ? 85 + Math.random() * 85 : 108 + Math.random() * 116;
    const tintRgb = SHOWER_TINT_PALETTE[Math.floor(Math.random() * SHOWER_TINT_PALETTE.length)];

    batch.push({
      startX,
      startY,
      vx,
      vy,
      length: Math.min(rawLength, Math.max(76, maxLength)),
      width: 0.95 + Math.random() * 0.85,
      delay,
      elapsed: 0,
      duration,
      brightness: 0.64 + Math.random() * 0.36,
      tintRgb,
      intensity,
    });
  }

  return batch;
}

function spawnShootingStar(width: number, height: number, isHeroSky: boolean): ShootingStar {
  const goesRight = Math.random() > 0.35;
  const startX = goesRight
    ? width * (0.08 + Math.random() * 0.54)
    : width * (0.38 + Math.random() * 0.54);
  const startY = isHeroSky
    ? height * (0.06 + Math.random() * 0.32)
    : height * (0.05 + Math.random() * 0.34);

  // Crisp diagonal angle (~20°–32° downward)
  const tiltRad = ((20 + Math.random() * 12) * Math.PI) / 180;
  const travelDistance = Math.min(width * 0.28, 175 + Math.random() * 115);
  const duration = 660 + Math.random() * 100; // ~700ms

  const dirX = goesRight ? 1 : -1;
  const vx = (Math.cos(tiltRad) * travelDistance * dirX) / duration;
  const vy = (Math.sin(tiltRad) * travelDistance) / duration;

  return {
    startX,
    startY,
    vx,
    vy,
    length: 72 + Math.random() * 44,
    elapsed: 0,
    duration,
  };
}

function drawFourPointGleam(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  armLength: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.65;
  ctx.lineCap = 'round';

  // Horizontal ray
  const hGrad = ctx.createLinearGradient(x - armLength, y, x + armLength, y);
  hGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.5, color);
  hGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = hGrad;
  ctx.beginPath();
  ctx.moveTo(x - armLength, y);
  ctx.lineTo(x + armLength, y);
  ctx.stroke();

  // Vertical ray
  const vGrad = ctx.createLinearGradient(x, y - armLength, x, y + armLength);
  vGrad.addColorStop(0, 'rgba(255,255,255,0)');
  vGrad.addColorStop(0.5, color);
  vGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = vGrad;
  ctx.beginPath();
  ctx.moveTo(x, y - armLength);
  ctx.lineTo(x, y + armLength);
  ctx.stroke();

  // Soft pinpoint core halo
  const halo = ctx.createRadialGradient(x, y, 0, x, y, armLength * 0.52);
  halo.addColorStop(0, color);
  halo.addColorStop(0.35, 'rgba(196, 181, 253, 0.25)');
  halo.addColorStop(1, 'rgba(196, 181, 253, 0)');
  ctx.globalAlpha = alpha * 0.55;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, armLength * 0.52, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShootingStar(ctx: CanvasRenderingContext2D, star: ShootingStar) {
  const progress = Math.min(1, star.elapsed / star.duration);
  // Ease-out glide for crisp, natural deceleration
  const eased = 1 - Math.pow(1 - progress, 2.2);

  const headX = star.startX + star.vx * star.duration * eased;
  const headY = star.startY + star.vy * star.duration * eased;

  const speed = Math.hypot(star.vx, star.vy) || 1;
  const ux = star.vx / speed;
  const uy = star.vy / speed;

  // Tail grows swiftly on entry, shrinks gently at fadeout
  const tailScale = Math.sin(Math.min(1, progress * 1.15) * Math.PI);
  const currentTail = star.length * (0.45 + 0.55 * tailScale);

  const tailX = headX - ux * currentTail;
  const tailY = headY - uy * currentTail;

  // Smooth fade-in (first 16%) and fade-out (last 34%)
  let alpha = 1;
  if (progress < 0.16) {
    alpha = progress / 0.16;
  } else if (progress > 0.66) {
    alpha = (1 - progress) / 0.34;
  }
  alpha = Math.max(0, Math.min(1, alpha));

  ctx.save();

  // Ultra-fine glowing streak: White -> #8B85FF -> Transparent
  const grad = ctx.createLinearGradient(headX, headY, tailX, tailY);
  grad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * alpha})`);
  grad.addColorStop(0.24, `rgba(196, 181, 253, ${0.84 * alpha})`);
  grad.addColorStop(0.55, `rgba(139, 133, 255, ${0.46 * alpha})`);
  grad.addColorStop(1, 'rgba(139, 133, 255, 0)');

  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.lineTo(headX, headY);
  ctx.stroke();

  // Subtle ambient violet bloom around the meteor head
  const headHalo = ctx.createRadialGradient(headX, headY, 0, headX, headY, 7.5);
  headHalo.addColorStop(0, `rgba(255, 255, 255, ${0.92 * alpha})`);
  headHalo.addColorStop(0.38, `rgba(139, 133, 255, ${0.45 * alpha})`);
  headHalo.addColorStop(1, 'rgba(139, 133, 255, 0)');
  ctx.fillStyle = headHalo;
  ctx.beginPath();
  ctx.arc(headX, headY, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp bright meteor tip
  ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
  ctx.beginPath();
  ctx.arc(headX, headY, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShowerMeteor(ctx: CanvasRenderingContext2D, meteor: ShowerMeteor) {
  const activeElapsed = meteor.elapsed - meteor.delay;
  if (activeElapsed <= 0 || activeElapsed >= meteor.duration) return;

  const progress = activeElapsed / meteor.duration;
  const eased = 1 - Math.pow(1 - progress, 1.75);

  const headX = meteor.startX + meteor.vx * meteor.duration * eased;
  const headY = meteor.startY + meteor.vy * meteor.duration * eased;

  const speed = Math.hypot(meteor.vx, meteor.vy) || 1;
  const ux = meteor.vx / speed;
  const uy = meteor.vy / speed;

  const tailWave = Math.sin(Math.pow(progress, 0.72) * Math.PI);
  const currentTail = meteor.length * (0.28 + 0.72 * tailWave);
  const tailX = headX - ux * currentTail;
  const tailY = headY - uy * currentTail;

  let alpha = 1;
  if (progress < 0.14) {
    alpha = progress / 0.14;
  } else if (progress > 0.58) {
    alpha = (1 - progress) / 0.42;
  }
  alpha = Math.max(0, Math.min(1, alpha)) * meteor.brightness * meteor.intensity;
  if (alpha <= 0.005) return;

  const [r, g, b] = meteor.tintRgb;
  ctx.save();
  ctx.lineCap = 'round';

  // Soft outer ionized trail haze
  const glowGrad = ctx.createLinearGradient(headX, headY, tailX, tailY);
  glowGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.3 * alpha})`);
  glowGrad.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, ${0.12 * alpha})`);
  glowGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.strokeStyle = glowGrad;
  ctx.lineWidth = meteor.width * 2.5;
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.lineTo(headX, headY);
  ctx.stroke();

  // Crisp luminous meteor core trail fading cleanly into night sky
  const coreGrad = ctx.createLinearGradient(headX, headY, tailX, tailY);
  coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * alpha})`);
  coreGrad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, ${0.86 * alpha})`);
  coreGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.34 * alpha})`);
  coreGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.strokeStyle = coreGrad;
  ctx.lineWidth = meteor.width;
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.lineTo(headX, headY);
  ctx.stroke();

  // Delicate luminous head aura
  const haloRadius = 4.2 + meteor.width * 2.2;
  const headHalo = ctx.createRadialGradient(headX, headY, 0, headX, headY, haloRadius);
  headHalo.addColorStop(0, `rgba(255, 255, 255, ${0.9 * alpha})`);
  headHalo.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${0.42 * alpha})`);
  headHalo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = headHalo;
  ctx.beginPath();
  ctx.arc(headX, headY, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  // Pinpoint bright tip
  ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.05)})`;
  ctx.beginPath();
  ctx.arc(headX, headY, 0.8 + meteor.width * 0.36, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

interface BlackHoleMetrics {
  cx: number;
  cy: number;
  scale: number;
  opacity: number;
  horizonRadius: number;
  gravityStrength: number;
  closeProgress: number;
  collapseFlash: number;
  flashT: number;
}

function createAccretionFilaments(seed: number): AccretionFilament[] {
  const rand = createSeededRandom(seed);
  const filaments: AccretionFilament[] = [];
  const count = 34;

  for (let i = 0; i < count; i++) {
    const orbitFrac = 0.04 + Math.pow(rand(), 1.15) * 0.92;
    // Inner orbits spin faster (Keplerian differential shear)
    const speed = 1.65 / Math.pow(0.42 + orbitFrac, 0.72);
    const paletteIdx =
      orbitFrac < 0.22
        ? Math.floor(rand() * 2) // hot white / ice blue near ISCO
        : orbitFrac < 0.56
          ? 1 + Math.floor(rand() * 3) // cyan / lavender / violet mid disk
          : 3 + Math.floor(rand() * 2); // violet / indigo outer disk

    filaments.push({
      orbitFrac,
      angleOffset: rand() * TWO_PI,
      arcLength: 0.42 + rand() * 0.92,
      speed,
      width: (2.6 + rand() * 4.8) * (1.14 - orbitFrac * 0.42),
      colorRgb: ACCRETION_FILAMENT_PALETTE[paletteIdx],
      alpha: (0.42 + rand() * 0.46) * (1.08 - orbitFrac * 0.45),
    });
  }

  return filaments;
}

function createBlackHoleState(
  width: number,
  height: number,
  isHeroSky: boolean,
  intensity: number,
  isLightGhost: boolean
): BlackHoleState {
  const minDim = Math.min(width, height);
  const maxRadius = isHeroSky
    ? Math.max(40, Math.min(48, Math.round(minDim * 0.068)))
    : Math.max(44, Math.min(56, Math.round(minDim * 0.056)));

  const holdEndMs = BLACK_HOLE_OPEN_MS + BLACK_HOLE_HOLD_MS;

  return {
    nx: 0.75,
    ny: isHeroSky ? 0.34 : 0.38,
    maxRadius,
    tiltRad: BLACK_HOLE_TILT_RAD,
    elapsed: 0,
    holdEndMs,
    totalMs: holdEndMs + BLACK_HOLE_CLOSE_MS,
    spinAngle: 0,
    pulseEnergy: 0.65,
    intensity,
    isLightGhost,
    filaments: createAccretionFilaments((Date.now() & 0xfffffff) ^ 0x51a7b01e),
  };
}

function extendBlackHoleState(bh: BlackHoleState): void {
  if (bh.elapsed < bh.holdEndMs) {
    // Still opening or holding: smoothly extend remaining hold window to a fresh 5.5s
    bh.holdEndMs = Math.max(bh.holdEndMs, bh.elapsed + BLACK_HOLE_HOLD_MS);
    bh.totalMs = bh.holdEndMs + BLACK_HOLE_CLOSE_MS;
    bh.pulseEnergy = 1;
    return;
  }

  // Currently collapsing: smoothly reverse back into opening curve at matching scale
  const closeProgress = Math.max(
    0,
    Math.min(1, (bh.elapsed - bh.holdEndMs) / BLACK_HOLE_CLOSE_MS)
  );
  const currentScale = Math.max(0, Math.pow(1 - closeProgress, 2.2));
  const clampedScale = Math.min(0.999, currentScale);
  const openProgress = 1 - Math.cbrt(1 - clampedScale);

  bh.elapsed = openProgress * BLACK_HOLE_OPEN_MS;
  bh.holdEndMs = BLACK_HOLE_OPEN_MS + BLACK_HOLE_HOLD_MS;
  bh.totalMs = bh.holdEndMs + BLACK_HOLE_CLOSE_MS;
  bh.pulseEnergy = 1;
}

function getBlackHoleMetrics(
  bh: BlackHoleState,
  width: number,
  height: number
): BlackHoleMetrics {
  const cx = Math.min(bh.nx * width, Math.max(width * 0.5, width - bh.maxRadius * 3.05));
  const cy = bh.ny * height;

  let scale = 1;
  let opacity = 1;
  let closeProgress = 0;
  let collapseFlash = 0;
  let flashT = 0;

  if (bh.elapsed < BLACK_HOLE_OPEN_MS) {
    const p = Math.max(0, Math.min(1, bh.elapsed / BLACK_HOLE_OPEN_MS));
    scale = 1 - Math.pow(1 - p, 3);
    opacity = Math.min(1, p * 1.45);
  } else if (bh.elapsed < bh.holdEndMs) {
    scale = 1 + Math.sin(bh.elapsed * 0.0024) * 0.014 + bh.pulseEnergy * 0.045;
    opacity = 1;
  } else {
    closeProgress = Math.max(
      0,
      Math.min(1, (bh.elapsed - bh.holdEndMs) / BLACK_HOLE_CLOSE_MS)
    );
    scale = Math.max(0, Math.pow(1 - closeProgress, 2.2));
    opacity = Math.max(0, 1 - Math.pow(closeProgress, 1.55));
    flashT = Math.max(0, Math.min(1, (closeProgress - 0.22) / 0.78));
    if (flashT > 0 && flashT < 1) {
      collapseFlash = Math.sin(flashT * Math.PI) * Math.pow(1 - flashT, 0.52);
    }
  }

  return {
    cx,
    cy,
    scale,
    opacity,
    horizonRadius: bh.maxRadius * scale,
    gravityStrength: Math.max(0, Math.min(1.15, scale * opacity)),
    closeProgress,
    collapseFlash,
    flashT,
  };
}

function resetStarsGravity(stars: StarParticle[] | null): void {
  if (!stars) return;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    s.bhOffsetX = 0;
    s.bhOffsetY = 0;
    s.bhVx = 0;
    s.bhVy = 0;
    s.bhVisibility = 1;
    s.bhSwallowed = false;
    s.bhRespawnFade = 1;
  }
}

function respawnStarAtEdge(
  star: StarParticle,
  width: number,
  height: number,
  timeMs: number,
  scrollOffset: number
): void {
  const edge = Math.floor(Math.random() * 4);
  let targetX: number;
  let targetY: number;

  if (edge === 0) {
    targetX = Math.random() * width;
    targetY = (0.01 + Math.random() * 0.05) * height;
  } else if (edge === 1) {
    targetX = (0.94 + Math.random() * 0.05) * width;
    targetY = Math.random() * height;
  } else if (edge === 2) {
    targetX = Math.random() * width;
    targetY = (0.94 + Math.random() * 0.05) * height;
  } else {
    targetX = (0.01 + Math.random() * 0.05) * width;
    targetY = Math.random() * height;
  }

  const nxRaw = targetX / width - star.driftX * timeMs;
  const nyRaw = (targetY + scrollOffset * star.parallax) / height - star.driftY * timeMs;
  star.nx = ((nxRaw % 1) + 1) % 1;
  star.ny = ((nyRaw % 1) + 1) % 1;
  star.bhOffsetX = 0;
  star.bhOffsetY = 0;
  star.bhVx = 0;
  star.bhVy = 0;
  star.bhSwallowed = false;
  star.bhVisibility = 1;
  star.bhRespawnFade = 0;
}

/**
 * Applies smooth orbital-spiral gravitational physics to stars within 360px of Gargantua.
 * Returns true while any star still has active displacement, swirl, or respawn fade.
 */
function stepStarGravity(
  stars: StarParticle[],
  bh: BlackHoleState | null,
  dt: number,
  timeMs: number,
  scrollOffset: number,
  width: number,
  height: number
): boolean {
  const metrics = bh && !bh.isLightGhost ? getBlackHoleMetrics(bh, width, height) : null;
  const pullActive = metrics !== null && metrics.gravityStrength > 0.04 && metrics.closeProgress < 0.65;
  const shouldRespawnSwallowed = metrics === null || metrics.closeProgress >= 0.65;

  const frameFactor = dt / 16.6667;
  const activeDrag = Math.pow(0.955, frameFactor);
  const relaxDecay = Math.pow(0.915, frameFactor);
  const maxSpeed = 0.46;

  let anyPerturbed = false;

  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];

    if (star.bhSwallowed) {
      if (shouldRespawnSwallowed) {
        respawnStarAtEdge(star, width, height, timeMs, scrollOffset);
        anyPerturbed = true;
      } else {
        star.bhVisibility = Math.max(0, star.bhVisibility - dt * 0.0085);
        star.bhVx *= activeDrag;
        star.bhVy *= activeDrag;
        anyPerturbed = true;
      }
      continue;
    }

    if (star.bhRespawnFade < 1) {
      star.bhRespawnFade = Math.min(1, star.bhRespawnFade + dt / 1400);
      if (star.bhRespawnFade < 1) anyPerturbed = true;
    }

    if (pullActive && metrics) {
      const rawX = (star.nx + star.driftX * timeMs) * width;
      const rawY = (star.ny + star.driftY * timeMs) * height - scrollOffset * star.parallax;
      const homeX = ((rawX % width) + width) % width;
      const homeY = ((rawY % height) + height) % height;

      const curX = homeX + star.bhOffsetX;
      const curY = homeY + star.bhOffsetY;

      const dx = metrics.cx - curX;
      const dy = metrics.cy - curY;
      const dist = Math.hypot(dx, dy);

      if (dist < Math.max(12, metrics.horizonRadius * 0.96)) {
        star.bhSwallowed = true;
        star.bhVisibility = Math.min(star.bhVisibility, 0.35);
        anyPerturbed = true;
        continue;
      }

      if (dist < BLACK_HOLE_INFLUENCE_RADIUS) {
        const proximity = 1 - dist / BLACK_HOLE_INFLUENCE_RADIUS;
        const rx = dx / (dist || 1);
        const ry = dy / (dist || 1);
        // Tangential swirl matches Gargantua's accretion disk spin direction
        const tx = -ry;
        const ty = rx;

        const aRadial = (0.00018 + 0.00145 * proximity * proximity) * metrics.gravityStrength;
        const aTangential =
          (0.00024 + 0.00162 * Math.pow(proximity, 1.45)) * metrics.gravityStrength;

        star.bhVx = (star.bhVx + (rx * aRadial + tx * aTangential) * dt) * activeDrag;
        star.bhVy = (star.bhVy + (ry * aRadial + ty * aTangential) * dt) * activeDrag;

        const speed = Math.hypot(star.bhVx, star.bhVy);
        if (speed > maxSpeed) {
          const clamp = maxSpeed / speed;
          star.bhVx *= clamp;
          star.bhVy *= clamp;
        }

        star.bhOffsetX += star.bhVx * dt;
        star.bhOffsetY += star.bhVy * dt;

        // Soft dimming right as the star grazes the photon sphere rim
        const rimThreshold = metrics.horizonRadius * 1.45;
        if (dist < rimThreshold) {
          const rimFactor = Math.max(
            0.18,
            (dist - metrics.horizonRadius * 0.96) / Math.max(1, rimThreshold - metrics.horizonRadius * 0.96)
          );
          star.bhVisibility = Math.min(1, rimFactor);
        } else if (star.bhVisibility < 1) {
          star.bhVisibility = Math.min(1, star.bhVisibility + dt * 0.004);
        }

        anyPerturbed = true;
        continue;
      }
    }

    // Outside influence or black hole closing: gently relax back to natural starfield positions
    if (
      Math.abs(star.bhOffsetX) > 0.05 ||
      Math.abs(star.bhOffsetY) > 0.05 ||
      Math.abs(star.bhVx) > 0.001 ||
      Math.abs(star.bhVy) > 0.001 ||
      star.bhVisibility < 0.995
    ) {
      star.bhVx *= relaxDecay * 0.9;
      star.bhVy *= relaxDecay * 0.9;
      star.bhOffsetX = (star.bhOffsetX + star.bhVx * dt) * relaxDecay;
      star.bhOffsetY = (star.bhOffsetY + star.bhVy * dt) * relaxDecay;
      star.bhVisibility = Math.min(1, star.bhVisibility + dt * 0.0045);

      if (
        Math.abs(star.bhOffsetX) <= 0.05 &&
        Math.abs(star.bhOffsetY) <= 0.05 &&
        Math.abs(star.bhVx) <= 0.001 &&
        Math.abs(star.bhVy) <= 0.001 &&
        star.bhVisibility >= 0.995
      ) {
        star.bhOffsetX = 0;
        star.bhOffsetY = 0;
        star.bhVx = 0;
        star.bhVy = 0;
        star.bhVisibility = 1;
      } else {
        anyPerturbed = true;
      }
    }
  }

  return anyPerturbed;
}

function strokeClippedArcSegment(
  ctx: CanvasRenderingContext2D,
  radius: number,
  a0: number,
  a1: number,
  minA: number,
  maxA: number
): void {
  const start = Math.max(a0, minA);
  const end = Math.min(a1, maxA);
  if (end <= start + 0.012) return;
  ctx.beginPath();
  ctx.arc(0, 0, radius, start, end);
  ctx.stroke();
}

function drawAccretionDiskHalf(
  ctx: CanvasRenderingContext2D,
  bh: BlackHoleState,
  horizonR: number,
  diskRx: number,
  diskScaleY: number,
  effAlpha: number,
  isFront: boolean
): void {
  const innerR = horizonR * 1.06;
  if (diskRx <= innerR + 1 || effAlpha <= 0.004) return;

  const bandStart = isFront ? 0 : Math.PI - 0.015;
  const bandEnd = isFront ? Math.PI : TWO_PI + 0.015;
  const clipMin = isFront ? 0 : Math.PI;
  const clipMax = isFront ? Math.PI : TWO_PI;

  ctx.save();
  ctx.scale(1, diskScaleY);
  ctx.globalCompositeOperation = bh.isLightGhost ? 'source-over' : 'lighter';

  // Broad luminous accretion plasma sheet (#FFFFFF -> #BAE6FD -> #8B5CF6 -> #4F46E5)
  const sheetGrad = ctx.createRadialGradient(0, 0, innerR * 0.96, 0, 0, diskRx);
  sheetGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  sheetGrad.addColorStop(0.06, `rgba(255, 255, 255, ${(isFront ? 0.88 : 0.76) * effAlpha})`);
  sheetGrad.addColorStop(0.2, `rgba(186, 230, 253, ${(isFront ? 0.72 : 0.62) * effAlpha})`);
  sheetGrad.addColorStop(0.46, `rgba(139, 92, 246, ${(isFront ? 0.48 : 0.4) * effAlpha})`);
  sheetGrad.addColorStop(0.76, `rgba(79, 70, 229, ${(isFront ? 0.22 : 0.18) * effAlpha})`);
  sheetGrad.addColorStop(1, 'rgba(79, 70, 229, 0)');

  ctx.fillStyle = sheetGrad;
  ctx.beginPath();
  ctx.arc(0, 0, diskRx, bandStart, bandEnd);
  ctx.arc(0, 0, innerR * 0.96, bandEnd, bandStart, true);
  ctx.closePath();
  ctx.fill();

  // Concentrated bright inner-mid gas core ring for crisp Gargantua contrast
  const coreOuterR = innerR + (diskRx - innerR) * 0.56;
  const innerSheet = ctx.createRadialGradient(0, 0, innerR, 0, 0, coreOuterR);
  innerSheet.addColorStop(0, `rgba(255, 255, 255, ${(isFront ? 0.78 : 0.58) * effAlpha})`);
  innerSheet.addColorStop(0.32, `rgba(186, 230, 253, ${(isFront ? 0.54 : 0.4) * effAlpha})`);
  innerSheet.addColorStop(0.72, `rgba(139, 92, 246, ${(isFront ? 0.22 : 0.16) * effAlpha})`);
  innerSheet.addColorStop(1, 'rgba(139, 92, 246, 0)');

  ctx.fillStyle = innerSheet;
  ctx.beginPath();
  ctx.arc(0, 0, coreOuterR, bandStart, bandEnd);
  ctx.arc(0, 0, innerR, bandEnd, bandStart, true);
  ctx.closePath();
  ctx.fill();

  // Rotating Keplerian plasma streaks with gentle relativistic Doppler beaming (left limb brighter)
  ctx.lineCap = 'round';
  const spanR = diskRx - innerR;
  for (let i = 0; i < bh.filaments.length; i++) {
    const fil = bh.filaments[i];
    const orbitR = innerR + fil.orbitFrac * spanR;
    const rawA0 = (fil.angleOffset + bh.spinAngle * fil.speed) % TWO_PI;
    const a0 = rawA0 < 0 ? rawA0 + TWO_PI : rawA0;
    const a1 = a0 + fil.arcLength;

    const midA = a0 + fil.arcLength * 0.5;
    const doppler = 1 + 0.22 * -Math.cos(midA);
    const alpha = Math.min(0.95, fil.alpha * doppler * (isFront ? 1 : 0.84) * effAlpha);
    if (alpha <= 0.01) continue;

    const [r, g, b] = fil.colorRgb;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.lineWidth = fil.width;

    if (a1 <= TWO_PI) {
      strokeClippedArcSegment(ctx, orbitR, a0, a1, clipMin, clipMax);
    } else {
      strokeClippedArcSegment(ctx, orbitR, a0, TWO_PI, clipMin, clipMax);
      strokeClippedArcSegment(ctx, orbitR, 0, a1 - TWO_PI, clipMin, clipMax);
    }
  }

  ctx.restore();
}

function drawBlackHole(
  ctx: CanvasRenderingContext2D,
  bh: BlackHoleState,
  width: number,
  height: number
): void {
  const metrics = getBlackHoleMetrics(bh, width, height);
  const { cx, cy, horizonRadius: R, opacity, collapseFlash, flashT } = metrics;
  const effAlpha = opacity * bh.intensity;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bh.tiltRad);

  if (R >= 1 && effAlpha > 0.005) {
    const diskRx = R * 2.85;
    const diskRy = R * 0.45;
    const diskScaleY = diskRy / diskRx;

    // Layer 1: Subtle deep-space cosmic violet aura around gravitational well
    ctx.save();
    ctx.globalCompositeOperation = bh.isLightGhost ? 'source-over' : 'lighter';
    const auraR = R * 3.4;
    const aura = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, auraR);
    aura.addColorStop(0, `rgba(139, 92, 246, ${0.15 * effAlpha})`);
    aura.addColorStop(0.42, `rgba(79, 70, 229, ${0.1 * effAlpha})`);
    aura.addColorStop(0.76, `rgba(79, 70, 229, ${0.03 * effAlpha})`);
    aura.addColorStop(1, 'rgba(79, 70, 229, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Layer 2: Upper & Lower Gravitational Lensing Halos (signature Interstellar bent light arches)
    ctx.save();
    ctx.globalCompositeOperation = bh.isLightGhost ? 'source-over' : 'lighter';

    // Upper Lensing Arch bending over the top of the Event Horizon
    ctx.save();
    ctx.beginPath();
    ctx.rect(-R * 1.9, -R * 1.9, R * 3.8, R * 2.02);
    ctx.clip();
    ctx.scale(1.04, 1.15);
    const upperHalo = ctx.createRadialGradient(0, -R * 0.04, R * 0.94, 0, -R * 0.04, R * 1.46);
    upperHalo.addColorStop(0, 'rgba(255, 255, 255, 0)');
    upperHalo.addColorStop(0.14, `rgba(255, 255, 255, ${0.82 * effAlpha})`);
    upperHalo.addColorStop(0.32, `rgba(224, 231, 255, ${0.62 * effAlpha})`);
    upperHalo.addColorStop(0.62, `rgba(139, 133, 255, ${0.28 * effAlpha})`);
    upperHalo.addColorStop(1, 'rgba(79, 70, 229, 0)');
    ctx.fillStyle = upperHalo;
    ctx.beginPath();
    ctx.arc(0, -R * 0.04, R * 1.46, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();

    // Delicate luminous upper lensing filaments synced to accretion swirl
    const upperShimmer = 0.78 + 0.22 * Math.sin(bh.spinAngle * 1.5);
    ctx.strokeStyle = `rgba(224, 231, 255, ${0.68 * upperShimmer * effAlpha})`;
    ctx.lineWidth = Math.max(1.1, R * 0.034);
    ctx.beginPath();
    ctx.arc(0, -R * 0.02, R * 1.055, Math.PI * 1.07, Math.PI * 1.93);
    ctx.stroke();

    ctx.strokeStyle = `rgba(139, 133, 255, ${0.42 * effAlpha})`;
    ctx.lineWidth = Math.max(1.8, R * 0.068);
    ctx.beginPath();
    ctx.arc(0, -R * 0.03, R * 1.13, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();

    // Lower Lensing Arch bending softly underneath the bottom of the Event Horizon
    ctx.save();
    ctx.beginPath();
    ctx.rect(-R * 1.9, -R * 0.08, R * 3.8, R * 1.9);
    ctx.clip();
    ctx.scale(1.03, 1.07);
    const lowerHalo = ctx.createRadialGradient(0, R * 0.03, R * 0.95, 0, R * 0.03, R * 1.32);
    lowerHalo.addColorStop(0, 'rgba(255, 255, 255, 0)');
    lowerHalo.addColorStop(0.16, `rgba(224, 231, 255, ${0.64 * effAlpha})`);
    lowerHalo.addColorStop(0.45, `rgba(139, 133, 255, ${0.32 * effAlpha})`);
    lowerHalo.addColorStop(0.78, `rgba(79, 70, 229, ${0.1 * effAlpha})`);
    lowerHalo.addColorStop(1, 'rgba(79, 70, 229, 0)');
    ctx.fillStyle = lowerHalo;
    ctx.beginPath();
    ctx.arc(0, R * 0.03, R * 1.32, -0.04, Math.PI + 0.04);
    ctx.fill();

    ctx.strokeStyle = `rgba(224, 231, 255, ${0.52 * effAlpha})`;
    ctx.lineWidth = Math.max(0.95, R * 0.026);
    ctx.beginPath();
    ctx.arc(0, R * 0.02, R * 1.045, Math.PI * 0.09, Math.PI * 0.91);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Layer 3: Rear half of the 3D Accretion Disk (rendered BEHIND the Event Horizon)
    drawAccretionDiskHalf(ctx, bh, R, diskRx, diskScaleY, effAlpha, false);

    // Layer 4: Event Horizon (absolute #000000 black core masking stars & rear disk)
    if (!bh.isLightGhost) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = opacity;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      // Razor-crisp Photon Ring outlining the Event Horizon silhouette
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(224, 231, 255, ${0.78 * effAlpha})`;
      ctx.lineWidth = Math.max(1, R * 0.024);
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.012, 0, TWO_PI);
      ctx.stroke();

      ctx.strokeStyle = `rgba(139, 133, 255, ${0.34 * effAlpha})`;
      ctx.lineWidth = Math.max(2.6, R * 0.085);
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.035, 0, TWO_PI);
      ctx.stroke();
      ctx.restore();
    }

    // Layer 5: Front half of the 3D Accretion Disk (slicing ACROSS the front of the black sphere)
    drawAccretionDiskHalf(ctx, bh, R, diskRx, diskScaleY, effAlpha, true);

    // Layer 6: Subtle tilted cinema anamorphic shimmer across the accretion plane
    ctx.save();
    ctx.globalCompositeOperation = bh.isLightGhost ? 'source-over' : 'lighter';
    const streakHalfW = diskRx * 1.18;
    const streakGrad = ctx.createLinearGradient(-streakHalfW, 0, streakHalfW, 0);
    streakGrad.addColorStop(0, 'rgba(139, 133, 255, 0)');
    streakGrad.addColorStop(0.24, `rgba(139, 133, 255, ${0.14 * effAlpha})`);
    streakGrad.addColorStop(0.45, `rgba(186, 230, 253, ${0.26 * effAlpha})`);
    streakGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.34 * effAlpha})`);
    streakGrad.addColorStop(0.55, `rgba(186, 230, 253, ${0.24 * effAlpha})`);
    streakGrad.addColorStop(0.76, `rgba(139, 133, 255, ${0.12 * effAlpha})`);
    streakGrad.addColorStop(1, 'rgba(139, 133, 255, 0)');
    ctx.fillStyle = streakGrad;
    ctx.beginPath();
    ctx.ellipse(0, R * 0.19, streakHalfW, Math.max(1.6, R * 0.055), 0, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  // Layer 7: Gentle violet implosion flash as Gargantua shrinks and vanishes
  if (collapseFlash > 0.005) {
    const flashAlpha = collapseFlash * bh.intensity;
    ctx.save();
    ctx.globalCompositeOperation = bh.isLightGhost ? 'source-over' : 'lighter';

    const bloomR = bh.maxRadius * (0.45 + 1.95 * flashT);
    const bloomGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, bloomR);
    bloomGrad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * flashAlpha})`);
    bloomGrad.addColorStop(0.26, `rgba(196, 181, 253, ${0.52 * flashAlpha})`);
    bloomGrad.addColorStop(0.6, `rgba(139, 133, 255, ${0.24 * flashAlpha})`);
    bloomGrad.addColorStop(1, 'rgba(139, 133, 255, 0)');
    ctx.fillStyle = bloomGrad;
    ctx.beginPath();
    ctx.arc(0, 0, bloomR, 0, TWO_PI);
    ctx.fill();

    // Soft expanding gravitational shockwave ring
    const ringR = bh.maxRadius * (0.35 + 2.25 * flashT);
    ctx.strokeStyle = `rgba(196, 181, 253, ${0.44 * flashAlpha})`;
    ctx.lineWidth = Math.max(0.8, 1.9 * (1 - flashT * 0.65));
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, TWO_PI);
    ctx.stroke();

    // Crisp singularity closing gleam
    drawFourPointGleam(
      ctx,
      0,
      0,
      bh.maxRadius * (0.6 + 0.9 * collapseFlash),
      '#E0E7FF',
      0.75 * flashAlpha
    );

    ctx.restore();
  }

  ctx.restore();
}

function spawnGreatBolide(
  width: number,
  height: number,
  isHeroSky: boolean,
  intensity: number,
  activeBlackHole: BlackHoleState | null
): GreatBolide {
  const duration = 1200 + Math.random() * 400; // 1.2s–1.6s
  const coreRadius = 3.5 + Math.random() * 1.5; // 3.5px–5px
  const bloomRadius = 18 + Math.random() * 8; // 18px–26px
  const tailLength = 260 + Math.random() * 160; // 260px–420px
  const maxSparks = randomIntInclusive(20, 35);
  const sparkInterval = (duration * 0.76) / maxSparks;

  let startX: number;
  let startY: number;
  let ux: number;
  let uy: number;
  let travelDistance: number;

  const bhMetrics =
    activeBlackHole && !activeBlackHole.isLightGhost
      ? getBlackHoleMetrics(activeBlackHole, width, height)
      : null;

  if (activeBlackHole && bhMetrics && bhMetrics.closeProgress < 0.6) {
    // Combo with Gargantua: aim cleanly through the gravitational slingshot zone
    const goesRight = Math.random() > 0.28;
    const impactParam = Math.max(
      95,
      activeBlackHole.maxRadius * (1.95 + Math.random() * 0.75)
    );
    const passAbove = bhMetrics.cy > height * 0.26 ? Math.random() > 0.34 : false;
    const aimX = bhMetrics.cx;
    const aimY = bhMetrics.cy + (passAbove ? -impactParam : impactParam);

    if (goesRight) {
      startX = width * (0.04 + Math.random() * 0.1);
      startY = Math.max(
        height * 0.06,
        Math.min(
          height * (isHeroSky ? 0.34 : 0.44),
          aimY - (passAbove ? 65 + Math.random() * 55 : 115 + Math.random() * 65)
        )
      );
    } else {
      startX = width * (0.97 + Math.random() * 0.05);
      startY = Math.max(
        height * 0.06,
        Math.min(
          height * (isHeroSky ? 0.3 : 0.38),
          aimY - (passAbove ? 42 + Math.random() * 38 : 75 + Math.random() * 50)
        )
      );
    }

    const dx = aimX - startX;
    const dy = aimY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    ux = dx / dist;
    uy = dy / dist;
    travelDistance = Math.max(width * (isHeroSky ? 1.06 : 1.18), 780);
  } else {
    // Classic sweeping diagonal across upper half of the viewport
    const goesRight = Math.random() > 0.35;
    startX = goesRight
      ? width * (-0.04 + Math.random() * 0.14)
      : width * (0.9 + Math.random() * 0.14);
    startY = height * (isHeroSky ? 0.05 + Math.random() * 0.2 : 0.05 + Math.random() * 0.23);

    const angleRad = ((14 + Math.random() * 9) * Math.PI) / 180;
    ux = Math.cos(angleRad) * (goesRight ? 1 : -1);
    uy = Math.sin(angleRad);
    travelDistance = Math.max(width * (0.86 + Math.random() * 0.16), 560);
  }

  const baseSpeed = travelDistance / duration;
  const vx = ux * baseSpeed;
  const vy = uy * baseSpeed;

  return {
    x: startX,
    y: startY,
    vx,
    vy,
    baseSpeed,
    coreRadius,
    bloomRadius,
    tailLength,
    elapsed: 0,
    duration,
    intensity,
    sparkAccumulator: 0,
    sparkInterval,
    sparksSpawned: 0,
    maxSparks,
    trail: [
      { x: startX - ux * 3, y: startY - uy * 3 },
      { x: startX, y: startY },
    ],
  };
}

function spawnBolideSpark(bolide: GreatBolide, sparks: BolideSpark[]): void {
  if (sparks.length >= 96) return;

  const speed = Math.hypot(bolide.vx, bolide.vy) || 1;
  const ux = bolide.vx / speed;
  const uy = bolide.vy / speed;
  const nx = -uy;
  const ny = ux;

  const backOffset = 4 + Math.random() * 18;
  const lateralSpread = (Math.random() - 0.5) * (bolide.coreRadius * 2.2);
  const backDrift = 0.015 + Math.random() * 0.045;
  const lateralDrift = (Math.random() - 0.5) * 0.055;

  sparks.push({
    x: bolide.x - ux * backOffset + nx * lateralSpread,
    y: bolide.y - uy * backOffset + ny * lateralSpread,
    vx: -ux * backDrift + nx * lateralDrift,
    vy: -uy * backDrift + ny * lateralDrift,
    radius: 0.75 + Math.random() * 1.15,
    colorRgb: BOLIDE_SPARK_PALETTE[Math.floor(Math.random() * BOLIDE_SPARK_PALETTE.length)],
    elapsed: 0,
    duration: 460 + Math.random() * 520,
    baseAlpha: (0.68 + Math.random() * 0.32) * bolide.intensity,
    twinklePhase: Math.random() * TWO_PI,
  });
}

function stepGreatBolides(
  bolides: GreatBolide[],
  sparks: BolideSpark[],
  bh: BlackHoleState | null,
  dt: number,
  width: number,
  height: number
): void {
  if (bolides.length === 0) return;

  const bhMetrics = bh && !bh.isLightGhost ? getBlackHoleMetrics(bh, width, height) : null;
  const slingshotRange = bh ? Math.max(480, bh.maxRadius * 9.5) : 0;

  let writeIdx = 0;
  for (let i = 0; i < bolides.length; i++) {
    const bolide = bolides[i];
    bolide.elapsed += dt;
    if (bolide.elapsed >= bolide.duration) continue;

    // Combo: Gravitational slingshot deflection around Gargantua
    if (bh && bhMetrics && bhMetrics.gravityStrength > 0.06) {
      const dx = bhMetrics.cx - bolide.x;
      const dy = bhMetrics.cy - bolide.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (dist < slingshotRange) {
        const rx = dx / dist;
        const ry = dy / dist;
        const softR = Math.max(bh.maxRadius * 1.15, 56);
        const falloff = 1 - Math.pow(dist / slingshotRange, 2);
        const accelMag =
          ((62 * bhMetrics.gravityStrength) / (dist * dist + softR * softR)) * falloff;

        bolide.vx += rx * accelMag * dt;
        bolide.vy += ry * accelMag * dt;

        // Keep comet skimming cleanly around the glowing photon sphere instead of clipping the core
        const safeOrbitR = Math.max(30, bhMetrics.horizonRadius * 1.38);
        if (dist < safeOrbitR) {
          const vRad = bolide.vx * rx + bolide.vy * ry;
          if (vRad > 0) {
            const deflect = (1 - dist / safeOrbitR) * 0.55 + 0.35;
            bolide.vx -= rx * vRad * deflect;
            bolide.vy -= ry * vRad * deflect;
          }
        }

        const speed = Math.hypot(bolide.vx, bolide.vy) || 1;
        const minSpeed = bolide.baseSpeed * 0.85;
        const maxSpeed = bolide.baseSpeed * 1.32;
        if (speed < minSpeed) {
          const s = minSpeed / speed;
          bolide.vx *= s;
          bolide.vy *= s;
        } else if (speed > maxSpeed) {
          const s = maxSpeed / speed;
          bolide.vx *= s;
          bolide.vy *= s;
        }

        if (dist < bh.maxRadius * 3.1) {
          bh.pulseEnergy = Math.max(bh.pulseEnergy, 0.42);
        }
      }
    }

    bolide.x += bolide.vx * dt;
    bolide.y += bolide.vy * dt;

    // Append current head position to path history for curved tapered cone rendering
    const lastPt = bolide.trail[bolide.trail.length - 1];
    if (!lastPt || Math.hypot(bolide.x - lastPt.x, bolide.y - lastPt.y) >= 2.5) {
      bolide.trail.push({ x: bolide.x, y: bolide.y });
      if (bolide.trail.length > 72) {
        bolide.trail.shift();
      }
    }

    // Continuous Spark Trail (20–35 embers across the flight)
    const progress = bolide.elapsed / bolide.duration;
    if (progress >= 0.04 && progress <= 0.84 && bolide.sparksSpawned < bolide.maxSparks) {
      bolide.sparkAccumulator += dt;
      while (
        bolide.sparkAccumulator >= bolide.sparkInterval &&
        bolide.sparksSpawned < bolide.maxSparks
      ) {
        bolide.sparkAccumulator -= bolide.sparkInterval;
        bolide.sparksSpawned += 1;
        spawnBolideSpark(bolide, sparks);
      }
    }

    bolides[writeIdx++] = bolide;
  }
  bolides.length = writeIdx;
}

function stepBolideSparks(
  sparks: BolideSpark[],
  bh: BlackHoleState | null,
  dt: number,
  width: number,
  height: number
): void {
  if (sparks.length === 0) return;

  const bhMetrics = bh && !bh.isLightGhost ? getBlackHoleMetrics(bh, width, height) : null;
  const damp = Math.pow(0.982, dt / 16.6667);

  let writeIdx = 0;
  for (let i = 0; i < sparks.length; i++) {
    const spark = sparks[i];
    spark.elapsed += dt;
    if (spark.elapsed >= spark.duration) continue;

    if (bhMetrics && bhMetrics.gravityStrength > 0.08) {
      const dx = bhMetrics.cx - spark.x;
      const dy = bhMetrics.cy - spark.y;
      const dist = Math.hypot(dx, dy);
      if (dist < bhMetrics.horizonRadius * 0.95) continue;
      if (dist < BLACK_HOLE_INFLUENCE_RADIUS && dist > 1) {
        const pull = (0.00055 * bhMetrics.gravityStrength) * (1 - dist / BLACK_HOLE_INFLUENCE_RADIUS);
        spark.vx += (dx / dist) * pull * dt;
        spark.vy += (dy / dist) * pull * dt;
      }
    }

    spark.vx *= damp;
    spark.vy *= damp;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    sparks[writeIdx++] = spark;
  }
  sparks.length = writeIdx;
}

function drawBolideSparks(ctx: CanvasRenderingContext2D, sparks: BolideSpark[]): void {
  if (sparks.length === 0) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < sparks.length; i++) {
    const spark = sparks[i];
    const p = spark.elapsed / spark.duration;
    const fade = p < 0.12 ? p / 0.12 : Math.pow(1 - (p - 0.12) / 0.88, 1.55);
    const shimmer = 0.72 + 0.28 * Math.sin(spark.elapsed * 0.022 + spark.twinklePhase);
    const alpha = Math.max(0, Math.min(1, fade * shimmer * spark.baseAlpha));
    if (alpha <= 0.01) continue;

    const [r, g, b] = spark.colorRgb;
    const curRadius = spark.radius * (1 - p * 0.42);

    // Tiny soft outer glow
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.34})`;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, curRadius * 2.4, 0, TWO_PI);
    ctx.fill();

    // Crisp luminous ember core
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, curRadius, 0, TWO_PI);
    ctx.fill();
  }

  ctx.restore();
}

function sampleBolideTail(trail: BolidePoint[], targetLength: number): number {
  tailSampleX.length = 0;
  tailSampleY.length = 0;
  tailSampleDist.length = 0;

  const n = trail.length;
  if (n < 2 || targetLength <= 1) return 0;

  let headX = trail[n - 1].x;
  let headY = trail[n - 1].y;
  tailSampleX.push(headX);
  tailSampleY.push(headY);
  tailSampleDist.push(0);

  let acc = 0;
  for (let i = n - 2; i >= 0; i--) {
    const px = trail[i].x;
    const py = trail[i].y;
    const segLen = Math.hypot(px - headX, py - headY);
    if (segLen < 0.01) continue;

    if (acc + segLen >= targetLength) {
      const t = (targetLength - acc) / segLen;
      tailSampleX.push(headX + (px - headX) * t);
      tailSampleY.push(headY + (py - headY) * t);
      tailSampleDist.push(targetLength);
      acc = targetLength;
      break;
    }

    acc += segLen;
    tailSampleX.push(px);
    tailSampleY.push(py);
    tailSampleDist.push(acc);
    headX = px;
    headY = py;
  }

  return acc;
}

function fillTaperedTailCone(
  ctx: CanvasRenderingContext2D,
  sampleCount: number,
  totalLength: number,
  headHalfWidth: number,
  fillStyle: CanvasGradient
): void {
  if (sampleCount < 2 || totalLength <= 1) return;

  coneLeftX.length = sampleCount;
  coneLeftY.length = sampleCount;
  coneRightX.length = sampleCount;
  coneRightY.length = sampleCount;

  for (let i = 0; i < sampleCount; i++) {
    const prevIdx = i === 0 ? 0 : i - 1;
    const nextIdx = i === sampleCount - 1 ? i : i + 1;
    const dx = tailSampleX[nextIdx] - tailSampleX[prevIdx];
    const dy = tailSampleY[nextIdx] - tailSampleY[prevIdx];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const u = Math.min(1, tailSampleDist[i] / totalLength);
    const halfW = headHalfWidth * Math.pow(1 - u, 1.38);

    coneLeftX[i] = tailSampleX[i] + nx * halfW;
    coneLeftY[i] = tailSampleY[i] + ny * halfW;
    coneRightX[i] = tailSampleX[i] - nx * halfW;
    coneRightY[i] = tailSampleY[i] - ny * halfW;
  }

  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(coneLeftX[0], coneLeftY[0]);
  for (let i = 1; i < sampleCount - 1; i++) {
    ctx.lineTo(coneLeftX[i], coneLeftY[i]);
  }
  ctx.lineTo(tailSampleX[sampleCount - 1], tailSampleY[sampleCount - 1]);
  for (let i = sampleCount - 2; i >= 0; i--) {
    ctx.lineTo(coneRightX[i], coneRightY[i]);
  }
  ctx.closePath();
  ctx.fill();
}

function drawGreatBolide(
  ctx: CanvasRenderingContext2D,
  bolide: GreatBolide,
  useAdditive: boolean
): void {
  const progress = Math.min(1, bolide.elapsed / bolide.duration);
  let alpha = 1;
  if (progress < 0.09) {
    alpha = progress / 0.09;
  } else if (progress > 0.76) {
    alpha = Math.pow((1 - progress) / 0.24, 1.35);
  }
  alpha = Math.max(0, Math.min(1, alpha)) * bolide.intensity;
  if (alpha <= 0.008) return;

  const headX = bolide.x;
  const headY = bolide.y;

  // Tail grows swiftly on atmospheric entry and tapers smoothly on exit
  const tailScale =
    progress < 0.16
      ? 0.22 + 0.78 * (progress / 0.16)
      : progress > 0.8
        ? Math.max(0.28, 1 - ((progress - 0.8) / 0.2) * 0.65)
        : 1;
  const desiredOuterLen = bolide.tailLength * tailScale;
  const actualOuterLen = sampleBolideTail(bolide.trail, desiredOuterLen);
  const outerCount = tailSampleX.length;

  ctx.save();
  if (useAdditive) {
    ctx.globalCompositeOperation = 'lighter';
  }

  // Layer 1: Wide outer violet-cyan plasma cone tail (260px–420px)
  if (outerCount >= 2 && actualOuterLen > 2) {
    const outerTipX = tailSampleX[outerCount - 1];
    const outerTipY = tailSampleY[outerCount - 1];
    if (Math.hypot(outerTipX - headX, outerTipY - headY) >= 0.5) {
      const plasmaGrad = ctx.createLinearGradient(headX, headY, outerTipX, outerTipY);
      plasmaGrad.addColorStop(0, `rgba(125, 211, 252, ${0.52 * alpha})`);
      plasmaGrad.addColorStop(0.24, `rgba(139, 133, 255, ${0.44 * alpha})`);
      plasmaGrad.addColorStop(0.58, `rgba(99, 102, 241, ${0.18 * alpha})`);
      plasmaGrad.addColorStop(1, 'rgba(139, 133, 255, 0)');
      fillTaperedTailCone(
        ctx,
        outerCount,
        actualOuterLen,
        bolide.coreRadius * 2.55,
        plasmaGrad
      );
    }

    // Layer 2: Crisp inner white -> ice-blue core cone tail nested inside the plasma sheath
    const desiredCoreLen = actualOuterLen * 0.78;
    const actualCoreLen = sampleBolideTail(bolide.trail, desiredCoreLen);
    const coreCount = tailSampleX.length;
    if (coreCount >= 2 && actualCoreLen > 2) {
      const coreTipX = tailSampleX[coreCount - 1];
      const coreTipY = tailSampleY[coreCount - 1];
      if (Math.hypot(coreTipX - headX, coreTipY - headY) >= 0.5) {
        const coreTailGrad = ctx.createLinearGradient(headX, headY, coreTipX, coreTipY);
        coreTailGrad.addColorStop(0, `rgba(255, 255, 255, ${0.96 * alpha})`);
        coreTailGrad.addColorStop(0.22, `rgba(224, 242, 254, ${0.84 * alpha})`);
        coreTailGrad.addColorStop(0.54, `rgba(125, 211, 252, ${0.44 * alpha})`);
        coreTailGrad.addColorStop(0.84, `rgba(139, 133, 255, ${0.14 * alpha})`);
        coreTailGrad.addColorStop(1, 'rgba(139, 133, 255, 0)');
        fillTaperedTailCone(
          ctx,
          coreCount,
          actualCoreLen,
          bolide.coreRadius * 0.96,
          coreTailGrad
        );
      }
    }
  }

  // Layer 3: Soft cinema bloom halo around comet head (18px–26px: #FFFFFF -> #7DD3FC -> #8B85FF)
  const bloomGrad = ctx.createRadialGradient(headX, headY, 0, headX, headY, bolide.bloomRadius);
  bloomGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * alpha})`);
  bloomGrad.addColorStop(0.25, `rgba(125, 211, 252, ${0.68 * alpha})`);
  bloomGrad.addColorStop(0.56, `rgba(139, 133, 255, ${0.3 * alpha})`);
  bloomGrad.addColorStop(1, 'rgba(139, 133, 255, 0)');
  ctx.fillStyle = bloomGrad;
  ctx.beginPath();
  ctx.arc(headX, headY, bolide.bloomRadius, 0, TWO_PI);
  ctx.fill();

  // Delicate crisp starlight flare right on the comet coma
  drawFourPointGleam(
    ctx,
    headX,
    headY,
    bolide.bloomRadius * 0.78,
    '#E0F2FE',
    0.42 * alpha
  );

  // Layer 4: Bright luminous solid-weight core (3.5px–5px radius)
  const coreGrad = ctx.createRadialGradient(headX, headY, 0, headX, headY, bolide.coreRadius);
  coreGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * 1.05)})`);
  coreGrad.addColorStop(0.62, `rgba(240, 249, 255, ${0.96 * alpha})`);
  coreGrad.addColorStop(0.88, `rgba(125, 211, 252, ${0.78 * alpha})`);
  coreGrad.addColorStop(1, `rgba(125, 211, 252, 0)`);
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(headX, headY, bolide.coreRadius, 0, TWO_PI);
  ctx.fill();

  ctx.restore();
}

export const CosmicBackdrop: React.FC<CosmicBackdropProps> = ({
  isDark: controlledIsDark,
  variant = 'page',
  className = '',
}) => {
  const isHeroLight = variant === 'hero-light';

  const [observedIsDark, setObservedIsDark] = useState<boolean>(() =>
    typeof controlledIsDark === 'boolean' ? controlledIsDark : readDocumentDarkClass()
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => readReducedMotion());

  const effectiveIsDark =
    typeof controlledIsDark === 'boolean' ? controlledIsDark : observedIsDark;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });
  const scrollYRef = useRef<number>(
    typeof window !== 'undefined' ? window.scrollY : 0
  );
  const elapsedRef = useRef<number>(0);
  const shootingStarRef = useRef<ShootingStar | null>(null);
  const nextMeteorAtRef = useRef<number>(2800 + Math.random() * 1800);
  const showerMeteorsRef = useRef<ShowerMeteor[]>([]);
  const nextNaturalShowerAtRef = useRef<number>(45000 + Math.random() * 30000);
  const greatBolidesRef = useRef<GreatBolide[]>([]);
  const bolideSparksRef = useRef<BolideSpark[]>([]);
  const nextNaturalBolideAtRef = useRef<number>(
    NATURAL_BOLIDE_MIN_MS + Math.random() * NATURAL_BOLIDE_SPAN_MS
  );
  const blackHoleRef = useRef<BlackHoleState | null>(null);
  const hasPerturbedStarsRef = useRef<boolean>(false);

  const lastEasterEggAtRef = useRef<number>(0);
  const lastBolideEggAtRef = useRef<number>(0);
  const lastBlackHoleEggAtRef = useRef<number>(0);
  const badgeTimerRef = useRef<number | null>(null);
  const badgeSeqRef = useRef<number>(0);
  const [cosmicBadge, setCosmicBadge] = useState<CosmicBadgeState | null>(null);

  const showCosmicBadge = (
    label: string,
    durationMs: number,
    accentColor = '#C4B5FD'
  ) => {
    if (typeof window === 'undefined') return;
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current);
    }
    badgeSeqRef.current += 1;
    setCosmicBadge({
      id: badgeSeqRef.current,
      label,
      durationMs,
      accentColor,
    });
    badgeTimerRef.current = window.setTimeout(() => {
      setCosmicBadge(null);
      badgeTimerRef.current = null;
    }, durationMs + 60);
  };

  const triggerMeteorShower = (count = 12, intensityOverride?: number): boolean => {
    if (reducedMotion) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return false;

    const intensity = intensityOverride ?? (isHeroLight ? 0.65 : 1);
    const batch = createMeteorShowerBatch(width, height, count, isHeroLight, intensity);

    // Cap concurrent streaks if triggered repeatedly so rendering stays at 60fps
    const current = showerMeteorsRef.current;
    if (current.length > 10) {
      current.splice(0, current.length - 10);
    }
    current.push(...batch);
    return true;
  };

  const triggerGreatBolide = (intensityOverride?: number): boolean => {
    if (reducedMotion) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return false;

    const intensity = intensityOverride ?? (isHeroLight ? 0.92 : 1);
    const bolide = spawnGreatBolide(
      width,
      height,
      isHeroLight,
      intensity,
      blackHoleRef.current
    );

    const current = greatBolidesRef.current;
    if (current.length >= 3) {
      current.shift();
    }
    current.push(bolide);
    return true;
  };

  const triggerBlackHole = (
    intensityOverride?: number,
    isLightGhost = false
  ): boolean => {
    if (reducedMotion) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    const { width, height } = sizeRef.current;
    if (width <= 0 || height <= 0) return false;

    if (blackHoleRef.current) {
      extendBlackHoleState(blackHoleRef.current);
      return true;
    }

    const intensity = intensityOverride ?? (isHeroLight ? 0.92 : 1);
    blackHoleRef.current = createBlackHoleState(
      width,
      height,
      isHeroLight,
      intensity,
      isLightGhost
    );
    return true;
  };

  const triggerMeteorShowerRef = useRef(triggerMeteorShower);
  triggerMeteorShowerRef.current = triggerMeteorShower;

  const triggerGreatBolideRef = useRef(triggerGreatBolide);
  triggerGreatBolideRef.current = triggerGreatBolide;

  const triggerBlackHoleRef = useRef(triggerBlackHole);
  triggerBlackHoleRef.current = triggerBlackHole;

  const showCosmicBadgeRef = useRef(showCosmicBadge);
  showCosmicBadgeRef.current = showCosmicBadge;

  // Stable generated particle fields (zero GC churn per frame)
  const starsRef = useRef<StarParticle[] | null>(null);
  if (!starsRef.current) {
    starsRef.current = isHeroLight
      ? generateStarfield(112, 20260601, 7)
      : generateStarfield(136, 20210906, 8);
  }

  const lightSparklesRef = useRef<LightSparkleParticle[] | null>(null);
  if (!lightSparklesRef.current && !isHeroLight) {
    lightSparklesRef.current = generateLightSparkles(26, 20261205);
  }

  // Observe `<html class="dark">` only when uncontrolled (e.g., HeroSection light-sky layer)
  useEffect(() => {
    if (typeof controlledIsDark === 'boolean') return;
    if (typeof document === 'undefined') return;

    const sync = () => setObservedIsDark(readDocumentDarkClass());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, [controlledIsDark]);

  // Listen to prefers-reduced-motion changes live
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    handleChange();

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  // Track scroll position with passive listener (zero React re-renders)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleScroll = () => {
      scrollYRef.current = window.scrollY;
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Core synchronous paint helper (used by both RAF loop and instant View Transition layout sync)
  const paintFrameRef = useRef<(timeMs: number, staticOnly: boolean) => void>(() => {});
  paintFrameRef.current = (timeMs: number, staticOnly: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, dpr } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const drawCosmicNight = isHeroLight || effectiveIsDark;
    const tSec = staticOnly ? 0 : timeMs * 0.001;
    const scrollOffset = staticOnly ? 0 : scrollYRef.current;

    if (drawCosmicNight) {
      const stars = starsRef.current!;
      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const starLife = staticOnly ? 1 : star.bhVisibility * star.bhRespawnFade;
        if (starLife <= 0.01) continue;

        const rawX = (star.nx + (staticOnly ? 0 : star.driftX * timeMs)) * width;
        const rawY =
          (star.ny + (staticOnly ? 0 : star.driftY * timeMs)) * height -
          scrollOffset * star.parallax;

        const homeX = ((rawX % width) + width) % width;
        const homeY = ((rawY % height) + height) % height;
        const x = staticOnly ? homeX : homeX + star.bhOffsetX;
        const y = staticOnly ? homeY : homeY + star.bhOffsetY;

        const twinkle = staticOnly
          ? 1
          : 1 - star.twinkleAmp * (0.5 - 0.5 * Math.sin(tSec * star.twinkleSpeed + star.phase));
        const alpha = Math.max(0.08, Math.min(1, star.baseAlpha * twinkle)) * starLife;

        // Gravitational motion streak when pulled in a spiral toward Gargantua
        if (!staticOnly && (star.bhVx !== 0 || star.bhVy !== 0)) {
          const pullSpeed = Math.hypot(star.bhVx, star.bhVy);
          if (pullSpeed > 0.024) {
            const streakLen = Math.min(34, pullSpeed * 66);
            const tailX = x - (star.bhVx / pullSpeed) * streakLen;
            const tailY = y - (star.bhVy / pullSpeed) * streakLen;
            const streakGrad = ctx.createLinearGradient(x, y, tailX, tailY);
            streakGrad.addColorStop(0, star.color);
            streakGrad.addColorStop(0.45, 'rgba(139, 133, 255, 0.52)');
            streakGrad.addColorStop(1, 'rgba(139, 133, 255, 0)');
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = streakGrad;
            ctx.lineWidth = Math.max(0.8, star.radius * 1.18);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(x, y);
            ctx.stroke();
          }
        }

        if (star.isCrossStar) {
          const arm = star.radius * (staticOnly ? 4.3 : 3.8 + 1.15 * twinkle);
          drawFourPointGleam(ctx, x, y, arm, star.color, alpha);
        } else if (star.tier === 2) {
          // Subtle soft outer halo on brighter near stars
          ctx.globalAlpha = alpha * 0.22;
          ctx.fillStyle = star.color;
          ctx.beginPath();
          ctx.arc(x, y, star.radius * 2.15, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(x, y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      // Gargantua Black Hole (Event Horizon cleanly masks stars behind it)
      if (!staticOnly && blackHoleRef.current) {
        drawBlackHole(ctx, blackHoleRef.current, width, height);
      }

      if (!staticOnly && shootingStarRef.current) {
        drawShootingStar(ctx, shootingStarRef.current);
      }

      if (!staticOnly && showerMeteorsRef.current.length > 0) {
        const shower = showerMeteorsRef.current;
        for (let i = 0; i < shower.length; i++) {
          drawShowerMeteor(ctx, shower[i]);
        }
      }

      // Great Bolide spark embers & curved 2-layer plasma comet
      if (!staticOnly && bolideSparksRef.current.length > 0) {
        drawBolideSparks(ctx, bolideSparksRef.current);
      }

      if (!staticOnly && greatBolidesRef.current.length > 0) {
        const bolides = greatBolidesRef.current;
        for (let i = 0; i < bolides.length; i++) {
          drawGreatBolide(ctx, bolides[i], true);
        }
      }
    } else {
      // Light Mode body: ultra-clean, feather-light subtle sparkles only
      const sparkles = lightSparklesRef.current;
      if (!sparkles) return;

      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const rawX = (sp.nx + (staticOnly ? 0 : sp.driftX * timeMs)) * width;
        const rawY =
          (sp.ny + (staticOnly ? 0 : sp.driftY * timeMs)) * height -
          scrollOffset * 0.02;

        const x = ((rawX % width) + width) % width;
        const y = ((rawY % height) + height) % height;

        const pulse = staticOnly
          ? 0.78
          : 0.45 + 0.55 * Math.sin(tSec * sp.speed + sp.phase);
        const alpha = sp.baseAlpha * pulse;

        if (sp.isDiamond) {
          drawFourPointGleam(ctx, x, y, sp.radius * 3.1, sp.color, alpha * 0.85);
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(x, y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Fallback whisper-light overlays only if hero-light is not mounted in Light Mode
      if (!staticOnly && blackHoleRef.current) {
        drawBlackHole(ctx, blackHoleRef.current, width, height);
      }
      if (!staticOnly && greatBolidesRef.current.length > 0) {
        const bolides = greatBolidesRef.current;
        for (let i = 0; i < bolides.length; i++) {
          drawGreatBolide(ctx, bolides[i], false);
        }
      }
    }
  };

  // Resize canvas crisply with DPR & draw immediately (even synchronously on theme switch)
  const syncCanvasDimensions = () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width: number;
    let height: number;

    if (isHeroLight) {
      const container = containerRef.current;
      width = container?.clientWidth || window.innerWidth;
      height = container?.clientHeight || 680;
    } else {
      width = window.innerWidth;
      height = window.innerHeight;
    }

    if (width <= 0 || height <= 0) return;

    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    sizeRef.current = { width, height, dpr };
  };

  // Synchronous repaint on mount & on theme change so View Transition snapshots never flash empty
  useLayoutEffect(() => {
    syncCanvasDimensions();
    shootingStarRef.current = null;
    showerMeteorsRef.current = [];
    greatBolidesRef.current = [];
    bolideSparksRef.current = [];
    blackHoleRef.current = null;
    hasPerturbedStarsRef.current = false;
    resetStarsGravity(starsRef.current);
    paintFrameRef.current(elapsedRef.current, reducedMotion);
  }, [effectiveIsDark, reducedMotion, isHeroLight]);

  // Clear pending badge timeout on unmount
  useEffect(() => {
    return () => {
      if (badgeTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(badgeTimerRef.current);
      }
    };
  }, []);

  // Easter Egg listeners: Keyboard 'M' (Meteor Shower), 'C' (Great Bolide), 'B' (Gargantua Black Hole) + empty-background double-click
  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) return;

    if (isHeroLight) {
      const handleRemoteShower = (event: Event) => {
        if (effectiveIsDark || document.hidden) return;
        const detail = (event as CustomEvent<MeteorShowerEventDetail>).detail;
        if (!detail) return;
        if (triggerMeteorShowerRef.current(detail.count, 0.65)) {
          nextNaturalShowerAtRef.current =
            elapsedRef.current + 45000 + Math.random() * 30000;
          detail.handled = true;
        }
      };

      const handleRemoteBolide = (event: Event) => {
        if (effectiveIsDark || document.hidden) return;
        const detail = (event as CustomEvent<CosmicActionEventDetail>).detail;
        if (!detail) return;
        if (triggerGreatBolideRef.current(0.92)) {
          detail.handled = true;
        }
      };

      const handleRemoteBlackHole = (event: Event) => {
        if (effectiveIsDark || document.hidden) return;
        const detail = (event as CustomEvent<CosmicActionEventDetail>).detail;
        if (!detail) return;
        if (triggerBlackHoleRef.current(0.92, false)) {
          detail.handled = true;
        }
      };

      window.addEventListener(METEOR_SHOWER_EVENT, handleRemoteShower);
      window.addEventListener(GREAT_BOLIDE_EVENT, handleRemoteBolide);
      window.addEventListener(BLACK_HOLE_EVENT, handleRemoteBlackHole);
      return () => {
        window.removeEventListener(METEOR_SHOWER_EVENT, handleRemoteShower);
        window.removeEventListener(GREAT_BOLIDE_EVENT, handleRemoteBolide);
        window.removeEventListener(BLACK_HOLE_EVENT, handleRemoteBlackHole);
      };
    }

    const fireMeteorShowerEasterEgg = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastEasterEggAtRef.current < EASTER_EGG_COOLDOWN_MS) return;

      const count = randomIntInclusive(14, 18);
      let launched = false;

      if (effectiveIsDark) {
        launched = triggerMeteorShowerRef.current(count, 1);
      } else {
        const detail: MeteorShowerEventDetail = { count, handled: false };
        window.dispatchEvent(
          new CustomEvent<MeteorShowerEventDetail>(METEOR_SHOWER_EVENT, { detail })
        );
        launched = detail.handled;
      }

      if (launched) {
        lastEasterEggAtRef.current = now;
        nextNaturalShowerAtRef.current = elapsedRef.current + 45000 + Math.random() * 30000;
        showCosmicBadgeRef.current(
          'Mưa sao băng · BWAN Gen 6',
          SHOWER_BADGE_DURATION_MS,
          '#C4B5FD'
        );
      }
    };

    const fireGreatBolideEasterEgg = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastBolideEggAtRef.current < BOLIDE_COOLDOWN_MS) return;

      let launched = false;
      if (effectiveIsDark) {
        launched = triggerGreatBolideRef.current(1);
      } else {
        const detail: CosmicActionEventDetail = { handled: false };
        window.dispatchEvent(
          new CustomEvent<CosmicActionEventDetail>(GREAT_BOLIDE_EVENT, { detail })
        );
        launched = detail.handled || triggerGreatBolideRef.current(0.32);
      }

      if (launched) {
        lastBolideEggAtRef.current = now;
        nextNaturalBolideAtRef.current =
          elapsedRef.current + NATURAL_BOLIDE_MIN_MS + Math.random() * NATURAL_BOLIDE_SPAN_MS;
        showCosmicBadgeRef.current(
          'Đại sao băng · BWAN Cosmic',
          BOLIDE_BADGE_DURATION_MS,
          '#7DD3FC'
        );
      }
    };

    const fireBlackHoleEasterEgg = () => {
      if (document.hidden) return;
      const now = Date.now();
      if (now - lastBlackHoleEggAtRef.current < BLACK_HOLE_COOLDOWN_MS) return;

      let launched = false;
      if (effectiveIsDark) {
        launched = triggerBlackHoleRef.current(1, false);
      } else {
        const detail: CosmicActionEventDetail = { handled: false };
        window.dispatchEvent(
          new CustomEvent<CosmicActionEventDetail>(BLACK_HOLE_EVENT, { detail })
        );
        // In Light Mode, render richly inside Hero dark zenith; otherwise keep white surface clean with a whisper-light ghost halo
        launched = detail.handled || triggerBlackHoleRef.current(0.22, true);
      }

      if (launched) {
        lastBlackHoleEggAtRef.current = now;
        showCosmicBadgeRef.current(
          'Chân trời sự kiện · Gargantua',
          BLACK_HOLE_BADGE_DURATION_MS,
          '#A78BFA'
        );
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) return;

      const key = event.key;
      if (key === 'm' || key === 'M') {
        fireMeteorShowerEasterEgg();
      } else if (key === 'c' || key === 'C') {
        fireGreatBolideEasterEgg();
      } else if (key === 'b' || key === 'B') {
        fireBlackHoleEasterEgg();
      }
    };

    const handleDoubleClick = (event: MouseEvent) => {
      if (!isEmptyBackgroundTarget(event.target)) return;
      fireMeteorShowerEasterEgg();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('dblclick', handleDoubleClick);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('dblclick', handleDoubleClick);
    };
  }, [effectiveIsDark, reducedMotion, isHeroLight]);

  // Window resize listener + 60fps requestAnimationFrame loop with document.hidden auto-pause
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        syncCanvasDimensions();
        paintFrameRef.current(elapsedRef.current, reducedMotion);
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });

    // Pause animation entirely when reduced-motion is enabled OR when hero-light is hidden in Dark Mode
    const shouldAnimate = !reducedMotion && !(isHeroLight && effectiveIsDark);

    if (!shouldAnimate) {
      paintFrameRef.current(elapsedRef.current, true);
      return () => {
        window.removeEventListener('resize', handleResize);
        if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      };
    }

    let rafId = 0;
    let lastTimestamp = 0;
    let isRunning = false;

    const tick = (now: number) => {
      if (!isRunning) return;

      if (lastTimestamp === 0) {
        lastTimestamp = now;
      }
      // Clamp dt to prevent huge time jumps after tab suspension
      const dt = Math.min(now - lastTimestamp, 64);
      lastTimestamp = now;
      elapsedRef.current += dt;

      const drawCosmicNight = isHeroLight || effectiveIsDark;
      const { width, height } = sizeRef.current;

      if (drawCosmicNight) {
        // Advance Gargantua Black Hole lifecycle & accretion disk spin
        const bh = blackHoleRef.current;
        if (bh) {
          bh.elapsed += dt;
          bh.spinAngle -= dt * 0.0012;
          if (bh.pulseEnergy > 0) {
            bh.pulseEnergy = Math.max(0, bh.pulseEnergy - dt * 0.0016);
          }
          if (bh.elapsed >= bh.totalMs) {
            blackHoleRef.current = null;
          }
        }

        // Apply spiral gravitational pull to background stars only while active or relaxing
        if (
          starsRef.current &&
          width > 0 &&
          height > 0 &&
          (blackHoleRef.current !== null || hasPerturbedStarsRef.current)
        ) {
          hasPerturbedStarsRef.current = stepStarGravity(
            starsRef.current,
            blackHoleRef.current,
            dt,
            elapsedRef.current,
            scrollYRef.current,
            width,
            height
          );
        }

        // Advance active Great Bolides (including gravitational slingshot) & Spark Trail
        if (width > 0 && height > 0) {
          stepGreatBolides(
            greatBolidesRef.current,
            bolideSparksRef.current,
            blackHoleRef.current,
            dt,
            width,
            height
          );
          stepBolideSparks(
            bolideSparksRef.current,
            blackHoleRef.current,
            dt,
            width,
            height
          );
        }

        // Rare natural Great Bolide every 32–48s in Dark Mode
        if (
          !isHeroLight &&
          effectiveIsDark &&
          greatBolidesRef.current.length === 0 &&
          elapsedRef.current >= nextNaturalBolideAtRef.current
        ) {
          nextNaturalBolideAtRef.current =
            elapsedRef.current + NATURAL_BOLIDE_MIN_MS + Math.random() * NATURAL_BOLIDE_SPAN_MS;
          triggerGreatBolideRef.current(1);
        }

        // Advance active Meteor Shower streaks in place
        const shower = showerMeteorsRef.current;
        if (shower.length > 0) {
          let writeIdx = 0;
          for (let i = 0; i < shower.length; i++) {
            const meteor = shower[i];
            meteor.elapsed += dt;
            if (meteor.elapsed < meteor.delay + meteor.duration) {
              shower[writeIdx++] = meteor;
            }
          }
          shower.length = writeIdx;
          if (shower.length === 0) {
            nextMeteorAtRef.current = Math.max(
              nextMeteorAtRef.current,
              elapsedRef.current + 3600 + Math.random() * 2400
            );
          }
        } else if (elapsedRef.current >= nextNaturalShowerAtRef.current) {
          // Rare natural small meteor shower every 45–75s
          nextNaturalShowerAtRef.current =
            elapsedRef.current + 45000 + Math.random() * 30000;
          triggerMeteorShowerRef.current(
            randomIntInclusive(7, 9),
            isHeroLight ? 0.62 : 0.92
          );
        }

        if (shootingStarRef.current) {
          shootingStarRef.current.elapsed += dt;
          if (shootingStarRef.current.elapsed >= shootingStarRef.current.duration) {
            shootingStarRef.current = null;
            nextMeteorAtRef.current =
              elapsedRef.current + 4000 + Math.random() * 3000;
          }
        } else if (
          showerMeteorsRef.current.length === 0 &&
          elapsedRef.current >= nextMeteorAtRef.current
        ) {
          if (width > 0 && height > 0) {
            shootingStarRef.current = spawnShootingStar(width, height, isHeroLight);
          }
        }
      } else {
        shootingStarRef.current = null;
        if (showerMeteorsRef.current.length > 0) {
          showerMeteorsRef.current = [];
        }

        // Advance whisper-light fallback effects if hero-light is not mounted
        const bh = blackHoleRef.current;
        if (bh) {
          bh.elapsed += dt;
          bh.spinAngle -= dt * 0.0012;
          if (bh.pulseEnergy > 0) {
            bh.pulseEnergy = Math.max(0, bh.pulseEnergy - dt * 0.0016);
          }
          if (bh.elapsed >= bh.totalMs) {
            blackHoleRef.current = null;
          }
        }
        if (greatBolidesRef.current.length > 0 && width > 0 && height > 0) {
          stepGreatBolides(
            greatBolidesRef.current,
            bolideSparksRef.current,
            null,
            dt,
            width,
            height
          );
        }
        if (bolideSparksRef.current.length > 0) {
          bolideSparksRef.current.length = 0;
        }

        // Keep natural shower & bolide schedules fresh so toggling to Dark Mode never fires immediately
        if (elapsedRef.current >= nextNaturalShowerAtRef.current - 15000) {
          nextNaturalShowerAtRef.current =
            elapsedRef.current + 45000 + Math.random() * 30000;
        }
        if (elapsedRef.current >= nextNaturalBolideAtRef.current - 10000) {
          nextNaturalBolideAtRef.current =
            elapsedRef.current + NATURAL_BOLIDE_MIN_MS + Math.random() * NATURAL_BOLIDE_SPAN_MS;
        }
      }

      paintFrameRef.current(elapsedRef.current, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isRunning || document.hidden) return;
      isRunning = true;
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      isRunning = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    startLoop();

    return () => {
      stopLoop();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
    };
  }, [effectiveIsDark, reducedMotion, isHeroLight]);

  // Variant 2: Crisp starry sky specifically for the dark upper zenith of HeroSection in Light Mode
  if (isHeroLight) {
    return (
      <div
        ref={containerRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[620px] sm:h-[670px] lg:h-[720px] overflow-hidden dark:hidden ${className}`.trim()}
        style={{
          maskImage:
            'linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.96) 44%, rgba(0, 0, 0, 0.62) 64%, rgba(0, 0, 0, 0.16) 80%, transparent 96%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.96) 44%, rgba(0, 0, 0, 0.62) 64%, rgba(0, 0, 0, 0.16) 80%, transparent 96%)',
        }}
      >
        {/* Whisper diagonal Milky Way band across Hero's dark zenith */}
        <div
          className="cosmic-milkyway-band absolute -inset-x-[18%] -top-[18%] h-[420px] pointer-events-none"
          style={{
            transform: 'rotate(-22deg)',
            background:
              'linear-gradient(180deg, transparent 0%, rgba(108, 99, 255, 0.06) 24%, rgba(168, 85, 247, 0.11) 48%, rgba(56, 189, 248, 0.08) 68%, transparent 100%)',
            filter: 'blur(42px)',
          }}
        />

        {/* Two subtle cosmic nebula washes in Hero's upper night sky */}
        <div
          className="cosmic-nebula-a absolute -top-24 -left-16 w-[460px] h-[340px] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(108, 99, 255, 0.14) 0%, rgba(168, 85, 247, 0.06) 48%, transparent 74%)',
            filter: 'blur(56px)',
          }}
        />
        <div
          className="cosmic-nebula-b absolute top-6 -right-16 w-[440px] h-[320px] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.11) 0%, rgba(108, 99, 255, 0.05) 52%, transparent 76%)',
            filter: 'blur(58px)',
          }}
        />

        {/* Crisp 60fps Starfield & Occasional Shooting Stars Canvas */}
        <canvas
          ref={canvasRef}
          className="block w-full h-full"
        />
      </div>
    );
  }

  // Variant 1: Global fixed cinematic backdrop covering the entire website
  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-0 overflow-hidden ${className}`.trim()}
      >
      {/* DARK MODE CSS LAYER: Tilted Milky Way Dust + 3 Slow-Breathing Nebulae + Cinematic Vignette */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          effectiveIsDark ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Tilted Milky Way Galactic Band (-22deg) */}
        <div
          className="cosmic-milkyway-band absolute top-[8%] -left-[22%] w-[144%] h-[44vh] min-h-[280px] max-h-[460px]"
          style={{
            transform: 'rotate(-22deg)',
            background:
              'linear-gradient(180deg, transparent 0%, rgba(108, 99, 255, 0.055) 22%, rgba(168, 85, 247, 0.095) 46%, rgba(139, 133, 255, 0.085) 58%, rgba(56, 189, 248, 0.06) 74%, transparent 100%)',
            filter: 'blur(52px)',
          }}
        />

        {/* Nebula Cloud 1: Deep Indigo-Violet (#6C63FF) — Upper Left */}
        <div
          className="cosmic-nebula-a absolute -top-[10%] -left-[8%] w-[52vw] max-w-[760px] aspect-[4/3] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(108, 99, 255, 0.13) 0%, rgba(108, 99, 255, 0.055) 45%, transparent 74%)',
            filter: 'blur(72px)',
          }}
        />

        {/* Nebula Cloud 2: Ethereal Orchid-Magenta (#A855F7) — Mid Right */}
        <div
          className="cosmic-nebula-b absolute top-[34%] -right-[10%] w-[48vw] max-w-[700px] aspect-[4/3] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(168, 85, 247, 0.11) 0%, rgba(139, 92, 246, 0.045) 46%, transparent 74%)',
            filter: 'blur(78px)',
          }}
        />

        {/* Nebula Cloud 3: Cool Celestial Cyan (#38BDF8) — Lower Left-Center */}
        <div
          className="cosmic-nebula-c absolute -bottom-[14%] left-[18%] w-[46vw] max-w-[680px] aspect-[5/3] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.085) 0%, rgba(108, 99, 255, 0.04) 50%, transparent 76%)',
            filter: 'blur(80px)',
          }}
        />

        {/* Cinematic Subtle 4-Corner Vignette for Focus & Depth */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 84% 78% at 50% 45%, transparent 50%, rgba(3, 4, 11, 0.38) 84%, rgba(2, 3, 9, 0.64) 100%)',
          }}
        />
      </div>

      {/* LIGHT MODE CSS LAYER: Ultra-clean surface with 2 whisper-soft pastel dawn corner glows */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          effectiveIsDark ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Soft Pastel Violet Dawn Wash — Top Right */}
        <div
          className="cosmic-nebula-a absolute -top-[12%] -right-[10%] w-[50vw] max-w-[680px] aspect-square rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(167, 139, 250, 0.11) 0%, rgba(196, 181, 253, 0.05) 48%, transparent 74%)',
            filter: 'blur(72px)',
          }}
        />

        {/* Soft Pale Gold-Peach Dawn Wash — Bottom Left */}
        <div
          className="cosmic-nebula-b absolute -bottom-[14%] -left-[10%] w-[52vw] max-w-[700px] aspect-square rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(253, 230, 138, 0.13) 0%, rgba(251, 207, 232, 0.06) 46%, transparent 74%)',
            filter: 'blur(76px)',
          }}
        />
      </div>

      {/* 60fps HiDPI Canvas 2D Layer (Full Starfield & Shooting Stars in Dark; Faint Sparkles in Light) */}
      <canvas
        ref={canvasRef}
        className="relative block w-full h-full"
      />
      </div>

      {/* Subtle frosted-glass label for active Cosmic Easter Eggs (M / C / B) */}
      {cosmicBadge !== null && (
        <div
          key={cosmicBadge.id}
          role="status"
          aria-live="polite"
          style={{ animationDuration: `${cosmicBadge.durationMs}ms` }}
          className="cosmic-shower-badge fixed bottom-5 left-5 z-40 pointer-events-none select-none inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#090B1A]/75 text-[#F1F5F9] border border-white/12 backdrop-blur-md shadow-[0_8px_24px_-8px_rgba(0,0,0,0.55)] text-[11px] font-medium tracking-[0.01em]"
        >
          <span
            aria-hidden="true"
            style={{ color: cosmicBadge.accentColor }}
            className="text-[10px] leading-none"
          >
            ✦
          </span>
          <span>{cosmicBadge.label}</span>
        </div>
      )}
    </>
  );
};
