import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

export interface CelestialThemeToggleProps {
  isDark: boolean;
  onToggle: (event: React.MouseEvent<HTMLButtonElement>) => void;
  lang: 'vi' | 'en';
  className?: string;
  /** Optional override for CSS `view-transition-name` (defaults to `celestial-toggle`). */
  transitionName?: string;
}

export const CelestialThemeToggle: React.FC<CelestialThemeToggleProps> = ({
  isDark,
  onToggle,
  lang,
  className = '',
  transitionName,
}) => {
  const rawId = useId();
  const uid = `celestial-${rawId.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

  const [meteorKey, setMeteorKey] = useState(0);
  const prevIsDarkRef = useRef(isDark);
  const meteorCounterRef = useRef(0);
  const lastMeteorTimeRef = useRef(0);
  const meteorDelayTimerRef = useRef<number | null>(null);
  const meteorClearTimerRef = useRef<number | null>(null);

  const clearMeteorTimers = useCallback(() => {
    if (meteorDelayTimerRef.current !== null) {
      window.clearTimeout(meteorDelayTimerRef.current);
      meteorDelayTimerRef.current = null;
    }
    if (meteorClearTimerRef.current !== null) {
      window.clearTimeout(meteorClearTimerRef.current);
      meteorClearTimerRef.current = null;
    }
  }, []);

  const triggerMeteor = useCallback(
    (force = false, delayMs = 0) => {
      const now = Date.now();
      if (!force && now - lastMeteorTimeRef.current < 700) {
        return;
      }
      lastMeteorTimeRef.current = now;
      clearMeteorTimers();

      const launch = () => {
        meteorCounterRef.current += 1;
        setMeteorKey(meteorCounterRef.current);
        meteorClearTimerRef.current = window.setTimeout(() => {
          setMeteorKey(0);
          meteorClearTimerRef.current = null;
        }, 860);
      };

      if (delayMs > 0) {
        meteorDelayTimerRef.current = window.setTimeout(() => {
          meteorDelayTimerRef.current = null;
          launch();
        }, delayMs);
      } else {
        launch();
      }
    },
    [clearMeteorTimers],
  );

  useEffect(() => {
    const wasDark = prevIsDarkRef.current;
    prevIsDarkRef.current = isDark;

    if (!wasDark && isDark) {
      triggerMeteor(true, 130);
    } else if (!isDark) {
      lastMeteorTimeRef.current = 0;
      clearMeteorTimers();
      setMeteorKey(0);
    }
  }, [isDark, triggerMeteor, clearMeteorTimers]);

  useEffect(() => clearMeteorTimers, [clearMeteorTimers]);

  const handleMouseEnter = () => {
    if (isDark) {
      triggerMeteor(false, 0);
    }
  };

  const accessibleLabel =
    lang === 'vi'
      ? isDark
        ? 'Chuyển sang giao diện Sáng'
        : 'Chuyển sang giao diện Tối'
      : isDark
      ? 'Switch to Light Mode'
      : 'Switch to Dark Mode';

  const shellStyle = transitionName
    ? ({ '--celestial-transition-name': transitionName } as React.CSSProperties)
    : undefined;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      onClick={onToggle}
      onMouseEnter={handleMouseEnter}
      style={shellStyle}
      className={`celestial-toggle-shell celestial-theme-toggle w-[64px] h-[30px] rounded-full p-[3px] relative overflow-hidden cursor-pointer select-none shrink-0 inline-flex items-center ring-1 ring-slate-900/12 dark:ring-white/15 hover:ring-[#8B85FF]/55 shadow-[inset_0_2px_5px_rgba(0,0,0,0.38)] transition-shadow duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C63FF] ${className}`.trim()}
    >
      {/* Light Mode: Poetic BWAN-harmonized pastel dawn sky */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background:
            'linear-gradient(135deg, #6366F1 0%, #8B85FF 42%, #DDD6FE 76%, #FDE68A 100%)',
        }}
      />

      {/* Light Mode: Two translucent pearlescent cloud tiers drifting gently at lower right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 30"
        fill="none"
        className={`pointer-events-none absolute inset-0 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'
        }`}
      >
        <defs>
          <linearGradient id={`${uid}-cloud-back`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#F5F3FF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={`${uid}-cloud-front`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
            <stop offset="60%" stopColor="#FFFBEB" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <path
          d="M24 31 L24 25.5 C26.2 23.4 29.2 23.2 31.4 24.4 C33.2 20.6 37.8 19.6 41 21.8 C43.4 17.8 48.6 17.2 52 19.8 C54.6 17.6 58.6 17.8 61.2 20.2 C63.4 19.6 65.6 20.4 67 22 L67 31 Z"
          fill={`url(#${uid}-cloud-back)`}
          className="celestial-cloud-back"
        />
        <path
          d="M28 31 L28 27 C30.4 25.2 33.4 25.2 35.4 26.2 C37.2 23.2 41.4 22.6 44.2 24.4 C46.4 21.6 50.8 21.2 53.6 23.2 C56 21.4 59.8 21.6 62.2 23.8 C64.2 23.2 66.2 23.8 68 25.4 L68 31 Z"
          fill={`url(#${uid}-cloud-front)`}
          className="celestial-cloud-front"
        />
      </svg>

      {/* Dark Mode: Deep brand-violet galactic midnight sky */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'linear-gradient(135deg, #060818 0%, #171342 55%, #372886 100%)',
        }}
      />

      {/* Dark Mode: Soft curving nebula ribbon & mini shooting star */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 30"
        fill="none"
        className={`pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <defs>
          <filter
            id={`${uid}-nebula-blur`}
            x="-30%"
            y="-40%"
            width="160%"
            height="180%"
          >
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
          <linearGradient id={`${uid}-nebula-ribbon`} x1="4%" y1="88%" x2="94%" y2="12%">
            <stop offset="0%" stopColor="#6C63FF" stopOpacity="0" />
            <stop offset="28%" stopColor="#6C63FF" stopOpacity="0.35" />
            <stop offset="58%" stopColor="#8B85FF" stopOpacity="0.24" />
            <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${uid}-nebula-ice`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#6C63FF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
          <linearGradient
            id={`${uid}-meteor-grad`}
            gradientUnits="userSpaceOnUse"
            x1="-14"
            y1="0"
            x2="0.65"
            y2="0"
          >
            <stop offset="0%" stopColor="#6C63FF" stopOpacity="0" />
            <stop offset="42%" stopColor="#8B85FF" stopOpacity="0.52" />
            <stop offset="80%" stopColor="#E0E7FF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
          </linearGradient>
        </defs>

        <g className="celestial-nebula-drift" filter={`url(#${uid}-nebula-blur)`}>
          <path
            d="M -2 24 C 12 20, 20 11, 34 12 C 46 13, 54 6, 66 4"
            stroke={`url(#${uid}-nebula-ribbon)`}
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <ellipse
            cx="22"
            cy="11"
            rx="11"
            ry="4.2"
            transform="rotate(-14 22 11)"
            fill={`url(#${uid}-nebula-ice)`}
          />
        </g>

        {isDark && meteorKey > 0 && (
          <g key={meteorKey} transform="translate(35.5 5.2) rotate(152)">
            <g className="celestial-meteor-streak">
              <path
                d="M -14 0 L 0 -0.56 L 0.65 0 L 0 0.56 Z"
                fill={`url(#${uid}-meteor-grad)`}
              />
              <circle cx="0" cy="0" r="1.45" fill="#C4B5FD" opacity="0.42" />
              <circle cx="0" cy="0" r="0.7" fill="#FFFFFF" />
            </g>
          </g>
        )}
      </svg>

      {/* Dark Mode: 7 fine star dots + 2 four-point sparkle stars twinkling out of phase */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 30"
        fill="none"
        className={`pointer-events-none absolute inset-0 w-full h-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
        }`}
      >
        <circle cx="6.8" cy="18.2" r="0.58" fill="#E0E7FF" className="celestial-twinkle-2" />
        <circle cx="17.2" cy="6.4" r="0.62" fill="#FFFFFF" className="celestial-twinkle-3" />
        <circle cx="18.8" cy="15.8" r="0.76" fill="#F8FAFC" className="celestial-twinkle-1" />
        <circle cx="13.8" cy="22.8" r="0.5" fill="#C4B5FD" className="celestial-twinkle-4" />
        <circle cx="24.8" cy="8.5" r="0.68" fill="#BAE6FD" className="celestial-twinkle-2" />
        <circle cx="33.2" cy="7.2" r="0.52" fill="#E0E7FF" className="celestial-twinkle-3" />
        <circle cx="22.4" cy="23.6" r="0.48" fill="#DDD6FE" className="celestial-twinkle-4" />

        <g transform="translate(11.4 9.6)">
          <path
            d="M 0 -2.65 Q 0 0 2.65 0 Q 0 0 0 2.65 Q 0 0 -2.65 0 Q 0 0 0 -2.65 Z"
            fill="#FFFFFF"
            className="celestial-sparkle-1"
          />
        </g>
        <g transform="translate(28.6 19.6)">
          <path
            d="M 0 -2.05 Q 0 0 2.05 0 Q 0 0 0 2.05 Q 0 0 -2.05 0 Q 0 0 0 -2.05 Z"
            fill="#E0E7FF"
            className="celestial-sparkle-2"
          />
        </g>
      </svg>

      {/* Sliding Celestial Orb: Warm Cream Sun <-> Silver-Violet Crescent Moon via Eclipse Mask */}
      <span
        aria-hidden="true"
        className={`relative z-10 flex items-center justify-center w-[24px] h-[24px] rounded-full transform-gpu transition-transform duration-500 ease-[cubic-bezier(0.34,1.38,0.64,1)] ${
          isDark ? 'translate-x-[34px]' : 'translate-x-0'
        }`}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          className={`w-[24px] h-[24px] transition-[filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark
              ? 'drop-shadow-[0_0_4px_rgba(196,181,253,0.52)]'
              : 'drop-shadow-[0_0_4px_rgba(253,224,71,0.52)]'
          }`}
        >
          <defs>
            <radialGradient id={`${uid}-sun-aura`} cx="50%" cy="50%" r="50%">
              <stop offset="35%" stopColor="#FEF08A" stopOpacity="0.44" />
              <stop offset="72%" stopColor="#FDE68A" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={`${uid}-sun-grad`} cx="34%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="56%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F59E0B" />
            </radialGradient>

            <linearGradient id={`${uid}-moon-grad`} x1="16%" y1="12%" x2="88%" y2="88%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="52%" stopColor="#E0E7FF" />
              <stop offset="100%" stopColor="#C4B5FD" />
            </linearGradient>

            <linearGradient id={`${uid}-orbit-back`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#8B85FF" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#C4B5FD" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#8B85FF" stopOpacity="0.18" />
            </linearGradient>

            <linearGradient id={`${uid}-orbit-front`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#8B85FF" stopOpacity="0.24" />
              <stop offset="36%" stopColor="#E0E7FF" stopOpacity="0.78" />
              <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.3" />
            </linearGradient>

            <mask id={`${uid}-eclipse-mask`}>
              <rect x="0" y="0" width="24" height="24" fill="white" />
              <circle
                cx="12"
                cy="12"
                r="6.4"
                fill="black"
                className="celestial-eclipse-shadow"
                style={{
                  transform: isDark
                    ? 'translate(-3.2px, -2.3px)'
                    : 'translate(-18px, -13px)',
                }}
              />
            </mask>
          </defs>

          {/* Light Mode: Soft warm solar aura */}
          <circle
            cx="12"
            cy="12"
            r="11"
            fill={`url(#${uid}-sun-aura)`}
            style={{
              opacity: isDark ? 0 : 1,
              transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />

          {/* Light Mode: Delicate soft sun rays slowly rotating */}
          <g
            className="celestial-orb-origin"
            style={{
              opacity: isDark ? 0 : 1,
              transform: isDark ? 'scale(0.55) rotate(-32deg)' : 'scale(1) rotate(0deg)',
              transition:
                'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.34, 1.38, 0.64, 1)',
            }}
          >
            <g className="celestial-sun-rays">
              <line x1="12" y1="3.9" x2="12" y2="1.9" stroke="#FEF3C7" strokeWidth="1.05" strokeLinecap="round" opacity="0.92" />
              <line x1="12" y1="20.1" x2="12" y2="22.1" stroke="#FEF3C7" strokeWidth="1.05" strokeLinecap="round" opacity="0.92" />
              <line x1="3.9" y1="12" x2="1.9" y2="12" stroke="#FEF3C7" strokeWidth="1.05" strokeLinecap="round" opacity="0.92" />
              <line x1="20.1" y1="12" x2="22.1" y2="12" stroke="#FEF3C7" strokeWidth="1.05" strokeLinecap="round" opacity="0.92" />
              <line x1="17.87" y1="6.13" x2="18.89" y2="5.11" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" opacity="0.68" />
              <line x1="17.87" y1="17.87" x2="18.89" y2="18.89" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" opacity="0.68" />
              <line x1="6.13" y1="17.87" x2="5.11" y2="18.89" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" opacity="0.68" />
              <line x1="6.13" y1="6.13" x2="5.11" y2="5.11" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" opacity="0.68" />
            </g>
          </g>

          {/* Dark Mode: Tilted planetary orbital ring (back arc behind moon) */}
          <g
            className="celestial-orb-origin"
            style={{
              opacity: isDark ? 1 : 0,
              transform: isDark ? 'scale(1)' : 'scale(0.75)',
              transition:
                'opacity 450ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.34, 1.38, 0.64, 1)',
            }}
          >
            <g className="celestial-orbit-ring">
              <path
                d="M 1.4 12 A 10.6 3.7 0 0 1 22.6 12"
                stroke={`url(#${uid}-orbit-back)`}
                strokeWidth="0.65"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* Core Celestial Disc: Sun <-> Crescent Moon via Eclipse Cutout */}
          <g mask={`url(#${uid}-eclipse-mask)`}>
            <circle
              cx="12"
              cy="12"
              r="6.2"
              fill={`url(#${uid}-sun-grad)`}
              style={{
                opacity: isDark ? 0 : 1,
                transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
            <circle
              cx="12"
              cy="12"
              r="7.2"
              fill={`url(#${uid}-moon-grad)`}
              style={{
                opacity: isDark ? 1 : 0,
                transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </g>

          {/* Dark Mode: Tilted planetary orbital ring (front arc + orbital glint in front of moon) */}
          <g
            className="celestial-orb-origin"
            style={{
              opacity: isDark ? 1 : 0,
              transform: isDark ? 'scale(1)' : 'scale(0.75)',
              transition:
                'opacity 450ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.34, 1.38, 0.64, 1)',
            }}
          >
            <g className="celestial-orbit-ring">
              <path
                d="M 22.6 12 A 10.6 3.7 0 0 1 1.4 12"
                stroke={`url(#${uid}-orbit-front)`}
                strokeWidth="0.72"
                strokeLinecap="round"
              />
              <circle cx="20.99" cy="13.96" r="1.4" fill="#C4B5FD" opacity="0.34" />
              <circle cx="20.99" cy="13.96" r="0.76" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      </span>
    </button>
  );
};
