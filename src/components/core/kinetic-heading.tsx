import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  motion,
  useReducedMotion,
  type Easing,
  type Transition,
  type Variants,
} from 'motion/react';

export interface KineticHeadingSegment {
  /** Text content split by space into 3D spring-animated words */
  text: string;
  /** Apply gradient clip styling directly onto each word's inner <span> */
  gradient?: boolean;
  /** Custom gradient classes applied to each word's inner <span> */
  gradientClassName?: string;
  /** Extra classes applied to each word's inner <span> */
  wordClassName?: string;
  /** Sweep a single ultra-thin photon underline beam right after the last word lands */
  highlightBeam?: boolean;
  /** Punctuation attached tightly to the last word with zero space (e.g. ",") */
  trailingPunctuation?: string;
  /** Optional className for trailingPunctuation */
  trailingPunctuationClassName?: string;
  /** Render this segment as its own block line (e.g. multi-line Hero H1) */
  block?: boolean;
  /** Extra classes on the block line wrapper (e.g. "mt-1") */
  lineClassName?: string;
}

export interface KineticHeadingViewport {
  once?: boolean;
  amount?: 'some' | 'all' | number;
  margin?: string;
}

export type KineticHeadingVariant = 'hero' | 'subtle';

export interface KineticHeadingProps {
  /** Semantic HTML tag for the heading */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'div' | 'span';
  /** Motion intensity preset: "hero" (full 3D/glow/hover) or "subtle" (restrained fade-rise) */
  variant?: KineticHeadingVariant;
  /** Plain text shorthand when a single segment is sufficient */
  text?: string;
  /** Structured segments for mixed normal, gradient, and multi-line headings */
  segments?: KineticHeadingSegment[];
  /** Apply gradient styling when using `text` shorthand */
  gradient?: boolean;
  /** Custom gradient classes when using `text` shorthand */
  gradientClassName?: string;
  /** Run photon underline beam when using `text` shorthand */
  highlightBeam?: boolean;
  /** Enable spring lift on hover per word AFTER reveal completes (Hero H1 only) */
  interactiveHover?: boolean;
  /** Animate immediately on mount or on entering the viewport */
  trigger?: 'mount' | 'inView';
  /** Viewport options when trigger="inView" */
  viewport?: KineticHeadingViewport;
  /** Initial delay before the first word starts (seconds) */
  delay?: number;
  /** Stagger interval between consecutive words (seconds) */
  staggerChildren?: number;
  /** Surface tone for initial emission flash brightness (dark: 1.85, light: 1.2) */
  surfaceTone?: 'auto' | 'dark' | 'light';
  /** Preserved typography classes on the heading element */
  className?: string;
  /** Optional inline styles */
  style?: React.CSSProperties;
}

const MOTION_ELEMENTS = {
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  h4: motion.h4,
  p: motion.p,
  div: motion.div,
  span: motion.span,
} as const;

const WORD_SPRING_TRANSITION: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 18,
  mass: 0.85,
};

const SUBTLE_WORD_TRANSITION: Transition = {
  duration: 0.45,
  ease: [0.22, 1, 0.36, 1],
};

const WORD_HOVER_ANIMATION = {
  y: -4,
  scale: 1.04,
  transition: {
    type: 'spring' as const,
    stiffness: 450,
    damping: 16,
  },
};

const BEAM_EASES: Easing[] = [
  [0.22, 1, 0.36, 1],
  'linear',
  [0.4, 0, 0.2, 1],
];

const DEFAULT_GRADIENT_CLASS =
  'cosmic-gradient-text bg-clip-text text-transparent pb-[0.12em] -mb-[0.12em]';

function useIsDarkTheme(enabled: boolean): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (!enabled || typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, [enabled]);

  return isDark;
}

interface PreparedSegment extends KineticHeadingSegment {
  words: string[];
  startWordIndex: number;
  endWordIndex: number;
  hasFollowingInlineSegment: boolean;
}

interface GradientGroupMetrics {
  totalWidth: number;
  wordOffsets: number[];
  justifyClass: string;
}

interface KineticGradientSegmentProps {
  segment: PreparedSegment;
  wordVariants: Variants;
  totalWords: number;
  interactiveHover: boolean;
  canHoverWords: boolean;
  onLastWordRevealComplete: () => void;
  isBeamActive: boolean;
  beamDelay: number;
  use3DPerspective: boolean;
}

