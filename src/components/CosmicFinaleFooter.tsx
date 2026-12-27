import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppLanguage, AppRoute } from './Navbar';
import { BwanHexLogo } from './BwanHexLogo';
import { TextEffect } from './core/text-effect';

export interface CosmicFinaleFooterProps {
  activeTab: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenJoinModal: (defaultDept?: string) => void;
  lang: AppLanguage;
}

export const CosmicFinaleFooter: React.FC<CosmicFinaleFooterProps> = ({
  activeTab,
  onNavigate,
  onOpenJoinModal,
  lang,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const isHome = activeTab === '/';
  const [finaleLitRevealed, setFinaleLitRevealed] = useState(false);

  useEffect(() => {
    if (!isHome) {
      setFinaleLitRevealed(false);
      return;
    }
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (motionQuery?.matches) {
      stageEl.style.setProperty('--finale-p', '1');
      setFinaleLitRevealed(true);
      return;
    }

    let rafId: number | null = null;
    let lastWritten = -1;
    let revealedOnce = false;

    const computeAndApply = () => {
      rafId = null;
      const el = stageRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const scrollableSpan = Math.max(el.offsetHeight - vh, 1);

      // Begin rising gently as the stage enters the lower portion of the viewport,
      // hold "Learn Not Study." cleanly at center, then fade it out completely
      // before sticky releases into the footer & giant BWAN CLUB wordmark.
      const startTop = vh * 0.42;
      const endTop = -scrollableSpan * 0.94;
      const raw = (startTop - rect.top) / Math.max(startTop - endTop, 1);
      const progress = Math.min(1, Math.max(0, raw));
      const quantized = Math.round(progress * 1000) / 1000;

      if (quantized !== lastWritten) {
        lastWritten = quantized;
        el.style.setProperty('--finale-p', String(quantized));
      }

      if (!revealedOnce && quantized >= 0.12) {
        revealedOnce = true;
        setFinaleLitRevealed(true);
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(computeAndApply);
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        stageEl.style.setProperty('--finale-p', '1');
        revealedOnce = true;
        setFinaleLitRevealed(true);
      } else {
        lastWritten = -1;
        scheduleUpdate();
      }
    };

    computeAndApply();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    motionQuery?.addEventListener?.('change', handleMotionChange);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      motionQuery?.removeEventListener?.('change', handleMotionChange);
    };
  }, [isHome]);

  const navLinks: { path: AppRoute; label: string }[] = [
    { path: '/', label: lang === 'vi' ? 'Tổng quan' : 'Overview' },
    { path: '/phan-ban', label: lang === 'vi' ? 'Phân ban' : 'Divisions' },
    { path: '/du-an', label: lang === 'vi' ? 'Dự án' : 'Projects' },
    { path: '/su-kien', label: lang === 'vi' ? 'Sự kiện' : 'Events' },
    { path: '/lab-ao', label: lang === 'vi' ? 'Lab ảo' : 'Virtual Lab' },
    { path: '/donate', label: lang === 'vi' ? 'Quyên góp' : 'Donate' },
  ];

  const isDonateRouteActive =
    activeTab === '/donate' ||
    activeTab === '/quyen-gop' ||
    activeTab === '/leaderboard' ||
    activeTab === '/bxh';

  return (
    <div className="relative z-10">
      {/* PART A: Scroll-Driven Horizon Finale (Full on Overview, Compact Horizon Bridge on Sub-Pages) */}
      {isHome ? (
        <section
          ref={stageRef}
          aria-label={
            lang === 'vi'
              ? 'Tuyên ngôn tinh thần BWAN CLUB'
              : 'BWAN CLUB Spirit Manifesto'
          }
          className="cosmic-finale-stage relative h-[235vh]"
        >
          <div className="cosmic-finale-stage-sticky sticky top-0 h-screen overflow-hidden flex items-center justify-center">
            {/* Layer 1: Rising Deep Cosmic Night Curtain (#060711) */}
            <div aria-hidden="true" className="cosmic-finale-night-curtain" />

            {/* Layer 2: Rising Violet-Indigo-Sky Milky Way Horizon Wave */}
            <div aria-hidden="true" className="cosmic-finale-horizon-wave" />
            <div aria-hidden="true" className="cosmic-finale-horizon-crest" />

            {/* Layer 3: Subtle Deep-Space Starfield emerging with the night sky */}
            <div aria-hidden="true" className="cosmic-finale-starfield" />

            {/* Layer 4: Center Cinematic Typography */}
            <div className="relative z-10 max-w-5xl mx-auto px-6 flex flex-col items-center text-center">
              <p className="cosmic-finale-kicker mb-5 sm:mb-6 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.26em] text-[#4B5063] dark:text-[#C4B5FD]/85">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#8B85FF] shadow-[0_0_10px_rgba(139,133,255,0.9)]"
                />
                <span>
                  {lang === 'vi'
                    ? 'Tinh thần BWAN từ 2021'
                    : 'The BWAN Spirit since 2021'}
                </span>
              </p>

              <div className="relative inline-grid place-items-center">
                {/* Soft Misty Entrance Layer (adapts to Light & Dark surface before horizon sweep) */}
                <span
                  aria-hidden="true"
                  className="col-start-1 row-start-1 select-none"
                >
                  <TextEffect
                    as="span"
                    per="word"
                    preset="fade-in-blur"
                    viewport={{ once: true, amount: 0.3 }}
                    className="cosmic-finale-headline-mist block font-display font-bold tracking-tight text-center leading-none text-[#11131D] dark:text-white"
                    style={{ fontSize: 'clamp(2.75rem, 7.5vw, 5.75rem)' }}
                  >
                    Learn Not Study.
                  </TextEffect>
                </span>

                {/* Radiant White Illuminated Layer (revealed crisply word-by-word once as horizon wave rises) */}
                <h2
                  aria-label="Learn Not Study."
                  className="cosmic-finale-headline-lit col-start-1 row-start-1 font-display font-bold tracking-tight text-center leading-none text-white"
                  style={{ fontSize: 'clamp(2.75rem, 7.5vw, 5.75rem)' }}
                >
                  <TextEffect
                    as="span"
                    per="word"
                    preset="fade-in-blur"
                    trigger={finaleLitRevealed}
                  >
                    Learn Not Study.
                  </TextEffect>
                </h2>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div
          aria-hidden="true"
          className="hidden dark:block h-20 w-full pointer-events-none"
        />
      )}

      {/* PART B: Editorial Footer & Bottom Horizon Giant Wordmark */}
      <footer
        className={`relative overflow-hidden transition-colors duration-300 ${
          isHome
            ? '-mt-px bg-[#060711] dark:bg-transparent text-[#F5F6FA] min-h-screen flex flex-col justify-between'
            : 'bg-white dark:bg-transparent text-[#11131D] dark:text-[#F5F6FA] border-t border-slate-200/85 dark:border-t-0'
        }`}
      >
        {/* Subtle deep-space starfield & bottom horizon aura (Overview cosmic finale only) */}
        {isHome && (
          <>
            <div
              aria-hidden="true"
              className="cosmic-footer-starfield dark:hidden pointer-events-none absolute inset-0"
            />
            <div
              aria-hidden="true"
              className="cosmic-footer-bottom-glow pointer-events-none absolute inset-x-0 bottom-0 h-[460px] sm:h-[560px]"
            />
          </>
        )}

        <div>
          {/* Delicate cosmic hairline accent along top edge of editorial container */}
          <div
            aria-hidden="true"
            className={`relative z-10 max-w-5xl mx-auto px-6 ${
              isHome ? '' : 'hidden dark:block'
            }`}
          >
            <div className="h-px w-full bg-gradient-to-r from-transparent via-white/12 to-transparent" />
          </div>

          {/* Main Editorial Footer Content */}
          <div
            className={`relative z-10 max-w-5xl mx-auto px-6 ${
              isHome ? 'pt-24 sm:pt-28 pb-12' : 'pt-14 sm:pt-16 pb-12 sm:pb-14'
            }`}
          >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-10 items-start">
            {/* Left Column: Club Identity + Concise Description + Pill CTA */}
            <div className="md:col-span-5 space-y-5">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/');
                }}
                className="group inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[#6C63FF] dark:focus-visible:outline-[#8B85FF] rounded-lg"
              >
                <BwanHexLogo className="w-10 h-10 shrink-0 transition-transform duration-300 group-hover:scale-105" />
                <span
                  className={`font-display text-2xl font-extrabold tracking-tight leading-none inline-flex items-center ${
                    isHome ? 'text-white' : 'text-[#11131D] dark:text-white'
                  }`}
                >
                  <span>BWAN</span>
                  <span
                    className={`ml-1.5 ${
                      isHome
                        ? 'text-[#8B85FF]'
                        : 'text-[#6C63FF] dark:text-[#8B85FF]'
                    }`}
                  >
                    CLUB
                  </span>
                </span>
              </a>

              <p
                className={`text-sm sm:text-[15px] leading-relaxed max-w-sm ${
                  isHome
                    ? 'text-slate-400'
                    : 'text-[#4B5063] dark:text-slate-400'
                }`}
              >
                {lang === 'vi'
                  ? 'Câu lạc bộ Hóa học trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.'
                  : 'Chemistry Club of Le Quy Don High School for the Gifted, Da Nang.'}
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onOpenJoinModal('BWAN CLUB Gen 6')}
                  className={`group inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C63FF] dark:focus-visible:outline-[#8B85FF] ${
                    isHome
                      ? 'bg-white/[0.06] hover:bg-[#6C63FF]/25 backdrop-blur-md border border-white/14 hover:border-[#8B85FF]/55 text-white shadow-[0_10px_28px_-12px_rgba(108,99,255,0.45),inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'bg-[#6C63FF]/[0.08] hover:bg-[#6C63FF] border border-[#6C63FF]/24 hover:border-[#6C63FF] text-[#564CE8] hover:text-white shadow-[0_8px_22px_-12px_rgba(108,99,255,0.35)] hover:shadow-[0_12px_26px_-10px_rgba(108,99,255,0.52)] dark:bg-white/[0.06] dark:hover:bg-[#6C63FF]/25 dark:backdrop-blur-md dark:border-white/14 dark:hover:border-[#8B85FF]/55 dark:text-white dark:shadow-[0_10px_28px_-12px_rgba(108,99,255,0.45),inset_0_1px_0_rgba(255,255,255,0.12)]'
                  }`}
                >
                  <span>
                    {lang === 'vi'
                      ? 'Đăng ký thành viên Gen 6'
                      : 'Join Gen 6 Membership'}
                  </span>
                  <ArrowRight
                    className={`w-4 h-4 transition-all duration-300 group-hover:translate-x-0.5 ${
                      isHome
                        ? 'text-[#A5A0FF]'
                        : 'text-[#6C63FF] group-hover:text-white dark:text-[#A5A0FF]'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Right 2 Columns: Explore + Club Information & Credits */}
            <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-10 sm:gap-8">
              {/* Column 1: Explore Navigation */}
              <div className="sm:col-span-4">
                <h3
                  className={`text-xs font-semibold uppercase tracking-[0.18em] mb-4 ${
                    isHome
                      ? 'text-slate-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {lang === 'vi' ? 'Khám phá' : 'Explore'}
                </h3>
                <nav
                  aria-label={
                    lang === 'vi' ? 'Liên kết cuối trang' : 'Footer navigation'
                  }
                  className="flex flex-col space-y-2.5 text-sm"
                >
                  {navLinks.map((item) => {
                    const isDonateItem = item.path === '/donate';
                    const isActive = isDonateItem
                      ? isDonateRouteActive
                      : activeTab === item.path;
                    return (
                      <a
                        key={item.path}
                        href={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.path);
                        }}
                        aria-current={isActive ? 'page' : undefined}
                        className={`inline-flex items-center gap-2 w-fit whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                          isActive
                            ? isHome
                              ? 'font-semibold text-[#A5A0FF]'
                              : 'font-semibold text-[#6C63FF] dark:text-[#A5A0FF]'
                            : isHome
                            ? 'text-slate-400 hover:text-white'
                            : 'text-[#4B5063] hover:text-[#11131D] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isHome
                                ? 'bg-[#8B85FF] shadow-[0_0_8px_rgba(139,133,255,0.9)]'
                                : 'bg-[#6C63FF] shadow-[0_0_8px_rgba(108,99,255,0.55)] dark:bg-[#8B85FF] dark:shadow-[0_0_8px_rgba(139,133,255,0.9)]'
                            }`}
                          />
                        )}
                        <span>{item.label}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>

              {/* Column 2: Club Info & Full Credits */}
              <div className="sm:col-span-8 space-y-3.5 text-sm">
                <h3
                  className={`text-xs font-semibold uppercase tracking-[0.18em] mb-4 ${
                    isHome
                      ? 'text-slate-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {lang === 'vi' ? 'Thông tin CLB' : 'Club Info'}
                </h3>

                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold tabular-nums ${
                    isHome
                      ? 'bg-white/[0.04] border-white/10 text-[#C4B5FD]'
                      : 'bg-[#6C63FF]/[0.07] border-[#6C63FF]/18 text-[#564CE8] dark:bg-white/[0.04] dark:border-white/10 dark:text-[#C4B5FD]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#6C63FF]"
                  />
                  <span>
                    {lang === 'vi'
                      ? 'Thành lập 2021 · Gen 6 (2026–2027)'
                      : 'Est. 2021 · Gen 6 (2026–2027)'}
                  </span>
                </div>

                <dl
                  className={`space-y-2 text-[13.5px] leading-relaxed ${
                    isHome
                      ? 'text-slate-400'
                      : 'text-[#4B5063] dark:text-slate-400'
                  }`}
                >
                  <div>
                    <dt className="inline text-slate-500">
                      {lang === 'vi'
                        ? 'Sáng lập CLB (2021): '
                        : 'Club Co-Founder (2021): '}
                    </dt>
                    <dd
                      className={`inline ${
                        isHome
                          ? 'font-medium text-slate-200'
                          : 'font-semibold text-[#11131D] dark:font-medium dark:text-slate-200'
                      }`}
                    >
                      Đỗ Vĩnh Phúc
                    </dd>
                  </div>

                  <div>
                    <dt className="inline text-slate-500">
                      {lang === 'vi'
                        ? 'Đồng Chủ Nhiệm Gen 6: '
                        : 'Gen 6 Co-Presidents: '}
                    </dt>
                    <dd
                      className={`inline ${
                        isHome
                          ? 'font-medium text-slate-200'
                          : 'font-semibold text-[#11131D] dark:font-medium dark:text-slate-200'
                      }`}
                    >
                      Trần Minh Trí &amp; Nguyễn Minh Anh
                    </dd>
                  </div>

                  <div data-testid="cofounders-credit" className="pt-1">
                    <dt className="text-slate-500 mb-0.5">
                      {lang === 'vi'
                        ? 'Thiết kế & phát triển website:'
                        : 'Website design & development:'}
                    </dt>
                    <dd
                      className={`leading-relaxed ${
                        isHome
                          ? 'text-slate-300'
                          : 'text-[#4B5063] dark:text-slate-300'
                      }`}
                    >
                      <span
                        className={
                          isHome
                            ? 'font-medium text-white'
                            : 'font-semibold text-[#11131D] dark:font-medium dark:text-white'
                        }
                      >
                        Mai Trần Anh Khoa
                      </span>{' '}
                      <span
                        className={
                          isHome
                            ? 'text-[#A5A0FF]'
                            : 'text-[#6C63FF] dark:text-[#A5A0FF]'
                        }
                      >
                        ({lang === 'vi' ? 'Phát triển chính' : 'Lead Developer'})
                      </span>
                      <span
                        aria-hidden="true"
                        className={`mx-1.5 ${
                          isHome
                            ? 'text-white/30'
                            : 'text-slate-300 dark:text-white/30'
                        }`}
                      >
                        ·
                      </span>
                      <span
                        className={
                          isHome
                            ? 'font-medium text-white'
                            : 'font-semibold text-[#11131D] dark:font-medium dark:text-white'
                        }
                      >
                        Phan Nhật Nam
                      </span>{' '}
                      <span
                        className={
                          isHome
                            ? 'text-[#A5A0FF]'
                            : 'text-[#6C63FF] dark:text-[#A5A0FF]'
                        }
                      >
                        ({lang === 'vi' ? 'Đồng phát triển' : 'Developer'})
                      </span>
                      <span
                        aria-hidden="true"
                        className={`mx-1.5 ${
                          isHome
                            ? 'text-white/30'
                            : 'text-slate-300 dark:text-white/30'
                        }`}
                      >
                        ·
                      </span>
                      <span
                        className={
                          isHome
                            ? 'font-medium text-white'
                            : 'font-semibold text-[#11131D] dark:font-medium dark:text-white'
                        }
                      >
                        Trần Minh Trí
                      </span>{' '}
                      <span
                        className={
                          isHome
                            ? 'text-[#A5A0FF]'
                            : 'text-[#6C63FF] dark:text-[#A5A0FF]'
                        }
                      >
                        ({lang === 'vi' ? 'Truyền thông' : 'Marketing'})
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {/* Copyright Row */}
          <div
            className={`mt-12 pt-6 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs sm:text-sm ${
              isHome
                ? 'border-white/[0.08] text-slate-400'
                : 'border-slate-200/80 dark:border-white/[0.08] text-slate-500 dark:text-slate-400'
            }`}
          >
            <p>
              © 2026{' '}
              <strong
                className={`font-semibold ${
                  isHome ? 'text-white' : 'text-[#11131D] dark:text-white'
                }`}
              >
                BWAN CLUB
              </strong>{' '}
              ·{' '}
              {lang === 'vi'
                ? 'Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.'
                : 'Le Quy Don High School for the Gifted, Da Nang.'}
            </p>
            <p
              className={`text-xs font-medium tracking-[0.14em] uppercase ${
                isHome
                  ? 'text-[#8B85FF]/80'
                  : 'text-[#6C63FF]/85 dark:text-[#8B85FF]/80'
              }`}
            >
              Learn Not Study.
            </p>
          </div>
          </div>
        </div>

        {/* Bottom Horizon Giant Wordmark — Cinematic Cropped Finale (Overview only) */}
        {isHome && (
          <div
            aria-hidden="true"
            className="relative z-10 overflow-hidden pointer-events-none select-none pt-16 sm:pt-24"
          >
            {/* Subtle Bottom Luminous Edge Accent */}
            <div
              className="absolute inset-x-0 bottom-0 h-20 opacity-75 blur-2xl"
              style={{
                background:
                  'linear-gradient(90deg, rgba(79,70,229,0.14) 0%, rgba(108,99,255,0.52) 32%, rgba(139,133,255,0.64) 50%, rgba(56,189,248,0.44) 72%, rgba(79,70,229,0.14) 100%)',
              }}
            />

            <div className="relative z-10 px-4">
              <p className="cosmic-footer-wordmark text-white/95 font-display text-[13vw] lg:text-[148px] font-black tracking-[-0.04em] leading-[0.82] select-none text-center whitespace-nowrap translate-y-[18%]">
                BWAN CLUB
              </p>
            </div>
          </div>
        )}
      </footer>
    </div>
  );
};
