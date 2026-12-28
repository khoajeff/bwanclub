import { useEffect, type CSSProperties } from 'react';

/**
 * Helper to attach a TasteSkill-style stagger index (`--enter-i`) to any `[data-enter]` element.
 */
export function enterStyle(index: number): CSSProperties {
  return { '--enter-i': index } as CSSProperties;
}

/**
 * Global one-shot IntersectionObserver powering `[data-enter]` / `[data-entered]` scroll reveals.
 * - Restrained 28px travel, 0.9s expo-out deceleration (`cubic-bezier(0.16, 1, 0.3, 1)`), 70ms stagger.
 * - Never reverses on scroll-up (matches TasteSkill's calm editorial discipline).
 * - Sets `data-enter-settled` once the entrance completes so hover transforms/borders stay crisp with zero delay.
 * - Auto-observes dynamically mounted route/filter nodes via MutationObserver.
 */
export function useScrollEnterObserver(routeKey?: string): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const root = document.documentElement;
    root.classList.add('enter-ready');

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const settledTimers = new Set<number>();

    const revealElement = (el: HTMLElement) => {
      if (el.hasAttribute('data-entered')) return;
      el.setAttribute('data-entered', '');

      if (prefersReducedMotion) {
        el.setAttribute('data-enter-settled', '');
        return;
      }

      const rawIdx = el.style.getPropertyValue('--enter-i').trim();
      const idx = Number.isFinite(Number(rawIdx)) ? Math.max(0, Number(rawIdx)) : 0;
      const settleDelayMs = 960 + idx * 70;

      const timer = window.setTimeout(() => {
        el.setAttribute('data-enter-settled', '');
        settledTimers.delete(timer);
      }, settleDelayMs);
      settledTimers.add(timer);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) {
                  const target = entry.target as HTMLElement;
                  revealElement(target);
                  observer?.unobserve(target);
                }
              }
            },
            {
              threshold: 0.06,
              rootMargin: '0px 0px -6% 0px',
            }
          )
        : null;

    const scanNodes = () => {
      const vh = window.innerHeight || 900;
      const nodes = document.querySelectorAll<HTMLElement>(
        '[data-enter]:not([data-entered])'
      );

      nodes.forEach((node) => {
        if (prefersReducedMotion || !observer) {
          revealElement(node);
          return;
        }
        const rect = node.getBoundingClientRect();
        // Immediately reveal items already above or well inside the viewport on initial load/route change
        if (rect.height > 0 && rect.top < vh * 0.94 && rect.bottom > 0) {
          // Defer by 1 animation frame so initial `opacity: 0` paints cleanly before transitioning in
          window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
              revealElement(node);
            });
          });
          return;
        }
        observer.observe(node);
      });
    };

    scanNodes();

    // Re-scan after AnimatePresence route transition mounts the new route tree
    const postRouteTimer = window.setTimeout(scanNodes, 420);

    const mutationObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver((mutations) => {
            let hasAddedElements = false;
            for (const m of mutations) {
              if (m.addedNodes.length > 0) {
                hasAddedElements = true;
                break;
              }
            }
            if (hasAddedElements) {
              scanNodes();
            }
          })
        : null;

    mutationObserver?.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      window.clearTimeout(postRouteTimer);
      settledTimers.forEach((id) => window.clearTimeout(id));
      settledTimers.clear();
      observer?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [routeKey]);
}
