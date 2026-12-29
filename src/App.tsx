import React, { useState, useEffect, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Navbar, AppLanguage, AppRoute } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { BwanHeritageAndVisionSection } from './components/BwanHeritageAndVisionSection';
import { ClubDivisionsSection } from './components/ClubDivisionsSection';
import { CategorySyncHubSection } from './components/CategorySyncHubSection';
import { ProjectExperiencePage } from './components/ProjectExperiencePage';
import { VirtualLabPage } from './components/VirtualLabPage';
import { ChemClubDonationModule } from './modules/chem-donation';
import { FloatingAssistantWidget } from './components/FloatingAssistantWidget';
import { JoinClubModal, MemberRegistration } from './components/JoinClubModal';
import { CosmicFinaleFooter } from './components/CosmicFinaleFooter';
import { CosmicBackdrop } from './components/CosmicBackdrop';
import {
  INITIAL_CLUB_PROJECTS,
  INITIAL_CLUB_EVENTS,
  ClubProjectItem,
} from './utils/chemistryEngine';
import { ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { ScrollProgress } from './components/core/scroll-progress';
import { KineticHeading } from './components/core/kinetic-heading';
import { useScrollEnterObserver } from './utils/useScrollEnterObserver';
import { syncDocumentSeo } from './utils/seo';

const THEME_STORAGE_KEY = 'bwan_club_theme_v1';

const INITIAL_MEMBERS: MemberRegistration[] = [
  {
    id: 'mem-1',
    fullName: 'Trần Hoàng Bảo Ngọc',
    email: 'baongoc@bwanclub.edu.vn',
    gradeClass: 'Lớp 12 Chuyên Hóa · THPT Chuyên Lê Quý Đôn',
    division: 'Ban Nội Dung',
    favoriteElement: 'Pt · 78 (Xúc tác Bạch kim)',
    registeredAt: 'Gen 6 · 2026',
  },
  {
    id: 'mem-2',
    fullName: 'Lê Nguyễn Minh Quân',
    email: 'minhquan@bwanclub.edu.vn',
    gradeClass: 'Lớp 11A1 Hóa · THPT Chuyên Lê Quý Đôn',
    division: 'Ban Kỹ Thuật',
    favoriteElement: 'Ne · 10 (Ánh sáng Neon)',
    registeredAt: 'Gen 6 · 2026',
  },
  {
    id: 'mem-3',
    fullName: 'Vũ Hà Phương Anh',
    email: 'phuonganh@bwanclub.edu.vn',
    gradeClass: 'Lớp 11 Chuyên Hóa · THPT Chuyên Lê Quý Đôn',
    division: 'Ban Hậu Cần',
    favoriteElement: 'Fe · 26 (Nền tảng Sắt)',
    registeredAt: 'Gen 6 · 2026',
  },
];

function resolveRouteFromPathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/phan-ban') return '/phan-ban';
  if (
    clean === '/du-an' ||
    clean.startsWith('/du-an/') ||
    clean === '/3d-molecular-studio' ||
    clean === '/molecular-studio' ||
    clean === '/bwan-draw' ||
    clean === '/draw'
  ) {
    return '/du-an';
  }
  if (clean === '/su-kien') return '/su-kien';
  if (
    clean === '/lab-ao' ||
    clean === '/bwan-bit-lab' ||
    clean === '/virtual-lab'
  ) {
    return '/lab-ao';
  }
  if (clean === '/donate' || clean === '/quyen-gop') {
    return '/donate';
  }
  if (
    clean === '/leaderboard' ||
    clean === '/bxh' ||
    clean === '/bxh-top-donate'
  ) {
    return '/leaderboard';
  }
  return '/';
}

