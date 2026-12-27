import React from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  type SpringOptions,
} from 'motion/react';

export interface ScrollProgressProps {
  className?: string;
  springOptions?: SpringOptions;
  containerRef?: React.RefObject<HTMLDivElement | null>;
}

const DEFAULT_SPRING_OPTIONS: SpringOptions = {
  stiffness: 200,
  damping: 50,
  restDelta: 0.001,
};

export function ScrollProgress({
  className,
  springOptions,
  containerRef,
}: ScrollProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll(
    containerRef ? { container: containerRef } : undefined
  );

  const smoothScaleX = useSpring(scrollYProgress, {
    ...DEFAULT_SPRING_OPTIONS,
    ...(springOptions ?? {}),
  });

  const classes = [
    'inset-x-0 top-0 h-[2px] origin-left',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <motion.div
      aria-hidden="true"
      className={classes}
      style={{
        scaleX: prefersReducedMotion ? scrollYProgress : smoothScaleX,
      }}
    />
  );
}