function KineticGradientSegment({
  segment,
  wordVariants,
  totalWords,
  interactiveHover,
  canHoverWords,
  onLastWordRevealComplete,
  isBeamActive,
  beamDelay,
  use3DPerspective,
}: KineticGradientSegmentProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [metrics, setMetrics] = useState<GradientGroupMetrics>({
    totalWidth: 0,
    wordOffsets: [],
    justifyClass: '',
  });

  wordRefs.current.length = segment.words.length;

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      let maxRight = 0;
      const wordOffsets = segment.words.map((_, idx) => {
        const el = wordRefs.current[idx];
        if (!el) return 0;
        const rightEdge = el.offsetLeft + el.offsetWidth;
        if (rightEdge > maxRight) maxRight = rightEdge;
        return el.offsetLeft;
      });
      const totalWidth = Math.max(container.offsetWidth, maxRight);
      const textAlign = window.getComputedStyle(container).textAlign;
      const justifyClass =
        textAlign === 'center'
          ? 'justify-center'
          : textAlign === 'right' || textAlign === 'end'
            ? 'justify-end'
            : 'justify-start';

      setMetrics((prev) => {
        if (
          prev.totalWidth === totalWidth &&
          prev.justifyClass === justifyClass &&
          prev.wordOffsets.length === wordOffsets.length &&
          prev.wordOffsets.every((val, i) => val === wordOffsets[i])
        ) {
          return prev;
        }
        return { totalWidth, wordOffsets, justifyClass };
      });
    };

    measure();

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(container);
    }

    window.addEventListener('resize', measure);

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [
    segment.text,
    segment.words.length,
    segment.trailingPunctuation,
    metrics.justifyClass,
  ]);

  const wrapperMarginClass = segment.hasFollowingInlineSegment
    ? 'mr-[0.32em]'
    : 'mr-0';

  const innerGradientClassName = segment.gradient
    ? [
        segment.gradientClassName ?? DEFAULT_GRADIENT_CLASS,
        'inline-block pb-[0.12em] -mb-[0.12em] kinetic-gradient-word',
        segment.wordClassName,
      ]
        .filter(Boolean)
        .join(' ')
    : segment.wordClassName;

  return (
    <span
      ref={containerRef}
      className={[
        'relative inline-flex flex-wrap items-baseline gap-x-[0.32em] max-w-full align-baseline',
        segment.gradient ? 'kinetic-gradient-group' : '',
        use3DPerspective ? '[perspective:900px]' : '',
        metrics.justifyClass,
        wrapperMarginClass,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {segment.words.map((word, wordIdxInSeg) => {
        const globalWordIndex = segment.startWordIndex + wordIdxInSeg;
        const isLastInSeg = wordIdxInSeg === segment.words.length - 1;
        const isLastWordOverall = globalWordIndex === totalWords - 1;
        const wordOffsetLeft = metrics.wordOffsets[wordIdxInSeg] ?? 0;

        const innerSpanStyle: React.CSSProperties | undefined = segment.gradient
          ? {
              paddingBottom: '0.12em',
              marginBottom: '-0.12em',
              paddingTop: '0.06em',
              marginTop: '-0.06em',
              backgroundRepeat: 'repeat-x',
              ...(metrics.totalWidth > 0
                ? {
                    backgroundSize: `${metrics.totalWidth}px 100%`,
                    backgroundPosition: `calc(var(--grad-progress, 0) * ${metrics.totalWidth}px - ${wordOffsetLeft}px) 0`,
                  }
                : {
                    backgroundSize: '100% 100%',
                    backgroundPosition: '0 0',
                  }),
            }
          : undefined;

        return (
          <motion.span
            key={`word-${globalWordIndex}-${word}`}
            ref={(el) => {
              wordRefs.current[wordIdxInSeg] = el;
            }}
            aria-hidden="true"
            variants={wordVariants}
            whileHover={canHoverWords ? WORD_HOVER_ANIMATION : undefined}
            onAnimationComplete={
              interactiveHover && isLastWordOverall
                ? (definition) => {
                    if (definition === 'visible') {
                      onLastWordRevealComplete();
                    }
                  }
                : undefined
            }
            className={[
              'inline-block origin-bottom',
              interactiveHover ? 'cursor-default' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {innerGradientClassName || innerSpanStyle ? (
              <span className={innerGradientClassName} style={innerSpanStyle}>
                {word}
              </span>
            ) : (
              word
            )}
            {isLastInSeg && segment.trailingPunctuation ? (
              <span className={segment.trailingPunctuationClassName}>
                {segment.trailingPunctuation}
              </span>
            ) : null}
          </motion.span>
        );
      })}

      {segment.highlightBeam && (
        <motion.span
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0, originX: 0 }}
          animate={
            isBeamActive
              ? {
                  scaleX: [0, 1, 1, 0],
                  opacity: [0, 1, 1, 0],
                  originX: [0, 0, 1, 1],
                }
              : { scaleX: 0, opacity: 0, originX: 0 }
          }
          transition={{
            delay: beamDelay,
            duration: 0.9,
            times: [0, 0.44, 0.5, 1],
            ease: BEAM_EASES,
          }}
          className={[
            'pointer-events-none absolute -bottom-[0.04em] left-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-violet-400 to-cyan-300 shadow-[0_0_10px_rgba(139,92,246,0.55)]',
            segment.trailingPunctuation ? 'right-[0.2em]' : 'right-0',
          ].join(' ')}
        />
      )}
    </span>
  );
}

export function KineticHeading({
  as = 'h2',
  variant = 'subtle',
  text,
  segments,
  gradient = false,
  gradientClassName,
  highlightBeam = false,
  interactiveHover = false,
  trigger = 'inView',
  viewport = { once: true, amount: 0.25 },
  delay = 0,
  staggerChildren,
  surfaceTone = 'auto',
  className,
  style,
}: KineticHeadingProps) {
  const isSubtle = variant === 'subtle';
  const effectiveInteractiveHover = isSubtle ? false : interactiveHover;
  const effectiveStaggerChildren = staggerChildren ?? (isSubtle ? 0.035 : 0.065);
  const prefersReducedMotion = useReducedMotion();
  const isDarkTheme = useIsDarkTheme(!isSubtle);
  const [isRevealComplete, setIsRevealComplete] = useState(false);
  const [isBeamActive, setIsBeamActive] = useState(
    !isSubtle && trigger === 'mount'
  );

  const isDarkSurface =
    surfaceTone === 'dark'
      ? true
      : surfaceTone === 'light'
        ? false
        : isDarkTheme;

  const hiddenBrightness = isDarkSurface ? 1.85 : 1.2;

  const { preparedSegments, totalWords, accessibleText, hasAnyBeam } = useMemo(() => {
    const rawSegments: KineticHeadingSegment[] =
      segments && segments.length > 0
        ? segments
        : text
          ? [
              {
                text,
                gradient,
                gradientClassName,
                highlightBeam,
              },
            ]
          : [];

    let cursor = 0;
    const prepared: PreparedSegment[] = rawSegments.map((seg, idx) => {
      const words = seg.text
        .trim()
        .split(' ')
        .filter((w) => w.length > 0);
      const startWordIndex = cursor;
      const endWordIndex = cursor + Math.max(words.length - 1, 0);
      cursor += words.length;

      const nextSeg = rawSegments[idx + 1];
      const hasFollowingInlineSegment = Boolean(
        nextSeg && !seg.block && !nextSeg.block
      );

      return {
        ...seg,
        highlightBeam: isSubtle ? false : seg.highlightBeam,
        words,
        startWordIndex,
        endWordIndex,
        hasFollowingInlineSegment,
      };
    });

    const fullText = prepared
      .map((seg) => `${seg.words.join(' ')}${seg.trailingPunctuation ?? ''}`)
      .filter(Boolean)
      .join(' ');

    return {
      preparedSegments: prepared,
      totalWords: cursor,
      accessibleText: fullText,
      hasAnyBeam: prepared.some((seg) => Boolean(seg.highlightBeam)),
    };
  }, [segments, text, gradient, gradientClassName, highlightBeam, isSubtle]);

  const containerVariants = useMemo<Variants>(
    () => ({
      hidden: { opacity: 1 },
      visible: {
        opacity: 1,
        transition: {
          delayChildren: delay,
          staggerChildren: effectiveStaggerChildren,
        },
      },
    }),
    [delay, effectiveStaggerChildren]
  );

  const wordVariants = useMemo<Variants>(() => {
    if (isSubtle) {
      return {
        hidden: {
          opacity: 0,
          y: 12,
          filter: 'blur(6px)',
        },
        visible: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: SUBTLE_WORD_TRANSITION,
        },
      };
    }

    return {
      hidden: {
        opacity: 0,
        y: 28,
        rotateX: 48,
        scale: 0.9,
        filter: `blur(12px) brightness(${hiddenBrightness})`,
      },
      visible: {
        opacity: 1,
        y: 0,
        rotateX: 0,
        scale: 1,
        filter: 'blur(0px) brightness(1)',
        transition: WORD_SPRING_TRANSITION,
      },
    };
  }, [isSubtle, hiddenBrightness]);

  const MotionTag = MOTION_ELEMENTS[as];
  const canHoverWords =
    effectiveInteractiveHover && !prefersReducedMotion && isRevealComplete;

  if (prefersReducedMotion) {
    return (
      <MotionTag
        initial={{ opacity: 0 }}
        animate={trigger === 'mount' ? { opacity: 1 } : undefined}
        whileInView={trigger === 'inView' ? { opacity: 1 } : undefined}
        viewport={trigger === 'inView' ? viewport : undefined}
        transition={{ duration: 0.35, delay, ease: 'easeOut' }}
        className={className}
        style={style}
      >
        {preparedSegments.map((seg, segIdx) => {
          const innerGradientClass = seg.gradient
            ? [
                seg.gradientClassName ?? DEFAULT_GRADIENT_CLASS,
                'inline-block pb-[0.12em] -mb-[0.12em]',
                seg.wordClassName,
              ]
                .filter(Boolean)
                .join(' ')
            : seg.wordClassName;

          const content = (
            <>
              <span
                className={innerGradientClass}
                style={
                  seg.gradient
                    ? {
                        paddingBottom: '0.12em',
                        marginBottom: '-0.12em',
                        paddingTop: '0.06em',
                        marginTop: '-0.06em',
                      }
                    : undefined
                }
              >
                {seg.words.join(' ')}
              </span>
              {seg.trailingPunctuation && (
                <span className={seg.trailingPunctuationClassName}>
                  {seg.trailingPunctuation}
                </span>
              )}
              {seg.hasFollowingInlineSegment ? ' ' : null}
            </>
          );

          if (seg.block) {
            return (
              <span
                key={`rm-seg-${segIdx}`}
                className={['block', seg.lineClassName].filter(Boolean).join(' ')}
              >
                {content}
              </span>
            );
          }

          return <React.Fragment key={`rm-seg-${segIdx}`}>{content}</React.Fragment>;
        })}
      </MotionTag>
    );
  }

  const renderPlainWordSpan = (
    seg: PreparedSegment,
    word: string,
    wordIdxInSeg: number,
    isLastWordInSegment: boolean,
    addRightMargin: boolean
  ) => {
    const globalWordIndex = seg.startWordIndex + wordIdxInSeg;
    const isLastWordOverall = globalWordIndex === totalWords - 1;

    return (
      <motion.span
        key={`word-${globalWordIndex}-${word}`}
        aria-hidden="true"
        variants={wordVariants}
        whileHover={canHoverWords ? WORD_HOVER_ANIMATION : undefined}
        onAnimationComplete={
          effectiveInteractiveHover && isLastWordOverall
            ? (definition) => {
                if (definition === 'visible') {
                  setIsRevealComplete(true);
                }
              }
            : undefined
        }
        className={[
          'inline-block origin-bottom',
          addRightMargin ? 'mr-[0.32em] last:mr-0' : 'mr-0',
          effectiveInteractiveHover ? 'cursor-default' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {seg.wordClassName ? (
          <span className={seg.wordClassName}>{word}</span>
        ) : (
          word
        )}
        {isLastWordInSegment && seg.trailingPunctuation ? (
          <span className={seg.trailingPunctuationClassName}>
            {seg.trailingPunctuation}
          </span>
        ) : null}
      </motion.span>
    );
  };

  const renderSegmentContent = (seg: PreparedSegment, segIdx: number) => {
    const needsGroupWrapper = Boolean(seg.gradient || seg.highlightBeam);
    const beamDelay = delay + seg.endWordIndex * effectiveStaggerChildren + 0.24;

    if (needsGroupWrapper) {
      return (
        <KineticGradientSegment
          key={`seg-group-${segIdx}`}
          segment={seg}
          wordVariants={wordVariants}
          totalWords={totalWords}
          interactiveHover={effectiveInteractiveHover}
          canHoverWords={canHoverWords}
          onLastWordRevealComplete={() => setIsRevealComplete(true)}
          isBeamActive={isBeamActive}
          beamDelay={beamDelay}
          use3DPerspective={!isSubtle}
        />
      );
    }

    return (
      <React.Fragment key={`seg-plain-${segIdx}`}>
        {seg.words.map((word, wordIdx) => {
          const isLastInSeg = wordIdx === seg.words.length - 1;
          const addRightMargin =
            !isLastInSeg || seg.hasFollowingInlineSegment;
          return renderPlainWordSpan(
            seg,
            word,
            wordIdx,
            isLastInSeg,
            addRightMargin
          );
        })}
      </React.Fragment>
    );
  };

  return (
    <MotionTag
      initial="hidden"
      animate={trigger === 'mount' ? 'visible' : undefined}
      whileInView={trigger === 'inView' ? 'visible' : undefined}
      viewport={trigger === 'inView' ? viewport : undefined}
      onViewportEnter={
        trigger === 'inView' && hasAnyBeam
          ? () => setIsBeamActive(true)
          : undefined
      }
      variants={containerVariants}
      className={[!isSubtle ? '[perspective:900px]' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      <span className="sr-only">{accessibleText}</span>
      {preparedSegments.map((seg, segIdx) => {
        if (seg.block) {
          return (
            <span
              key={`seg-line-${segIdx}`}
              className={[
                'block',
                !isSubtle ? '[perspective:900px]' : '',
                seg.lineClassName,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {renderSegmentContent(seg, segIdx)}
            </span>
          );
        }

        return renderSegmentContent(seg, segIdx);
      })}
    </MotionTag>
  );
}
