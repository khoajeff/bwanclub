import React, { Children, useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type AnimatePresenceProps,
  type Transition,
  type Variants,
} from 'motion/react';

export interface TextLoopProps {
  children: React.ReactNode[];
  className?: string;
  interval?: number;
  transition?: Transition;
  variants?: Variants;
  onIndexChange?: (index: number) => void;
  trigger?: boolean;
  mode?: AnimatePresenceProps['mode'];
}

const DEFAULT_VARIANTS: Variants = {
  initial: { y: 20, opacity: 0 },
  animate: { y: 0, opacity: 1 },
  exit: { y: -20, opacity: 0 },
};

const DEFAULT_TRANSITION: Transition = { duration: 0.3 };

export function TextLoop({
  children,
  className,
  interval = 2,
  transition = DEFAULT_TRANSITION,
  variants,
  onIndexChange,
  trigger = true,
  mode = 'popLayout',
}: TextLoopProps) {
  const prefersReducedMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const items = Children.toArray(children);

  useEffect(() => {
    if (!trigger || prefersReducedMotion || items.length <= 1) return;

    const intervalMs = interval * 1000;
    const timer = window.setInterval(() => {
      setCurrentIndex((current) => {
        const next = (current + 1) % items.length;
        onIndexChange?.(next);
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [items.length, interval, onIndexChange, trigger, prefersReducedMotion]);

  const safeIndex = items.length > 0 ? currentIndex % items.length : 0;

  const wrapperClasses = [
    'relative inline-grid align-baseline whitespace-nowrap',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (prefersReducedMotion) {
    return <span className={wrapperClasses}>{items[0]}</span>;
  }

  return (
    <span className={wrapperClasses} style={{ perspective: 600 }}>
      {/* Invisible sizer stack reserves exact max width across all phrases to eliminate horizontal shift */}
      {items.map((item, idx) => (
        <span
          key={`sizer-${idx}`}
          aria-hidden="true"
          className="col-start-1 row-start-1 invisible pointer-events-none select-none whitespace-nowrap"
        >
          {item}
        </span>
      ))}

      <AnimatePresence mode={mode} initial={false}>
        <motion.span
          key={safeIndex}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={transition}
          variants={variants || DEFAULT_VARIANTS}
          style={{ transformOrigin: '50% 50%' }}
          className="col-start-1 row-start-1 text-left whitespace-nowrap will-change-transform"
        >
          {items[safeIndex]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
