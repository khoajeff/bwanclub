import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from 'motion/react';
import { AppLanguage, AppRoute } from './Navbar';
import { BwanHexLogo } from './BwanHexLogo';
import { CosmicBackdrop } from './CosmicBackdrop';
import { GlowEffect } from './core/glow-effect';
import { TextShimmer } from './core/text-shimmer';
import { KineticHeading } from './core/kinetic-heading';
import { TextLoop } from './core/text-loop';

const HERO_TEXT_LOOP_TRANSITION = {
  type: 'spring' as const,
  stiffness: 900,
  damping: 80,
  mass: 10,
};

const HERO_TEXT_LOOP_VARIANTS = {
  initial: {
    y: 16,
    rotateX: 90,
    opacity: 0,
    filter: 'blur(4px)',
  },
  animate: {
    y: 0,
    rotateX: 0,
    opacity: 1,
    filter: 'blur(0px)',
  },
  exit: {
    y: -16,
    rotateX: -90,
    opacity: 0,
    filter: 'blur(4px)',
  },
};

interface HeroSectionProps {
  onOpenJoinModal: (defaultDept?: string) => void;
  onNavigate: (route: AppRoute) => void;
  totalProjectsCount: number;
  totalEventsCount: number;
  lang: AppLanguage;
}

type ShowcaseTabId = 'projects' | 'structure' | 'events' | 'donate';

interface ShowcaseTicketItem {
  variant: 'paper-dark-mark' | 'paper-outline-mark' | 'silver-tilted' | 'brand-accent';
  symbol: string;
  meta: string;
  title: string;
  description: string;
  specs: string[];
  route?: AppRoute;
}