function extractProjectSlugFromPathname(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/3d-molecular-studio' || clean === '/molecular-studio') {
    return '3d-molecular-studio';
  }
  if (clean === '/bwan-draw' || clean === '/draw') {
    return 'bwan-draw';
  }
  if (clean === '/18-nguyen-to-nhan-cach' || clean === '/giai-ma-18-nguyen-to-nhan-cach') {
    return 'giai-ma-18-nguyen-to-nhan-cach';
  }
  const match = clean.match(/^\/du-an\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function isStandaloneFullscreenUrl(): boolean {
  const searchParams = new URLSearchParams(window.location.search);
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return (
    searchParams.get('fullscreen') === '1' ||
    cleanPath === '/18-nguyen-to-nhan-cach' ||
    cleanPath === '/giai-ma-18-nguyen-to-nhan-cach'
  );
}

const TAB_TRANSITION = {
  duration: 0.36,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
};

interface SubPageEditorialHeaderProps {
  kicker: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

const SubPageEditorialHeader: React.FC<SubPageEditorialHeaderProps> = ({
  kicker,
  titlePrefix,
  titleHighlight,
  subtitle,
  lang,
  onNavigate,
}) => (
  <header className="bg-transparent">
    <div className="max-w-7xl mx-auto px-6">
      <div className="pt-24 sm:pt-28 pb-7 border-b border-slate-200/80 dark:border-white/10 text-left">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6C63FF] dark:text-[#8B85FF]">
            {kicker}
          </p>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#6C63FF] dark:hover:text-[#8B85FF] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#6C63FF] dark:text-[#8B85FF] transition-transform group-hover:-translate-x-0.5" />
            <span>
              {lang === 'vi' ? 'Quay về Tổng quan' : 'Back to Overview'}
            </span>
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-6 lg:gap-10">
          <div className="lg:col-span-7">
            <KineticHeading
              key={`subpage-h1-${lang}-${titlePrefix}-${titleHighlight}`}
              as="h1"
              variant="subtle"
              trigger="mount"
              className="font-display text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-[#11131D] dark:text-white tracking-[-0.03em] leading-[1.12]"
              segments={[
                ...(titlePrefix.trim() ? [{ text: titlePrefix }] : []),
                ...(titleHighlight.trim()
                  ? [{ text: titleHighlight, gradient: true }]
                  : []),
              ]}
            />
          </div>

          <div className="lg:col-span-5">
            <p className="text-[15px] sm:text-base text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>
      </div>
    </div>
  </header>
);

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    resolveRouteFromPathname(window.location.pathname)
  );
  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(
    () => extractProjectSlugFromPathname(window.location.pathname)
  );
  const [standaloneFullscreen, setStandaloneFullscreen] = useState<boolean>(
    () => isStandaloneFullscreenUrl()
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // Ignore storage access errors
    }
    return false;
  });
  const isDarkRef = useRef(isDark);
  const activeTransitionRef = useRef<{ skipTransition?: () => void } | null>(
    null
  );
  const transitionIdRef = useRef(0);
  const [lang, setLang] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem('bwan_club_lang_v1');
      if (saved === 'en' || saved === 'vi') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'vi';
  });
  const [projects, setProjects] = useState<ClubProjectItem[]>(
    INITIAL_CLUB_PROJECTS
  );
  const [events] = useState(INITIAL_CLUB_EVENTS);
  const [members, setMembers] = useState<MemberRegistration[]>(INITIAL_MEMBERS);

  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [selectedDivision, setSelectedDivision] = useState('Ban Kỹ Thuật');

  // Global TasteSkill-style one-shot scroll reveal observer across all routes
  useScrollEnterObserver(
    `${currentRoute}:${activeProjectSlug ?? ''}:${standaloneFullscreen ? '1' : '0'}`
  );

  // Keep <title>, canonical link, and Open Graph metadata synced on every route change
  useEffect(() => {
    const activePath =
      currentRoute === '/du-an' && activeProjectSlug
        ? `/du-an/${activeProjectSlug}`
        : currentRoute;
    syncDocumentSeo(activePath);
  }, [currentRoute, activeProjectSlug]);

  useEffect(() => {
    try {
      window.localStorage.setItem('bwan_club_lang_v1', lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  useEffect(() => {
    isDarkRef.current = isDark;
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors
    }
  }, [isDark]);

  const toggleTheme = useCallback((event?: React.MouseEvent<HTMLElement>) => {
    const nextIsDark = !isDarkRef.current;
    isDarkRef.current = nextIsDark;

    let didApply = false;
    const applyThemeSync = () => {
      if (didApply) return;
      didApply = true;
      document.documentElement.classList.toggle('dark', nextIsDark);
      flushSync(() => {
        setIsDark(nextIsDark);
      });
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const docWithViewTransition = document as unknown as {
      startViewTransition?: (updateCallback: () => void) => {
        ready: Promise<unknown>;
        finished: Promise<unknown>;
        skipTransition?: () => void;
      };
    };

    if (
      typeof docWithViewTransition.startViewTransition !== 'function' ||
      prefersReducedMotion
    ) {
      applyThemeSync();
      return;
    }

    if (activeTransitionRef.current) {
      try {
        activeTransitionRef.current.skipTransition?.();
      } catch {
        // Ignore skip errors on an already-settling transition
      }
      activeTransitionRef.current = null;
    }

    const rect = event?.currentTarget?.getBoundingClientRect();
    const hasRect = Boolean(rect && (rect.width > 0 || rect.height > 0));
    const x =
      hasRect && rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = hasRect && rect ? rect.top + rect.height / 2 : 0;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const currentId = ++transitionIdRef.current;
    const root = document.documentElement;
    root.classList.add('theme-transitioning');

    try {
      const transition = docWithViewTransition.startViewTransition(() => {
        if (transitionIdRef.current !== currentId) return;
        applyThemeSync();
      });
      activeTransitionRef.current = transition;

      transition.ready
        .then(() => {
          if (transitionIdRef.current !== currentId) return;
          try {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 400,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'both',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          } catch {
            // Fallback gracefully if WAAPI pseudoElement animation is unsupported
          }
        })
        .catch(() => {
          // Ignore aborted transition ready rejection
        });

      transition.finished
        .catch(() => {
          // Ignore aborted transition finished rejection
        })
        .finally(() => {
          if (transitionIdRef.current === currentId) {
            root.classList.remove('theme-transitioning');
            activeTransitionRef.current = null;
          }
        });
    } catch {
      if (transitionIdRef.current === currentId) {
        root.classList.remove('theme-transitioning');
        activeTransitionRef.current = null;
      }
      applyThemeSync();
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(resolveRouteFromPathname(window.location.pathname));
      setActiveProjectSlug(
        extractProjectSlugFromPathname(window.location.pathname)
      );
      setStandaloneFullscreen(isStandaloneFullscreenUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Tự động kiểm tra window.location.pathname khi tải trang trực tiếp để cuộn mượt xuống #quyen-gop hoặc #leaderboard-section
  useEffect(() => {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    if (pathname === '/donate' || pathname === '/quyen-gop') {
      const timer = window.setTimeout(() => {
        const el = document.getElementById('quyen-gop');
        if (el && window.scrollY > 120) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 400);
      return () => window.clearTimeout(timer);
    }
    if (
      pathname === '/leaderboard' ||
      pathname === '/bxh' ||
      pathname === '/bxh-top-donate'
    ) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById('leaderboard-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 420);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const handleNavigate = useCallback((route: AppRoute) => {
    if (window.location.pathname !== route || window.location.search) {
      window.history.pushState({}, '', route);
    }
    setActiveProjectSlug(null);
    setStandaloneFullscreen(false);
    setCurrentRoute(route);

    if (route === '/leaderboard' || route === '/bxh') {
      window.setTimeout(() => {
        const el = document.getElementById('leaderboard-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 420);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenProjectExperience = useCallback((slug: string) => {
    const targetPath = `/du-an/${slug}`;
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentRoute('/du-an');
    setActiveProjectSlug(slug);
    setStandaloneFullscreen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenJoinModal = (dept = 'Ban Kỹ Thuật') => {
    setSelectedDivision(dept);
    setJoinModalOpen(true);
  };

  const handleAddProject = (newProj: ClubProjectItem) => {
    setProjects((prev) => [newProj, ...prev]);
  };

  const handleRegisterMember = (newMember: MemberRegistration) => {
    setMembers((prev) => [newMember, ...prev]);
  };

  const matchedProject = activeProjectSlug
    ? projects.find((p) => p.slug === activeProjectSlug) || projects[0]
    : null;

  if (standaloneFullscreen && matchedProject) {
    return (
      <ProjectExperiencePage
        project={matchedProject}
        onBackToProjects={() => handleNavigate('/du-an')}
        lang={lang}
        standaloneFullscreen={true}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#FAFAFC] dark:bg-[#070812] text-[#11131D] dark:text-[#F5F6FA] transition-colors duration-300">
        {/* Global Cinematic Multi-Layer Cosmic Starfield & Milky Way Backdrop */}
        <CosmicBackdrop isDark={isDark} />

        {/* Top Navigation Bar with Multi-Route Navigation + Theme & Language Controls */}
        <Navbar
          currentRoute={currentRoute}
          onNavigate={handleNavigate}
          onOpenJoinModal={handleOpenJoinModal}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'vi' ? 'en' : 'vi'))}
        />

        {/* Subtle Page Scroll Progress Indicator (Homepage) */}
        {currentRoute === '/' && (
          <ScrollProgress className="fixed top-0 left-0 right-0 z-50 h-[2px] pointer-events-none bg-gradient-to-r from-indigo-500 via-violet-400 to-sky-400" />
        )}

      {/* Main Content — Dedicated Page per Route with Graceful Wait-Mode Page Transitions */}
      <main
        className={`relative pb-16 ${
          currentRoute !== '/' && matchedProject ? 'pt-16' : ''
        }`}
      >
        <AnimatePresence mode="wait">
          {currentRoute === '/' && (
            <motion.div
              key="route-overview"
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={TAB_TRANSITION}
            >
              <HeroSection
                onOpenJoinModal={handleOpenJoinModal}
                onNavigate={handleNavigate}
                totalProjectsCount={projects.length}
                totalEventsCount={events.length}
                lang={lang}
              />

              {/* Background (2021-2026), Vision, 4 Core Values & Gen 1-5 Leadership History */}
              <BwanHeritageAndVisionSection
                lang={lang}
                onNavigate={handleNavigate}
              />
            </motion.div>
          )}

          {currentRoute === '/phan-ban' && (
            <motion.div
              key="route-divisions"
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={TAB_TRANSITION}
            >
              <SubPageEditorialHeader
                kicker={
                  lang === 'vi'
                    ? 'CƠ CẤU TỔ CHỨC & PHÂN BAN GEN 6'
                    : 'GEN 6 ORG CHART & DIVISIONS'
                }
                titlePrefix={
                  lang === 'vi'
                    ? 'Cơ Cấu Tổ Chức & 4 Phân Ban'
                    : 'Organizational Structure of'
                }
                titleHighlight="BWAN CLUB GEN 6"
                subtitle={
                  lang === 'vi'
                    ? 'Ban Quản Lý Gen 6 do hai Đồng Chủ Nhiệm Trần Minh Trí & Nguyễn Minh Anh điều hành cùng 4 ban chuyên môn: Hậu Cần (Nhân sự, Tài chính), Nội Dung, Kỹ Thuật (Truyền thông, Media, Design) và Đối Ngoại.'
                    : 'Official BWAN CLUB Gen 6 leadership under Co-Presidents Trần Minh Trí & Nguyễn Minh Anh across Logistics, Content, Technical, and External Relations.'
                }
                lang={lang}
                onNavigate={handleNavigate}
              />

              <ClubDivisionsSection
                onSelectDivision={handleOpenJoinModal}
                lang={lang}
              />
            </motion.div>
          )}

          {currentRoute === '/du-an' && (
            <motion.div
              key={
                matchedProject
                  ? `route-project-exp-${matchedProject.slug}`
                  : 'route-projects'
              }
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={TAB_TRANSITION}
            >
              {matchedProject ? (
                <ProjectExperiencePage
                  project={matchedProject}
                  onBackToProjects={() => handleNavigate('/du-an')}
                  lang={lang}
                />
              ) : (
                <>
                  <SubPageEditorialHeader
                    kicker={
                      lang === 'vi'
                        ? 'DỰ ÁN & KHÔNG GIAN TRẢI NGHIỆM GEN 6'
                        : 'GEN 6 INTERACTIVE PROJECTS'
                    }
                    titlePrefix={
                      lang === 'vi'
                        ? 'Chuỗi Dự Án Thực Nghiệm &'
                        : 'Experimental Projects &'
                    }
                    titleHighlight={
                      lang === 'vi'
                        ? '18 Nguyên Tố BWAN CLUB'
                        : 'BWAN CLUB Innovations'
                    }
                    subtitle={
                      lang === 'vi'
                        ? 'Trải nghiệm PROJECT “Bạn là nguyên tố nào?”, BWAN 3D Organic Molecular Studio, BWAN Draw (vẽ 2D & xuất PDF), chuỗi Lab Tour nội bộ I–III và các chiến dịch của BWAN CLUB.'
                        : 'Experience PROJECT “Which Element Are You?”, 3D Organic Molecular Studio, BWAN Draw (2D Editor & PDF Export), internal Lab Tours I–III, Valentine Preorder, and our live project hub.'
                    }
                    lang={lang}
                    onNavigate={handleNavigate}
                  />

                  <CategorySyncHubSection
                    projects={projects}
                    events={events}
                    onAddProject={handleAddProject}
                    onOpenJoinModal={handleOpenJoinModal}
                    onOpenProjectExperience={handleOpenProjectExperience}
                    lang={lang}
                    sectionMode="projects"
                  />
                </>
              )}
            </motion.div>
          )}

          {currentRoute === '/su-kien' && (
            <motion.div
              key="route-events"
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={TAB_TRANSITION}
            >
              <SubPageEditorialHeader
                kicker={
                  lang === 'vi'
                    ? 'LỘ TRÌNH 12 THÁNG GEN 6 (10/2026 – 09/2027)'
                    : 'GEN 6 MASTER ROADMAP (10/2026 – 09/2027)'
                }
                titlePrefix={
                  lang === 'vi'
                    ? '“GEN 6 SẼ CÓ GÌ??” &'
                    : 'Gen 6 Master Roadmap &'
                }
                titleHighlight={
                  lang === 'vi'
                    ? 'Sự Kiện BWAN CLUB'
                    : 'BWAN CLUB Events'
                }
                subtitle={
                  lang === 'vi'
                    ? 'Kế hoạch từ 10/2026 đến 09/2027 của BWAN CLUB Gen 6: First Meeting, Lab Tour I–III, Preorder Valentine, Sinh nhật BWAN 6 tuổi, Workshop, Club Fair và BWAN CAMP 2027.'
                    : 'Full October 2026 – September 2027 calendar for BWAN CLUB Gen 6: First Meeting, Lab Tours I–III, Valentine Preorder, 6th Anniversary, Club Fair, and BWAN CAMP 2027.'
                }
                lang={lang}
                onNavigate={handleNavigate}
              />

              <CategorySyncHubSection
                projects={projects}
                events={events}
                onAddProject={handleAddProject}
                onOpenJoinModal={handleOpenJoinModal}
                lang={lang}
                sectionMode="events"
              />
            </motion.div>
          )}

          {currentRoute === '/lab-ao' && (
            <motion.div
              key="route-virtual-lab"
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={TAB_TRANSITION}
            >
              <SubPageEditorialHeader
                kicker={
                  lang === 'vi'
                    ? 'PHÒNG THÍ NGHIỆM HÓA HỌC ẢO · BWAN BIT LAB'
                    : 'VIRTUAL CHEMISTRY LABORATORY · BWAN BIT LAB'
                }
                titlePrefix={
                  lang === 'vi'
                    ? 'Không Gian Thực Nghiệm'
                    : 'Interactive 3D'
                }
                titleHighlight={
                  lang === 'vi' ? 'Lab Ảo BWAN CLUB' : 'BWAN Virtual Lab'
                }
                subtitle={
                  lang === 'vi'
                    ? 'Tự do pha trộn 72 hóa chất trên bàn thí nghiệm 3D trực quan, thử lửa, kết tinh và làm 10 bài thí nghiệm định lượng. Một số tính năng chuyên sâu sẽ tiếp tục được CLB cập nhật thêm trong thời gian tới.'
                    : 'Freely mix 72 chemicals on an interactive 3D bench, test flames, grow crystals, and run 10 quantitative experiments. Additional advanced features will be rolled out in upcoming updates.'
                }
                lang={lang}
                onNavigate={handleNavigate}
              />

              <VirtualLabPage lang={lang} />
            </motion.div>
          )}

          {(currentRoute === '/donate' ||
            currentRoute === '/quyen-gop' ||
            currentRoute === '/leaderboard' ||
            currentRoute === '/bxh') && (
            <motion.div
              id="quyen-gop"
              key="route-donate-and-leaderboard"
              initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              transition={TAB_TRANSITION}
              className="scroll-mt-20"
            >
              <SubPageEditorialHeader
                kicker={
                  lang === 'vi'
                    ? 'CỔNG QUYÊN GÓP & BẢNG VINH DANH THỜI GIAN THỰC'
                    : 'ACADEMIC ENDOWMENT & REAL-TIME HONOR ROLL'
                }
                titlePrefix={
                  lang === 'vi'
                    ? 'Quỹ Học Thuật & Top Donate'
                    : 'Endowment Fund & Top Donors of'
                }
                titleHighlight="BWAN CLUB"
                subtitle={
                  lang === 'vi'
                    ? 'Ủng hộ trực tiếp cho dự án thực nghiệm và hóa chất phòng Lab qua QR PayOS tự động xác thực, vinh danh tức thì trên Bảng Xếp Hạng Top Donate.'
                    : 'Support BWAN CLUB lab experiments and academic projects via instant PayOS QR verification with real-time Top Donors recognition.'
                }
                lang={lang}
                onNavigate={handleNavigate}
              />

              <ChemClubDonationModule
                embeddedMode
                viewMode="all"
                lang={lang}
                onNavigateToLeaderboard={() => handleNavigate('/leaderboard')}
                onNavigateToDonate={() => handleNavigate('/donate')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Cosmic Horizon Finale & Editorial Night Footer */}
      <CosmicFinaleFooter
        activeTab={currentRoute}
        onNavigate={handleNavigate}
        onOpenJoinModal={handleOpenJoinModal}
        lang={lang}
      />

      {/* Global Floating BWAN CLUB Assistant Widget (Accessible Across All Routes) */}
      <FloatingAssistantWidget lang={lang} />

      {/* Closed Recruitment Notification Modal */}
      <JoinClubModal
        isOpen={joinModalOpen}
        defaultDivision={selectedDivision}
        lang={lang}
        onClose={() => setJoinModalOpen(false)}
        onRegisterMember={handleRegisterMember}
        registeredMembers={members}
      />
      </div>
    </MotionConfig>
  );
}
