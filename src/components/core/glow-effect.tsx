import React from 'react';
import {
  motion,
  useReducedMotion,
  type TargetAndTransition,
  type Transition,
} from 'motion/react';

export type GlowEffectMode =
  | 'colorShift'
  | 'rotate'
  | 'pulse'
  | 'breathe'
  | 'static';

export type GlowEffectBlur = 'softest' | 'soft' | 'medium' | 'strong';

export interface GlowEffectProps {
  className?: string;
  style?: React.CSSProperties;
  colors?: string[];
  mode?: GlowEffectMode;
  blur?: GlowEffectBlur;
  transition?: Transition;
  scale?: number;
  duration?: number;
}

const DEFAULT_COLORS = ['#FF5733', '#33FF57', '#3357FF', '#F1C40F'];

const BLUR_PRESETS: Record<GlowEffectBlur, string> = {
  softest: 'blur-xs',
  soft: 'blur-sm',
  medium: 'blur-md',
  strong: 'blur-lg',
};

export function GlowEffect({
  className,
  style,
  colors = DEFAULT_COLORS,
  mode = 'rotate',
  blur = 'medium',
  transition,
  scale = 1,
  duration = 5,
}: GlowEffectProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeColors = colors.length > 0 ? colors : DEFAULT_COLORS;
  const effectiveMode: GlowEffectMode = prefersReducedMotion ? 'static' : mode;

  const BASE_TRANSITION: Transition = {
    repeat: Infinity,
    duration,
    ease: 'linear',
  };

  const animations: Record<GlowEffectMode, TargetAndTransition> = {
    rotate: {
      background: [
        `conic-gradient(from 0deg at 50% 50%, ${safeColors.join(', ')})`,
        `conic-gradient(from 360deg at 50% 50%, ${safeColors.join(', ')})`,
      ],
      transition: {
        ...(transition ?? BASE_TRANSITION),
      },
    },
    pulse: {
      background: safeColors.map(
        (color) =>
          `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
      ),
      scale: [1 * scale, 1.1 * scale, 1 * scale],
      opacity: [0.5, 0.8, 0.5],
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    breathe: {
      background: safeColors.map(
        (color) =>
          `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
      ),
      scale: [1 * scale, 1.05 * scale, 1 * scale],
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    colorShift: {
      background: safeColors.map((color, index) => {
        const nextColor = safeColors[(index + 1) % safeColors.length];
        return `conic-gradient(from 0deg at 50% 50%, ${color} 0%, ${nextColor} 50%, ${color} 100%)`;
      }),
      transition: {
        ...(transition ?? {
          ...BASE_TRANSITION,
          repeatType: 'mirror',
        }),
      },
    },
    static: {
      background:
        safeColors.length === 1
          ? safeColors[0]
          : `linear-gradient(to right, ${safeColors.join(', ')})`,
    },
  };

  const usesAnimatedScale =
    effectiveMode === 'pulse' || effectiveMode === 'breathe';

  const classes = [
    'pointer-events-none absolute inset-0 h-full w-full',
    !usesAnimatedScale && 'scale-[var(--scale)]',
    'transform-gpu',
    BLUR_PRESETS[blur],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <motion.div
      aria-hidden="true"
      style={
        {
          ...style,
          '--scale': scale,
          willChange: 'transform',
          backfaceVisibility: 'hidden',
        } as React.CSSProperties
      }
      animate={animations[effectiveMode]}
      className={classes}
    />
  );
}
