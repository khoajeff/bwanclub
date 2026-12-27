import React, { useState } from 'react';
import {
  CLUB_DEPARTMENTS,
  BWAN_GEN6_CO_PRESIDENTS,
  BWAN_GEN6_ORG_BRANCHES,
} from '../utils/chemistryEngine';
import { ArrowRight, Users, Crown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppLanguage } from './Navbar';
import { Spotlight } from './core/spotlight';

interface ClubDivisionsSectionProps {
  onSelectDivision: (deptName: string) => void;
  lang: AppLanguage;
}

export const ClubDivisionsSection: React.FC<ClubDivisionsSectionProps> = ({
  onSelectDivision,
  lang,
}) => {
  const isEn = lang === 'en';
  const [orgViewMode, setOrgViewMode] = useState<
    'combined' | 'roles' | 'personnel'
  >('combined');

  return (
    <div className="space-y-0 bg-transparent">
      {/* SECTION A: BWAN CLUB GEN 6 ORG CHART */}
      <section
        id="co-cau-to-chuc-gen6"
        data-testid="gen6-org-chart-section"
        className="scroll-mt-24 pt-10 pb-16 lg:pt-12 lg:pb-20 bg-transparent transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          {/* Compact Toolbar & View Mode Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-sm font-semibold text-[#11131D] dark:text-white">
                {isEn
                  ? 'Gen 6 Executive Org Chart'
                  : 'Sơ đồ Ban Quản Lý Gen 6'}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline text-slate-300 dark:text-white/20"
              >
                ·
              </span>
              <span className="text-sm font-medium text-[#4B5063] dark:text-[#A6ADC4] tabular-nums">
                {isEn
                  ? '2 Co-Presidents · 4 Divisions (2026 – 2027)'
                  : '2 Đồng Chủ Nhiệm · 4 ban chuyên môn (2026 – 2027)'}
              </span>
            </div>

            {/* Interactive Switcher */}
            <div
              role="group"
              aria-label={
                isEn
                  ? 'Gen 6 Org Chart view mode'
                  : 'Chế độ xem Sơ đồ Cơ cấu Tổ chức Gen 6'
              }
              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm shrink-0"
            >
              {[
                {
                  id: 'combined',
                  label: isEn
                    ? 'Full (Divisions + Leads)'
                    : 'Đầy đủ (Ban + Nhân sự)',
                },
                {
                  id: 'roles',
                  label: isEn ? 'Division Structure' : 'Sơ đồ Phân ban',
                },
                {
                  id: 'personnel',
                  label: isEn ? 'Personnel Directory' : 'Sơ đồ Nhân sự',
                },
              ].map((tab) => {
                const isSelected = orgViewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setOrgViewMode(tab.id as typeof orgViewMode)
                    }
                    className={`relative px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'text-white'
                        : 'text-[#4B5063] dark:text-[#9CA3B8] hover:text-[#11131D] dark:hover:text-[#F5F6FA]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="org-chart-mode-pill"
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

          <AnimatePresence mode="wait">
            <motion.div
              key={`org-tree-${orgViewMode}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="mt-6 rounded-3xl p-6 sm:p-8 lg:p-10 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.82)] text-[#11131D] dark:text-[#F5F6FA] relative overflow-hidden transition-colors duration-300"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6C63FF]/35 dark:via-[#8B85FF]/65 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_50%_at_50%_0%,rgba(108,99,255,0.06),transparent_72%)] dark:bg-[radial-gradient(65%_50%_at_50%_0%,rgba(124,115,255,0.18),transparent_72%)]"
              />
              <Spotlight
                size={180}
                className="from-indigo-500/10 via-sky-400/6 to-transparent dark:from-indigo-400/12 dark:via-violet-400/8 dark:to-transparent blur-2xl"
              />

              <div className="relative z-10">
                {/* Top Pill */}
                <div className="text-center mb-8">
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#6C63FF]/10 dark:bg-white/[0.07] border border-[#6C63FF]/20 dark:border-white/12 text-sm font-semibold text-[#6C63FF] dark:text-[#C4B5FD] tabular-nums">
                    <Crown className="w-4 h-4 text-[#F59E0B]" />
                    <span>
                      {isEn
                        ? 'Gen 6 Executive Board (2026 - 2027)'
                        : 'Ban Quản Lý Gen 6 (2026 - 2027)'}
                    </span>
                  </span>
                </div>

                {/* LEVEL 1: 2 ĐỒNG CHỦ NHIỆM CONNECTED WITH T-JUNCTION */}
                <div className="max-w-3xl mx-auto">
                  <div className="flex flex-col sm:flex-row items-stretch justify-center">
                    {/* Co-President 1 */}
                    <div className="flex-1 rounded-2xl bg-gradient-to-br from-[#7C73FF] via-[#6C63FF] to-[#564CE8] px-6 py-4 text-center border border-[#C4B5FD]/35 shadow-[0_12px_30px_-10px_rgba(108,99,255,0.52),inset_0_1px_0_rgba(255,255,255,0.28)] flex flex-col justify-center">
                      <span className="block text-[13px] font-semibold text-[#E0E7FF]">
                        {orgViewMode === 'roles'
                          ? isEn
                            ? 'Executive Tier'
                            : 'Cấp điều hành'
                          : isEn
                          ? BWAN_GEN6_CO_PRESIDENTS[0].roleTitleEn
                          : 'Đồng Chủ Nhiệm Gen 6'}
                      </span>
                      <p className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
                        {orgViewMode === 'roles'
                          ? isEn
                            ? 'Co-President'
                            : 'Đồng chủ nhiệm'
                          : BWAN_GEN6_CO_PRESIDENTS[0].name}
                      </p>
                      {orgViewMode === 'combined' && (
                        <span className="mt-1 inline-block text-sm font-medium text-[#E0E7FF]">
                          {isEn
                            ? BWAN_GEN6_CO_PRESIDENTS[0].concurrentRoleEn
                            : BWAN_GEN6_CO_PRESIDENTS[0].concurrentRole}
                        </span>
                      )}
                    </div>

                    {/* Seamless T-Junction Bridge between the 2 Co-Presidents */}
                    <div className="hidden sm:flex items-center justify-center relative w-12 shrink-0">
                      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-[#6C63FF]/40 dark:bg-[#8B85FF]/60" />
                      <div className="absolute left-1/2 -translate-x-1/2 top-1/2 bottom-0 w-[2px] bg-[#6C63FF]/40 dark:bg-[#8B85FF]/60" />
                      <div className="relative z-10 w-3 h-3 rounded-full bg-[#6C63FF] dark:bg-[#A5A0FF] border-2 border-white dark:border-[#0D1022]" />
                    </div>
                    <div className="sm:hidden mx-auto w-[2px] h-4 bg-[#6C63FF]/40 dark:bg-[#8B85FF]/60" />

                    {/* Co-President 2 */}
                    <div className="flex-1 rounded-2xl bg-gradient-to-br from-[#7C73FF] via-[#6C63FF] to-[#564CE8] px-6 py-4 text-center border border-[#C4B5FD]/35 shadow-[0_12px_30px_-10px_rgba(108,99,255,0.52),inset_0_1px_0_rgba(255,255,255,0.28)] flex flex-col justify-center">
                      <span className="block text-[13px] font-semibold text-[#E0E7FF]">
                        {orgViewMode === 'roles'
                          ? isEn
                            ? 'Executive Tier'
                            : 'Cấp điều hành'
                          : isEn
                          ? BWAN_GEN6_CO_PRESIDENTS[1].roleTitleEn
                          : 'Đồng Chủ Nhiệm Gen 6'}
                      </span>
                      <p className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
                        {orgViewMode === 'roles'
                          ? isEn
                            ? 'Co-President'
                            : 'Đồng chủ nhiệm'
                          : BWAN_GEN6_CO_PRESIDENTS[1].name}
                      </p>
                      {orgViewMode === 'combined' && (
                        <span className="mt-1 inline-block text-sm font-medium text-[#E0E7FF]">
                          {isEn
                            ? BWAN_GEN6_CO_PRESIDENTS[1].concurrentRoleEn
                            : BWAN_GEN6_CO_PRESIDENTS[1].concurrentRole}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vertical stem continuing down to main 4-branch bus */}
                  <div className="flex justify-center">
                    <div className="w-[2px] h-7 bg-[#6C63FF]/40 dark:bg-[#8B85FF]/60" />
                  </div>
                </div>

                {/* MAIN 4-BRANCH BUS BAR */}
                <div className="relative">
                  <div className="hidden lg:block absolute top-0 left-[12.5%] right-[12.5%] h-[2px] bg-[#6C63FF]/40 dark:bg-[#8B85FF]/60" />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0">
                    {BWAN_GEN6_ORG_BRANCHES.map((branch) => {
                      const subCount = branch.subUnits.length;
                      const deptDisplayName = isEn
                        ? branch.departmentNameEn
                        : branch.departmentName;
                      const headRoleDisplay = isEn
                        ? branch.headRoleLabelEn
                        : branch.headRoleLabel;

                      return (
                        <div
                          key={branch.id}
                          className="lg:px-2.5 flex flex-col items-center"
                        >
                          <div className="hidden lg:block w-[2px] h-6 bg-[#6C63FF]/40 dark:bg-[#8B85FF]/60" />

                          {/* LEVEL 2: BAN BOX */}
                          <div className="w-full rounded-2xl bg-slate-50/90 dark:bg-white/[0.05] px-4 py-4 text-center border border-slate-200/90 dark:border-[#8B85FF]/30 shadow-xs dark:shadow-[0_12px_30px_-14px_rgba(0,0,0,0.65)]">
                            <span className="block font-chem text-xs font-bold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums">
                              {branch.elementBadge}
                            </span>
                            <h3 className="mt-1 font-display text-base sm:text-lg font-extrabold text-[#11131D] dark:text-white">
                              {orgViewMode === 'personnel' &&
                              (branch.id === 'branch-ky-thuat' ||
                                branch.id === 'branch-doi-ngoai')
                                ? branch.headName
                                : deptDisplayName}
                            </h3>
                            <p className="mt-1 text-sm font-medium text-[#4B5063] dark:text-[#CBD5E1]">
                              {orgViewMode === 'roles'
                                ? headRoleDisplay
                                : branch.id === 'branch-ky-thuat' ||
                                  branch.id === 'branch-doi-ngoai'
                                ? isEn
                                  ? `Head: ${branch.headName}`
                                  : `Trưởng ban: ${branch.headName}`
                                : headRoleDisplay}
                            </p>
                          </div>

                          {/* Connector from Level 2 Ban box to Level 3 Sub-units */}
                          <div className="w-[2px] h-5 bg-[#6C63FF]/35 dark:bg-[#8B85FF]/50" />

                          {/* LEVEL 3 SUB-UNITS WITH EXACT BRACKET LINES */}
                          <div className="w-full relative">
                            {subCount === 2 && (
                              <div className="hidden sm:block absolute top-0 left-[25%] right-[25%] h-[2px] bg-[#6C63FF]/35 dark:bg-[#8B85FF]/50" />
                            )}
                            {subCount === 3 && (
                              <div className="hidden sm:block absolute top-0 left-[16.666%] right-[16.666%] h-[2px] bg-[#6C63FF]/35 dark:bg-[#8B85FF]/50" />
                            )}

                            <div
                              className={`grid gap-2 sm:gap-0 ${
                                subCount === 3
                                  ? 'grid-cols-1 sm:grid-cols-3'
                                  : subCount === 2
                                  ? 'grid-cols-1 sm:grid-cols-2'
                                  : 'grid-cols-1'
                              }`}
                            >
                              {branch.subUnits.map((sub) => {
                                const subUnitDisplay = isEn
                                  ? sub.unitNameEn
                                  : sub.unitName;
                                const subRoleDisplay = isEn
                                  ? sub.roleLabelEn
                                  : sub.roleLabel;
                                return (
                                  <div
                                    key={sub.id}
                                    className="sm:px-1 flex flex-col items-center"
                                  >
                                    {subCount > 1 && (
                                      <div className="hidden sm:block w-[2px] h-4 bg-[#6C63FF]/35 dark:bg-[#8B85FF]/50" />
                                    )}
                                    <div className="w-full h-full rounded-xl bg-white/90 dark:bg-white/[0.035] hover:bg-[#6C63FF]/[0.04] dark:hover:bg-white/[0.075] transition-colors px-2.5 py-3 text-center border border-slate-200/80 dark:border-white/[0.09] hover:border-[#6C63FF]/35 dark:hover:border-[#8B85FF]/40 flex flex-col justify-center min-h-[84px]">
                                      {orgViewMode === 'roles' ? (
                                        <>
                                          <span className="font-display text-sm font-bold text-[#11131D] dark:text-white leading-snug">
                                            {subUnitDisplay}
                                          </span>
                                          <span className="text-xs text-[#4B5063] dark:text-[#9CA3B8] mt-1">
                                            {subRoleDisplay}
                                          </span>
                                        </>
                                      ) : orgViewMode === 'personnel' ? (
                                        <>
                                          <span className="font-display text-sm font-bold text-[#11131D] dark:text-white leading-snug">
                                            {sub.leadName}
                                          </span>
                                          <span className="text-xs text-[#6C63FF] dark:text-[#7DD3FC] mt-1 font-semibold">
                                            {subUnitDisplay}
                                          </span>
                                        </>
                                      ) : (
                                        <>
                                          <span className="text-xs font-semibold text-[#6C63FF] dark:text-[#7DD3FC] leading-tight">
                                            {subUnitDisplay}
                                          </span>
                                          <span className="mt-1 font-display text-sm font-bold text-[#11131D] dark:text-white leading-snug">
                                            {sub.leadName}
                                          </span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Summary Footer inside Org Chart */}
                <div className="mt-8 pt-5 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-sm text-[#4B5063] dark:text-[#CBD5E1]">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#6C63FF] dark:text-[#7DD3FC] shrink-0" />
                    <span>
                      {isEn ? (
                        <>
                          Gen 6 Structure:{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            2 Co-Presidents
                          </strong>
                          ,{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Logistics
                          </strong>{' '}
                          (HR, Finance),{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Content
                          </strong>
                          ,{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Technical
                          </strong>{' '}
                          (PR, Media, Design), and{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            External Relations
                          </strong>
                          .
                        </>
                      ) : (
                        <>
                          Cơ cấu Gen 6:{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            2 Đồng Chủ Nhiệm
                          </strong>
                          ,{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Ban Hậu Cần
                          </strong>{' '}
                          (Nhân sự, Tài chính),{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Ban Nội Dung
                          </strong>
                          ,{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Ban Kỹ Thuật
                          </strong>{' '}
                          (Truyền thông, Media, Design) và{' '}
                          <strong className="text-[#11131D] dark:text-white">
                            Ban Đối Ngoại
                          </strong>
                          .
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Subtle Section Separator */}
      <div aria-hidden="true" className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="border-t border-slate-200/80 dark:border-white/[0.08]" />
      </div>

      {/* SECTION B: ALL 4 FULL DIVISIONS OF BWAN CLUB GEN 6 — 3-COLUMN COSMIC GLASS STRIP CARDS */}
      <section
        id="ve-clb"
        data-testid="four-divisions-section"
        className="scroll-mt-24 py-16 lg:py-20 bg-transparent transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          {/* Asymmetric Editorial Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 items-end gap-6 lg:gap-10 pb-8 text-left"
          >
            <div className="lg:col-span-7">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.028em] leading-[1.14]">
                {lang === 'vi' ? (
                  <>
                    4 phân ban của{' '}
                    <span className="cosmic-gradient-text">
                      BWAN CLUB
                    </span>
                  </>
                ) : (
                  <>
                    Our 4{' '}
                    <span className="cosmic-gradient-text">
                      club divisions
                    </span>
                  </>
                )}
              </h2>
            </div>

            <div className="lg:col-span-5">
              <p className="text-[15px] sm:text-base text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                {lang === 'vi'
                  ? 'Mỗi ban phụ trách một mảng việc rõ ràng, phối hợp cùng nhau từ ý tưởng thí nghiệm đến truyền thông và hậu cần sự kiện.'
                  : 'Each division owns a clear part of club work, collaborating from experiment design to media and event logistics.'}
              </p>
            </div>
          </motion.div>

          {/* 4 Full Divisions — Horizontal 3-Column Cosmic Glass Bands */}
          <div className="space-y-4">
            {CLUB_DEPARTMENTS.map((dept, index) => {
              const displayName = isEn ? dept.nameEn : dept.name;
              const displaySubs = isEn
                ? dept.subDivisionsListEn
                : dept.subDivisionsList;
              const displayLeadSummary = isEn
                ? dept.leadSummaryEn
                : dept.leadSummary;
              const displayRoleDesc = isEn
                ? dept.roleDescriptionEn
                : dept.roleDescription;
              const displayActivities = isEn
                ? dept.keyActivitiesEn
                : dept.keyActivities;
              const elementTileClass =
                index === 0
                  ? 'bg-teal-500/10 text-[#0F766E] border-teal-600/20 dark:bg-emerald-500/15 dark:text-[#34D399] dark:border-emerald-400/30'
                  : index === 1
                  ? 'bg-indigo-500/10 text-[#4338CA] border-indigo-600/20 dark:bg-indigo-500/15 dark:text-[#A5B4FC] dark:border-indigo-400/30'
                  : index === 2
                  ? 'bg-[#6C63FF]/10 text-[#6C63FF] border-[#6C63FF]/25 dark:bg-[#7C73FF]/20 dark:text-[#C4B5FD] dark:border-[#8B85FF]/35'
                  : 'bg-amber-500/10 text-[#B45309] border-amber-600/20 dark:bg-amber-500/15 dark:text-[#FBBF24] dark:border-amber-400/30';

              return (
                <motion.article
                  key={dept.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.36,
                    delay: index * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group relative overflow-hidden rounded-2xl p-6 lg:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/40 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] transition-all duration-300 text-left"
                >
                  <Spotlight
                    size={180}
                    className="from-indigo-500/10 via-sky-400/6 to-transparent dark:from-indigo-400/12 dark:via-violet-400/8 dark:to-transparent blur-2xl"
                  />
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                    {/* Left Column (4 cols): Element tile + Division Name + Lead/Manager */}
                    <div className="lg:col-span-4 flex items-start gap-4 min-w-0">
                      <div
                        className={`w-13 h-13 mt-0.5 rounded-xl border shrink-0 flex flex-col items-center justify-center transition-transform duration-200 group-hover:scale-[1.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ${elementTileClass}`}
                      >
                        <span className="font-chem text-[10px] font-semibold leading-none opacity-80 tabular-nums">
                          {dept.atomicNumber}
                        </span>
                        <span className="font-chem text-[18px] font-bold leading-none mt-0.5 tracking-tight">
                          {dept.elementSymbol}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-display text-xl sm:text-[22px] font-bold text-[#11131D] dark:text-white tracking-tight leading-snug">
                          {displayName}
                        </h3>
                        <p className="mt-1.5 text-sm font-medium text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                          {displayLeadSummary}
                        </p>
                      </div>
                    </div>

                    {/* Middle Column (5 cols): Airy description + concise bulleted activities */}
                    <div className="lg:col-span-5 space-y-3.5">
                      <p className="text-[15px] text-[#4B5063] dark:text-[#B4BBD0] leading-[1.68]">
                        {displayRoleDesc}
                      </p>

                      <ul className="space-y-2">
                        {displayActivities.slice(0, 3).map((act, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm sm:text-[14.5px] text-[#11131D]/90 dark:text-[#E5E7F0] leading-relaxed"
                          >
                            <span
                              aria-hidden="true"
                              className="text-[#6C63FF] dark:text-[#8B85FF] font-bold select-none shrink-0"
                            >
                              —
                            </span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Right Column (3 cols): Compact sub-units + Apply CTA */}
                    <div className="lg:col-span-3 flex flex-col justify-between lg:items-end gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-white/[0.08] lg:pl-6 lg:self-stretch">
                      <div className="flex flex-wrap lg:justify-end gap-1.5">
                        {displaySubs.map((subName) => (
                          <span
                            key={subName}
                            className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] text-xs font-medium text-[#4B5063] dark:text-[#CBD5E1]"
                          >
                            {subName}
                          </span>
                        ))}
                      </div>

                      <motion.button
                        type="button"
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onSelectDivision(displayName)}
                        className="group/btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 text-[#6C63FF] dark:text-[#C4B5FD] border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 hover:bg-[#6C63FF] hover:text-white hover:border-[#6C63FF] dark:hover:bg-[#7C73FF] dark:hover:text-white dark:hover:border-[#A5A0FF] text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-end"
                      >
                        <span>
                          {lang === 'vi'
                            ? 'Ứng tuyển phân ban'
                            : 'Apply for Division'}
                        </span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-0.5" />
                      </motion.button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
