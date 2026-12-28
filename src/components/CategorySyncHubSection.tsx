import React, { useState } from 'react';
import {
  ClubProjectItem,
  ClubEventItem,
  BWAN_GEN6_ROADMAP,
} from '../utils/chemistryEngine';
import {
  Calendar,
  MapPin,
  ArrowRight,
  ArrowUpRight,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppLanguage } from './Navbar';
import { Spotlight } from './core/spotlight';
import { enterStyle } from '../utils/useScrollEnterObserver';

interface CategorySyncHubSectionProps {
  projects: ClubProjectItem[];
  events: ClubEventItem[];
  onAddProject?: (newProj: ClubProjectItem) => void;
  onOpenJoinModal: (defaultTopic?: string) => void;
  onOpenProjectExperience?: (slug: string) => void;
  lang: AppLanguage;
  sectionMode?: 'projects' | 'events' | 'all';
}

interface ElementBadgeMeta {
  symbol: string;
  number: string;
}

const FLAGSHIP_SLUGS = [
  'giai-ma-18-nguyen-to-nhan-cach',
  '3d-molecular-studio',
  'bwan-draw',
] as const;

function getProjectElementBadge(slug: string, index: number): ElementBadgeMeta {
  switch (slug) {
    case 'giai-ma-18-nguyen-to-nhan-cach':
      return { symbol: 'Ne', number: '10' };
    case '3d-molecular-studio':
      return { symbol: 'C', number: '06' };
    case 'bwan-draw':
      return { symbol: 'B', number: '05' };
    case 'chuoi-lab-tour-noi-bo-va-workshop-gen-6':
      return { symbol: 'Mn', number: '25' };
    case 'du-an-preorder-valentine-va-san-pham-hoa-hoc':
      return { symbol: 'Cu', number: '29' };
    default: {
      const fallbacks: ElementBadgeMeta[] = [
        { symbol: 'Fe', number: '26' },
        { symbol: 'Pt', number: '78' },
        { symbol: 'Au', number: '79' },
      ];
      return fallbacks[index % fallbacks.length];
    }
  }
}

const ElementSquareTile: React.FC<{
  symbol: string;
  number: string;
  emphasis?: boolean;
}> = ({ symbol, number, emphasis = false }) => (
  <div
    aria-hidden="true"
    className={`w-12 h-12 rounded-xl border flex flex-col justify-between p-1.5 shrink-0 select-none transition-colors ${
      emphasis
        ? 'border-[#6C63FF]/35 bg-[#6C63FF]/[0.08] dark:bg-[#7C73FF]/18 dark:border-[#9A94FF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
        : 'border-slate-200 dark:border-white/14 bg-white/80 dark:bg-white/[0.06] group-hover:border-[#6C63FF]/50 dark:group-hover:border-[#9A94FF]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
    }`}
  >
    <span className="font-chem text-[10px] font-semibold leading-none self-end text-[#6C63FF] dark:text-[#8B85FF] tabular-nums">
      {number}
    </span>
    <span className="font-chem text-[17px] font-bold leading-none text-[#11131D] dark:text-white">
      {symbol}
    </span>
  </div>
);

