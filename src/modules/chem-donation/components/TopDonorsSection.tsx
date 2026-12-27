import React, { useState, useEffect } from 'react';
import { DonorRecord } from '../types';
import {
  rankDonors,
  formatVnd,
  formatDonationTimestamp,
} from '../donationLogic';
import {
  Crown,
  Medal,
  Award,
  ChevronDown,
  ChevronUp,
  Search,
  MessageSquareHeart,
  Sparkles,
  Clock,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TopDonorsSectionProps {
  donors: DonorRecord[];
  latestDonorName?: string | null;
  isLoadingLeaderboard?: boolean;
  lang?: 'vi' | 'en';
  onRefreshLeaderboard?: () => void;
  onScrollToDonate: () => void;
  onAttachWishToDonor?: (
    donorName: string,
    orderCode: string,
    message: string,
    affiliation?: string
  ) => Promise<{ ok: boolean; matchedName?: string; error?: string }>;
}

export const TopDonorsSection: React.FC<TopDonorsSectionProps> = ({
  donors,
  latestDonorName,
  isLoadingLeaderboard = false,
  lang = 'vi',
  onRefreshLeaderboard,
  onScrollToDonate,
  onAttachWishToDonor,
}) => {
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<'ranking' | 'recent'>('ranking');
  const [showAllRanks, setShowAllRanks] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Form gửi / bổ sung lời chúc cho giao dịch ĐÃ XÁC THỰC thanh toán (PAID)
  const [showWishForm, setShowWishForm] = useState<boolean>(false);
  const [wishDonorName, setWishDonorName] = useState<string>('');
  const [wishOrderCode, setWishOrderCode] = useState<string>('');
  const [wishAffiliation, setWishAffiliation] = useState<string>('');
  const [wishText, setWishText] = useState<string>('');
  const [wishFeedback, setWishFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isSubmittingWish, setIsSubmittingWish] = useState<boolean>(false);

  const allRanked = rankDonors(donors);

  useEffect(() => {
    if (!latestDonorName) return;
    const found = allRanked.find(
      (item) =>
        item.donorName.toLowerCase() === latestDonorName.trim().toLowerCase()
    );
    if (found && found.rank > 3) {
      setShowAllRanks(true);
    }
  }, [latestDonorName, allRanked.length]);

  const top1 = allRanked[0] || null;
  const top2 = allRanked[1] || null;
  const top3 = allRanked[2] || null;

  const lowerRanks = allRanked.slice(3).filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.donorName.toLowerCase().includes(q) ||
      item.affiliation.toLowerCase().includes(q) ||
      item.latestReceiptCode.toLowerCase().includes(q)
    );
  });

  const donorMessages: DonorRecord[] = React.useMemo(() => {
    return donors.filter((d) => d.message && d.message.trim().length > 0);
  }, [donors]);

  const isHighlightedDonor = (name?: string) =>
    Boolean(
      name &&
        latestDonorName &&
        name.trim().toLowerCase() === latestDonorName.trim().toLowerCase()
    );

  const translateAffiliation = (aff: string) => {
    if (!isEn) return aff;
    if (aff === 'Nhà hảo tâm BWAN CLUB') {
      return 'BWAN CLUB Supporter';
    }
    if (aff === 'Người ủng hộ qua cổng QR CLB BWAN') {
      return 'Supporter via BWAN CLUB QR Gateway';
    }
    if (aff === 'Thành viên & Người yêu Hóa học BWAN CLUB') {
      return 'BWAN CLUB Member & Chemistry Enthusiast';
    }
    if (aff === 'Cộng đồng yêu Hóa học') {
      return 'Chemistry Enthusiast Community';
    }
    return aff;
  };

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWishFeedback(null);
    const cleanName = wishDonorName.trim();
    const cleanOrderCode = wishOrderCode.trim();
    const cleanMsg = wishText.trim();

    if (cleanOrderCode.length < 3) {
      setWishFeedback({
        type: 'error',
        text: isEn
          ? 'Please enter the verified Receipt / Order Code (e.g., ORD-123456) of your PAID transaction.'
          : 'Vui lòng nhập Mã biên lai / Mã đơn hàng (VD: ORD-123456) của giao dịch đã thanh toán.',
      });
      return;
    }

    if (cleanName.length < 2) {
      setWishFeedback({
        type: 'error',
        text: isEn
          ? 'Please enter the supporter name matching your completed transaction.'
          : 'Vui lòng nhập tên người ủng hộ trùng khớp với giao dịch đã thanh toán.',
      });
      return;
    }
    if (cleanMsg.length < 2) {
      setWishFeedback({
        type: 'error',
        text: isEn
          ? 'Please enter your wish or message for BWAN CLUB.'
          : 'Vui lòng nhập nội dung lời chúc gửi tới BWAN CLUB.',
      });
      return;
    }

    if (!onAttachWishToDonor) return;
    setIsSubmittingWish(true);
    try {
      const res = await onAttachWishToDonor(
        cleanName,
        cleanOrderCode,
        cleanMsg,
        wishAffiliation.trim()
      );
      if (res.ok) {
        setWishFeedback({
          type: 'success',
          text: isEn
            ? `Your wish has been verified and linked to ${res.matchedName || cleanName}!`
            : `Đã xác thực và cập nhật lời chúc của ${res.matchedName || cleanName} thành công!`,
        });
        setWishText('');
        setWishOrderCode('');
        setTimeout(() => {
          setShowWishForm(false);
          setWishFeedback(null);
        }, 1800);
      } else {
        setWishFeedback({
          type: 'error',
          text:
            res.error ||
            (isEn
              ? 'Could not verify this PAID transaction. Please check your Order/Receipt Code and supporter name.'
              : 'Không thể xác thực giao dịch PAID. Vui lòng kiểm tra lại Mã biên lai và tên người ủng hộ.'),
        });
      }
    } finally {
      setIsSubmittingWish(false);
    }
  };

  return (
    <>
      {/* BẢNG XẾP HẠNG TOP DONATE (COSMIC GLASS PODIUM & TAB LƯỢT ỦNG HỘ MỚI NHẤT) */}
      <section
        id="leaderboard-section"
        className="scroll-mt-24 py-16 lg:py-20"
      >
        {/* Hàng đầu chia trái–phải: Tiêu đề căn trái + Cụm 3 nút chuyển tab/làm mới bên phải */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200/80 dark:border-white/[0.08] pb-7 text-left"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6C63FF] dark:text-[#A5A0FF]">
              <Crown className="h-4 w-4 text-[#F59E0B]" />
              <span>
                {isEn
                  ? 'Real-Time Live Honor Roll · BWAN CLUB'
                  : 'Bảng Vinh Danh Thực Tế · BWAN CLUB'}
              </span>
            </div>
            <h2 className="mt-2.5 font-display text-3xl font-extrabold tracking-[-0.025em] text-[#11131D] dark:text-white sm:text-4xl leading-[1.15]">
              {isEn ? 'Top Donate ' : 'Bảng Xếp Hạng '}
              <span className="cosmic-gradient-text">
                {isEn ? 'Leaderboard' : 'Top Donate BWAN CLUB'}
              </span>
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4B5063] dark:text-[#A6ADC4]">
              {isEn
                ? 'Automatically synchronizes verified donation data from the club gateway and aggregates contributions by supporter name from highest to lowest.'
                : 'Tự động đồng bộ dữ liệu thực tế từ hệ thống CLB và cộng dồn số tiền của những người trùng tên để xếp hạng từ cao xuống thấp.'}
            </p>
          </div>

          {/* Cụm 3 nút bên phải: 2 Tab chuyển chế độ + 1 nút Cập nhật dữ liệu */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              role="tablist"
              aria-label={
                isEn ? 'Leaderboard view mode' : 'Chế độ xem bảng xếp hạng'
              }
              className="inline-flex flex-wrap items-center gap-1 rounded-2xl p-1.5 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ranking'}
                onClick={() => setActiveTab('ranking')}
                className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  activeTab === 'ranking'
                    ? 'text-white'
                    : 'text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#11131D] dark:hover:text-white'
                }`}
              >
                {activeTab === 'ranking' && (
                  <motion.span
                    layoutId="leaderboard-tab-pill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#6C63FF] to-[#7C73FF] shadow-[0_6px_18px_-4px_rgba(108,99,255,0.65)]"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Crown className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">
                  {isEn
                    ? `Top Donors (${allRanked.length})`
                    : `Top Donate Cộng Dồn (${allRanked.length})`}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'recent'}
                onClick={() => setActiveTab('recent')}
                className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  activeTab === 'recent'
                    ? 'text-white'
                    : 'text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#11131D] dark:hover:text-white'
                }`}
              >
                {activeTab === 'recent' && (
                  <motion.span
                    layoutId="leaderboard-tab-pill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#6C63FF] to-[#7C73FF] shadow-[0_6px_18px_-4px_rgba(108,99,255,0.65)]"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Clock className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">
                  {isEn
                    ? `Latest (${donors.length})`
                    : `Lượt Ủng Hộ Mới Nhất (${donors.length})`}
                </span>
              </button>
            </div>

            {onRefreshLeaderboard && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={onRefreshLeaderboard}
                disabled={isLoadingLeaderboard}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md px-4 py-3 text-xs sm:text-sm font-semibold text-[#4B5063] dark:text-[#CBD5E1] shadow-sm transition-colors hover:border-[#6C63FF]/45 dark:hover:border-[#8B85FF]/45 hover:text-[#6C63FF] dark:hover:text-[#C4B5FD] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#6C63FF] dark:text-[#A5A0FF] ${
                    isLoadingLeaderboard ? 'animate-spin' : ''
                  }`}
                />
                <span>
                  {isLoadingLeaderboard
                    ? isEn
                      ? 'Loading...'
                      : 'Đang tải...'
                    : isEn
                    ? 'Refresh Data'
                    : 'Cập nhật dữ liệu'}
                </span>
              </motion.button>
            )}
          </div>
        </motion.div>

        {activeTab === 'recent' ? (
          /* TAB HIỂN THỊ CÁC LƯỢT ỦNG HỘ MỚI NHẤT THEO THỜI GIAN THỰC — FULL MAX-W-7XL */
          <motion.div
            key="recent-panel"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32 }}
            data-testid="leaderboard-recent-tab-panel"
            className="mt-8 w-full overflow-hidden rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.75)] text-left"
          >
            <div className="flex flex-col justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] px-6 py-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#11131D] dark:text-white">
                  {isEn
                    ? 'Real-Time Latest Donation Log'
                    : 'Nhật Ký Các Lượt Ủng Hộ Mới Nhất Theo Thời Gian Thực'}
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                  {isEn
                    ? 'Displays every verified transaction from the BWAN CLUB QR payment gateway'
                    : 'Hiển thị chi tiết từng giao dịch ủng hộ mới nhất từ cổng thanh toán QR của BWAN CLUB'}
                </p>
              </div>
              <span className="text-xs sm:text-sm font-bold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums shrink-0">
                {isEn
                  ? `Total: ${donors.length} donations`
                  : `Tổng cộng: ${donors.length} lượt ủng hộ`}
              </span>
            </div>

            {donors.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                {isLoadingLeaderboard
                  ? isEn
                    ? 'Loading latest donations...'
                    : 'Đang tải danh sách lượt ủng hộ mới nhất...'
                  : isEn
                  ? 'No donations recorded yet.'
                  : 'Chưa có lượt ủng hộ nào được ghi nhận.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-200/75 dark:divide-white/[0.08]">
                {donors.map((item, idx) => (
                  <div
                    key={item.id || `${item.name}_${item.timestampIso}_${idx}`}
                    className="flex flex-col justify-between gap-2 px-6 py-4 transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.035] sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 text-xs font-bold text-[#6C63FF] dark:text-[#C4B5FD] tabular-nums">
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#11131D] dark:text-white">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#4B5063] dark:text-[#9CA3B8] tabular-nums">
                          {isEn ? 'Time: ' : 'Thời gian: '}
                          {formatDonationTimestamp(item.timestampIso, lang)}
                        </p>
                        {item.message && (
                          <p className="mt-1 text-xs italic text-[#6C63FF] dark:text-[#C4B5FD]">
                            “{item.message}”
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 pl-12 sm:justify-end sm:pl-0">
                      <span className="text-base font-bold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums">
                        +{formatVnd(item.amountVnd)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <>
            {/* CLEAN TOP 1 - 2 - 3 COSMIC GLASS PODIUM CARDS WITH 3PX METALLIC TOP ACCENT BAR */}
            <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
              {/* TOP 2: SILVER 3PX TOP BORDER */}
              <motion.article
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.06 }}
                whileHover={{ y: -4 }}
                data-testid="leaderboard-top-2"
                className={`relative overflow-hidden flex flex-col justify-between rounded-2xl p-6 lg:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#94A3B8]/60 dark:hover:border-[#94A3B8]/45 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] transition-all duration-300 text-left lg:order-1 ${
                  isHighlightedDonor(top2?.donorName)
                    ? 'ring-2 ring-[#6C63FF]/50'
                    : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#94A3B8]"
                />

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold tracking-wider text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      #02
                    </span>
                    <Medal className="h-4 w-4 text-[#94A3B8]" />
                  </div>

                  <div className="mt-4">
                    {top2 ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl font-bold text-[#11131D] dark:text-white leading-snug">
                            {top2.donorName}
                          </h3>
                          {isHighlightedDonor(top2.donorName) && (
                            <span className="text-xs font-semibold text-[#6C63FF] dark:text-[#A5A0FF]">
                              {isEn ? '· Just updated' : '· Mới cập nhật'}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                          {translateAffiliation(top2.affiliation)}
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-display text-lg font-bold text-[#4B5063] dark:text-[#CBD5E1]">
                          {isEn
                            ? 'Awaiting Top 2 Supporter'
                            : 'Đang chờ nhà hảo tâm Top 2'}
                        </h3>
                        <p className="mt-1 text-sm text-[#4B5063]/75 dark:text-[#9CA3B8]">
                          {isEn
                            ? 'Runner-up position is open'
                            : 'Vị trí Á quân đang rộng mở'}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="mt-5">
                    <span className="block text-xs font-medium text-[#4B5063] dark:text-[#9CA3B8]">
                      {isEn ? 'Total donated' : 'Tổng ủng hộ'}
                    </span>
                    <p className="mt-1 text-2xl font-bold text-[#11131D] dark:text-white tabular-nums">
                      {top2 ? formatVnd(top2.totalAmountVnd) : '0 ₫'}
                    </p>
                  </div>

                  {top2?.latestMessage && (
                    <p className="mt-4 line-clamp-2 text-sm italic leading-relaxed text-[#4B5063] dark:text-[#A6ADC4]">
                      “{top2.latestMessage}”
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200/75 dark:border-white/[0.08] pt-4 text-xs text-[#4B5063] dark:text-[#9CA3B8]">
                  <span className="tabular-nums">
                    {top2
                      ? isEn
                        ? `Donations: ${top2.donationsCount}`
                        : `Số lượt ủng hộ: ${top2.donationsCount} lần`
                      : isEn
                      ? 'No transactions yet'
                      : 'Chưa có giao dịch'}
                  </span>
                  <span className="font-medium text-[#4B5063] dark:text-[#CBD5E1] tabular-nums">
                    {top2 ? top2.latestReceiptCode : '—'}
                  </span>
                </div>
              </motion.article>

              {/* TOP 1: GOLD 3PX TOP BORDER — SLIGHTLY ELEVATED */}
              <motion.article
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36 }}
                whileHover={{ y: -5 }}
                data-testid="leaderboard-top-1"
                className={`relative overflow-hidden flex flex-col justify-between rounded-2xl p-6 lg:p-7 bg-white/90 dark:bg-[#0D1022]/75 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/90 dark:border-white/[0.12] hover:border-[#F59E0B]/55 dark:hover:border-[#F59E0B]/50 shadow-md dark:shadow-[0_24px_56px_-22px_rgba(245,158,11,0.16)] transition-all duration-300 text-left lg:order-2 lg:-translate-y-2 ${
                  isHighlightedDonor(top1?.donorName)
                    ? 'ring-2 ring-[#F59E0B]/60'
                    : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#F59E0B]"
                />

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold tracking-wider text-[#D97706] dark:text-[#F59E0B] tabular-nums">
                      #01
                    </span>
                    <Crown className="h-4 w-4 text-[#F59E0B]" />
                  </div>

                  <div className="mt-4">
                    {top1 ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl font-bold text-[#11131D] dark:text-white leading-snug">
                            {top1.donorName}
                          </h3>
                          {isHighlightedDonor(top1.donorName) && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] dark:text-[#FBBF24]">
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>
                                {isEn ? 'New Top 1' : 'Vừa lên Top 1'}
                              </span>
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                          {translateAffiliation(top1.affiliation)}
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-display text-lg font-bold text-[#11131D] dark:text-white">
                          {isEn
                            ? 'Awaiting First Supporter'
                            : 'Đang chờ người ủng hộ Top 1'}
                        </h3>
                        <p className="mt-1 text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                          {isEn
                            ? 'Scan the QR code to lead the Honor Roll'
                            : 'Quét mã QR ủng hộ để dẫn đầu Bảng Vinh Danh'}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="mt-5">
                    <span className="block text-xs font-medium text-[#4B5063] dark:text-[#9CA3B8]">
                      {isEn ? 'Total donated' : 'Tổng ủng hộ'}
                    </span>
                    <p className="mt-1 text-2xl font-bold text-[#11131D] dark:text-white tabular-nums">
                      {top1 ? formatVnd(top1.totalAmountVnd) : '0 ₫'}
                    </p>
                  </div>

                  {top1?.latestMessage && (
                    <p className="mt-4 line-clamp-3 text-sm italic leading-relaxed text-[#4B5063] dark:text-[#A6ADC4]">
                      “{top1.latestMessage}”
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200/75 dark:border-white/[0.08] pt-4 text-xs text-[#4B5063] dark:text-[#9CA3B8]">
                  <span className="tabular-nums">
                    {top1
                      ? isEn
                        ? `Donations: ${top1.donationsCount}`
                        : `Số lượt ủng hộ: ${top1.donationsCount} lần`
                      : isEn
                      ? 'Verified via PayOS'
                      : 'Xác thực tự động qua PayOS'}
                  </span>
                  <span className="font-medium text-[#4B5063] dark:text-[#CBD5E1] tabular-nums">
                    {top1 ? top1.latestReceiptCode : '—'}
                  </span>
                </div>
              </motion.article>

              {/* TOP 3: BRONZE 3PX TOP BORDER */}
              <motion.article
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.1 }}
                whileHover={{ y: -4 }}
                data-testid="leaderboard-top-3"
                className={`relative overflow-hidden flex flex-col justify-between rounded-2xl p-6 lg:p-7 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#D97706]/50 dark:hover:border-[#D97706]/45 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] transition-all duration-300 text-left lg:order-3 ${
                  isHighlightedDonor(top3?.donorName)
                    ? 'ring-2 ring-[#6C63FF]/50'
                    : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#D97706]"
                />

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold tracking-wider text-[#B45309] dark:text-[#D97706] tabular-nums">
                      #03
                    </span>
                    <Award className="h-4 w-4 text-[#D97706]" />
                  </div>

                  <div className="mt-4">
                    {top3 ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-xl font-bold text-[#11131D] dark:text-white leading-snug">
                            {top3.donorName}
                          </h3>
                          {isHighlightedDonor(top3.donorName) && (
                            <span className="text-xs font-semibold text-[#6C63FF] dark:text-[#A5A0FF]">
                              {isEn ? '· Just updated' : '· Mới cập nhật'}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                          {translateAffiliation(top3.affiliation)}
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-display text-lg font-bold text-[#4B5063] dark:text-[#CBD5E1]">
                          {isEn
                            ? 'Awaiting Top 3 Supporter'
                            : 'Đang chờ nhà hảo tâm Top 3'}
                        </h3>
                        <p className="mt-1 text-sm text-[#4B5063]/75 dark:text-[#9CA3B8]">
                          {isEn
                            ? 'Third-place position is open'
                            : 'Vị trí Quý quân đang rộng mở'}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="mt-5">
                    <span className="block text-xs font-medium text-[#4B5063] dark:text-[#9CA3B8]">
                      {isEn ? 'Total donated' : 'Tổng ủng hộ'}
                    </span>
                    <p className="mt-1 text-2xl font-bold text-[#11131D] dark:text-white tabular-nums">
                      {top3 ? formatVnd(top3.totalAmountVnd) : '0 ₫'}
                    </p>
                  </div>

                  {top3?.latestMessage && (
                    <p className="mt-4 line-clamp-2 text-sm italic leading-relaxed text-[#4B5063] dark:text-[#A6ADC4]">
                      “{top3.latestMessage}”
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-200/75 dark:border-white/[0.08] pt-4 text-xs text-[#4B5063] dark:text-[#9CA3B8]">
                  <span className="tabular-nums">
                    {top3
                      ? isEn
                        ? `Donations: ${top3.donationsCount}`
                        : `Số lượt ủng hộ: ${top3.donationsCount} lần`
                      : isEn
                      ? 'No transactions yet'
                      : 'Chưa có giao dịch'}
                  </span>
                  <span className="font-medium text-[#4B5063] dark:text-[#CBD5E1] tabular-nums">
                    {top3 ? top3.latestReceiptCode : '—'}
                  </span>
                </div>
              </motion.article>
            </div>

            {/* NÚT BẤM "HIỆN TẤT CẢ CÁC TOP" */}
            <div className="mt-10 flex flex-col items-center">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                id="toggle-all-ranks-btn"
                onClick={() => setShowAllRanks((prev) => !prev)}
                className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/80 dark:border-white/[0.1] bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md px-7 py-3.5 text-sm font-semibold text-[#6C63FF] dark:text-[#C4B5FD] shadow-sm transition-all hover:border-[#6C63FF]/50 dark:hover:border-[#8B85FF]/50 hover:bg-[#6C63FF]/5 dark:hover:bg-[#7C73FF]/15 cursor-pointer whitespace-nowrap tabular-nums"
              >
                <span>
                  {showAllRanks
                    ? isEn
                      ? 'Hide lower rankings'
                      : 'Thu gọn danh sách các Top dưới'
                    : allRanked.length > 3
                    ? isEn
                      ? `Show all rankings (View ${allRanked.length - 3} more supporters)`
                      : `Hiện tất cả các Top (Xem thêm ${allRanked.length - 3} nhà hảo tâm)`
                    : isEn
                    ? 'Show all rankings'
                    : 'Hiện tất cả các Top'}
                </span>
                {showAllRanks ? (
                  <ChevronUp className="h-4 w-4 text-[#6C63FF] dark:text-[#A5A0FF]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#6C63FF] dark:text-[#A5A0FF]" />
                )}
              </motion.button>
            </div>

            {/* DANH SÁCH CÁC TOP DƯỚI (TOP 4 TRỞ ĐI - HIỆN KHI BẤM NÚT) */}
            <AnimatePresence>
              {showAllRanks && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  data-testid="lower-ranks-container"
                  className="mt-8 w-full overflow-hidden rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm text-left"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.08] px-6 py-5 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#11131D] dark:text-white">
                        {isEn
                          ? 'Full Leaderboard Rankings (From Top #04)'
                          : 'Danh Sách Toàn Bộ Bảng Xếp Hạng (Từ Top #04)'}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#4B5063] dark:text-[#A6ADC4]">
                        {isEn
                          ? 'Aggregated verified donations ordered by total contribution'
                          : 'Tổng hợp các lượt ủng hộ đã thanh toán thành công theo thứ tự số tiền đóng góp'}
                      </p>
                    </div>

                    {allRanked.length > 3 && (
                      <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5063]/60 dark:text-[#9CA3B8]" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={
                            isEn
                              ? 'Search supporter name...'
                              : 'Tìm tên người ủng hộ...'
                          }
                          aria-label={
                            isEn
                              ? 'Search supporter name in leaderboard'
                              : 'Tìm tên người ủng hộ trong bảng xếp hạng'
                          }
                          className="w-full rounded-full border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] py-2 pl-10 pr-4 text-xs text-[#11131D] dark:text-white placeholder-[#4B5063]/60 dark:placeholder-[#9CA3B8]/60 focus:border-[#6C63FF] dark:focus:border-[#8B85FF] focus:bg-white dark:focus:bg-[#080A15]/75 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {lowerRanks.length === 0 ? (
                    <div className="px-6 py-10 text-center text-sm text-[#4B5063] dark:text-[#A6ADC4]">
                      {allRanked.length <= 3
                        ? isEn
                          ? 'No supporters in ranks #04 and below yet.'
                          : 'Hiện chưa có nhà hảo tâm ở các hạng từ #04 trở xuống.'
                        : isEn
                        ? 'No matching supporters found.'
                        : 'Không tìm thấy nhà hảo tâm phù hợp với từ khóa tìm kiếm.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200/75 dark:divide-white/[0.08]">
                      {lowerRanks.map((row) => {
                        const isJustUpdated = isHighlightedDonor(row.donorName);
                        return (
                          <div
                            key={`${row.rank}_${row.donorName}`}
                            className={`flex flex-col justify-between gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-center ${
                              isJustUpdated
                                ? 'bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18'
                                : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.035]'
                            }`}
                          >
                            <div className="flex items-start gap-4 sm:items-center">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/80 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] text-xs font-bold text-[#6C63FF] dark:text-[#C4B5FD] tabular-nums">
                                #{String(row.rank).padStart(2, '0')}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-[#11131D] dark:text-white">
                                    {row.donorName}
                                  </span>
                                  {isJustUpdated && (
                                    <span className="text-xs font-semibold text-[#6C63FF] dark:text-[#A5A0FF]">
                                      {isEn
                                        ? '· Just verified'
                                        : '· Vừa thanh toán thành công'}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-[#4B5063] dark:text-[#A6ADC4]">
                                  {translateAffiliation(row.affiliation)}
                                </p>
                                {row.latestMessage && (
                                  <p className="mt-1 text-xs italic text-[#4B5063] dark:text-[#CBD5E1]">
                                    “{row.latestMessage}”
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-4 pl-13 sm:justify-end sm:pl-0">
                              <span className="text-xs text-[#4B5063]/75 dark:text-[#9CA3B8] tabular-nums">
                                {row.latestReceiptCode}
                              </span>
                              <span className="text-base font-bold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums">
                                {formatVnd(row.totalAmountVnd)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </section>

      {/* LỜI NHẮN GỬI TỪ NGƯỜI ỦNG HỘ THỰC TẾ — ALIGNED TO MAX-W-7XL */}
      <section
        id="donor-messages-section"
        className="scroll-mt-24 border-t border-slate-200/80 dark:border-white/[0.08] py-16 lg:py-20 text-left"
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#6C63FF] dark:text-[#A5A0FF]">
              <MessageSquareHeart className="h-4 w-4" />
              <span>
                {isEn ? 'Verified Supporter Wishes' : 'Lời Nhắn Gửi Thực Tế'}
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.025em] text-[#11131D] dark:text-white sm:text-3xl leading-[1.18]">
              {isEn ? 'Community Wishes for ' : 'Lời Chúc Từ '}
              <span className="cosmic-gradient-text">
                {isEn ? 'BWAN CLUB' : 'Cộng Đồng Ủng Hộ'}
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
            {onAttachWishToDonor && (
              <motion.button
                type="button"
                data-testid="toggle-attach-wish-btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setShowWishForm((prev) => !prev);
                  setWishFeedback(null);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#6C63FF]/30 dark:border-[#8B85FF]/35 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#6C63FF] dark:text-[#C4B5FD] hover:bg-[#6C63FF]/10 dark:hover:bg-[#7C73FF]/18 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquareHeart className="h-4 w-4" />
                <span>
                  {isEn
                    ? 'Add Wish for Completed Donation'
                    : 'Bổ sung lời chúc đã donate'}
                </span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onScrollToDonate}
              className="inline-flex items-center gap-2 rounded-full google-one-chem-btn px-5 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <span>
                {isEn
                  ? 'Send a Wish & Donate Now'
                  : 'Gửi lời nhắn & Ủng hộ ngay'}
              </span>
            </motion.button>
          </div>
        </div>

        {/* Khung bổ sung lời chúc cho người đã donate trên bảng xếp hạng */}
        <AnimatePresence>
          {showWishForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleWishSubmit}
              className="mt-6 overflow-hidden rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-[#6C63FF]/30 dark:border-[#8B85FF]/35 p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#11131D] dark:text-white">
                    {isEn
                      ? 'Attach or Update Your Wish on the Leaderboard'
                      : 'Gửi / Cập nhật Lời Chúc cho giao dịch đã ủng hộ'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4B5063] dark:text-[#A6ADC4]">
                    {isEn
                      ? 'Verify your completed PAID transaction using your Receipt/Order Code (one-time attachment per order).'
                      : 'Xác thực giao dịch đã thanh toán (PAID) bằng Mã biên lai / Mã đơn (mỗi giao dịch chỉ gắn lời chúc 1 lần để chống mạo danh).'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="wish-order-code"
                    className="block text-xs font-semibold text-[#11131D] dark:text-white"
                  >
                    {isEn ? 'Receipt / Order Code *' : 'Mã biên lai / Mã đơn *'}
                  </label>
                  <input
                    id="wish-order-code"
                    data-testid="attach-wish-order-input"
                    type="text"
                    maxLength={40}
                    value={wishOrderCode}
                    onChange={(e) => setWishOrderCode(e.target.value)}
                    placeholder={isEn ? 'e.g., ORD-123456' : 'VD: ORD-123456'}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#11131D] dark:text-white placeholder-[#4B5063]/60 dark:placeholder-[#9CA3B8]/60 focus:border-[#6C63FF] dark:focus:border-[#8B85FF] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wish-donor-name"
                    className="block text-xs font-semibold text-[#11131D] dark:text-white"
                  >
                    {isEn
                      ? 'Your Name on Leaderboard *'
                      : 'Tên trên Bảng xếp hạng *'}
                  </label>
                  <input
                    id="wish-donor-name"
                    data-testid="attach-wish-name-input"
                    type="text"
                    maxLength={60}
                    value={wishDonorName}
                    onChange={(e) => setWishDonorName(e.target.value)}
                    placeholder={
                      top1?.donorName
                        ? `${isEn ? 'e.g.,' : 'VD:'} ${top1.donorName}`
                        : isEn
                        ? 'Enter your name'
                        : 'Nhập tên của bạn'
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#11131D] dark:text-white placeholder-[#4B5063]/60 dark:placeholder-[#9CA3B8]/60 focus:border-[#6C63FF] dark:focus:border-[#8B85FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wish-affiliation"
                    className="block text-xs font-semibold text-[#11131D] dark:text-white"
                  >
                    {isEn
                      ? 'Division / Cohort (Optional)'
                      : 'Phân ban / Khóa (Tùy chọn)'}
                  </label>
                  <input
                    id="wish-affiliation"
                    type="text"
                    maxLength={80}
                    value={wishAffiliation}
                    onChange={(e) => setWishAffiliation(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g., BWAN Gen 6'
                        : 'VD: Thành viên BWAN Gen 6'
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#11131D] dark:text-white placeholder-[#4B5063]/60 dark:placeholder-[#9CA3B8]/60 focus:border-[#6C63FF] dark:focus:border-[#8B85FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wish-message-input"
                    className="block text-xs font-semibold text-[#11131D] dark:text-white"
                  >
                    {isEn ? 'Wish for BWAN CLUB *' : 'Lời chúc gửi BWAN CLUB *'}
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="wish-message-input"
                      data-testid="attach-wish-message-input"
                      type="text"
                      maxLength={220}
                      value={wishText}
                      onChange={(e) => setWishText(e.target.value)}
                      placeholder={
                        isEn
                          ? 'Write your wish here...'
                          : 'Nhập lời chúc của bạn...'
                      }
                      className="w-full rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/85 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#11131D] dark:text-white placeholder-[#4B5063]/60 dark:placeholder-[#9CA3B8]/60 focus:border-[#6C63FF] dark:focus:border-[#8B85FF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      data-testid="submit-attach-wish-btn"
                      disabled={isSubmittingWish}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#6C63FF] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#564CE8] disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{isEn ? 'Post Wish' : 'Gửi lời chúc'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {wishFeedback && (
                <div
                  role="status"
                  className={`mt-3.5 flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                    wishFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/35'
                  }`}
                >
                  {wishFeedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{wishFeedback.text}</span>
                </div>
              )}
            </motion.form>
          )}
        </AnimatePresence>

        {donorMessages.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] shadow-sm px-6 py-10 sm:py-12 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6C63FF]/10 dark:bg-[#7C73FF]/18 border border-[#6C63FF]/20 dark:border-[#8B85FF]/30 text-[#6C63FF] dark:text-[#C4B5FD]">
              <MessageSquareHeart className="h-5 w-5" />
            </span>
            <p className="mt-3.5 font-display text-base font-bold text-[#11131D] dark:text-white">
              {isEn ? 'No donation wishes yet' : 'Chưa có lời nhắn quyên góp nào'}
            </p>
            <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-[#4B5063] dark:text-[#A6ADC4]">
              {isEn
                ? 'Supporters’ wishes will automatically appear here as soon as their QR payment is completed, or you can click "Add Wish for Completed Donation" above.'
                : 'Các lời chúc thực tế của người ủng hộ sẽ tự động xuất hiện tại đây ngay sau khi hoàn tất quét mã QR thanh toán, hoặc bấm “Bổ sung lời chúc đã donate” ở trên.'}
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {donorMessages.map((record) => {
              const dateStr = record.timestampIso
                .slice(0, 10)
                .split('-')
                .reverse()
                .join('/');
              return (
                <motion.article
                  key={record.id}
                  whileHover={{ y: -4 }}
                  data-testid="donor-wish-card"
                  className="flex flex-col justify-between rounded-2xl p-6 bg-white/85 dark:bg-[#0D1022]/65 backdrop-blur-sm dark:backdrop-blur-md border border-slate-200/80 dark:border-white/[0.08] hover:border-[#6C63FF]/40 dark:hover:border-[#8B85FF]/40 shadow-sm dark:shadow-[0_18px_46px_-24px_rgba(0,0,0,0.75)] transition-all duration-300"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#4B5063] dark:text-[#9CA3B8] tabular-nums">
                      <span className="font-semibold text-[#6C63FF] dark:text-[#A5A0FF]">
                        {record.verifiedReceiptCode}
                      </span>
                      <span>{dateStr}</span>
                    </div>
                    <blockquote className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-[#11131D]/90 dark:text-[#E2E8F0]">
                      “{record.message}”
                    </blockquote>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/75 dark:border-white/[0.08] pt-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#11131D] dark:text-white">
                        {record.isAnonymous
                          ? isEn
                            ? 'Anonymous Supporter'
                            : 'Nhà Hảo Tâm Ẩn Danh'
                          : record.name}
                      </p>
                      <p className="truncate text-xs text-[#4B5063] dark:text-[#9CA3B8]">
                        {translateAffiliation(record.affiliation)}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#6C63FF] dark:text-[#A5A0FF] tabular-nums whitespace-nowrap shrink-0">
                      {record.amountVnd > 0
                        ? formatVnd(record.amountVnd)
                        : isEn
                        ? 'Verified Supporter'
                        : 'Đã ủng hộ CLB'}
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
