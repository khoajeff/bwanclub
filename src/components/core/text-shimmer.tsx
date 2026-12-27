import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface TextShimmerProps {
  children: string;
  as?: React.ElementType;
  className?: string;
  duration?: number;
  spread?: number;
}

function TextShimmerComponent({
  children,
  as: Component = 'p',
  className,
  duration = 2,
  spread = 2,
}: TextShimmerProps) {
  const prefersReducedMotion = useReducedMotion();

  const MotionComponent = useMemo(
    () => motion.create(Component as keyof React.JSX.IntrinsicElements),
    [Component]
  );

  const dynamicSpread = useMemo(
    () => children.length * spread,
    [children, spread]
  );

  const classes = [
    'relative inline-block bg-clip-text text-transparent',
    '[--text-shimmer-base:#64748b] dark:[--text-shimmer-base:#94a3b8]',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const backgroundImage = prefersReducedMotion
    ? 'linear-gradient(var(--base-color, var(--text-shimmer-base)), var(--base-color, var(--text-shimmer-base)))'
    : 'linear-gradient(90deg, #0000 calc(50% - var(--spread)), var(--base-gradient-color, #ffffff), #0000 calc(50% + var(--spread))), linear-gradient(var(--base-color, var(--text-shimmer-base)), var(--base-color, var(--text-shimmer-base)))';

  return (
    <MotionComponent
      className={classes}
      initial={prefersReducedMotion ? false : { backgroundPosition: '100% center' }}
      animate={
        prefersReducedMotion
          ? { backgroundPosition: '50% center' }
          : { backgroundPosition: '0% center' }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : {
              repeat: Infinity,
              duration,
              ease: 'linear',
            }
      }
      style={
        {
          '--spread': `${dynamicSpread}px`,
          backgroundImage,
          backgroundSize: '250% 100%, auto',
          backgroundRepeat: 'no-repeat, padding-box',
          WebkitBackgroundClip: 'text',
        } as React.CSSProperties
      }
    >
      {children}
    </MotionComponent>
  );
}

export const TextShimmer = React.memo(TextShimmerComponent);
