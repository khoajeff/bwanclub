import React, { useState } from 'react';
import {
  BWAN_CORE_VALUES,
  BWAN_GENERATIONS_HISTORY,
} from '../utils/chemistryEngine';
import {
  ArrowRight,
  ArrowUpRight,
  Users,
  ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppLanguage, AppRoute } from './Navbar';
import { KineticHeading } from './core/kinetic-heading';
import { enterStyle } from '../utils/useScrollEnterObserver';
import { Spotlight } from './core/spotlight';
import {
  MorphingDialog,
  MorphingDialogTrigger,
  MorphingDialogContainer,
  MorphingDialogContent,
  MorphingDialogImage,
  MorphingDialogTitle,
  MorphingDialogSubtitle,
  MorphingDialogDescription,
  MorphingDialogClose,
} from './core/morphing-dialog';

const MORPHING_DIALOG_TRANSITION = {
  type: 'spring' as const,
  bounce: 0.05,
  duration: 0.35,
};

interface BwanHeritageAndVisionSectionProps {
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

const CORE_VALUE_ELEMENTS = [
  { symbol: 'Pt', number: '78' },
  { symbol: 'Si', number: '14' },
  { symbol: 'Ne', number: '10' },
  { symbol: 'Au', number: '79' },
];

function parseElementBadge(
  badge: string,
  idx: number
): { symbol: string; number: string } {
  const fallback = CORE_VALUE_ELEMENTS[idx % CORE_VALUE_ELEMENTS.length];
  const symFirst = badge.match(
    /(?:^|[\s(·•-])([A-Z][a-z]?)(?:\s*[·•:\-–—]?\s*#?)(\d{1,3})(?=$|[\s)·•,-])/
  );
  if (symFirst) {
    return { symbol: symFirst[1], number: symFirst[2] };
  }
  const numFirst = badge.match(
    /(?:^|[\s(·•-])#?(\d{1,3})(?:\s*[·•:\-–—]?\s*)([A-Z][a-z]?)(?=$|[\s)·•,-])/
  );
  if (numFirst) {
    return { symbol: numFirst[2], number: numFirst[1] };
  }
  return fallback;
}

export const BwanHeritageAndVisionSection: React.FC<
  BwanHeritageAndVisionSectionProps
> = ({ lang, onNavigate }) => {
  const isEn = lang === 'en';
  const [selectedGenId, setSelectedGenId] = useState<string>('all');

  const visibleGenerations =
    selectedGenId === 'all'
      ? BWAN_GENERATIONS_HISTORY
      : BWAN_GENERATIONS_HISTORY.filter((g) => g.id === selectedGenId);

  const milestones = [
    {
      year: '2021',
      gen: 'Gen 1',
      note: isEn ? 'Club founded' : 'Thành lập CLB',
    },
    {
      year: '2022–25',
      gen: 'Gen 2–5',
      note: isEn ? 'Labs & Events' : 'Lab Tour & Sự kiện',
    },
    {
      year: '2026',
      gen: 'Gen 6',
      note: isEn ? 'Current term' : 'Nhiệm kỳ mới',
    },
  ];

  return (
    <div className="space-y-0 bg-transparent">
      {/* PART 1: BACKGROUND, VISION & 4 CORE VALUES (COSMIC GLASS BENTO) */}
      <section
        id="background-tam-nhin"
        data-testid="bwan-heritage-section"
        className="scroll-mt-24 py-16 lg:py-20 bg-transparent transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Sticky Column (5 cols): Unified heading + description + 2021-2026 milestone block */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6 text-left">
              <div className="space-y-4">
                <KineticHeading
                  key={`heritage-vision-h2-${lang}`}
                  as="h2"
                  variant="subtle"
                  trigger="inView"
                  viewport={{ once: true, amount: 0.25 }}
                  className="font-display text-3xl sm:text-[40px] lg:text-[44px] font-extrabold text-[#11131D] dark:text-white tracking-[-0.03em] leading-[1.12]"
                  segments={
                    lang === 'vi'
                      ? [
                          { text: 'Làm Hóa từ' },
                          {
                            text: 'phòng thí nghiệm',
                            gradient: true,
                            trailingPunctuation: ',',
                          },
                          { text: 'hiểu bản chất thay vì học thuộc' },
                        ]
                      : [
                          { text: 'Chemistry from the' },
                          {
                            text: 'lab bench',
                            gradient: true,
                            trailingPunctuation: ',',
                          },
                          { text: 'understanding beyond textbooks' },
                        ]
                  }
                />

                <p
                  data-enter=""
                  style={enterStyle(0)}
                  className="text-base sm:text-[17px] text-[#4B5063] dark:text-[#A6ADC4] leading-[1.7]"
                >
                  {isEn ? (
                    <>
                      <strong className="text-[#11131D] dark:text-white">
                        BWAN CLUB
                      </strong>{' '}
                      is the student Chemistry Club under the Youth Union of Le
                      Quy Don High School for the Gifted, Da Nang. Across six
                      generations since 2021, we turn textbook theory into
                      hands-on reactions through open Lab Tours, practical
                      workshops, and annual science playgrounds.
                    </>
                  ) : (
                    <>
                      <strong className="text-[#11131D] dark:text-white">
                        BWAN CLUB
                      </strong>{' '}
                      là câu lạc bộ Hóa học trực thuộc Đoàn Trường THPT Chuyên
                      Lê Quý Đôn Đà Nẵng. Qua 6 thế hệ từ năm 2021, tụi mình đưa
                      kiến thức từ trang sách ra bàn thí nghiệm — kết nối lý
                      thuyết với thực hành qua chuỗi Lab Tour mở, chuyên đề
                      tương tác và sân chơi khoa học thường niên.
                    </>
                  )}
                </p>
              </div>

              {/* Compact Cosmic Glass Milestone Block: 2021 — 2026 */}
              <div
                data-testid="heritage-timeline-grid"
                data-enter="scale"
                style={enterStyle(1)}
                className="relative overflow-hidden rounded-2xl p-5 sm:p-6 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/35 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.75)] transition-colors duration-300"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6C63FF]/40 dark:via-[#8B85FF]/65 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(75%_65%_at_0%_0%,rgba(108,99,255,0.08),transparent_70%)] dark:bg-[radial-gradient(75%_65%_at_0%_0%,rgba(124,115,255,0.2),transparent_70%)]"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-lg font-extrabold tracking-tight text-[#11131D] dark:text-white tabular-nums">
                      2021 — 2026
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#6C63FF]/10 dark:bg-[#7C73FF]/20 border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 text-xs font-semibold tracking-wide text-[#6C63FF] dark:text-[#C4B5FD] tabular-nums">
                      Gen 1 → Gen 6
                    </span>
                  </div>

                  <div
                    aria-hidden="true"
                    className="mt-4 h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden"
                  >
                    <div className="h-full w-full bg-gradient-to-r from-[#6C63FF] via-[#8B85FF] to-[#38BDF8]" />
                  </div>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-sm">
                    {milestones.map((milestone, idx) => (
                      <div
                        key={milestone.year}
                        className="flex sm:flex-col items-baseline sm:items-start justify-between sm:justify-start gap-1"
                      >
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`text-sm font-bold tabular-nums ${
                              idx === 2
                                ? 'text-[#6C63FF] dark:text-[#C4B5FD]'
                                : 'text-[#4F46E5] dark:text-[#8B85FF]'
                            }`}
                          >
                            {milestone.year}
                          </span>
                          <span className="text-xs font-semibold text-[#4B5063]/80 dark:text-white/55 tabular-nums">
                            {milestone.gen}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-[#11131D]/90 dark:text-white/90 leading-snug">
                          {milestone.note}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div data-enter="" style={enterStyle(2)} className="pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('/su-kien')}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6C63FF]/10 dark:bg-[#7C73FF]/15 text-[#6C63FF] dark:text-[#A5A0FF] border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 hover:bg-[#6C63FF] hover:text-white hover:border-[#6C63FF] dark:hover:bg-[#7C73FF] dark:hover:text-white dark:hover:border-[#8B85FF] text-sm font-semibold transition-all cursor-pointer"
                >
                  <span>
                    {isEn ? 'View Gen 6 Roadmap' : 'Xem lộ trình Gen 6'}
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>

            {/* Right Column (7 cols): 4 Core Values in 2x2 Cosmic Glass Bento Grid */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch">
                {BWAN_CORE_VALUES.map((val, idx) => {
                  const indexNumber = String(idx + 1).padStart(2, '0');
                  const el = parseElementBadge(val.elementBadge, idx);
                  return (
                    <article
                      key={val.id}
                      data-enter=""
                      style={enterStyle(Math.floor(idx / 2) + (idx % 2))}
                      className="group relative overflow-hidden rounded-2xl p-6 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/40 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between text-left h-full"
                    >
                      <Spotlight
                        size={180}
                        className="from-indigo-500/12 via-sky-400/8 to-transparent dark:from-indigo-400/20 dark:via-violet-400/10 dark:to-transparent blur-2xl"
                      />

                      {/* Subtle Cosmic Element Watermark at Bottom-Right Corner */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute -right-2 -bottom-4 font-display text-[90px] font-black leading-none tracking-tighter text-[#6C63FF]/[0.05] dark:text-[#8B85FF]/[0.065] group-hover:text-[#6C63FF]/[0.09] dark:group-hover:text-[#8B85FF]/[0.11] transition-colors duration-300"
                      >
                        {el.symbol}
                      </span>

                      <div className="relative z-10">
                        <div className="flex items-start justify-between gap-3">
                          {/* Crisp Chemical Element Tile (Pt 78, Si 14, Ne 10, Au 79) */}
                          <div className="w-13 h-13 rounded-xl shrink-0 flex flex-col items-center justify-center bg-[#6C63FF]/10 text-[#6C63FF] border border-[#6C63FF]/20 dark:bg-[#7C73FF]/15 dark:text-[#C4B5FD] dark:border-[#8B85FF]/30 group-hover:bg-[#6C63FF] group-hover:text-white group-hover:border-[#6C63FF] dark:group-hover:bg-[#7C73FF] dark:group-hover:text-white dark:group-hover:border-[#A5A0FF] transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                            <span className="font-chem text-[10px] font-semibold leading-none opacity-80 tabular-nums">
                              {el.number}
                            </span>
                            <span className="font-chem text-[18px] font-bold leading-none mt-0.5 tracking-tight">
                              {el.symbol}
                            </span>
                          </div>

                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-[#4B5063] dark:text-[#A5A0FF] tabular-nums">
                            {indexNumber}
                          </span>
                        </div>

                        <h3 className="mt-5 font-display text-lg sm:text-[19px] font-bold text-[#11131D] dark:text-white tracking-tight leading-snug">
                          {isEn ? val.titleEn : val.title}
                        </h3>

                        <p className="mt-2.5 text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-[1.68]">
                          {isEn ? val.descriptionEn : val.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Section Separator */}
      <div aria-hidden="true" className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="border-t border-slate-200/80 dark:border-white/[0.08]" />
      </div>

      {/* PART 2: HALL OF GENERATIONS (CO-FOUNDER ĐỖ VĨNH PHÚC & BCN GEN 2 - GEN 5) */}
      <section
        id="cac-the-he-bwan"
        data-testid="bwan-generations-section"
        className="scroll-mt-24 py-16 lg:py-20 bg-transparent transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200/80 dark:border-white/10 pb-7 text-left">
            <div className="max-w-2xl">
              <KineticHeading
                key={`generations-h2-${lang}`}
                as="h2"
                variant="subtle"
                trigger="inView"
                viewport={{ once: true, amount: 0.25 }}
                className="font-display text-3xl sm:text-[38px] lg:text-[42px] font-extrabold text-[#11131D] dark:text-white tracking-[-0.03em] leading-[1.14]"
                segments={
                  isEn
                    ? [
                        { text: 'Executive Boards,' },
                        {
                          text: 'Gen 1 to Gen 5',
                          gradient: true,
                        },
                      ]
                    : [
                        { text: 'Ban Chủ Nhiệm' },
                        {
                          text: 'Gen 1 đến Gen 5',
                          gradient: true,
                        },
                      ]
                }
              />
              <p
                data-enter=""
                style={enterStyle(0)}
                className="mt-3 text-base sm:text-[17px] text-[#4B5063] dark:text-[#A6ADC4] leading-[1.65]"
              >
                {isEn ? (
                  <>
                    Recognizing Club Co-Founder{' '}
                    <strong className="text-[#11131D] dark:text-[#F5F6FA]">
                      Đỗ Vĩnh Phúc (Co-Founder BWAN CLUB)
                    </strong>{' '}
                    and the Executive Boards from Gen 2 to Gen 5 who built and
                    kept the club running since 2021.
                  </>
                ) : (
                  <>
                    Ghi nhận đóng góp của đồng sáng lập CLB{' '}
                    <strong className="text-[#11131D] dark:text-[#F5F6FA]">
                      Đỗ Vĩnh Phúc (Co-Founder BWAN CLUB)
                    </strong>{' '}
                    cùng các anh chị Ban Chủ Nhiệm từ Gen 2 đến Gen 5 đã xây
                    dựng và duy trì hoạt động câu lạc bộ từ năm 2021 đến nay.
                  </>
                )}
              </p>
            </div>

            {/* Generation Filter Pills */}
            <div
              role="group"
              data-enter="fade"
              style={enterStyle(1)}
              aria-label={
                isEn
                  ? 'Select Executive Board generation'
                  : 'Chọn thế hệ Ban Chủ Nhiệm'
              }
              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl cosmic-glass-pill-bar shrink-0"
            >
              {[
                {
                  id: 'all',
                  label: isEn ? 'All (Gen 1–5)' : 'Tất cả (Gen 1–5)',
                },
                { id: 'gen-1-founder', label: 'Co-Founder (Gen 1)' },
                { id: 'gen-2-bcn', label: 'Gen 2' },
                { id: 'gen-3-bcn', label: 'Gen 3' },
                { id: 'gen-4-bcn', label: 'Gen 4' },
                { id: 'gen-5-bcn', label: 'Gen 5' },
              ].map((tab) => {
                const isSelected = selectedGenId === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedGenId(tab.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'text-white'
                        : 'text-[#4B5063] dark:text-[#9CA3B8] hover:text-[#11131D] dark:hover:text-[#F5F6FA]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="gen-history-pill"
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

          {/* Generations Visual Cards Grid */}
          <motion.div
            layout
            className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
          >
            <AnimatePresence mode="popLayout">
              {visibleGenerations.map((gen, idx) => (
                <motion.article
                  layout
                  key={gen.id}
                  data-enter=""
                  style={enterStyle(idx % 3)}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28 }}
                  className="h-full"
                >
                  <MorphingDialog transition={MORPHING_DIALOG_TRANSITION}>
                    <MorphingDialogTrigger className="group h-full cosmic-glass-card [transition-property:border-color,box-shadow,background-color] rounded-2xl overflow-hidden flex flex-col justify-between text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C63FF] dark:focus-visible:outline-[#8B85FF]">
                      <div className="flex-1 flex flex-col">
                        {/* Authentic Slide Portrait Image */}
                        <div className="relative aspect-[16/10] w-full bg-[#0B0D18] overflow-hidden border-b border-slate-200/70 dark:border-white/10">
                          <MorphingDialogImage
                            src={gen.slideImage}
                            alt={`${
                              isEn ? gen.roleTitleEn : gen.roleTitle
                            } - ${gen.leaders.join(', ')}`}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="p-5 flex-1 flex flex-col">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#A39DFF] tabular-nums">
                            <span>{isEn ? gen.genLabelEn : gen.genLabel}</span>
                            <span className="px-2 py-0.5 rounded-md bg-[#6C63FF]/10 dark:bg-[#7C73FF]/20 border border-[#6C63FF]/15 dark:border-[#9A94FF]/25 text-[#6C63FF] dark:text-[#C4B5FD]">
                              {gen.period}
                            </span>
                          </div>

                          <MorphingDialogTitle className="mt-2 font-display text-lg sm:text-[19px] font-bold text-[#11131D] dark:text-[#F5F6FA] leading-snug">
                            {gen.leaders.join(' & ')}
                          </MorphingDialogTitle>

                          <MorphingDialogSubtitle className="mt-1 text-sm font-medium text-[#6C63FF] dark:text-[#9A94FF]">
                            {isEn ? gen.roleTitleEn : gen.roleTitle} ·{' '}
                            {isEn ? gen.elementTagEn : gen.elementTag}
                          </MorphingDialogSubtitle>

                          <p className="mt-2.5 text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                            {isEn ? gen.summaryEn : gen.summary}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 py-3.5 bg-slate-50/50 dark:bg-white/[0.025] border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-xs font-medium text-[#4B5063] dark:text-[#9CA3B8]">
                        <span>
                          {isEn ? 'Executive Archive' : 'Lưu trữ Ban Chủ Nhiệm'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#11131D] dark:text-[#F5F6FA] group-hover:text-[#6C63FF] dark:group-hover:text-[#A5A0FF] transition-colors">
                          <span className="group-hover:hidden">BWAN CLUB</span>
                          <span className="hidden group-hover:inline">
                            {isEn ? 'View details' : 'Xem chi tiết'}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                        </span>
                      </div>
                    </MorphingDialogTrigger>

                    <MorphingDialogContainer>
                      <MorphingDialogContent className="relative flex flex-col w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white/95 dark:bg-[#0D1022]/95 backdrop-blur-xl border border-slate-200/90 dark:border-white/15 shadow-[0_32px_90px_-16px_rgba(11,13,23,0.45)] dark:shadow-[0_32px_90px_-16px_rgba(0,0,0,0.92)] text-left">
                        {/* Sharp Uncropped 16:9 Poster View */}
                        <div className="relative w-full aspect-video bg-[#080A14] border-b border-slate-200/80 dark:border-white/10 shrink-0">
                          <MorphingDialogImage
                            src={gen.slideImage}
                            alt={`${
                              isEn ? gen.roleTitleEn : gen.roleTitle
                            } - ${gen.leaders.join(', ')}`}
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="p-6 sm:p-7 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#A39DFF] tabular-nums">
                            <span>{isEn ? gen.genLabelEn : gen.genLabel}</span>
                            <span className="px-2.5 py-1 rounded-full bg-[#6C63FF]/10 dark:bg-[#7C73FF]/20 border border-[#6C63FF]/20 dark:border-[#9A94FF]/30 text-[#6C63FF] dark:text-[#C4B5FD]">
                              {gen.period}
                            </span>
                          </div>

                          <div>
                            <MorphingDialogTitle className="font-display text-2xl sm:text-[26px] font-extrabold text-[#11131D] dark:text-[#F5F6FA] tracking-tight leading-snug">
                              {gen.leaders.join(' & ')}
                            </MorphingDialogTitle>

                            <MorphingDialogSubtitle className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-medium text-[#6C63FF] dark:text-[#9A94FF]">
                              <span>
                                {isEn ? gen.roleTitleEn : gen.roleTitle}
                              </span>
                              <span aria-hidden="true" className="opacity-45">
                                ·
                              </span>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 border border-[#6C63FF]/15 dark:border-[#9A94FF]/25 font-chem text-xs font-semibold text-[#6C63FF] dark:text-[#C4B5FD]">
                                {isEn ? gen.elementTagEn : gen.elementTag}
                              </span>
                            </MorphingDialogSubtitle>
                          </div>

                          <MorphingDialogDescription
                            disableLayoutAnimation
                            variants={{
                              initial: { opacity: 0, y: 10 },
                              animate: { opacity: 1, y: 0 },
                              exit: { opacity: 0, y: 8 },
                            }}
                            className="space-y-4"
                          >
                            <p className="text-[15.5px] sm:text-base text-[#4B5063] dark:text-[#CBD5E1] leading-[1.72]">
                              {isEn ? gen.summaryEn : gen.summary}
                            </p>

                            <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#4B5063] dark:text-[#9CA3B8]">
                              <span>
                                {isEn
                                  ? 'BWAN CLUB Executive Archive · Le Quy Don High School, Da Nang'
                                  : 'Lưu trữ Ban Chủ Nhiệm BWAN CLUB · THPT Chuyên Lê Quý Đôn Đà Nẵng'}
                              </span>
                              <span className="font-bold text-[#11131D] dark:text-white shrink-0">
                                Gen {gen.genNumber}
                              </span>
                            </div>
                          </MorphingDialogDescription>
                        </div>

                        <MorphingDialogClose
                          ariaLabel={
                            isEn
                              ? 'Close generation details'
                              : 'Đóng chi tiết thế hệ'
                          }
                          className="top-3.5 right-3.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/75 text-white border border-white/15 backdrop-blur-md transition-colors"
                        />
                      </MorphingDialogContent>
                    </MorphingDialogContainer>
                  </MorphingDialog>
                </motion.article>
              ))}

              {/* 6th Card: Bridge to Gen 6 Current Leadership */}
              <motion.article
                layout
                key="gen-6-current-bridge"
                data-enter="scale"
                style={enterStyle(visibleGenerations.length % 3)}
                whileHover={{ y: -4 }}
                className="relative h-full overflow-hidden rounded-2xl p-5 sm:p-6 cosmic-glass-obsidian text-[#F5F6FA] flex flex-col justify-between"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#A5A0FF]/75 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(108,99,255,0.22),transparent_62%)]"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#C4B5FD] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {isEn ? 'Current Term' : 'Nhiệm kỳ Gen 6'}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white/10 text-[#C4B5FD]">
                      2026 – 2027
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-display text-xl font-bold leading-snug text-white">
                    {isEn ? 'Gen 6 Executive Board' : 'Ban Quản Lý Gen 6'}
                  </h3>

                  <p className="mt-1.5 text-sm text-[#CBD5E1] leading-relaxed">
                    {isEn ? (
                      <>
                        Led by Co-Presidents{' '}
                        <strong className="text-white">Trần Minh Trí</strong> &{' '}
                        <strong className="text-white">Nguyễn Minh Anh</strong>{' '}
                        across 4 specialized divisions.
                      </>
                    ) : (
                      <>
                        Điều hành bởi hai Đồng Chủ Nhiệm{' '}
                        <strong className="text-white">Trần Minh Trí</strong> và{' '}
                        <strong className="text-white">Nguyễn Minh Anh</strong>{' '}
                        cùng 4 ban chuyên môn.
                      </>
                    )}
                  </p>

                  <dl className="mt-4 divide-y divide-white/10 border-t border-white/10 text-[13px]">
                    <div className="py-2.5">
                      <dt className="text-[#9CA3B8]">
                        {isEn ? 'Gen 6 Co-Presidents' : 'Đồng Chủ Nhiệm Gen 6'}
                      </dt>
                      <dd className="mt-0.5 font-display font-bold text-white leading-snug">
                        Trần Minh Trí · Nguyễn Minh Anh
                      </dd>
                    </div>
                    <div className="py-2.5">
                      <dt className="text-[#9CA3B8]">
                        {isEn
                          ? 'Technical Division (Communications, Media, Design)'
                          : 'Ban Kỹ Thuật (Truyền thông, Media, Design)'}
                      </dt>
                      <dd className="mt-0.5 font-display font-bold text-white leading-snug">
                        Mai Trần Anh Khoa · Nguyễn Minh Anh · Nguyễn Lương Minh
                        Đức
                      </dd>
                    </div>
                    <div className="pt-2.5">
                      <dt className="text-[#9CA3B8]">
                        {isEn
                          ? 'Content, External Relations & Logistics (HR, Finance)'
                          : 'Ban Nội Dung, Đối Ngoại & Hậu Cần (Nhân sự, Tài chính)'}
                      </dt>
                      <dd className="mt-0.5 font-display font-bold text-white leading-snug">
                        Thái Việt Đức · Phan Nhật Nam · Dương Phạm Nguyên Thy ·
                        Nguyễn Anh Thư
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="relative z-10 mt-5 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('/phan-ban')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#6C63FF] hover:bg-[#564CE8] text-white font-display text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    <span>
                      {isEn
                        ? 'View Gen 6 Org Chart'
                        : 'Xem sơ đồ Gen 6'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('/su-kien')}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#C4B5FD] hover:text-white hover:underline cursor-pointer"
                  >
                    <span>
                      {isEn ? 'Gen 6 Roadmap →' : 'Lộ trình Gen 6 →'}
                    </span>
                  </button>
                </div>
              </motion.article>
            </AnimatePresence>
          </motion.div>
        </div>
      </section>
    </div>
  );
};
