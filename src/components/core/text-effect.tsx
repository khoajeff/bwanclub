import React, { useMemo } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type TargetAndTransition,
  type Transition,
  type Variant,
  type Variants,
} from 'motion/react';

export type PresetType = 'blur' | 'fade-in-blur' | 'scale' | 'fade' | 'slide';
export type PerType = 'word' | 'char' | 'line';

export interface TextEffectViewport {
  once?: boolean;
  amount?: 'some' | 'all' | number;
  margin?: string;
}

export interface TextEffectProps {
  children: string | React.ReactNode;
  per?: PerType;
  as?: keyof React.JSX.IntrinsicElements;
  variants?: {
    container?: Variants;
    item?: Variants;
  };
  className?: string;
  preset?: PresetType;
  delay?: number;
  speedReveal?: number;
  speedSegment?: number;
  trigger?: boolean;
  onAnimationComplete?: () => void;
  onAnimationStart?: () => void;
  segmentWrapperClassName?: string;
  segmentClassName?: string;
  containerTransition?: Transition;
  segmentTransition?: Transition;
  style?: React.CSSProperties;
  viewport?: TextEffectViewport;
}

const defaultStaggerTimes: Record<PerType, number> = {
  char: 0.03,
  word: 0.05,
  line: 0.1,
};

const defaultContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
  exit: {
    transition: { staggerChildren: 0.05, staggerDirection: -1 },
  },
};

const defaultItemVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
  },
  exit: { opacity: 0 },
};

const presetVariants: Record<
  PresetType,
  { container: Variants; item: Variants }
> = {
  blur: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, filter: 'blur(12px)' },
      visible: { opacity: 1, filter: 'blur(0px)' },
      exit: { opacity: 0, filter: 'blur(12px)' },
    },
  },
  'fade-in-blur': {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, y: 20, filter: 'blur(12px)' },
      visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
      exit: { opacity: 0, y: 20, filter: 'blur(12px)' },
    },
  },
  scale: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, scale: 0.9 },
      visible: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.9 },
    },
  },
  fade: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0 },
      visible: { opacity: 1 },
      exit: { opacity: 0 },
    },
  },
  slide: {
    container: defaultContainerVariants,
    item: {
      hidden: { opacity: 0, y: 20 },
      visible: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: 20 },
    },
  },
};

function hasTransition(
  variant?: Variant
): variant is TargetAndTransition & { transition?: Transition } {
  if (!variant) return false;
  return typeof variant === 'object' && 'transition' in variant;
}

function createVariantsWithTransition(
  baseVariants: Variants,
  transition?: Transition & { exit?: Transition }
): Variants {
  if (!transition) return baseVariants;

  const { exit: exitTransition, ...mainTransition } = transition;

  return {
    ...baseVariants,
    visible: {
      ...baseVariants.visible,
      transition: {
        ...(hasTransition(baseVariants.visible)
          ? baseVariants.visible.transition
          : {}),
        ...mainTransition,
      },
    },
    exit: {
      ...baseVariants.exit,
      transition: {
        ...(hasTransition(baseVariants.exit)
          ? baseVariants.exit.transition
          : {}),
        ...mainTransition,
        ...(exitTransition ?? {}),
        staggerDirection: -1,
      },
    },
  };
}

function splitText(text: string, per: PerType): string[] {
  if (per === 'line') return text.split('\n');
  return text.split(/(\s+)/);
}

const AnimationComponent: React.FC<{
  segment: string;
  variants: Variants;
  per: PerType;
  segmentWrapperClassName?: string;
  segmentClassName?: string;
}> = React.memo(
  ({ segment, variants, per, segmentWrapperClassName, segmentClassName }) => {
    const renderLeaf = (text: string) =>
      segmentClassName ? (
        <span className={segmentClassName}>{text}</span>
      ) : (
        text
      );

    const content =
      per === 'line' ? (
        <motion.span variants={variants} className="block">
          {renderLeaf(segment)}
        </motion.span>
      ) : per === 'word' ? (
        /^\s+$/.test(segment) ? (
          <span>{segment}</span>
        ) : (
          <motion.span
            aria-hidden="true"
            variants={variants}
            className="inline-block whitespace-pre"
          >
            {renderLeaf(segment)}
          </motion.span>
        )
      ) : /^\s+$/.test(segment) ? (
        <span>{segment}</span>
      ) : (
        <motion.span className="inline-block whitespace-pre">
          {segment.split('').map((char, charIndex) => (
            <motion.span
              key={`char-${charIndex}`}
              aria-hidden="true"
              variants={variants}
              className="inline-block whitespace-pre"
            >
              {renderLeaf(char)}
            </motion.span>
          ))}
        </motion.span>
      );

    if (!segmentWrapperClassName) {
      return content;
    }

    const defaultWrapperClassName = per === 'line' ? 'block' : 'inline-block';

    return (
      <span
        className={[defaultWrapperClassName, segmentWrapperClassName]
          .filter(Boolean)
          .join(' ')}
      >
        {content}
      </span>
    );
  }
);

