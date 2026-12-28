import React, { useState } from 'react';
import {
  FlaskConical,
  Link2,
  Check,
  Maximize2,
  Minimize2,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { AppLanguage } from './Navbar';
import { enterStyle } from '../utils/useScrollEnterObserver';

interface VirtualLabPageProps {
  lang: AppLanguage;
}

export const VirtualLabPage: React.FC<VirtualLabPageProps> = ({ lang }) => {
  const isEn = lang === 'en';
  const [copiedLink, setCopiedLink] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCopyLink = () => {
    const url = `${window.location.origin}/lab-ao`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  return (
    <section
      data-testid="virtual-lab-page"
      className="pt-8 sm:pt-10 pb-6 transition-colors duration-300"
    >
      <div
        className={`${
          isExpanded ? 'max-w-[96%]' : 'max-w-7xl'
        } mx-auto px-6 space-y-6 transition-all duration-300`}
      >
        <div
          data-enter="scale"
          style={enterStyle(0)}
          className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-5 sm:p-7 space-y-6 shadow-sm"
        >
          {/* Top Control Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-200 dark:border-white/10">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
                  <FlaskConical className="w-4 h-4" />
                  <span>
                    BWAN CLUB · BWAN BIT LAB · 3D INTERACTIVE CHEMISTRY BENCH
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isEn
                      ? 'Preview · More features updating soon'
                      : 'Đang phát triển · Một số tính năng sẽ được cập nhật sau'}
                  </span>
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
                {isEn
                  ? 'BWAN BIT LAB — Freeplay 3D & Quantitative Chemistry Lab'
                  : 'BWAN BIT LAB — Phòng Thí Nghiệm Hóa Học Ảo 3D & Định Lượng'}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed max-w-4xl">
                {isEn
                  ? '72 chemicals & materials · 120 reaction rules + general aqueous equilibrium solver (llnl.dat) · Physical pouring, heating, filtration, flame tests, alkali-metal pops, and a 10-experiment Quantitative Lab.'
                  : '72 hóa chất & vật liệu · 120 quy tắc phản ứng kết hợp bộ giải cân bằng tổng quát (llnl.dat) · Rót nghiêng vật lý, gia nhiệt, kết tinh, lọc, thử màu ngọn lửa, đốt nổ H₂/Na/K và Phòng định lượng 10 bài thí nghiệm.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-white/12 text-sm font-semibold text-[#11131D] dark:text-white hover:border-[#6C63FF] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
                    <span className="text-[#047857] dark:text-emerald-400">
                      {isEn ? 'Link copied' : 'Đã sao chép'}
                    </span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 text-[#6C63FF] dark:text-[#8B85FF]" />
                    <span>{isEn ? 'Copy link' : 'Sao chép liên kết'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] dark:text-[#8B85FF] hover:bg-[#6C63FF] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {isExpanded ? (
                  <>
                    <Minimize2 className="w-4 h-4" />
                    <span>{isEn ? 'Collapse lab' : 'Thu gọn khung Lab'}</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4" />
                    <span>{isEn ? 'Expand lab' : 'Mở rộng khung Lab'}</span>
                  </>
                )}
              </button>

              <a
                href="/bwan-bit-lab/index.html"
                data-testid="open-standalone-bit-lab-link"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6C63FF] hover:bg-[#564CE8] text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>{isEn ? 'Open fullscreen' : 'Mở toàn màn hình'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Embedded BWAN BIT LAB Application */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 bg-[#060924] shadow-lg">
            <iframe
              src="/bwan-bit-lab/index.html"
              title="BWAN BIT LAB — Phòng thí nghiệm hóa học ảo 3D"
              allow="fullscreen"
              className={`w-full border-0 block transition-all duration-300 ${
                isExpanded ? 'h-[88vh] min-h-[760px]' : 'h-[760px]'
              }`}
            />
          </div>

          {/* Quick Guide & Upcoming Updates Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-slate-200 dark:border-white/10">
            <div className="pt-3">
              <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                {isEn
                  ? '01 · FREEPLAY 3D WORKBENCH'
                  : '01 · BÀN THÍ NGHIỆM 3D TỰ DO'}
              </span>
              <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                {isEn
                  ? 'Click or drag chemicals and glassware from the left/right drawers. Open caps, tilt to pour, mount flasks on hotplates or ice baths, filter precipitates, or drag the lighter to ignite H₂ and ethanol.'
                  : 'Bấm đặt nhanh hoặc kéo hóa chất, dụng cụ từ hai kho mép trái/phải. Mở nắp, nghiêng rót vật lý, đặt cốc lên bếp điện hoặc bể nước đá, lọc kết tủa và dùng bật lửa thử nổ H₂, đốt cồn, thử màu ngọn lửa.'}
              </p>
            </div>

            <div className="pt-3">
              <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                {isEn
                  ? '02 · QUANTITATIVE LAB (10 MODULES)'
                  : '02 · PHÒNG ĐỊNH LƯỢNG (10 BÀI MẪU)'}
              </span>
              <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                {isEn
                  ? 'Open “☰ More → Quantitative lab” for step-by-step titration, H₂ gas kinetics, gravimetric precipitation, calorimetry, CIE flame spectra, electrochemistry, NO₂ equilibrium, phase changes, catalysis, and evaporation crystallisation.'
                  : 'Mở “☰ Thêm → Phòng định lượng” để thực hành chuẩn độ, thu khí H₂, lọc sấy kết tủa, nhiệt lượng kế, phổ ngọn lửa, điện hóa, cân bằng NO₂, chuyển pha, xúc tác enzyme và cô cạn kết tinh với xuất CSV.'}
              </p>
            </div>

            <div className="pt-3">
              <span className="font-chem text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                {isEn
                  ? '03 · UPCOMING UPDATES'
                  : '03 · TÍNH NĂNG SẼ CẬP NHẬT SAU'}
              </span>
              <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                {isEn
                  ? 'This is an active flagship BWAN project. Extended organic synthesis, fractional distillation, liquid–liquid extraction, custom sound effects, and guided lab assignments will roll out in future updates.'
                  : 'Đây là phiên bản nền tảng đầu tiên của dự án Lab ảo BWAN. Các tính năng mở rộng như tổng hợp hữu cơ, chưng cất phân đoạn, chiết lỏng–lỏng, âm thanh thí nghiệm và bài tập có chấm điểm sẽ tiếp tục được cập nhật sau.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