const HeroBackdrop: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-hidden"
  >
    {/* Light Mode: Deep cosmic #05060D top fading smoothly through violet horizon glow into #FAFAFC */}
    <div
      className="absolute inset-x-0 top-0 h-[920px] sm:h-[990px] lg:h-[1050px] dark:hidden"
      style={{
        background:
          'linear-gradient(180deg, #05060D 0%, #060712 42%, #131135 56%, #393391 69%, #7E78E4 79%, #C6C3F5 88%, #ECEBFA 94%, rgba(250, 250, 252, 0) 100%)',
      }}
    />

    {/* Light Mode Zenith Starfield & Occasional Shooting Stars strictly within the dark Hero top sky */}
    <CosmicBackdrop variant="hero-light" />

    {/* Dark Mode: Semi-transparent deep cosmic top letting global CosmicBackdrop stars & Milky Way shine through smoothly into the rich indigo horizon */}
    <div
      className="absolute inset-x-0 top-0 h-[1040px] sm:h-[1080px] lg:h-[1140px] hidden dark:block"
      style={{
        background:
          'linear-gradient(180deg, rgba(5, 6, 13, 0.34) 0%, rgba(7, 8, 21, 0.4) 35%, rgba(20, 16, 59, 0.64) 47%, rgba(42, 32, 120, 0.76) 57%, rgba(35, 26, 99, 0.64) 66%, rgba(18, 17, 43, 0.42) 78%, rgba(11, 12, 22, 0.18) 90%, rgba(7, 8, 18, 0) 100%)',
      }}
    />

    {/* Subtle upper-center zenith depth aura */}
    <div
      className="absolute inset-x-0 top-0 h-[520px]"
      style={{
        background:
          'radial-gradient(ellipse 58% 55% at 50% 8%, rgba(108, 99, 255, 0.14) 0%, rgba(139, 133, 255, 0.04) 48%, rgba(5, 6, 13, 0) 78%)',
      }}
    />

    {/* Giant ethereal "BWAN" background depth wordmark behind H1 */}
    <div className="absolute inset-x-0 top-24 sm:top-[104px] lg:top-[96px] flex justify-center select-none overflow-hidden">
      {/* Light Mode: Soft misty vertical fade melting naturally into zenith sky */}
      <span className="dark:hidden font-display font-extrabold uppercase tracking-[0.08em] leading-none text-[26vw] sm:text-[210px] md:text-[260px] lg:text-[315px] xl:text-[360px] bg-gradient-to-b from-white/[0.055] via-white/[0.02] to-transparent bg-clip-text text-transparent blur-[2.5px]">
        BWAN
      </span>
      {/* Dark Mode: Ethereal soft-fading watermark dissolving seamlessly into starry backdrop */}
      <span
        className="hidden dark:block font-display font-extrabold uppercase tracking-[0.08em] leading-none text-[26vw] sm:text-[210px] md:text-[260px] lg:text-[315px] xl:text-[360px] bg-gradient-to-b from-white/[0.055] via-white/[0.02] to-transparent bg-clip-text text-transparent blur-[1.5px]"
        style={{
          maskImage:
            'linear-gradient(180deg, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.56) 56%, rgba(0, 0, 0, 0.16) 84%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.56) 56%, rgba(0, 0, 0, 0.16) 84%, transparent 100%)',
        }}
      >
        BWAN
      </span>
    </div>

    {/* Light Mode: Wide Horizon Glow behind CTAs, Tab Bar & Upper 3D Showcase (Unchanged) */}
    <div className="absolute inset-x-0 top-[310px] sm:top-[350px] lg:top-[380px] h-[440px] sm:h-[500px] lg:h-[540px] flex items-center justify-center dark:hidden">
      {/* Main sweeping violet-indigo horizon bloom */}
      <div
        className="w-[130%] max-w-[1680px] h-full"
        style={{
          background:
            'radial-gradient(ellipse 64% 52% at 50% 50%, rgba(108, 99, 255, 0.56) 0%, rgba(139, 133, 255, 0.3) 36%, rgba(56, 189, 248, 0.12) 62%, rgba(5, 6, 13, 0) 82%)',
        }}
      />
      {/* Bright inner horizon core right behind the showcase crest */}
      <div
        className="absolute w-[95%] max-w-[1160px] h-[240px] sm:h-[280px] rounded-full blur-[72px]"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 52%, rgba(165, 160, 255, 0.36) 0%, rgba(108, 99, 255, 0.24) 48%, rgba(56, 189, 248, 0.1) 76%, transparent 100%)',
        }}
      />
      {/* Delicate sky-blue lateral horizon shimmer */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 34% 34% at 22% 54%, rgba(56, 189, 248, 0.14) 0%, transparent 72%), radial-gradient(ellipse 34% 34% at 78% 54%, rgba(56, 189, 248, 0.14) 0%, transparent 72%)',
        }}
      />
    </div>

    {/* Dark Mode Layer 1: Wide Backdrop Radial Glow (#6C63FF 62% + vivid #9333EA + subtle #38BDF8 edge shimmer) */}
    <div
      className="absolute inset-x-0 w-full top-[290px] sm:top-[315px] lg:top-[340px] h-[600px] sm:h-[650px] lg:h-[700px] hidden dark:block"
      style={{
        background:
          'radial-gradient(ellipse 68% 48% at 50% 46%, rgba(108, 99, 255, 0.62) 0%, rgba(147, 51, 234, 0.38) 32%, rgba(79, 70, 229, 0.18) 54%, rgba(10, 11, 18, 0) 76%), radial-gradient(ellipse 46% 36% at 30% 48%, rgba(147, 51, 234, 0.3) 0%, rgba(108, 99, 255, 0.12) 48%, rgba(10, 11, 18, 0) 76%), radial-gradient(ellipse 46% 36% at 70% 48%, rgba(108, 99, 255, 0.3) 0%, rgba(147, 51, 234, 0.12) 48%, rgba(10, 11, 18, 0) 76%), radial-gradient(ellipse 30% 28% at 12% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(56, 189, 248, 0.04) 48%, rgba(10, 11, 18, 0) 75%), radial-gradient(ellipse 30% 28% at 88% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(56, 189, 248, 0.04) 48%, rgba(10, 11, 18, 0) 75%)',
      }}
    />

    {/* Dark Mode Layer 2: Full-Width Luminous Horizon Band (from-[#4F46E5] via-[#8B5CF6] to-[#6C63FF]) + #C4B5FD Core */}
    <div className="absolute inset-x-0 w-full top-[430px] sm:top-[420px] lg:top-[460px] h-[560px] sm:h-[580px] lg:h-[620px] hidden dark:block">
      {/* Full-width luminous horizon ribbon fading smoothly into #0A0B12 without hard seams */}
      <div
        className="w-full h-full bg-gradient-to-r from-[#4F46E5] via-[#8B5CF6] to-[#6C63FF] opacity-90"
        style={{
          maskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.04) 8%, rgba(0, 0, 0, 0.24) 16%, rgba(0, 0, 0, 0.64) 23%, rgba(0, 0, 0, 0.92) 29%, rgba(0, 0, 0, 0.78) 36%, rgba(0, 0, 0, 0.48) 47%, rgba(0, 0, 0, 0.2) 63%, rgba(0, 0, 0, 0.05) 81%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.04) 8%, rgba(0, 0, 0, 0.24) 16%, rgba(0, 0, 0, 0.64) 23%, rgba(0, 0, 0, 0.92) 29%, rgba(0, 0, 0, 0.78) 36%, rgba(0, 0, 0, 0.48) 47%, rgba(0, 0, 0, 0.2) 63%, rgba(0, 0, 0, 0.05) 81%, transparent 100%)',
        }}
      />
      {/* Luminous #C4B5FD horizon core blooming right behind the 3D showcase crest */}
      <div
        className="absolute inset-x-0 top-[19%] h-[115px] sm:h-[130px] lg:h-[140px] blur-[28px]"
        style={{
          background:
            'radial-gradient(ellipse 64% 56% at 50% 50%, rgba(196, 181, 253, 0.78) 0%, rgba(139, 92, 246, 0.52) 40%, rgba(108, 99, 255, 0.22) 70%, rgba(10, 11, 18, 0) 100%)',
        }}
      />
      {/* Crisp full-width luminous crest line hugging the horizon edge */}
      <div
        className="absolute -inset-x-12 top-[25%] h-[38px] sm:h-[44px] blur-[14px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(79, 70, 229, 0.24) 0%, rgba(139, 92, 246, 0.58) 22%, rgba(196, 181, 253, 0.88) 50%, rgba(108, 99, 255, 0.58) 78%, rgba(56, 189, 248, 0.2) 100%)',
        }}
      />
    </div>

    {/* Ultra-fine benzene hexagonal lattice fading smoothly toward both edges */}
    <div
      className="absolute inset-x-0 top-[140px] sm:top-[170px] h-[640px] sm:h-[700px] lg:h-[740px]"
      style={{
        maskImage:
          'radial-gradient(ellipse 66% 56% at 50% 52%, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.48) 46%, transparent 78%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 66% 56% at 50% 52%, rgba(0, 0, 0, 0.95) 0%, rgba(0, 0, 0, 0.48) 46%, transparent 78%)',
      }}
    >
      <svg className="h-full w-full text-[#A5A0FF] opacity-[0.19] dark:opacity-[0.23]">
        <defs>
          <pattern
            id="bwan-hero-benzene-lattice"
            width="56"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M28 0 L56 16 L56 48 L28 64 L0 48 L0 16 Z M28 64 L28 96"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.65"
            />
            <circle
              cx="28"
              cy="32"
              r="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.45"
              strokeDasharray="3 3"
              opacity="0.42"
            />
            <circle cx="28" cy="0" r="1.15" fill="currentColor" opacity="0.85" />
            <circle cx="56" cy="16" r="0.95" fill="#38BDF8" opacity="0.65" />
            <circle cx="0" cy="48" r="0.95" fill="#38BDF8" opacity="0.65" />
            <circle cx="28" cy="64" r="1.15" fill="currentColor" opacity="0.85" />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#bwan-hero-benzene-lattice)"
        />
      </svg>
    </div>
  </div>
);

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenJoinModal,
  onNavigate,
  totalProjectsCount,
  totalEventsCount,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('projects');
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const rawShowcaseProgress = useTransform(scrollY, [0, 440], [0, 1]);
  const smoothShowcaseProgress = useSpring(rawShowcaseProgress, {
    stiffness: 300,
    damping: 28,
    mass: 0.6,
  });
  const showcaseRotateX = useTransform(smoothShowcaseProgress, [0, 1], [18, 0]);
  const showcaseScale = useTransform(smoothShowcaseProgress, [0, 1], [0.96, 1]);
  const heroCopyOpacity = useTransform(smoothShowcaseProgress, [0, 1], [1, 0.28]);
  const heroCopyY = useTransform(smoothShowcaseProgress, [0, 1], [0, -34]);
  const tabsDockY = useTransform(smoothShowcaseProgress, [0, 1], [12, 0]);

  const tabs: Array<{
    id: ShowcaseTabId;
    label: string;
    shortLabel: string;
    route: AppRoute;
    ctaLabel: string;
    headlineLine1: string;
    headlineLine2: string;
    summary: string;
    tickets: ShowcaseTicketItem[];
  }> = [
    {
      id: 'projects',
      label: lang === 'vi' ? 'Dự án & Lab' : 'Projects & Lab',
      shortLabel: lang === 'vi' ? 'Dự án' : 'Projects',
      route: '/du-an',
      ctaLabel: lang === 'vi' ? 'Xem toàn bộ dự án' : 'Explore projects',
      headlineLine1:
        lang === 'vi' ? 'Dự án thực nghiệm,' : 'Hands-on projects,',
      headlineLine2:
        lang === 'vi' ? 'Lab ảo & 3D tại BWAN' : 'Virtual Lab & 3D tools',
      summary:
        lang === 'vi'
          ? 'Từ phòng thí nghiệm trường đến công cụ mô phỏng 3D và chiến dịch Gen 6.'
          : 'From school lab benches to 3D molecular tools and Gen 6 student campaigns.',
      tickets:
        lang === 'vi'
          ? [
              {
                variant: 'paper-dark-mark',
                symbol: '18',
                meta: 'Tương tác',
                title: 'Bạn là nguyên tố nào?',
                description:
                  'Trắc nghiệm tính cách gắn liền đặc trưng hóa học của 18 nguyên tố.',
                specs: [
                  `${totalProjectsCount} dự án trong kho`,
                  'Chế độ trải nghiệm toàn màn hình',
                  'Chia sẻ thẻ nguyên tố cá nhân',
                ],
                route: '/du-an',
              },
              {
                variant: 'paper-outline-mark',
                symbol: 'Lab',
                meta: 'Thực hành',
                title: 'Chuỗi Lab Tour I – III',
                description:
                  'Thao tác dụng cụ và quan sát phản ứng trực tiếp tại phòng thí nghiệm trường.',
                specs: [
                  'An toàn hóa chất theo quy trình',
                  'Hướng dẫn bởi Ban Nội Dung',
                  'Phân tích cơ chế sau thí nghiệm',
                ],
                route: '/du-an',
              },
              {
                variant: 'silver-tilted',
                symbol: '3D',
                meta: 'Mô phỏng',
                title: 'Studio 3D & Lab ảo',
                description:
                  'Quan sát hình học phân tử 3D, vẽ công thức 2D và pha trộn 72 hóa chất ảo.',
                specs: [
                  'BWAN Draw xuất PDF 300 DPI',
                  '10 bài thí nghiệm định lượng',
                  'Chạy trực tiếp trên trình duyệt',
                ],
                route: '/lab-ao',
              },
              {
                variant: 'brand-accent',
                symbol: 'Cu',
                meta: '29 · Thường niên',
                title: 'Preorder Valentine',
                description: 'Quà tặng Hóa học gây quỹ Lab Gen 6.',
                specs: ['01 – 02/2027'],
                route: '/du-an',
              },
            ]
          : [
              {
                variant: 'paper-dark-mark',
                symbol: '18',
                meta: 'Interactive',
                title: 'Which Element Are You?',
                description:
                  'Personality quiz built on real chemical properties of 18 elements.',
                specs: [
                  `${totalProjectsCount} active projects`,
                  'Fullscreen interactive mode',
                  'Shareable element identity card',
                ],
                route: '/du-an',
              },
              {
                variant: 'paper-outline-mark',
                symbol: 'Lab',
                meta: 'Hands-on',
                title: 'Lab Tours I – III',
                description:
                  'Guided glassware handling and live reactions in the school chemistry lab.',
                specs: [
                  'Structured safety protocols',
                  'Led by the Content Division',
                  'Post-lab mechanism breakdown',
                ],
                route: '/du-an',
              },
              {
                variant: 'silver-tilted',
                symbol: '3D',
                meta: 'Simulation',
                title: '3D Studio & Virtual Lab',
                description:
                  'Inspect 3D molecular geometry, sketch 2D structures, and mix 72 reagents.',
                specs: [
                  'BWAN Draw 300 DPI PDF export',
                  '10 quantitative lab modules',
                  'Runs straight in the browser',
                ],
                route: '/lab-ao',
              },
              {
                variant: 'brand-accent',
                symbol: 'Cu',
                meta: '29 · Annual',
                title: 'Valentine Preorder',
                description: 'Chemistry gifts funding Gen 6 lab work.',
                specs: ['Jan – Feb 2027'],
                route: '/du-an',
              },
            ],
    },
    {
      id: 'structure',
      label: lang === 'vi' ? 'Cơ cấu Gen 6' : 'Gen 6 Team',
      shortLabel: lang === 'vi' ? 'Phân ban' : 'Divisions',
      route: '/phan-ban',
      ctaLabel: lang === 'vi' ? 'Xem sơ đồ Gen 6' : 'View org chart',
      headlineLine1:
        lang === 'vi' ? 'Hai Đồng Chủ nhiệm,' : 'Two Co-Presidents,',
      headlineLine2:
        lang === 'vi' ? 'bốn phân ban chuyên môn' : 'four core divisions',
      summary:
        lang === 'vi'
          ? 'Kế thừa 5 năm hoạt động tại THPT Chuyên Lê Quý Đôn Đà Nẵng — nhiệm kỳ 2026 – 2027.'
          : 'Continuing five years of chemistry culture at Le Quy Don High School — 2026 to 2027.',
      tickets:
        lang === 'vi'
          ? [
              {
                variant: 'paper-dark-mark',
                symbol: 'Pt',
                meta: '78 · Chuyên môn',
                title: 'Ban Nội Dung',
                description:
                  'Biên soạn tài liệu Hóa học bản chất, kịch bản Lab Tour và đề bài học thuật.',
                specs: [
                  'Điều phối: Việt Đức & Nhật Nam',
                  'Quy trình thí nghiệm an toàn',
                  'Cố vấn chuyên môn Workshop',
                ],
                route: '/phan-ban',
              },
              {
                variant: 'paper-outline-mark',
                symbol: 'Si',
                meta: '14 · Công nghệ & Media',
                title: 'Ban Kỹ Thuật',
                description:
                  'Phát triển nền tảng web, mô phỏng 3D, ấn phẩm thiết kế và truyền thông.',
                specs: [
                  'Trưởng ban: Mai Trần Anh Khoa',
                  'Tiểu ban Truyền thông · Minh Anh',
                  'Design, Media & Web BWAN',
                ],
                route: '/phan-ban',
              },
              {
                variant: 'silver-tilted',
                symbol: 'Fe',
                meta: '26 · Vận hành',
                title: 'Ban Hậu Cần',
                description:
                  'Chuẩn bị hóa chất, dụng cụ thí nghiệm, quản lý nhân sự và minh bạch tài chính.',
                specs: [
                  'Nhân sự: Dương Phạm Nguyên Thy',
                  'Tài chính: Nguyễn Anh Thư',
                  'Điều phối hậu cần từng sự kiện',
                ],
                route: '/phan-ban',
              },
              {
                variant: 'brand-accent',
                symbol: 'Au',
                meta: '79 · Đối Ngoại',
                title: 'Ban Đối Ngoại',
                description: 'Trưởng ban: Trần Minh Trí · Đối tác CLB.',
                specs: ['Club Fair & BWAN CAMP 2027'],
                route: '/phan-ban',
              },
            ]
          : [
              {
                variant: 'paper-dark-mark',
                symbol: 'Pt',
                meta: '78 · Academic',
                title: 'Content Division',
                description:
                  'Authors chemistry explainers, Lab Tour scripts, and competition study guides.',
                specs: [
                  'Leads: Việt Đức & Nhật Nam',
                  'Safe experiment protocols',
                  'Workshop academic direction',
                ],
                route: '/phan-ban',
              },
              {
                variant: 'paper-outline-mark',
                symbol: 'Si',
                meta: '14 · Tech & Media',
                title: 'Technical Division',
                description:
                  'Builds the web platform, 3D simulations, visual identity, and social campaigns.',
                specs: [
                  'Lead: Mai Trần Anh Khoa',
                  'Communications · Minh Anh',
                  'Design, Media & Web tools',
                ],
                route: '/phan-ban',
              },
              {
                variant: 'silver-tilted',
                symbol: 'Fe',
                meta: '26 · Operations',
                title: 'Logistics Division',
                description:
                  'Manages lab reagents, apparatus setup, member HR, and club finances.',
                specs: [
                  'HR: Dương Phạm Nguyên Thy',
                  'Finance: Nguyễn Anh Thư',
                  'Event-day operations',
                ],
                route: '/phan-ban',
              },
              {
                variant: 'brand-accent',
                symbol: 'Au',
                meta: '79 · Partnerships',
                title: 'External Relations',
                description: 'Lead: Trần Minh Trí · Club partnerships.',
                specs: ['Club Fair & BWAN CAMP 2027'],
                route: '/phan-ban',
              },
            ],
    },
    {
      id: 'events',
      label: lang === 'vi' ? 'Lộ trình Sự kiện' : 'Event Roadmap',
      shortLabel: lang === 'vi' ? 'Sự kiện' : 'Events',
      route: '/su-kien',
      ctaLabel: lang === 'vi' ? 'Xem lịch chi tiết' : 'Full schedule',
      headlineLine1:
        lang === 'vi' ? 'Mười hai tháng Gen 6,' : 'Twelve months of Gen 6,',
      headlineLine2:
        lang === 'vi' ? 'từ Club Fair đến Camp' : 'from Club Fair to Camp',
      summary:
        lang === 'vi'
          ? `Xuyên suốt ${totalEventsCount} chuỗi sự kiện từ 10/2026 đến 09/2027 của BWAN Gen 6.`
          : `Across ${totalEventsCount} flagship event series from Oct 2026 to Sep 2027.`,
      tickets:
        lang === 'vi'
          ? [
              {
                variant: 'paper-dark-mark',
                symbol: '10',
                meta: '10/2026',
                title: 'Club Fair & Tuyển quân',
                description:
                  'Đón học sinh khóa mới trải nghiệm phản ứng trực quan và mở đơn 4 ban.',
                specs: [
                  'Gian hàng thí nghiệm trực tiếp',
                  'First Meeting Gen 6',
                  'Lab Tour nội bộ lần I',
                ],
                route: '/su-kien',
              },
              {
                variant: 'paper-outline-mark',
                symbol: '12',
                meta: '12/2026',
                title: 'Ra mắt Web & Workshop',
                description:
                  'Công bố nền tảng BWAN CLUB mới và mở chuỗi thực hành phân tích cơ chế.',
                specs: [
                  'Phòng Lab ảo & BWAN Draw',
                  'Thực hành tại bàn thí nghiệm',
                  'Giao lưu thành viên liên khóa',
                ],
                route: '/su-kien',
              },
              {
                variant: 'silver-tilted',
                symbol: '02',
                meta: '01 – 03/2027',
                title: 'Valentine & Sinh nhật 6 tuổi',
                description:
                  'Chiến dịch Preorder quà Hóa học, Lab Tour II và kỷ niệm 6 năm thành lập.',
                specs: [
                  'Mở đơn Preorder 01 – 02/2027',
                  'Sinh nhật BWAN 6 tuổi',
                  'Chuỗi “Gen 6 sẽ có gì?”',
                ],
                route: '/su-kien',
              },
              {
                variant: 'brand-accent',
                symbol: '07',
                meta: '05 – 08/2027',
                title: 'BWAN CAMP 2027',
                description: 'Trường hè Hóa học & tổng kết nhiệm kỳ.',
                specs: ['Chuyển giao Gen 7'],
                route: '/su-kien',
              },
            ]
          : [
              {
                variant: 'paper-dark-mark',
                symbol: '10',
                meta: 'Oct 2026',
                title: 'Club Fair & Recruitment',
                description:
                  'Live chemistry booth welcoming new students and opening 4-division signups.',
                specs: [
                  'Interactive demo booth',
                  'Gen 6 First Meeting',
                  'Internal Lab Tour I',
                ],
                route: '/su-kien',
              },
              {
                variant: 'paper-outline-mark',
                symbol: '12',
                meta: 'Dec 2026',
                title: 'Platform & Workshop',
                description:
                  'Official launch of the BWAN web suite alongside hands-on reaction workshops.',
                specs: [
                  'Virtual Lab & BWAN Draw',
                  'Guided bench experiments',
                  'Cross-generation meetup',
                ],
                route: '/su-kien',
              },
              {
                variant: 'silver-tilted',
                symbol: '02',
                meta: 'Jan – Mar 2027',
                title: 'Valentine & 6th Anniversary',
                description:
                  'Annual Valentine Preorder, Lab Tour II, and BWAN CLUB 6th birthday.',
                specs: [
                  'Preorder Jan – Feb 2027',
                  '6th Anniversary milestone',
                  'Flagship Gen 6 projects',
                ],
                route: '/su-kien',
              },
              {
                variant: 'brand-accent',
                symbol: '07',
                meta: 'May – Aug 2027',
                title: 'BWAN CAMP 2027',
                description: 'Summer Chemistry School & club retreat.',
                specs: ['Gen 7 handover'],
                route: '/su-kien',
              },
            ],
    },
    {
      id: 'donate',
      label: lang === 'vi' ? 'Quỹ Học thuật' : 'Academic Fund',
      shortLabel: lang === 'vi' ? 'Quỹ CLB' : 'Fund',
      route: '/donate',
      ctaLabel: lang === 'vi' ? 'Mở cổng Quyên góp' : 'Open Fund',
      headlineLine1:
        lang === 'vi' ? 'Quỹ Học thuật mở,' : 'Open Academic Fund,',
      headlineLine2:
        lang === 'vi' ? 'minh bạch từng đóng góp' : 'verified in real time',
      summary:
        lang === 'vi'
          ? 'Ủng hộ hóa chất, dụng cụ Lab qua VietQR PayOS và vinh danh thời gian thực.'
          : 'Fund safe reagents and lab glassware via PayOS QR with live recognition.',
      tickets:
        lang === 'vi'
          ? [
              {
                variant: 'paper-dark-mark',
                symbol: 'QR',
                meta: 'PayOS',
                title: 'VietQR tự động đối soát',
                description:
                  'Tạo mã QR theo số tiền tùy chọn, xác thực giao dịch hoàn toàn tự động.',
                specs: [
                  'Mức ủng hộ từ 2.000 VNĐ',
                  'Xác nhận qua webhook HMAC',
                  'Gửi kèm lời chúc công khai',
                ],
                route: '/donate',
              },
              {
                variant: 'paper-outline-mark',
                symbol: 'H₂O',
                meta: 'Thực nghiệm',
                title: '100% cho phòng Lab',
                description:
                  'Toàn bộ nguồn quỹ phục vụ hóa chất an toàn, dụng cụ và Lab Tour miễn phí.',
                specs: [
                  'Hóa chất chuẩn phòng thí nghiệm',
                  'Dụng cụ thủy tinh thực hành',
                  'Tài liệu Hóa học mở cho học sinh',
                ],
                route: '/donate',
              },
              {
                variant: 'silver-tilted',
                symbol: 'BXH',
                meta: 'Thời gian thực',
                title: 'Bảng Vinh danh Top Donate',
                description:
                  'Cập nhật tức thì thứ hạng đóng góp cùng biên lai và lời nhắn đã xác thực.',
                specs: [
                  'Hạng Vàng · Bạc · Đồng',
                  'Lưu trữ bền vững trên Redis',
                  'Tra cứu minh bạch công khai',
                ],
                route: '/leaderboard',
              },
              {
                variant: 'brand-accent',
                symbol: '#1',
                meta: 'Vương Miện Vàng',
                title: 'Đồng hành cùng Gen 6',
                description: 'Vinh danh nhà hảo tâm tiếp lửa phòng Lab.',
                specs: ['Learn Not Study'],
                route: '/donate',
              },
            ]
          : [
              {
                variant: 'paper-dark-mark',
                symbol: 'QR',
                meta: 'PayOS',
                title: 'Instant VietQR Checkout',
                description:
                  'Generate verified QR codes on demand with automatic payment confirmation.',
                specs: [
                  'Starting from 2,000 VND',
                  'HMAC-verified webhook',
                  'Attach a public supporter note',
                ],
                route: '/donate',
              },
              {
                variant: 'paper-outline-mark',
                symbol: 'H₂O',
                meta: 'Lab Support',
                title: '100% for Experiments',
                description:
                  'Every contribution backs safe reagents, lab glassware, and free Lab Tours.',
                specs: [
                  'School-safe lab reagents',
                  'Hands-on glass apparatus',
                  'Open student study guides',
                ],
                route: '/donate',
              },
              {
                variant: 'silver-tilted',
                symbol: 'TOP',
                meta: 'Real-Time',
                title: 'Live Honor Roll',
                description:
                  'Updates leaderboard ranks, verified receipts, and wishes immediately.',
                specs: [
                  'Gold · Silver · Bronze tiers',
                  'Durable Redis ledger',
                  'Public transparent log',
                ],
                route: '/leaderboard',
              },
              {
                variant: 'brand-accent',
                symbol: '#1',
                meta: 'Gold Crown',
                title: 'Back Gen 6 Students',
                description: 'Recognizing supporters fueling student labs.',
                specs: ['Learn Not Study'],
                route: '/donate',
              },
            ],
    },
  ];

  const currentTab = tabs.find((t) => t.id === activeTab) ?? tabs[0];

  return (
    <section
      id="gioi-thieu"
      className="relative overflow-hidden bg-transparent pt-20 pb-24 sm:pt-24 sm:pb-28 lg:pt-28 lg:pb-32 px-4 sm:px-6 lg:px-8 transition-colors duration-300"
    >
      <HeroBackdrop />

      <div className="relative z-10 max-w-6xl mx-auto text-center">
        {/* Scroll-Scrubbed Hero Copy Block (gently recedes as focus moves to 3D showcase) */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  opacity: heroCopyOpacity,
                  y: heroCopyY,
                }
          }
          className="will-change-transform"
        >
        {/* Compact Frosted Dark Glass Eyebrow Pill */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
          className="mb-7"
        >
          <span className="inline-flex items-center justify-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.06] backdrop-blur-md border border-white/[0.13] text-[13px] sm:text-sm font-medium text-slate-200 shadow-[0_8px_28px_-8px_rgba(108,99,255,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
            <span
              className="h-2 w-2 rounded-full bg-[#8B85FF] shadow-[0_0_10px_rgba(139,133,255,0.95)] shrink-0"
              aria-hidden="true"
            />
            <TextShimmer
              as="span"
              duration={3}
              spread={2.2}
              className="[--base-color:#c8c9e6] [--base-gradient-color:#ffffff] dark:[--base-color:#c8c9e6] dark:[--base-gradient-color:#ffffff]"
            >
              {lang === 'vi'
                ? 'CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng · Gen 6'
                : 'Le Quy Don High School Da Nang Chemistry Club · Gen 6'}
            </TextShimmer>
          </span>
        </motion.div>

        {/* Crisp Be Vietnam Pro Display Headline */}
        <KineticHeading
          key={`hero-h1-${lang}`}
          as="h1"
          variant="hero"
          trigger="mount"
          surfaceTone="dark"
          interactiveHover
          className="font-display font-bold text-white text-5xl lg:text-6xl xl:text-[68px] tracking-[-0.035em] leading-[1.08] text-balance mx-auto max-w-5xl"
          segments={
            lang === 'vi'
              ? [
                  {
                    text: 'Học Hóa từ bản chất,',
                    block: true,
                    wordClassName: 'text-white',
                  },
                  {
                    text: 'làm thật tại phòng Lab.',
                    block: true,
                    lineClassName: 'mt-1',
                    gradient: true,
                    highlightBeam: true,
                  },
                ]
              : [
                  {
                    text: 'Chemistry from first principles,',
                    block: true,
                    wordClassName: 'text-white',
                  },
                  {
                    text: 'built live in the Lab.',
                    block: true,
                    lineClassName: 'mt-1',
                    gradient: true,
                    highlightBeam: true,
                  },
                ]
          }
        />

        {/* Concise Subtitle with Smooth TextLoop */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 text-base lg:text-lg font-normal text-slate-300 max-w-2xl mx-auto leading-[1.65]"
        >
          {lang === 'vi' ? (
            <>
              Giữ trọn tinh thần “Learn Not Study” từ 2021 đến Gen 6 qua{' '}
              <TextLoop
                key="hero-loop-vi"
                interval={2.8}
                transition={HERO_TEXT_LOOP_TRANSITION}
                variants={HERO_TEXT_LOOP_VARIANTS}
                className="font-medium text-indigo-200"
              >
                <span>chuỗi Lab Tour mở.</span>
                <span>phòng Lab ảo 3D.</span>
                <span>dự án học thuật.</span>
                <span>thực nghiệm thực tế.</span>
              </TextLoop>
            </>
          ) : (
            <>
              Living by “Learn Not Study” from 2021 to Gen 6 through{' '}
              <TextLoop
                key="hero-loop-en"
                interval={2.8}
                transition={HERO_TEXT_LOOP_TRANSITION}
                variants={HERO_TEXT_LOOP_VARIANTS}
                className="font-medium text-indigo-200"
              >
                <span>open Lab Tours.</span>
                <span>3D virtual labs.</span>
                <span>academic projects.</span>
                <span>real experiments.</span>
              </TextLoop>
            </>
          )}
        </motion.p>

        {/* Exactly 2 Clear CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 sm:mt-9 flex flex-wrap items-center justify-center gap-3.5"
        >
          <div className="relative inline-flex group">
            <GlowEffect
              colors={['#6366F1', '#8B5CF6', '#38BDF8', '#A855F7']}
              mode="colorShift"
              blur="soft"
              duration={6}
              scale={0.95}
              className="rounded-full opacity-70 group-hover:opacity-100 transition-opacity duration-300"
            />
            <a
              href="/du-an"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/du-an');
              }}
              className="relative inline-flex items-center gap-2 rounded-full bg-zinc-950/95 px-6 py-2.5 text-sm font-medium text-zinc-50 border border-white/15 hover:bg-zinc-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {lang === 'vi' ? 'Khám phá Dự án' : 'Explore Projects'}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenJoinModal('BWAN CLUB Gen 6')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] backdrop-blur-md text-white border border-white/15 hover:border-white/25 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.1)] font-medium text-sm transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>
              {lang === 'vi' ? 'Đăng ký Tuyển quân Gen 6' : 'Apply for Gen 6'}
            </span>
          </motion.button>
        </motion.div>
        </motion.div>

        {/* Showcase Section: Clean Dock Tabs + Scroll-Responsive 3D Hardware Window */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="mt-11 sm:mt-14"
        >
          {/* Crisp Light-Surface Floating Tab Dock (Dark-surface in Dark Mode) */}
          <motion.div
            role="tablist"
            style={prefersReducedMotion ? undefined : { y: tabsDockY }}
            aria-label={
              lang === 'vi'
                ? 'Danh mục giới thiệu BWAN CLUB'
                : 'BWAN CLUB showcase tabs'
            }
            className="inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-[#141622]/90 backdrop-blur-md border border-black/[0.08] dark:border-white/[0.12] shadow-[0_8px_24px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_12px_32px_-10px_rgba(0,0,0,0.75)] will-change-transform"
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  id={`hero-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="hero-showcase-panel"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-[13.5px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C63FF] ${
                    isActive
                      ? 'text-[#5249EC] dark:text-white'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="hero-showcase-active-tab"
                      transition={{
                        type: 'spring',
                        stiffness: 560,
                        damping: 36,
                      }}
                      className="absolute inset-0 rounded-lg bg-[#6C63FF]/[0.11] dark:bg-white/[0.11] border border-[#6C63FF]/20 dark:border-white/[0.12]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </motion.div>

          {/* 3D Scroll-Responsive Matte Architectural Product Window */}
          <div
            className="relative mt-6 sm:mt-7"
            style={prefersReducedMotion ? undefined : { perspective: 1200 }}
          >
            <motion.div
              id="hero-showcase-panel"
              role="tabpanel"
              aria-labelledby={`hero-tab-${activeTab}`}
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      rotateX: showcaseRotateX,
                      scale: showcaseScale,
                      transformOrigin: '50% 50%',
                      backfaceVisibility: 'hidden',
                    }
              }
              className="relative overflow-hidden rounded-[22px] sm:rounded-[26px] bg-[#131419] dark:bg-[#11131B] ring-[5px] ring-white/95 dark:ring-1 dark:ring-white/[0.14] shadow-[0_30px_76px_-22px_rgba(15,23,42,0.36),0_10px_28px_-10px_rgba(15,23,42,0.16)] dark:shadow-[0_36px_92px_-20px_rgba(0,0,0,0.9)] px-5 pt-4 pb-6 sm:px-8 sm:pt-5 sm:pb-8 lg:px-10 lg:pb-10 text-left text-white will-change-transform"
            >
              {/* Restrained Top Product Utility Bar */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                <div className="inline-flex items-center gap-2 shrink-0">
                  <BwanHexLogo className="w-5 h-5" />
                  <span className="font-display text-[13px] font-bold tracking-[-0.01em] text-white">
                    BWAN <span className="text-[#8B85FF]">CLUB</span>
                  </span>
                </div>

                <nav
                  aria-label={
                    lang === 'vi' ? 'Chuyển mục xem nhanh' : 'Showcase quick nav'
                  }
                  className="hidden md:flex items-center gap-6 text-[12.5px] font-medium"
                >
                  {tabs.map((item) => {
                    const active = item.id === activeTab;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`transition-colors cursor-pointer ${
                          active
                            ? 'text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {item.shortLabel}
                      </button>
                    );
                  })}
                </nav>

                <a
                  href={currentTab.route}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(currentTab.route);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#5B52F5] hover:bg-[#4F46E5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{currentTab.ctaLabel}</span>
                </a>
              </div>

              {/* Tab Content: Centered Editorial Headline + 4 Tactile Perforated Specimen Cards */}
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="pt-7 sm:pt-8"
              >
                <div className="text-center max-w-2xl mx-auto">
                  <h2 className="font-display text-2xl sm:text-[32px] lg:text-[36px] font-bold text-white tracking-[-0.03em] leading-[1.14]">
                    <span className="block">{currentTab.headlineLine1}</span>
                    <span className="block text-zinc-100">
                      {currentTab.headlineLine2}
                    </span>
                  </h2>
                  <p className="mt-2.5 text-[13.5px] sm:text-[14.5px] text-zinc-400 leading-relaxed text-balance">
                    {currentTab.summary}
                  </p>
                </div>

                {/* 4-Card Specimen Ticket Deck */}
                <div className="mt-7 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 items-stretch">
                  {currentTab.tickets.map((ticket, index) => {
                    const isAccent = ticket.variant === 'brand-accent';
                    const isSilver = ticket.variant === 'silver-tilted';
                    const isDarkMark = ticket.variant === 'paper-dark-mark';
                    const targetRoute = ticket.route ?? currentTab.route;

                    const surfaceClasses = isAccent
                      ? 'bg-[#5B52F5] hover:bg-[#5249EC] text-white'
                      : isSilver
                      ? 'bg-gradient-to-br from-[#D7DBE4] via-[#C6CCD9] to-[#B7BECD] text-[#11131D] lg:[transform:perspective(850px)_rotateY(-11deg)_scale(0.985)] lg:hover:[transform:perspective(850px)_rotateY(0deg)_translateY(-4px)_scale(1)]'
                      : 'bg-[#F7F7F8] hover:bg-white text-[#11131D]';

                    const dividerColor = isAccent
                      ? 'border-white/30'
                      : isSilver
                      ? 'border-zinc-500/35'
                      : 'border-zinc-300';

                    return (
                      <button
                        key={`${activeTab}-${ticket.title}`}
                        type="button"
                        onClick={() => onNavigate(targetRoute)}
                        className={`group relative rounded-xl text-left flex flex-col justify-between min-h-[268px] sm:min-h-[282px] overflow-hidden cursor-pointer transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B85FF] ${
                          isSilver ? '' : 'hover:-translate-y-1'
                        } ${surfaceClasses}`}
                      >
                        {/* Top Section */}
                        <div className="p-5 pb-4 flex-1 flex flex-col">
                          {isAccent ? (
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-display text-[44px] font-extrabold tracking-[-0.04em] leading-none text-white select-none">
                                {ticket.symbol}
                              </span>
                              <span className="font-chem text-[11px] font-medium text-indigo-100/80 pt-1">
                                {ticket.meta}
                              </span>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center justify-center min-w-[30px] h-[30px] px-1.5 rounded-md font-chem text-[11px] font-bold tracking-tight ${
                                    isDarkMark
                                      ? 'bg-[#131419] text-white'
                                      : isSilver
                                      ? 'bg-[#131419]/10 text-[#11131D] border border-black/10'
                                      : 'bg-white text-[#11131D] border border-zinc-300'
                                  }`}
                                >
                                  {ticket.symbol}
                                </span>
                                <span
                                  className={`font-chem text-[11px] font-medium ${
                                    isSilver ? 'text-zinc-700' : 'text-zinc-500'
                                  }`}
                                >
                                  {ticket.meta}
                                </span>
                              </div>

                              <h3 className="mt-4 font-display text-[17px] font-bold tracking-[-0.02em] leading-snug text-[#11131D]">
                                {ticket.title}
                              </h3>

                              <p
                                className={`mt-1.5 text-[12.5px] leading-[1.52] ${
                                  isSilver ? 'text-zinc-800/90' : 'text-zinc-600'
                                }`}
                              >
                                {ticket.description}
                              </p>
                            </>
                          )}
                        </div>

                        {/* Perforated Ticket Notch Divider */}
                        <div className="relative flex items-center">
                          <span
                            aria-hidden="true"
                            className="absolute -left-1.5 w-3 h-3 rounded-full bg-[#131419] dark:bg-[#11131B]"
                          />
                          <div
                            aria-hidden="true"
                            className={`w-full border-t border-dashed ${dividerColor}`}
                          />
                          <span
                            aria-hidden="true"
                            className="absolute -right-1.5 w-3 h-3 rounded-full bg-[#131419] dark:bg-[#11131B]"
                          />
                        </div>

                        {/* Bottom Specs / Footer Section (fixed min-height aligns all 4 perforation lines across the row) */}
                        <div className="px-5 pt-3.5 pb-4 min-h-[84px] flex flex-col justify-center">
                          {isAccent ? (
                            <div>
                              <h3 className="font-display text-[15px] font-bold tracking-[-0.02em] text-white leading-snug">
                                {ticket.title}
                              </h3>
                              <p className="mt-1 text-[11.5px] text-indigo-100/90 leading-snug">
                                {ticket.description}
                              </p>
                              <p className="mt-1 font-chem text-[11px] text-white/75">
                                {ticket.specs[0]}
                              </p>
                            </div>
                          ) : (
                            <ul className="space-y-1.5">
                              {ticket.specs.map((spec, specIdx) => (
                                <li
                                  key={spec}
                                  data-testid={
                                    activeTab === 'projects' &&
                                    index === 0 &&
                                    specIdx === 0
                                      ? 'hero-projects-count'
                                      : undefined
                                  }
                                  className={`flex items-start gap-2 text-[11.5px] leading-snug ${
                                    isSilver
                                      ? 'text-zinc-900 font-medium'
                                      : 'text-zinc-700'
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={`mt-[5px] h-1 w-1 rounded-full shrink-0 ${
                                      isSilver ? 'bg-zinc-700' : 'bg-zinc-400'
                                    }`}
                                  />
                                  <span>{spec}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

interface PageBannerHeaderProps {
  kicker: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

/**
 * Dedicated BWAN CLUB Hero Banner shown at the top of each route (/phan-ban, /du-an, /su-kien, /quyen-gop)
 * keeping typography, surface tokens, and the #6C63FF accent consistent across Light & Dark modes.
 */
export const PageBannerHeader: React.FC<PageBannerHeaderProps> = ({
  kicker,
  titlePrefix,
  titleHighlight,
  subtitle,
  lang,
  onNavigate,
}) => {
  return (
    <section className="google-one-chem-hero pt-12 pb-14 sm:pt-16 sm:pb-18 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-4xl mx-auto text-center">
        {/* Kicker Pill */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-5"
        >
          <span className="inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[var(--surface-card)] border border-[var(--brand-primary-border)] text-sm font-medium text-[var(--text-brand)] shadow-2xs">
            <span
              className="h-2 w-2 rounded-full bg-[#6C63FF] dark:bg-[#9A94FF] shrink-0"
              aria-hidden="true"
            />
            <span>{kicker}</span>
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.05 }}
          className="font-display font-bold text-[var(--text-primary)] tracking-[-0.03em] text-balance mx-auto max-w-4xl text-3xl sm:text-5xl lg:text-[50px] leading-[1.16]"
        >
          {titlePrefix}{' '}
          <span className="bg-gradient-to-r from-[#6C63FF] to-[#4F46E5] dark:from-[#9A94FF] dark:to-[#7C73FF] bg-clip-text text-transparent py-0.5">
            {titleHighlight}
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.09 }}
          className="mt-5 text-base sm:text-[17px] text-[var(--text-secondary)] max-w-2xl mx-auto leading-[1.68]"
        >
          {subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.38, delay: 0.13 }}
          className="mt-6 flex items-center justify-center"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-sm font-semibold text-[var(--text-brand)] hover:underline"
          >
            {lang === 'vi'
              ? '← Về trang Tổng quan BWAN CLUB'
              : '← Back to BWAN CLUB Overview'}
          </a>
        </motion.div>
      </div>
    </section>
  );
};