AnimationComponent.displayName = 'AnimationComponent';

export function TextEffect({
  children,
  per = 'word',
  as = 'p',
  variants,
  className,
  preset = 'fade',
  delay = 0,
  speedReveal = 1,
  speedSegment = 1,
  trigger = true,
  onAnimationComplete,
  onAnimationStart,
  segmentWrapperClassName,
  segmentClassName,
  containerTransition,
  segmentTransition,
  style,
  viewport,
}: TextEffectProps) {
  const prefersReducedMotion = useReducedMotion();

  const MotionTag = useMemo(
    () => motion.create(as as keyof React.JSX.IntrinsicElements),
    [as]
  );

  const isString = typeof children === 'string';
  const segments = useMemo(
    () => (isString ? splitText(children, per) : []),
    [children, isString, per]
  );

  const baseVariants = preset
    ? presetVariants[preset]
    : { container: defaultContainerVariants, item: defaultItemVariants };

  const stagger = defaultStaggerTimes[per] / speedReveal;
  const baseDuration = 0.3 / speedSegment;

  const customStagger = hasTransition(variants?.container?.visible)
    ? variants?.container?.visible.transition?.staggerChildren
    : undefined;

  const customDelay = hasTransition(variants?.container?.visible)
    ? variants?.container?.visible.transition?.delayChildren
    : undefined;

  const computedVariants = {
    container: createVariantsWithTransition(
      variants?.container || baseVariants.container,
      {
        staggerChildren: customStagger ?? stagger,
        delayChildren: customDelay ?? delay,
        ...containerTransition,
        exit: {
          staggerChildren: customStagger ?? stagger,
          staggerDirection: -1,
        },
      }
    ),
    item: createVariantsWithTransition(variants?.item || baseVariants.item, {
      duration: baseDuration,
      ...segmentTransition,
    }),
  };

  if (prefersReducedMotion) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {isString && segmentClassName ? (
          <span className={segmentClassName}>{children}</span>
        ) : (
          children
        )}
      </Tag>
    );
  }

  const renderRichLineContent = () => {
    const inner = (
      <motion.span variants={computedVariants.item} className="block">
        {segmentClassName ? (
          <span className={segmentClassName}>{children}</span>
        ) : (
          children
        )}
      </motion.span>
    );

    if (!segmentWrapperClassName) {
      return inner;
    }

    return (
      <span
        className={['block', segmentWrapperClassName].filter(Boolean).join(' ')}
      >
        {inner}
      </span>
    );
  };

  const renderSegments = () => {
    if (!isString) {
      return renderRichLineContent();
    }

    return (
      <>
        {per !== 'line' && <span className="sr-only">{children}</span>}
        {segments.map((segment, index) => (
          <AnimationComponent
            key={`${per}-${index}-${segment}`}
            segment={segment}
            variants={computedVariants.item}
            per={per}
            segmentWrapperClassName={segmentWrapperClassName}
            segmentClassName={segmentClassName}
          />
        ))}
      </>
    );
  };

  if (viewport) {
    return (
      <MotionTag
        initial="hidden"
        whileInView={trigger ? 'visible' : 'hidden'}
        viewport={viewport}
        variants={computedVariants.container}
        className={className}
        onAnimationComplete={onAnimationComplete}
        onAnimationStart={onAnimationStart}
        style={style}
      >
        {renderSegments()}
      </MotionTag>
    );
  }

  return (
    <AnimatePresence mode="popLayout">
      {trigger && (
        <MotionTag
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={computedVariants.container}
          className={className}
          onAnimationComplete={onAnimationComplete}
          onAnimationStart={onAnimationStart}
          style={style}
        >
          {renderSegments()}
        </MotionTag>
      )}
    </AnimatePresence>
  );
}
