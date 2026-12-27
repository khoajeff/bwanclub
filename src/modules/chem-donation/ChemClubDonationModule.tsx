import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ChemDonationModuleConfig,
  DonationSubmissionPayload,
  DonorRecord,
  QrCodeRequestParams,
} from './types';
import { DEFAULT_CHEM_DONATION_CONFIG } from './defaultData';
import {
  formatVnd,
  calculateFundingProgress,
  rankDonors,
  formatDonationTimestamp,
  DONATION_API_ENDPOINTS,
  sanitizePublicDisplayName,
  sanitizePublicDisplayText,
} from './donationLogic';
import { QuickDonatePanel } from './components/QuickDonatePanel';
import { TopDonorsSection } from './components/TopDonorsSection';
import {
  Crown,
  Sparkles,
  TrendingUp,
  Users,
  Clock,
  RefreshCw,
  HeartHandshake,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'motion/react';

export interface ChemClubDonationModuleProps {
  config?: ChemDonationModuleConfig;
  lang?: 'vi' | 'en';
  onDonationCreated?: (
    record: DonorRecord,
    updatedConfig: ChemDonationModuleConfig
  ) => void;
  resolveCustomQrUrl?: (params: QrCodeRequestParams) => string | null;
  embeddedMode?: boolean;
  viewMode?: 'donate' | 'leaderboard' | 'all';
  onNavigateToLeaderboard?: () => void;
  onNavigateToDonate?: () => void;
}

export const ChemClubDonationModule: React.FC<ChemClubDonationModuleProps> = ({
  config = DEFAULT_CHEM_DONATION_CONFIG,
  lang = 'vi',
  onDonationCreated,
  resolveCustomQrUrl,
  embeddedMode = false,
  viewMode = 'all',
  onNavigateToLeaderboard,
  onNavigateToDonate,
}) => {
  const isEn = lang === 'en';
  const [raisedVnd, setRaisedVnd] = useState<number>(config.initialRaisedVnd);
  const [supportersCount, setSupportersCount] = useState<number>(
    config.initialSupportersCount
  );
  const [donors, setDonors] = useState<DonorRecord[]>(config.initialDonors);
  const donorsRef = useRef<DonorRecord[]>(config.initialDonors);
  donorsRef.current = donors;

  const [latestDonorName, setLatestDonorName] = useState<string | null>(null);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] =
    useState<boolean>(true);

  const fetchLeaderboardData = useCallback(async () => {
    try {
      setIsLoadingLeaderboard(true);
      const response = await fetch(DONATION_API_ENDPOINTS.leaderboard, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        const data = (await response.json()) as {
          donations?: DonorRecord[];
        };
        if (Array.isArray(data.donations)) {
          const sanitized: DonorRecord[] = data.donations.map((item) => ({
            ...item,
            name: sanitizePublicDisplayName(item.name, 60),
            affiliation: sanitizePublicDisplayText(item.affiliation, 80),
            message: sanitizePublicDisplayText(item.message || '', 220),
          }));
          setDonors(sanitized);
          const total = sanitized.reduce(
            (sum, item) => sum + (Number(item.amountVnd) || 0),
            0
          );
          setRaisedVnd(total);
          setSupportersCount(sanitized.length);
        }
      }
    } catch {
      // Preserve current verified data on intermittent network failure
    } finally {
      setIsLoadingLeaderboard(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboardData();
    const interval = window.setInterval(fetchLeaderboardData, 10000);
    return () => {
      window.clearInterval(interval);
    };
  }, [fetchLeaderboardData]);

  const overallProgress = calculateFundingProgress(
    raisedVnd,
    config.totalTargetVnd
  );
  const rankedDonors = rankDonors(donors);
  const currentTop1 = rankedDonors[0] || null;

  const handleAttachWishToDonor = useCallback(
    async (
      donorName: string,
      orderCode: string,
      message: string,
      affiliation?: string
    ): Promise<{ ok: boolean; matchedName?: string; error?: string }> => {
      try {
        const res = await fetch(DONATION_API_ENDPOINTS.attachWish, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            donorName: donorName.trim(),
            orderCode: orderCode.trim(),
            message: message.trim(),
            affiliation: affiliation?.trim() || '',
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          matchedName?: string;
          error?: string;
        };

        if (!res.ok || !data.ok) {
          return {
            ok: false,
            error: data.error,
          };
        }

        await fetchLeaderboardData();
        return { ok: true, matchedName: data.matchedName || donorName.trim() };
      } catch {
        return {
          ok: false,
          error: isEn
            ? 'Network error while verifying your wish. Please try again.'
            : 'Lỗi kết nối khi xác thực lời chúc. Vui lòng thử lại.',
        };
      }
    },
    [fetchLeaderboardData, isEn]
  );

  const handleDonationVerified = (
    verifiedServerRecord: DonorRecord
  ): DonorRecord => {
    const cleanRecord: DonorRecord = {
      ...verifiedServerRecord,
      name: sanitizePublicDisplayName(verifiedServerRecord.name, 60),
      affiliation: sanitizePublicDisplayText(verifiedServerRecord.affiliation, 80),
      message: sanitizePublicDisplayText(verifiedServerRecord.message || '', 220),
    };

    const alreadyInList = donorsRef.current.some(
      (d) =>
        d.id === cleanRecord.id ||
        d.verifiedReceiptCode === cleanRecord.verifiedReceiptCode
    );

    const updatedDonors = alreadyInList
      ? donorsRef.current
      : [cleanRecord, ...donorsRef.current];
    const updatedRaisedVnd = updatedDonors.reduce(
      (sum, item) => sum + (Number(item.amountVnd) || 0),
      0
    );
    const updatedSupportersCount = updatedDonors.length;

    setDonors(updatedDonors);
    setRaisedVnd(updatedRaisedVnd);
    setSupportersCount(updatedSupportersCount);
    setLatestDonorName(cleanRecord.name);

    window.setTimeout(() => {
      fetchLeaderboardData();
    }, 1500);

    if (onDonationCreated) {
      onDonationCreated(cleanRecord, {
        ...config,
        initialRaisedVnd: updatedRaisedVnd,
        initialSupportersCount: updatedSupportersCount,
        initialDonors: updatedDonors,
      });
    }

    return cleanRecord;
  };

  const scrollToQuickDonate = () => {
    if (viewMode === 'leaderboard' && onNavigateToDonate) {
      onNavigateToDonate();
      return;
    }
    const el = document.getElementById('quick-donate-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const recentDonations = donors.slice(0, 6);
  const showDonateForm = viewMode === 'donate' || viewMode === 'all';
  const showLeaderboard = viewMode === 'leaderboard' || viewMode === 'all';

  return (
    <section
      id="quyen-gop-section"
      aria-label={
        isEn
          ? 'Academic Fund & Top Donate Leaderboard BWAN CLUB'
          : 'Quỹ Học Thuật & Bảng Xếp Hạng Top Donate BWAN CLUB'
      }
      className={`${
        embeddedMode
          ? 'pt-10 pb-16 lg:pt-12 lg:pb-20'
          : 'py-16 lg:py-20'
      } bg-transparent transition-colors duration-300`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {showDonateForm && (
          <>
            {/* Section Header (only shown when standalone, since SubPageEditorialHeader is above in embeddedMode) */}
            {!embeddedMode && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-3xl text-left mb-10"
              >
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#A5A0FF] uppercase tracking-[0.18em]">
                  <HeartHandshake className="h-4 w-4" />
                  <span>
                    {isEn
                      ? 'BWAN CLUB ACADEMIC & EXPERIMENTAL SPONSORSHIP FUND'
                      : 'QUỸ HỌC THUẬT & BẢO TRỢ THỰC NGHIỆM BWAN CLUB'}
                  </span>
                </div>
                <h2 className="mt-2.5 font-display text-3xl sm:text-4xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em] leading-[1.15]">
                  {isEn ? 'Fuel the ' : 'Đồng Hành Cùng '}
                  <span className="cosmic-gradient-text">
                    {isEn
                      ? 'BWAN CLUB Creative Reaction'
                      : 'Phản Ứng Sáng Tạo BWAN CLUB'}
                  </span>
                </h2>
                <p className="mt-3 text-[15px] sm:text-base text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Every contribution is 100% automatically verified via the PayOS QR gateway and honored in real time on the BWAN CLUB Top Donate Leaderboard.'
                    : 'Mọi khoản đóng góp đều được xác thực tự động 100% qua cổng QR PayOS và vinh danh trực tiếp theo thời gian thực lên Bảng Xếp Hạng Top Donate của BWAN CLUB.'}
                </p>
              </motion.div>
            )}

            {/* Khu vực Quyên góp & Cập nhật thời gian thực */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              {/* Cột trái (7 cột): Form Quyên Góp Tạo Mã QR */}
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7"
              >
                <QuickDonatePanel
                  campaignCode={config.campaignCode}
                  campaignTitle={config.campaignTitle}
                  presetAmounts={config.presetAmountsVnd}
                  bankConfig={config.bankConfig}
                  lang={lang}
                  onDonationVerified={handleDonationVerified}
                  resolveCustomQrUrl={resolveCustomQrUrl}
                />
              </motion.div>

              {/* Cột phải (5 cột): Tiến Độ Quỹ & Luồng Ủng Hộ Thời Gian Thực */}
              <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="space-y-6 lg:col-span-5 text-left"
              >
                {/* Thẻ Tiến Độ Quỹ Thời Gian Thực — Cosmic Glass */}
                <div className="rounded-3xl p-6 sm:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/35 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_22px_54px_-24px_rgba(0,0,0,0.78)] text-[#11131D] dark:text-white transition-colors duration-300">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#6C63FF] dark:text-[#A5A0FF]">
                    <span className="inline-flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 shrink-0" />
                      <span>
                        {isEn
                          ? 'Real-Time Live Fund Progress'
                          : 'Tiến Độ Quỹ Thực Tế Thời Gian Thực'}
                      </span>
                    </span>
                    <span className="font-bold text-[#11131D] dark:text-white tabular-nums shrink-0">
                      {isEn
                        ? `${overallProgress.exactPercent}% Reached`
                        : `Đạt ${overallProgress.exactPercent}%`}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-3">
                    <div>
                      <span
                        data-testid="live-total-raised"
                        className="font-display text-3xl font-extrabold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums"
                      >
                        {formatVnd(raisedVnd)}
                      </span>
                      <span className="mt-1 block text-xs font-medium text-[#4B5063] dark:text-[#A6ADC4] tabular-nums">
                        {isEn
                          ? `Campaign Goal: ${formatVnd(config.totalTargetVnd)}`
                          : `Mục tiêu chiến dịch: ${formatVnd(config.totalTargetVnd)}`}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        data-testid="live-supporters-count"
                        className="inline-flex items-center gap-1.5 text-lg font-extrabold text-[#11131D] dark:text-white tabular-nums"
                      >
                        <Users className="h-4 w-4 text-[#6C63FF] dark:text-[#A5A0FF]" />
                        <span>{supportersCount}</span>
                      </span>
                      <span className="block text-xs text-[#4B5063] dark:text-[#9CA3B8]">
                        {isEn ? 'verified donations' : 'lượt đã thanh toán'}
                      </span>
                    </div>
                  </div>

                  {/* Thanh tiến độ */}
                  <div
                    className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.08]"
                    role="progressbar"
                    aria-valuenow={overallProgress.exactPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={
                      isEn
                        ? 'BWAN CLUB academic fund progress'
                        : 'Tiến độ quỹ học thuật BWAN CLUB'
                    }
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6C63FF] via-[#8B85FF] to-[#38BDF8] transition-all duration-300"
                      style={{ width: `${overallProgress.clampedBarPercent}%` }}
                    />
                  </div>

                  {/* Soft Purple Cosmic Glass Accent Strip for Current Top 1 */}
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#6C63FF]/20 dark:border-[#8B85FF]/28 bg-[#6C63FF]/[0.06] dark:bg-[#7C73FF]/[0.12] px-4 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6C63FF]/12 dark:bg-[#7C73FF]/22 border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 text-[#6C63FF] dark:text-[#C4B5FD]">
                        <Crown className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-[#6C63FF] dark:text-[#C4B5FD]">
                          {isEn
                            ? 'Top 1 Leaderboard Position'
                            : 'Vị trí Top 1 Bảng xếp hạng'}
                        </span>
                        <span className="block truncate text-sm font-bold text-[#11131D] dark:text-white">
                          {currentTop1
                            ? currentTop1.donorName
                            : isEn
                            ? 'Awaiting first supporter'
                            : 'Đang chờ người ủng hộ đầu tiên'}
                        </span>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#6C63FF] dark:text-[#C4B5FD] tabular-nums whitespace-nowrap shrink-0">
                      {currentTop1
                        ? formatVnd(currentTop1.totalAmountVnd)
                        : '0 ₫'}
                    </span>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-white/[0.08]">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        if (window.location.pathname !== '/leaderboard') {
                          window.history.pushState({}, '', '/leaderboard');
                        }
                        if (onNavigateToLeaderboard) {
                          onNavigateToLeaderboard();
                        }
                        const lbEl = document.getElementById(
                          'leaderboard-section'
                        );
                        if (lbEl) {
                          lbEl.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 hover:bg-[#6C63FF] dark:hover:bg-[#7C73FF] border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 px-4 py-3 text-xs sm:text-sm font-semibold text-[#6C63FF] dark:text-[#C4B5FD] hover:text-white dark:hover:text-white transition-all cursor-pointer"
                    >
                      <Crown className="h-4 w-4" />
                      <span>
                        {isEn
                          ? 'View BWAN CLUB Top Donate Leaderboard'
                          : 'Xem Bảng Xếp Hạng Top Donate BWAN CLUB'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </div>
                </div>

                {/* Khung hiển thị các lượt ủng hộ mới nhất theo thời gian thực — Cosmic Glass */}
                <div className="rounded-3xl p-6 sm:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/35 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_22px_54px_-24px_rgba(0,0,0,0.78)] text-[#11131D] dark:text-white transition-colors duration-300">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-3.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock className="h-4 w-4 text-[#6C63FF] dark:text-[#A5A0FF] shrink-0" />
                      <h3 className="text-sm font-bold text-[#11131D] dark:text-white truncate">
                        {isEn
                          ? 'Real-Time Latest Donations'
                          : 'Lượt Ủng Hộ Mới Nhất'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={fetchLeaderboardData}
                      disabled={isLoadingLeaderboard}
                      aria-label={
                        isEn
                          ? 'Refresh latest donations'
                          : 'Làm mới lượt ủng hộ mới nhất'
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] px-3 py-1 text-xs font-semibold text-[#6C63FF] dark:text-[#C4B5FD] transition-colors hover:border-[#6C63FF]/50 dark:hover:border-[#8B85FF]/50 disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${
                          isLoadingLeaderboard ? 'animate-spin' : ''
                        }`}
                      />
                      <span>{isEn ? 'Refresh' : 'Làm mới'}</span>
                    </button>
                  </div>

                  <div data-testid="realtime-donation-feed" className="mt-4">
                    {recentDonations.length === 0 ? (
                      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/75 dark:bg-white/[0.025] p-6 text-center">
                        <p className="text-sm font-semibold text-[#11131D] dark:text-white">
                          {isLoadingLeaderboard
                            ? isEn
                              ? 'Loading donation data...'
                              : 'Đang tải dữ liệu lượt ủng hộ...'
                            : isEn
                            ? 'No verified transactions yet'
                            : 'Chưa có giao dịch thanh toán nào'}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4B5063] dark:text-[#A6ADC4]">
                          {isEn
                            ? 'Once a supporter scans the QR code and completes the transfer, their donation automatically updates here and on the Leaderboard.'
                            : 'Khi người dùng quét mã QR và hoàn tất chuyển khoản, khoản ủng hộ sẽ tự động cập nhật tại đây và cộng dồn lên Bảng xếp hạng.'}
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200/75 dark:divide-white/[0.08]">
                        {recentDonations.map((item, index) => {
                          const isNewest =
                            latestDonorName &&
                            index === 0 &&
                            item.name === latestDonorName;
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 ${
                                isNewest
                                  ? 'rounded-xl bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 px-3 -mx-2'
                                  : ''
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="truncate text-sm font-bold text-[#11131D] dark:text-white">
                                    {item.name}
                                  </p>
                                  {isNewest && (
                                    <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#6C63FF] dark:text-[#C4B5FD]">
                                      <Sparkles className="h-3 w-3" />
                                      <span>{isEn ? 'Newest' : 'Mới nhất'}</span>
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-xs text-[#4B5063] dark:text-[#9CA3B8] tabular-nums">
                                  {formatDonationTimestamp(
                                    item.timestampIso,
                                    lang
                                  )}
                                </p>
                                {item.message && (
                                  <p className="mt-0.5 truncate text-xs italic text-[#6C63FF] dark:text-[#C4B5FD]">
                                    “{item.message}”
                                  </p>
                                )}
                              </div>

                              <span className="text-sm font-bold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums whitespace-nowrap shrink-0">
                                +{formatVnd(item.amountVnd)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          </>
        )}

        {/* Summary KPI Strip when viewing Leaderboard route directly */}
        {viewMode === 'leaderboard' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38 }}
            className="mb-6 rounded-2xl p-6 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left"
          >
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <span className="block text-xs font-semibold text-[#4B5063] dark:text-[#A6ADC4]">
                  {isEn ? 'Total Fund Raised' : 'Tổng quỹ đã huy động'}
                </span>
                <span
                  data-testid="live-total-raised"
                  className="font-display text-2xl sm:text-3xl font-extrabold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums"
                >
                  {formatVnd(raisedVnd)}
                </span>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-white/[0.1] hidden sm:block" />
              <div>
                <span className="block text-xs font-semibold text-[#4B5063] dark:text-[#A6ADC4]">
                  {isEn ? 'Verified Donations' : 'Số lượt ủng hộ xác thực'}
                </span>
                <span
                  data-testid="live-supporters-count"
                  className="text-xl font-extrabold text-[#11131D] dark:text-white tabular-nums"
                >
                  {isEn ? `${supportersCount} donations` : `${supportersCount} lượt`}
                </span>
              </div>
            </div>

            {onNavigateToDonate && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={onNavigateToDonate}
                className="inline-flex items-center gap-2 rounded-full google-one-chem-btn px-6 py-3 text-xs sm:text-sm font-bold text-white cursor-pointer whitespace-nowrap"
              >
                <HeartHandshake className="h-4 w-4" />
                <span>
                  {isEn ? 'Support BWAN CLUB Fund Now' : 'Ủng hộ Quỹ BWAN CLUB ngay'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            )}
          </motion.div>
        )}

        {/* BẢNG XẾP HẠNG TOP DONATE & LỜI CHÚC CỘNG ĐỒNG */}
        {showLeaderboard && (
          <TopDonorsSection
            donors={donors}
            latestDonorName={latestDonorName}
            isLoadingLeaderboard={isLoadingLeaderboard}
            lang={lang}
            onRefreshLeaderboard={fetchLeaderboardData}
            onScrollToDonate={scrollToQuickDonate}
            onAttachWishToDonor={handleAttachWishToDonor}
          />
        )}
      </div>
    </section>
  );
};