export const CategorySyncHubSection: React.FC<CategorySyncHubSectionProps> = ({
  projects,
  events,
  onOpenJoinModal,
  onOpenProjectExperience,
  lang,
  sectionMode = 'all',
}) => {
  const isEn = lang === 'en';
  const [activeFilter, setActiveFilter] = useState<
    'all' | 'du-an' | 'su-kien' | 'nghien-cuu' | 'ung-dung'
  >('all');
  const [roadmapPhase, setRoadmapPhase] = useState<
    'all' | 'hk1-2026' | 'xuan-2027' | 'hk2-2027' | 'he-camp-2027'
  >('all');

  const filteredProjects =
    activeFilter === 'all'
      ? projects
      : projects.filter((p) => p.category === activeFilter);

  const flagshipProjects = FLAGSHIP_SLUGS.map((slug) =>
    filteredProjects.find((p) => p.slug === slug)
  ).filter((p): p is ClubProjectItem => Boolean(p));

  const editorialListProjects = filteredProjects.filter(
    (p) => !(FLAGSHIP_SLUGS as readonly string[]).includes(p.slug)
  );

  const filteredRoadmap =
    roadmapPhase === 'all'
      ? BWAN_GEN6_ROADMAP
      : BWAN_GEN6_ROADMAP.filter((m) => m.phase === roadmapPhase);

  const showProjects = sectionMode === 'projects' || sectionMode === 'all';
  const showEvents = sectionMode === 'events' || sectionMode === 'all';

  const KEY_MILESTONE_MONTH_IDS = new Set([
    'rm-2026-11',
    'rm-2027-01',
    'rm-2027-02',
    'rm-2027-04',
    'rm-2027-08',
  ]);

  const getRoadmapItemMeta = (
    type: 'meeting' | 'online' | 'lab' | 'fund' | 'event' | 'camp'
  ) => {
    switch (type) {
      case 'lab':
        return {
          tag: 'Lab & Workshop',
          dotColor: 'bg-[#6C63FF] dark:bg-[#8B85FF]',
          badgeClass:
            'bg-[#6C63FF]/10 text-[#6C63FF] border-[#6C63FF]/20 dark:bg-[#7C73FF]/15 dark:text-[#C4B5FD] dark:border-[#8B85FF]/30',
        };
      case 'camp':
        return {
          tag: 'BWAN CAMP',
          dotColor: 'bg-amber-500 dark:bg-amber-400',
          badgeClass:
            'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
        };
      case 'online':
        return {
          tag: 'Online & Media',
          dotColor: 'bg-sky-500 dark:bg-sky-400',
          badgeClass:
            'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:bg-sky-400/15 dark:text-sky-300 dark:border-sky-400/30',
        };
      case 'fund':
        return {
          tag: isEn ? 'Club Fund' : 'Quỹ CLB',
          dotColor: 'bg-emerald-500 dark:bg-emerald-400',
          badgeClass:
            'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30',
        };
      case 'meeting':
        return {
          tag: isEn ? 'Internal & Training' : 'Nội bộ & Training',
          dotColor: 'bg-violet-500 dark:bg-violet-400',
          badgeClass:
            'bg-violet-500/10 text-violet-700 border-violet-500/20 dark:bg-violet-400/15 dark:text-violet-300 dark:border-violet-400/30',
        };
      default:
        return {
          tag: isEn ? 'Campaign & Event' : 'Chiến dịch & Sự kiện',
          dotColor: 'bg-rose-500 dark:bg-rose-400',
          badgeClass:
            'bg-rose-500/10 text-rose-700 border-rose-500/20 dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/30',
        };
    }
  };

  return (
    <>
      {/* SECTION: PROJECTS SHOWCASE */}
      {showProjects && (
        <section id="du-an" className="pt-10 pb-16 lg:pt-12 lg:pb-20">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            {/* Left-Aligned Category Filter Tabs */}
            <div
              role="group"
              data-enter=""
              style={enterStyle(0)}
              aria-label={
                isEn ? 'Filter projects by category' : 'Lọc dự án theo danh mục'
              }
              className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm"
            >
              {[
                { id: 'all', label: lang === 'vi' ? 'Tất cả' : 'All' },
                {
                  id: 'ung-dung',
                  label: lang === 'vi' ? 'Ứng dụng số' : 'Digital App',
                },
                {
                  id: 'du-an',
                  label: lang === 'vi' ? 'Thực nghiệm' : 'Lab Project',
                },
                {
                  id: 'nghien-cuu',
                  label: lang === 'vi' ? 'Nghiên cứu' : 'Research',
                },
                {
                  id: 'su-kien',
                  label: lang === 'vi' ? 'Chiến dịch lớn' : 'Campaign',
                },
              ].map((tab) => {
                const isSelected = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setActiveFilter(tab.id as typeof activeFilter)
                    }
                    className={`relative px-4 py-2 text-[13px] sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'text-white'
                        : 'text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#11131D] dark:hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="project-filter-pill"
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#6C63FF] to-[#7C73FF] shadow-[0_6px_18px_-4px_rgba(108,99,255,0.65)]"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 30,
                        }}
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Empty State */}
            {filteredProjects.length === 0 && (
              <div className="mt-10 p-8 rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm text-left">
                <p className="text-[15px] text-[#4B5063] dark:text-[#A6ADC4]">
                  {isEn
                    ? 'No projects in this category yet.'
                    : 'Chưa có dự án nào thuộc danh mục này.'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6C63FF] dark:text-[#8B85FF] hover:underline cursor-pointer"
                >
                  <span>
                    {isEn ? 'View all projects' : 'Xem tất cả dự án'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* TIER 1: 2 INTERACTIVE FLAGSHIP PROJECTS — 50/50 SPLIT COSMIC GLASS SHOWCASE PANELS */}
            {flagshipProjects.length > 0 && (
              <div className="mt-8 sm:mt-10 space-y-7">
                {flagshipProjects.map((proj, idx) => {
                  const is3DStudio = proj.slug === '3d-molecular-studio';
                  const isBwanDraw = proj.slug === 'bwan-draw';
                  const isReversed = idx % 2 === 1;
                  const elementMeta = getProjectElementBadge(proj.slug, idx);
                  const displayCategoryLabel =
                    isEn && proj.categoryLabelEn
                      ? proj.categoryLabelEn
                      : proj.categoryLabel;
                  const displaySemester =
                    isEn && proj.semesterEn ? proj.semesterEn : proj.semester;
                  const displayTheme =
                    isEn && proj.chemicalThemeEn
                      ? proj.chemicalThemeEn
                      : proj.chemicalTheme;
                  const fullscreenHref = is3DStudio
                    ? '/3d-molecular-studio.html'
                    : isBwanDraw
                    ? '/bwan-draw/index.html'
                    : '/18-nguyen-to-nhan-cach.html';

                  return (
                    <article
                      key={proj.id}
                      data-testid={
                        is3DStudio
                          ? 'spotlight-3d-molecular-studio'
                          : isBwanDraw
                          ? 'spotlight-bwan-draw'
                          : 'spotlight-18-elements'
                      }
                      data-enter="scale"
                      style={enterStyle(0)}
                      className="relative overflow-hidden rounded-3xl p-6 lg:p-8 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/40 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.82)] transition-all duration-300 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-center"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6C63FF]/35 dark:via-[#8B85FF]/60 to-transparent"
                      />
                      <Spotlight
                        size={180}
                        className="from-indigo-500/10 via-sky-400/6 to-transparent dark:from-indigo-400/12 dark:via-violet-400/8 dark:to-transparent blur-2xl"
                      />
                      {/* Text Column (50%) — Left for Project 1, Right for Project 2 */}
                      <div
                        className={`relative z-10 space-y-5 text-left ${
                          isReversed ? 'lg:order-2' : 'lg:order-1'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <ElementSquareTile
                            symbol={elementMeta.symbol}
                            number={elementMeta.number}
                            emphasis
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#A5A0FF]">
                              {displayCategoryLabel}
                            </p>
                            <p className="mt-0.5 text-sm font-medium text-[#4B5063] dark:text-[#A6ADC4] tabular-nums">
                              {displaySemester}
                            </p>
                          </div>
                        </div>

                        <h2 className="font-display text-2xl sm:text-[28px] lg:text-[34px] font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em] leading-[1.16]">
                          {is3DStudio ? (
                            <>
                              BWAN 3D Organic{' '}
                              <span className="cosmic-gradient-text">
                                Molecular Studio
                              </span>
                            </>
                          ) : isBwanDraw ? (
                            <>
                              BWAN{' '}
                              <span className="cosmic-gradient-text">
                                Draw 2D &amp; 3D
                              </span>
                            </>
                          ) : isEn ? (
                            <>
                              PROJECT “Which Element{' '}
                              <span className="cosmic-gradient-text">
                                Are You?”
                              </span>
                            </>
                          ) : (
                            <>
                              PROJECT “Bạn là{' '}
                              <span className="cosmic-gradient-text">
                                nguyên tố nào?”
                              </span>
                            </>
                          )}
                        </h2>

                        <p className="text-[15px] text-[#4B5063] dark:text-[#B4BBD0] leading-relaxed">
                          {is3DStudio
                            ? isEn
                              ? 'Real-time interactive 3D molecular simulation studio by BWAN CLUB Gen 6: rotate organic compounds freely in 360° Quaternion space, query PubChem 3D & RCSB PDB, and inspect sp/sp²/sp³ hybridization, bond lengths (Å), and bond angles (°).'
                              : 'Không gian mô phỏng phân tử 3D tương tác thời gian thực của BWAN CLUB Gen 6: xoay tự do 360° Quaternion, tra cứu hàng triệu hợp chất từ PubChem 3D & RCSB PDB, đo lai hóa sp/sp²/sp³, độ dài (Å) và góc liên kết (°).'
                            : isBwanDraw
                            ? isEn
                              ? 'ACS/ChemDraw-grade 2D chemical structure editor & document suite by BWAN CLUB: draw with 118 elements and 150+ templates, predict ¹H/¹³C NMR & EI-MS spectra, compute stoichiometry, compose multi-page A4 PDF (300 DPI) / SVG / CDXML documents, and switch seamlessly to 3D.'
                              : 'Phần mềm vẽ cấu trúc hóa học 2D & soạn thảo tài liệu chuẩn ACS/ChemDraw của BWAN CLUB: hỗ trợ 118 nguyên tố, 150+ hợp chất mẫu, dự đoán phổ ¹H/¹³C NMR & EI-MS, bảng tính mol, xuất PDF 300 DPI (hỗ trợ A4 nhiều trang) / SVG / CDXML và chuyển 3D trực tiếp.'
                            : isEn
                            ? 'The flagship interactive project opening BWAN CLUB Gen 6: discover which of 18 chemical elements mirrors your identity across 5 dimensions — personality, thinking style, teamwork, pressure handling, and creative style.'
                            : 'Chiến dịch trực tuyến mở đầu nhiệm kỳ BWAN CLUB Gen 6: khám phá nguyên tố hóa học đại diện cho bản sắc của bạn qua 5 chiều sâu tính cách, tư duy, làm việc nhóm, xử lý áp lực và phong cách sáng tạo.'}
                        </p>

                        <p className="inline-flex items-center px-3.5 py-1.5 rounded-xl bg-slate-100/85 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-sm font-medium text-[#11131D]/85 dark:text-[#CBD5E1] tabular-nums">
                          {displayTheme}
                        </p>

                        {/* 1 Primary Button + 1 Clean Fullscreen Link */}
                        <div className="pt-1 flex flex-wrap items-center gap-5">
                          <button
                            type="button"
                            data-testid={
                              is3DStudio
                                ? 'open-3d-molecular-studio-btn'
                                : isBwanDraw
                                ? 'open-bwan-draw-btn'
                                : 'flagship-project-experience-btn'
                            }
                            onClick={() => onOpenProjectExperience?.(proj.slug)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full google-one-chem-btn text-sm font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <span>
                              {lang === 'vi'
                                ? 'Trải nghiệm ngay'
                                : 'Experience now'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>

                          <a
                            href={fullscreenHref}
                            data-testid={
                              is3DStudio
                                ? 'fullscreen-link-project-2-btn'
                                : isBwanDraw
                                ? 'fullscreen-link-project-3-btn'
                                : 'fullscreen-link-project-1-btn'
                            }
                            className="inline-flex items-center gap-1 text-sm font-semibold text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#6C63FF] dark:hover:text-[#8B85FF] transition-colors whitespace-nowrap"
                          >
                            <span>
                              {lang === 'vi'
                                ? 'Mở toàn màn hình'
                                : 'Open fullscreen'}
                            </span>
                            <ArrowUpRight className="w-4 h-4" />
                          </a>
                        </div>
                      </div>

                      {/* Visual Preview Column (50%) — Right for Project 1, Left for Project 2 */}
                      <div
                        className={`relative z-10 ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}
                      >
                        {is3DStudio ? (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => onOpenProjectExperience?.(proj.slug)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onOpenProjectExperience?.(proj.slug);
                              }
                            }}
                            title={
                              isEn
                                ? 'Open BWAN 3D Organic Molecular Studio'
                                : 'Mở trải nghiệm BWAN 3D Organic Molecular Studio'
                            }
                            className="rounded-2xl overflow-hidden bg-[#0B0A16] border border-slate-200 dark:border-white/12 shadow-[0_20px_50px_-24px_rgba(17,19,29,0.28)] dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.75)] cursor-pointer group"
                          >
                            <div className="px-4 py-3 bg-[#111022] border-b border-white/10 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#6C63FF]" />
                                <span className="text-[11px] font-semibold text-white tracking-wide">
                                  BWAN GEN 6 — 3D MOLECULAR STUDIO
                                </span>
                              </div>
                              <span className="font-chem text-[11px] text-[#A6ADC4]">
                                WebGL 60FPS · Three.js
                              </span>
                            </div>

                            <div className="p-6 sm:p-8 flex flex-col items-center justify-between min-h-[280px] sm:min-h-[320px] bg-[#0B0A16]">
                              <span className="text-xs font-semibold text-[#A39DFF]">
                                {isEn
                                  ? '3D Organic Molecules & Coordination Complexes'
                                  : 'Mô phỏng Phân tử Hữu cơ & Phức chất 3D'}
                              </span>

                              <svg
                                viewBox="0 0 340 140"
                                className="w-full max-w-[330px] h-auto my-3 transition-transform duration-300 group-hover:scale-[1.03]"
                              >
                                <defs>
                                  <radialGradient
                                    id="cpk-c"
                                    cx="35%"
                                    cy="30%"
                                    r="65%"
                                  >
                                    <stop offset="0%" stopColor="#94A3B8" />
                                    <stop offset="55%" stopColor="#475569" />
                                    <stop offset="100%" stopColor="#1E293B" />
                                  </radialGradient>
                                  <radialGradient
                                    id="cpk-o"
                                    cx="35%"
                                    cy="30%"
                                    r="65%"
                                  >
                                    <stop offset="0%" stopColor="#FCA5A5" />
                                    <stop offset="55%" stopColor="#EF4444" />
                                    <stop offset="100%" stopColor="#991B1B" />
                                  </radialGradient>
                                  <radialGradient
                                    id="cpk-n"
                                    cx="35%"
                                    cy="30%"
                                    r="65%"
                                  >
                                    <stop offset="0%" stopColor="#A5B4FC" />
                                    <stop offset="55%" stopColor="#6C63FF" />
                                    <stop offset="100%" stopColor="#3730A3" />
                                  </radialGradient>
                                  <radialGradient
                                    id="cpk-h"
                                    cx="35%"
                                    cy="30%"
                                    r="65%"
                                  >
                                    <stop offset="0%" stopColor="#FFFFFF" />
                                    <stop offset="70%" stopColor="#E2E8F0" />
                                    <stop offset="100%" stopColor="#94A3B8" />
                                  </radialGradient>
                                </defs>
                                <path
                                  d="M 142 62 A 30 30 0 0 1 198 62"
                                  fill="none"
                                  stroke="#8B85FF"
                                  strokeWidth="2"
                                  strokeDasharray="4 3"
                                />
                                <text
                                  x="170"
                                  y="40"
                                  textAnchor="middle"
                                  fill="#C4B5FD"
                                  fontSize="11"
                                  fontFamily="JetBrains Mono, monospace"
                                  fontWeight="bold"
                                >
                                  ∠C-C-C = 109.5° · sp³
                                </text>
                                <line
                                  x1="115"
                                  y1="88"
                                  x2="170"
                                  y2="62"
                                  stroke="#94A3B8"
                                  strokeWidth="7"
                                  strokeLinecap="round"
                                />
                                <line
                                  x1="170"
                                  y1="62"
                                  x2="225"
                                  y2="88"
                                  stroke="#94A3B8"
                                  strokeWidth="7"
                                  strokeLinecap="round"
                                />
                                <line
                                  x1="225"
                                  y1="84"
                                  x2="272"
                                  y2="60"
                                  stroke="#CBD5E1"
                                  strokeWidth="4"
                                  strokeLinecap="round"
                                />
                                <line
                                  x1="225"
                                  y1="92"
                                  x2="272"
                                  y2="68"
                                  stroke="#CBD5E1"
                                  strokeWidth="4"
                                  strokeLinecap="round"
                                />
                                <line
                                  x1="115"
                                  y1="88"
                                  x2="70"
                                  y2="64"
                                  stroke="#94A3B8"
                                  strokeWidth="5"
                                  strokeLinecap="round"
                                />
                                <line
                                  x1="115"
                                  y1="88"
                                  x2="92"
                                  y2="122"
                                  stroke="#CBD5E1"
                                  strokeWidth="3.5"
                                  strokeLinecap="round"
                                />
                                <circle cx="70" cy="64" r="14" fill="url(#cpk-n)" />
                                <circle
                                  cx="115"
                                  cy="88"
                                  r="17"
                                  fill="url(#cpk-c)"
                                />
                                <circle
                                  cx="170"
                                  cy="62"
                                  r="17"
                                  fill="url(#cpk-c)"
                                />
                                <circle
                                  cx="225"
                                  cy="88"
                                  r="17"
                                  fill="url(#cpk-c)"
                                />
                                <circle
                                  cx="272"
                                  cy="64"
                                  r="15"
                                  fill="url(#cpk-o)"
                                />
                                <circle
                                  cx="92"
                                  cy="122"
                                  r="10"
                                  fill="url(#cpk-h)"
                                />
                              </svg>

                              <div className="w-full pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#CBD5E1] tabular-nums">
                                {(isEn
                                  ? [
                                      '01 360° Orbit',
                                      '02 PubChem & PDB',
                                      '03 Angles & Hybridization',
                                      '04 .SDF / .MOL / .XYZ',
                                    ]
                                  : [
                                      '01 Xoay 360°',
                                      '02 PubChem & PDB',
                                      '03 Đo góc & Lai hóa',
                                      '04 .SDF / .MOL / .XYZ',
                                    ]
                                ).map((tag) => (
                                  <span key={tag}>
                                    <strong className="text-[#8B85FF]">
                                      {tag.slice(0, 2)}
                                    </strong>
                                    {tag.slice(2)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : isBwanDraw ? (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => onOpenProjectExperience?.(proj.slug)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onOpenProjectExperience?.(proj.slug);
                              }
                            }}
                            title={
                              isEn
                                ? 'Open BWAN Draw — 2D Chemical Structure Editor'
                                : 'Mở trải nghiệm BWAN Draw — Vẽ Cấu Trúc Hóa Học 2D & 3D'
                            }
                            className="rounded-2xl overflow-hidden bg-[#0B0A16] border border-slate-200 dark:border-white/12 shadow-[0_20px_50px_-24px_rgba(17,19,29,0.28)] dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.75)] cursor-pointer group"
                          >
                            <div className="px-4 py-3 bg-[#111022] border-b border-white/10 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8]" />
                                <span className="text-[11px] font-semibold text-white tracking-wide">
                                  BWAN DRAW — 2D ACS EDITOR &amp; PDF SUITE
                                </span>
                              </div>
                              <span className="font-chem text-[11px] text-[#A6ADC4]">
                                SVG · PDF 300 DPI · CDXML
                              </span>
                            </div>

                            <div className="p-6 sm:p-8 flex flex-col items-center justify-between min-h-[280px] sm:min-h-[320px] bg-[#0B0A16]">
                              <span className="text-xs font-semibold text-[#7DD3FC]">
                                {isEn
                                  ? 'ACS 2D Drawing · NMR / EI-MS · Multi-Page A4 PDF'
                                  : 'Vẽ chuẩn ACS 2D · Phổ NMR / MS · Xuất PDF A4 đa trang'}
                              </span>

                              <svg
                                viewBox="0 0 340 140"
                                className="w-full max-w-[330px] h-auto my-3 transition-transform duration-300 group-hover:scale-[1.03]"
                              >
                                {/* Benzene ring (Aspirin core) */}
                                <polygon
                                  points="126,46 156,29 186,46 186,80 156,97 126,80"
                                  fill="none"
                                  stroke="#E2E8F0"
                                  strokeWidth="2.5"
                                  strokeLinejoin="round"
                                />
                                <line x1="133" y1="50" x2="156" y2="37" stroke="#8B85FF" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="179" y1="50" x2="179" y2="76" stroke="#8B85FF" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="156" y1="89" x2="133" y2="76" stroke="#8B85FF" strokeWidth="2.2" strokeLinecap="round" />
                                {/* Carboxylic acid group (-COOH) */}
                                <line x1="186" y1="46" x2="218" y2="28" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                                <line x1="215" y1="26" x2="215" y2="8" stroke="#F87171" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="221" y1="26" x2="221" y2="8" stroke="#F87171" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="218" y1="28" x2="246" y2="44" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                                <text x="218" y="6" textAnchor="middle" fill="#FCA5A5" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="bold">O</text>
                                <text x="256" y="50" textAnchor="start" fill="#FCA5A5" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="bold">OH</text>
                                {/* Ester group (-OCOCH3) with wedge accent */}
                                <polygon points="186,80 215,93 211,100" fill="#38BDF8" />
                                <text x="220" y="102" textAnchor="start" fill="#FCA5A5" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="bold">O</text>
                                <line x1="234" y1="97" x2="262" y2="82" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                                <line x1="259" y1="84" x2="259" y2="110" stroke="#F87171" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="265" y1="84" x2="265" y2="110" stroke="#F87171" strokeWidth="2.2" strokeLinecap="round" />
                                <text x="262" y="124" textAnchor="middle" fill="#FCA5A5" fontSize="12" fontFamily="JetBrains Mono, monospace" fontWeight="bold">O</text>
                                <line x1="262" y1="82" x2="292" y2="99" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                                {/* Left badge pill */}
                                <rect x="22" y="45" width="84" height="46" rx="10" fill="#13162B" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.2" />
                                <text x="64" y="64" textAnchor="middle" fill="#7DD3FC" fontSize="10.5" fontFamily="JetBrains Mono, monospace" fontWeight="bold">C9H8O4</text>
                                <text x="64" y="80" textAnchor="middle" fill="#CBD5E1" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Aspirin · 2D→3D</text>
                              </svg>

                              <div className="w-full pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#CBD5E1] tabular-nums">
                                {(isEn
                                  ? [
                                      '01 118 Elements',
                                      '02 NMR & EI-MS',
                                      '03 A4 PDF (300 DPI)',
                                      '04 Live 3D Mode',
                                    ]
                                  : [
                                      '01 118 Nguyên tố',
                                      '02 Phổ NMR & MS',
                                      '03 PDF A4 (300 DPI)',
                                      '04 Xoay 3D & Studio',
                                    ]
                                ).map((tag) => (
                                  <span key={tag}>
                                    <strong className="text-[#38BDF8]">
                                      {tag.slice(0, 2)}
                                    </strong>
                                    {tag.slice(2)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => onOpenProjectExperience?.(proj.slug)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                onOpenProjectExperience?.(proj.slug);
                              }
                            }}
                            title={
                              isEn
                                ? 'Open PROJECT Which Element Are You?'
                                : 'Mở trải nghiệm PROJECT Bạn là nguyên tố nào?'
                            }
                            className="rounded-2xl overflow-hidden bg-[#0D0B18] border border-slate-200 dark:border-white/12 shadow-[0_20px_50px_-24px_rgba(17,19,29,0.28)] dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.75)] cursor-pointer group"
                          >
                            <img
                              src="/assets/aistudio/image_f5fb4f1c.png"
                              alt={
                                isEn
                                  ? '18 Personality Elements Decoding System — BWAN CLUB Gen 6'
                                  : 'Giao diện Hệ thống giải mã 18 Nguyên tố Nhân cách — BWAN CLUB Gen 6'
                              }
                              referrerPolicy="no-referrer"
                              className="w-full h-auto block object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                            />
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* TIER 2: REMAINING 3 PROJECTS — 3-COLUMN HORIZONTAL COSMIC GLASS GRID */}
            {editorialListProjects.length > 0 && (
              <div
                className={
                  flagshipProjects.length > 0
                    ? 'mt-14 sm:mt-16'
                    : 'mt-8 sm:mt-10'
                }
              >
                {flagshipProjects.length > 0 && (
                  <p
                    data-enter=""
                    style={enterStyle(0)}
                    className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#4B5063] dark:text-[#A6ADC4] text-left"
                  >
                    {lang === 'vi'
                      ? 'Chuỗi dự án học thuật & chiến dịch Gen 6'
                      : 'Gen 6 Academic Projects & Campaigns'}
                  </p>
                )}

                <div
                  data-testid="club-projects-grid"
                  className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch"
                >
                  {editorialListProjects.map((proj, index) => {
                    const elementMeta = getProjectElementBadge(
                      proj.slug,
                      index
                    );
                    const displayTitle =
                      isEn && proj.titleEn ? proj.titleEn : proj.title;
                    const displayCategoryLabel =
                      isEn && proj.categoryLabelEn
                        ? proj.categoryLabelEn
                        : proj.categoryLabel;
                    const displaySemester =
                      isEn && proj.semesterEn
                        ? proj.semesterEn
                        : proj.semester;
                    const displaySummary =
                      isEn && proj.summaryEn ? proj.summaryEn : proj.summary;

                    return (
                      <article
                        key={proj.id}
                        data-enter=""
                        style={enterStyle(index % 3)}
                        className="group relative overflow-hidden rounded-2xl p-6 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/40 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between text-left h-full"
                      >
                        <Spotlight
                          size={180}
                          className="from-indigo-500/10 via-sky-400/6 to-transparent dark:from-indigo-400/12 dark:via-violet-400/8 dark:to-transparent blur-2xl"
                        />
                        <div className="relative z-10">
                          <div className="flex items-start justify-between gap-3">
                            <ElementSquareTile
                              symbol={elementMeta.symbol}
                              number={elementMeta.number}
                            />
                            <span className="px-2.5 py-1 rounded-full bg-[#6C63FF]/10 dark:bg-white/[0.06] border border-[#6C63FF]/15 dark:border-white/[0.08] text-xs font-semibold text-[#6C63FF] dark:text-[#C4B5FD] tabular-nums">
                              {displaySemester}
                            </span>
                          </div>

                          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#6C63FF] dark:text-[#A5A0FF]">
                            {displayCategoryLabel}
                          </p>

                          <h3 className="mt-1.5 font-display text-lg sm:text-[19px] font-bold text-[#11131D] dark:text-white leading-snug group-hover:text-[#6C63FF] dark:group-hover:text-[#A5A0FF] transition-colors">
                            {displayTitle}
                          </h3>

                          <p className="mt-2.5 text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed line-clamp-3">
                            {displaySummary}
                          </p>
                        </div>

                        <div className="relative z-10 mt-6 pt-4 border-t border-slate-200/75 dark:border-white/[0.08] flex items-center justify-end">
                          <button
                            type="button"
                            data-testid={`open-project-btn-${proj.slug}`}
                            onClick={() => onOpenProjectExperience?.(proj.slug)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 text-[#6C63FF] dark:text-[#C4B5FD] border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 hover:bg-[#6C63FF] hover:text-white hover:border-[#6C63FF] dark:hover:bg-[#7C73FF] dark:hover:text-white dark:hover:border-[#A5A0FF] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <span>
                              {lang === 'vi'
                                ? 'Chi tiết dự án'
                                : 'Project details'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION: 12-MONTH CONSTELLATION TIMELINE ROADMAP + FEATURED EVENTS */}
      {showEvents && (
        <>
          <section
            id="lo-trinh-gen6"
            data-testid="gen6-roadmap-section"
            className="pt-10 pb-16 lg:pt-12 lg:pb-20"
          >
            <div className="max-w-7xl mx-auto px-6 lg:px-10">
              {/* Left-Aligned Phase Filter Bar */}
              <div data-enter="" style={enterStyle(0)} className="text-left">
                <div
                  role="group"
                  aria-label={
                    isEn
                      ? 'Filter roadmap by semester and phase'
                      : 'Lọc lộ trình theo học kỳ và giai đoạn'
                  }
                  className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm"
                >
                  {[
                    {
                      id: 'all',
                      label: isEn ? 'All 12 Months' : 'Tất cả 12 tháng',
                    },
                    {
                      id: 'hk1-2026',
                      label: isEn ? 'Sem 1' : 'HK1',
                    },
                    {
                      id: 'xuan-2027',
                      label: isEn ? 'Spring & Valentine' : 'Xuân & Valentine',
                    },
                    {
                      id: 'hk2-2027',
                      label: isEn ? 'Sem 2 & Club Fair' : 'HK2 & Club Fair',
                    },
                    {
                      id: 'he-camp-2027',
                      label: isEn ? 'Summer & BWAN CAMP' : 'Hè & BWAN CAMP',
                    },
                  ].map((tab) => {
                    const isSelected = roadmapPhase === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() =>
                          setRoadmapPhase(tab.id as typeof roadmapPhase)
                        }
                        className={`relative px-4 py-2 rounded-xl text-[13px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'text-white'
                            : 'text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#11131D] dark:hover:text-white'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="roadmap-phase-pill"
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#6C63FF] to-[#7C73FF] shadow-[0_6px_18px_-4px_rgba(108,99,255,0.65)]"
                            transition={{
                              type: 'spring',
                              stiffness: 400,
                              damping: 30,
                            }}
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Constellation Timeline: Single Left Orbital Axis + Glowing #7C73FF Nodes + Airy Cosmic Glass Month Cards */}
              <motion.div
                key={roadmapPhase}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="mt-8 sm:mt-10 relative ml-2 sm:ml-3 pl-7 sm:pl-10 border-l border-slate-200 dark:border-white/15 space-y-5"
              >
                {filteredRoadmap.map((month) => {
                  const isKeyMonth = KEY_MILESTONE_MONTH_IDS.has(month.id);
                  const displayPhaseLabel =
                    isEn && month.phaseLabelEn
                      ? month.phaseLabelEn
                      : month.phaseLabel;
                  const rawMonthLabel =
                    isEn && month.monthLabelEn
                      ? month.monthLabelEn
                      : month.monthLabel;
                  const displayMonthLabel = rawMonthLabel.replace(
                    /(\d+)\/(\d+)/,
                    '$1 / $2'
                  );
                  const displayBadge =
                    isEn && month.highlightBadgeEn
                      ? month.highlightBadgeEn
                      : month.highlightBadge;

                  return (
                    <div
                      key={month.id}
                      data-enter=""
                      style={enterStyle(0)}
                      className="relative"
                    >
                      {/* Glowing Violet Orbit Dot on the Left Axis */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-7 sm:-left-10 top-8 -translate-x-1/2 rounded-full bg-[#7C73FF] border-2 border-white dark:border-[#070812] ${
                          isKeyMonth
                            ? 'w-3.5 h-3.5 shadow-[0_0_16px_rgba(124,115,255,0.9)] ring-4 ring-[#7C73FF]/20 dark:ring-[#7C73FF]/25'
                            : 'w-3 h-3 shadow-[0_0_10px_rgba(124,115,255,0.65)]'
                        }`}
                      />

                      <article
                        className={`rounded-2xl p-6 lg:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] transition-all duration-300 text-left ${
                          isKeyMonth
                            ? 'border-[#6C63FF]/35 dark:border-[#8B85FF]/35 hover:border-[#6C63FF]/50 dark:hover:border-[#8B85FF]/55'
                            : 'border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/35 dark:hover:border-[#8B85FF]/40'
                        }`}
                      >
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
                          {/* Left Region (4 cols): Large Month Milestone + Stage Name */}
                          <div className="lg:col-span-4 space-y-2.5">
                            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.02em] leading-snug tabular-nums">
                              {displayMonthLabel}
                            </h2>
                            <p className="text-sm font-medium text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                              {displayPhaseLabel}
                            </p>
                            {displayBadge && (
                              <div className="pt-0.5">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide ${
                                    isKeyMonth
                                      ? 'bg-[#6C63FF]/12 dark:bg-[#7C73FF]/20 border border-[#6C63FF]/25 dark:border-[#8B85FF]/35 text-[#6C63FF] dark:text-[#C4B5FD]'
                                      : 'bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-[#4B5063] dark:text-[#CBD5E1]'
                                  }`}
                                >
                                  {displayBadge}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Right Region (8 cols): Clean Activity Rows with Soft Hover + Refined Type Badges */}
                          <div className="lg:col-span-8 space-y-2">
                            {month.items.map((item, itemIdx) => {
                              const meta = getRoadmapItemMeta(item.type);
                              const itemTitle =
                                isEn && item.titleEn
                                  ? item.titleEn
                                  : item.title;
                              const itemDate =
                                isEn && item.dateNoteEn
                                  ? item.dateNoteEn
                                  : item.dateNote;

                              return (
                                <div
                                  key={itemIdx}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 px-4 py-3 rounded-xl bg-slate-50/75 dark:bg-white/[0.025] border border-transparent hover:bg-[#6C63FF]/[0.05] dark:hover:bg-white/[0.06] hover:border-slate-200/80 dark:hover:border-white/[0.09] transition-colors duration-200"
                                >
                                  <div className="flex items-start gap-3 min-w-0">
                                    <span
                                      aria-hidden="true"
                                      className={`mt-2 w-2 h-2 rounded-full shrink-0 ${meta.dotColor}`}
                                    />
                                    <div className="min-w-0">
                                      <p className="text-[15px] font-semibold text-[#11131D] dark:text-white leading-snug">
                                        {itemTitle}
                                      </p>
                                      <p className="mt-0.5 text-xs font-medium text-[#4B5063] dark:text-[#A6ADC4] tabular-nums">
                                        {itemDate ||
                                          (isEn ? 'All month' : 'Trong tháng')}
                                      </p>
                                    </div>
                                  </div>

                                  <span
                                    className={`inline-flex items-center self-start sm:self-center ml-5 sm:ml-0 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                                  >
                                    {meta.tag}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </section>

          {/* Subtle Aligned Separator */}
          <div aria-hidden="true" className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="border-t border-slate-200/80 dark:border-white/[0.08]" />
          </div>

          {/* FEATURED EVENTS REGISTRATION CARDS */}
          <section id="su-kien" className="py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-6 lg:px-10">
              {/* Left-Aligned Header */}
              <div data-enter="" style={enterStyle(0)} className="max-w-2xl text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6C63FF] dark:text-[#A5A0FF]">
                  {lang === 'vi'
                    ? 'ĐĂNG KÝ THAM DỰ CÁC HOẠT ĐỘNG TRỌNG TÂM'
                    : 'REGISTER FOR FEATURED GEN 6 EVENTS'}
                </p>
                <h2 className="mt-2.5 font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em] leading-[1.18]">
                  {lang === 'vi'
                    ? 'Tiêu Điểm Sự Kiện Tại '
                    : 'Featured Events at '}
                  <span className="cosmic-gradient-text">
                    BWAN CLUB
                  </span>
                </h2>
                <p className="mt-3 text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {lang === 'vi'
                    ? 'Đăng ký tham gia trực tiếp các chuỗi hoạt động nổi bật của BWAN CLUB Gen 6 tại Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.'
                    : 'Register for BWAN CLUB Gen 6 flagship activities at Le Quy Don High School for the Gifted, Da Nang.'}
                </p>
              </div>

              {/* 3 Sharp Cosmic Glass Event Columns */}
              <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                {events.map((evt, index) => {
                  const displayTitle =
                    isEn && evt.titleEn ? evt.titleEn : evt.title;
                  const displayDate =
                    isEn && evt.dateLabelEn ? evt.dateLabelEn : evt.dateLabel;
                  const displayLoc =
                    isEn && evt.locationEn ? evt.locationEn : evt.location;
                  const displayFormula = evt.formulaTag;
                  const displayDesc =
                    isEn && evt.descriptionEn
                      ? evt.descriptionEn
                      : evt.description;

                  return (
                    <article
                      key={evt.id}
                      data-enter=""
                      style={enterStyle(index % 3)}
                      className="rounded-2xl p-6 lg:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/40 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between text-left"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                          <span className="inline-flex items-center gap-1.5 text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums">
                            <Calendar className="w-4 h-4 shrink-0" />
                            <span>{displayDate}</span>
                          </span>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100/85 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-[#4B5063] dark:text-[#C4B5FD] tabular-nums">
                            {displayFormula}
                          </span>
                        </div>

                        <h3 className="mt-4 font-display text-xl font-bold text-[#11131D] dark:text-white leading-snug">
                          {displayTitle}
                        </h3>

                        <p className="mt-3 text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                          {displayDesc}
                        </p>
                      </div>

                      <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-white/[0.08] space-y-4">
                        <div className="flex items-start gap-2 text-sm font-medium text-[#11131D] dark:text-[#E2E8F0]">
                          <MapPin className="w-4 h-4 text-[#6C63FF] dark:text-[#8B85FF] shrink-0 mt-0.5" />
                          <span>{displayLoc}</span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-[#047857] dark:text-emerald-400 tabular-nums">
                            {isEn
                              ? `${evt.spotsRemaining} spots left`
                              : `Còn ${evt.spotsRemaining} suất`}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenJoinModal(
                                isEn
                                  ? 'External Relations Division'
                                  : 'Ban Đối Ngoại'
                              )
                            }
                            className="px-4 py-2.5 rounded-full google-one-chem-btn text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {lang === 'vi' ? 'Đăng ký tham dự' : 'Register'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
};
