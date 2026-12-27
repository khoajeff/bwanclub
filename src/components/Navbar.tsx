import React, { useState, useEffect } from 'react';
import { Menu, X, Globe, HeartHandshake, FlaskConical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BwanHexLogo } from './BwanHexLogo';
import { CelestialThemeToggle } from './CelestialThemeToggle';

export type AppLanguage = 'vi' | 'en';
export type AppRoute =
  | '/'
  | '/phan-ban'
  | '/du-an'
  | '/su-kien'
  | '/lab-ao'
  | '/donate'
  | '/quyen-gop'
  | '/leaderboard'
  | '/bxh';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenJoinModal: (defaultDept?: string) => void;
  isDark: boolean;
  onToggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
  lang: AppLanguage;
  onToggleLang: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenJoinModal,
  isDark,
  onToggleTheme,
  lang,
  onToggleLang,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isPastHero, setIsPastHero] = useState(false);

  useEffect(() => {
    const syncScroll = () => {
      const heroDarkThreshold =
        window.innerWidth >= 1024 ? 820 : window.innerWidth >= 640 ? 760 : 700;
      setIsPastHero(window.scrollY >= heroDarkThreshold);
    };
    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, [currentRoute]);

  const isOverDarkHero = currentRoute === '/' && !isPastHero;

  const labels = {
    overview: lang === 'vi' ? 'Tổng quan' : 'Overview',
    divisions: lang === 'vi' ? 'Phân ban' : 'Divisions',
    projects: lang === 'vi' ? 'Dự án' : 'Projects',
    events: lang === 'vi' ? 'Sự kiện' : 'Events',
    virtualLab: lang === 'vi' ? 'Lab ảo' : 'Virtual Lab',
    donate: lang === 'vi' ? 'Quyên góp' : 'Donate',
    langLabel: lang === 'vi' ? 'VI' : 'EN',
    register: lang === 'vi' ? 'Đăng ký' : 'Join Club',
  };

  const navItems: {
    path: AppRoute;
    label: string;
    isDonate?: boolean;
    isLab?: boolean;
    scrollTargetId?: string;
  }[] = [
    { path: '/', label: labels.overview },
    { path: '/phan-ban', label: labels.divisions },
    { path: '/du-an', label: labels.projects },
    { path: '/su-kien', label: labels.events },
    { path: '/lab-ao', label: labels.virtualLab, isLab: true },
    {
      path: '/donate',
      label: labels.donate,
      isDonate: true,
      scrollTargetId: 'quyen-gop',
    },
  ];

  const isDonateRouteActive =
    currentRoute === '/donate' ||
    currentRoute === '/quyen-gop' ||
    currentRoute === '/leaderboard' ||
    currentRoute === '/bxh';

  const handleLinkClick = (
    e: React.MouseEvent,
    route: AppRoute,
    scrollTargetId?: string
  ) => {
    e.preventDefault();
    const isSameRoute = currentRoute === route;
    if (window.location.pathname !== route) {
      window.history.pushState({}, '', route);
    }
    onNavigate(route);
    setMobileMenuOpen(false);

    if (isSameRoute && scrollTargetId) {
      const targetEl = document.getElementById(scrollTargetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 w-full z-50 border-b backdrop-blur-md transition-colors duration-300 ${
        isOverDarkHero
          ? 'bg-[#060711]/70 border-white/10 text-white'
          : 'bg-white/85 dark:bg-[#060711]/80 border-slate-200/80 dark:border-white/10 text-slate-900 dark:text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-stretch justify-between gap-4">
        {/* Zone 1: Transparent Hexagonal Club Logo + Balanced BWAN CLUB Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className={`group inline-flex items-center gap-2.5 sm:gap-3 font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#6C63FF] rounded-lg transition-colors duration-300 ${
            isOverDarkHero
              ? 'text-white'
              : 'text-slate-900 dark:text-white'
          }`}
        >
          <motion.div
            whileHover={{ rotate: 10, scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            className="flex items-center justify-center"
          >
            <BwanHexLogo className="w-8 h-8 sm:w-9 sm:h-9" />
          </motion.div>
          <span
            className={`font-display font-extrabold tracking-tight leading-none inline-flex items-center text-lg sm:text-[19px] transition-colors duration-300 ${
              isOverDarkHero
                ? 'text-white'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            <span>BWAN</span>
            <span
              className={`ml-1.5 transition-colors duration-300 ${
                isOverDarkHero
                  ? 'text-[#A39DFF]'
                  : 'text-[#6C63FF] dark:text-[#8B85FF]'
              }`}
            >
              CLUB
            </span>
          </span>
        </a>

        {/* Zone 2: Navigation Links + Theme & Language items */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-stretch gap-1.5 xl:gap-3 text-sm xl:text-[15px] font-bold"
        >
          {navItems.map((item) => {
            const isActive = item.isDonate
              ? isDonateRouteActive
              : currentRoute === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                data-testid={`nav-route-${item.path.replace(/\//g, '-')}`}
                onClick={(e) =>
                  handleLinkClick(e, item.path, item.scrollTargetId)
                }
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-2.5 xl:px-3 transition-colors duration-200 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  isOverDarkHero
                    ? isActive
                      ? 'text-[#A39DFF] font-extrabold'
                      : 'text-white/80 hover:text-white'
                    : isActive
                    ? 'text-[#6C63FF] dark:text-[#A39DFF] font-extrabold'
                    : 'text-[#4A4A68] dark:text-[#CBD5E1] hover:text-[#1F1F2E] dark:hover:text-white'
                }`}
              >
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {item.isLab && (
                    <FlaskConical className="w-4 h-4 shrink-0" />
                  )}
                  {item.isDonate && (
                    <HeartHandshake className="w-4 h-4 shrink-0" />
                  )}
                  <span>{item.label}</span>
                </span>
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-indicator"
                    className="absolute bottom-0 left-0.5 right-0.5 h-[3.5px] rounded-t-full bg-gradient-to-r from-[#6C63FF] to-[#38BDF8]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </a>
            );
          })}

          <div className="flex items-center gap-2 ml-1.5">
            <div
              className={`h-4 w-[1px] mx-1 transition-colors duration-300 ${
                isOverDarkHero
                  ? 'bg-white/20'
                  : 'bg-slate-900/12 dark:bg-white/15'
              }`}
            />

            {/* Celestial Light / Dark Mode Switch */}
            <CelestialThemeToggle
              isDark={isDark}
              onToggle={(e) => onToggleTheme(e)}
              lang={lang}
            />

            {/* Language Selector (VI / EN) */}
            <motion.button
              type="button"
              data-testid="lang-toggle-btn"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              onClick={onToggleLang}
              aria-label={
                lang === 'vi'
                  ? 'Chuyển đổi ngôn ngữ Tiếng Việt hoặc Tiếng Anh'
                  : 'Switch language between Vietnamese and English'
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                isOverDarkHero
                  ? 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                  : 'bg-slate-900/[0.04] dark:bg-white/[0.06] hover:bg-[#6C63FF]/10 dark:hover:bg-[#6C63FF]/20 text-slate-900 dark:text-white hover:text-[#6C63FF] dark:hover:text-[#A5A0FF] border-slate-900/10 dark:border-white/12'
              }`}
            >
              <Globe
                className={`w-4 h-4 stroke-[2.25] ${
                  isOverDarkHero
                    ? 'text-[#A39DFF]'
                    : 'text-[#6C63FF] dark:text-[#8B85FF]'
                }`}
              />
              <span className="text-sm font-semibold tracking-tight">
                {labels.langLabel}
              </span>
            </motion.button>
          </div>
        </nav>

        {/* Zone 3: Primary CTA & Mobile Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onOpenJoinModal('BWAN CLUB Gen 6')}
            className="px-5 py-2 text-sm font-semibold google-one-chem-btn rounded-full whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C63FF]"
          >
            {labels.register}
          </motion.button>

          <button
            type="button"
            aria-label={
              mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'
            }
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`lg:hidden p-2 rounded-lg transition-colors duration-300 cursor-pointer ${
              isOverDarkHero
                ? 'text-white/85 hover:text-white hover:bg-white/10'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-[#6C63FF]/10'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Điều hướng di động"
            className={`lg:hidden w-full overflow-hidden border-t backdrop-blur-md transition-colors duration-300 ${
              isOverDarkHero
                ? 'bg-[#060711]/95 border-white/10 text-white'
                : 'bg-white/95 dark:bg-[#060711]/95 border-slate-200/80 dark:border-white/10 text-slate-900 dark:text-white'
            }`}
          >
            <div className="max-w-7xl mx-auto px-6 py-3 space-y-1">
              {navItems.map((item) => {
                const isActive = item.isDonate
                  ? isDonateRouteActive
                  : currentRoute === item.path;
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) =>
                      handleLinkClick(e, item.path, item.scrollTargetId)
                    }
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-base whitespace-nowrap transition-colors ${
                      isOverDarkHero
                        ? isActive
                          ? 'font-bold text-white bg-white/12'
                          : 'font-medium text-white/80 hover:text-white hover:bg-white/8'
                        : isActive
                        ? 'font-bold text-[#6C63FF] dark:text-[#A5A0FF] bg-[#6C63FF]/10 dark:bg-[#8B85FF]/18'
                        : 'font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-[#6C63FF]/8'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.isLab && (
                        <FlaskConical className="w-4 h-4 shrink-0" />
                      )}
                      {item.isDonate && (
                        <HeartHandshake className="w-4 h-4 shrink-0" />
                      )}
                      <span>{item.label}</span>
                    </span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className={`w-2 h-2 rounded-full ${
                          isOverDarkHero
                            ? 'bg-[#A39DFF]'
                            : 'bg-[#6C63FF] dark:bg-[#8B85FF]'
                        }`}
                      />
                    )}
                  </a>
                );
              })}

              <div
                className={`pt-2.5 mt-2 border-t flex items-center gap-3 px-1 ${
                  isOverDarkHero
                    ? 'border-white/10'
                    : 'border-slate-200/80 dark:border-white/10'
                }`}
              >
                <CelestialThemeToggle
                  isDark={isDark}
                  onToggle={(e) => onToggleTheme(e)}
                  lang={lang}
                />

                <button
                  type="button"
                  onClick={onToggleLang}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    isOverDarkHero
                      ? 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                      : 'bg-slate-900/[0.04] dark:bg-white/[0.06] hover:bg-[#6C63FF]/10 border-slate-900/10 dark:border-white/12 text-slate-900 dark:text-white'
                  }`}
                >
                  <Globe
                    className={`w-4 h-4 stroke-[2.25] ${
                      isOverDarkHero
                        ? 'text-[#A39DFF]'
                        : 'text-[#6C63FF] dark:text-[#8B85FF]'
                    }`}
                  />
                  <span>{labels.langLabel}</span>
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
