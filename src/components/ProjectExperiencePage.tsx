import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  FlaskConical,
  Sparkles,
  CheckCircle2,
  Atom,
  Flame,
  Gift,
  Compass,
  Box,
  PenTool,
  Link2,
  Check,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { ClubProjectItem } from '../utils/chemistryEngine';
import { AppLanguage } from './Navbar';

interface ProjectExperiencePageProps {
  project: ClubProjectItem;
  onBackToProjects: () => void;
  lang: AppLanguage;
  standaloneFullscreen?: boolean;
}

const LAB_TOUR_SIMULATIONS = [
  {
    id: 'lab-1',
    title:
      'Lab Tour I (15/11/2026): Chuẩn Độ Oxy Hóa – Khử & Sắc Màu Ion Kim Loại Chuyển Tiếp',
    titleEn:
      'Lab Tour I (15/11/2026): Redox Titration & Transition Metal Ion Colors',
    equation: '5Fe²⁺ + MnO₄⁻ + 8H⁺ → 5Fe³⁺ + Mn²⁺ + 4H₂O',
    colorTransition:
      'Không màu / Lục nhạt → Hồng tím bền (Điểm tương đương chuẩn độ)',
    colorTransitionEn:
      'Colorless / Pale Green → Persistent Pink-Violet (Equivalence Point)',
    observation:
      'Khi nhỏ từng giọt dung dịch KMnO₄ 0.02M từ buret xuống bình tam giác chứa FeSO₄ trong môi trường H₂SO₄ loãng, màu tím của MnO₄⁻ mất đi tức thì do bị khử thành Mn²⁺. Tại đúng điểm tương đương, chỉ 1 giọt dư KMnO₄ làm dung dịch chuyển sang sắc hồng nhạt bền trong 30 giây.',
    observationEn:
      'As 0.02M KMnO₄ is added drop by drop from the burette into the Erlenmeyer flask containing acidified FeSO₄, the deep purple permanganate color disappears immediately as MnO₄⁻ is reduced to Mn²⁺. At the exact equivalence point, a single excess drop turns the solution a persistent pale pink for 30 seconds.',
    safetyTip:
      'Sử dụng kính bảo hộ phòng Lab THPT Chuyên Lê Quý Đôn, đọc vạch mặt khum trên đối với dung dịch KMnO₄ sẫm màu.',
    safetyTipEn:
      'Wear safety goggles in the Le Quy Don Lab and read the upper meniscus for dark KMnO₄ solutions.',
  },
  {
    id: 'lab-2',
    title:
      'Lab Tour II (17/01/2027): Phản Ứng Đồng Hồ Iốt (Iodine Clock Reaction) — Động Hóa học',
    titleEn:
      'Lab Tour II (17/01/2027): Iodine Clock Reaction — Chemical Kinetics',
    equation: 'H₂O₂ + 2I⁻ + 2H⁺ → I₂ + 2H₂O (Kết hợp S₂O₃²⁻ & Hồ tinh bột)',
    colorTransition:
      'Trong suốt hoàn toàn → Đổi màu Xanh Đen đột ngột sau đúng Δt giây',
    colorTransitionEn:
      'Crystal Clear → Sudden Deep Blue-Black Flash after Δt seconds',
    observation:
      'Dung dịch giữ trạng thái trong suốt hoàn toàn trong suốt thời gian ion Thiosulfate (S₂O₃²⁻) tiêu thụ I₂ vừa sinh ra. Ngay tại khoảnh khắc S₂O₃²⁻ vừa hết, phân tử I₂ tự do lập tức tạo phức bao với Amylose trong tinh bột, làm toàn bộ cốc phản ứng chuyển sang màu xanh tím sẫm chỉ trong chớp mắt!',
    observationEn:
      'The solution remains completely colorless while thiosulfate ions (S₂O₃²⁻) consume the generated iodine (I₂). The instant S₂O₃²⁻ is depleted, free I₂ forms a starch-amylose inclusion complex, turning the entire beaker deep blue-black in the blink of an eye!',
    safetyTip:
      'Bấm đồng hồ bấm giây chính xác khi trộn 2 cốc dung dịch để vẽ đồ thị tốc độ phản ứng theo nồng độ.',
    safetyTipEn:
      'Start the stopwatch immediately upon mixing the two solutions to plot reaction rate vs. concentration.',
  },
  {
    id: 'lab-3',
    title:
      'Lab Tour III & WORKSHOP GEN 6 (04–05/2027): Nuôi Đơn Tinh Thể & Hóa Phát Quang Luminol',
    titleEn:
      'Lab Tour III & GEN 6 WORKSHOP (04–05/2027): Single-Crystal Growth & Luminol Chemiluminescence',
    equation:
      'C₈H₇N₃O₂ (Luminol) + H₂O₂ —([Fe(CN)₆]³⁻)→ 3-APA* → 3-APA + hν (425 nm)',
    colorTransition:
      'Dung dịch trong bóng tối → Phát ánh sáng Xanh Lam lạnh (Chemiluminescence)',
    colorTransitionEn:
      'Dark Solution → Cool Blue Glow Emission (Chemiluminescence at 425 nm)',
    observation:
      'Năng lượng hóa học giải phóng từ quá trình oxy hóa Luminol không tỏa ra dưới dạng nhiệt mà chuyển thẳng thành photon ánh sáng bước sóng 425 nm, tạo nên hiệu ứng dòng chảy phát quang rực rỡ trong phòng tối.',
    observationEn:
      'Chemical energy released during Luminol oxidation is emitted directly as 425 nm light photons rather than heat, producing a vivid glowing blue stream in the dark lab.',
    safetyTip:
      'Thực hiện trong khu vực chắn sáng của phòng Lab dưới sự hướng dẫn của Ban Nội Dung Gen 6.',
    safetyTipEn:
      'Conducted in the darkened lab zone under the supervision of the Gen 6 Content Division.',
  },
];

const VALENTINE_CHEM_PRODUCTS = [
  {
    id: 'val-1',
    name: 'Nến Thơm Tinh Dầu Ester Tự Nhiên (Isoamyl Acetate & Linalool)',
    nameEn:
      'Natural Ester Essential Oil Scented Candle (Isoamyl Acetate & Linalool)',
    formula: 'CH₃COOCH₂CH₂CH(CH₃)₂ · C₁₀H₁₈O',
    highlight:
      'Phối hương tầng đầu – tầng giữa – tầng cuối theo nhiệt độ nóng chảy sáp đậu nành',
    highlightEn:
      'Top, heart, and base fragrance notes balanced with soy wax melting point',
    detail:
      'Ứng dụng nguyên lý áp suất hơi bão hòa và điểm chớp cháy của các hợp chất Ester và Terpene tự nhiên để tỏa hương dịu nhẹ, an toàn trong không gian học tập.',
    detailEn:
      'Applies vapor pressure and flash-point principles of natural esters and terpenes for a gentle, safe aroma in study spaces.',
  },
  {
    id: 'val-2',
    name: 'Bộ Kit Nuôi Tinh Thể CuSO₄·5H₂O & Phèn Nhôm KAl(SO₄)₂·12H₂O',
    nameEn: 'CuSO₄·5H₂O & Alum KAl(SO₄)₂·12H₂O Crystal Growing Kit',
    formula: '[Cu(H₂O)₄]SO₄·H₂O (Triclinic Sapphire-Blue Crystal System)',
    highlight:
      'Tự tay nuôi đơn tinh thể bát diện & tam tà từ dung dịch quá bão hòa',
    highlightEn:
      'Grow octahedral and triclinic single crystals from supersaturated solutions',
    detail:
      'Kèm cẩm nang giải thích đường cong độ tan theo nhiệt độ và kỹ thuật treo mầm tinh thể do Ban Nội Dung & Ban Kỹ Thuật BWAN CLUB biên soạn.',
    detailEn:
      'Includes a solubility-curve handbook and seed-crystal suspension guide authored by BWAN CLUB Content & Technical Divisions.',
  },
  {
    id: 'val-3',
    name: 'Thiệp Hóa học Đổi Màu Nhiệt Sắc (Thermochromic & Phức Chất Cobalt)',
    nameEn: 'Thermochromic Color-Changing Chemistry Card (Cobalt Complex)',
    formula: '[Co(H₂O)₆]²⁺ (Soft Pink) ⇌ [CoCl₄]²⁻ (Deep Ocean Blue) + 6H₂O',
    highlight:
      'Đổi màu tức thì khi chạm tay hoặc hơ nhẹ ấm, hiện thông điệp ẩn mùa Valentine',
    highlightEn:
      'Changes color on warm touch to reveal hidden Valentine messages',
    detail:
      'Dựa trên nguyên lý chuyển dịch cân bằng Le Chatelier của phức chất kim loại chuyển tiếp theo nhiệt độ và độ ẩm.',
    detailEn:
      'Based on Le Chatelier’s equilibrium shift of transition metal coordination complexes with temperature and humidity.',
  },
];

export const ProjectExperiencePage: React.FC<ProjectExperiencePageProps> = ({
  project,
  onBackToProjects,
  lang,
  standaloneFullscreen = false,
}) => {
  const isEn = lang === 'en';
  const displayTitle = isEn && project.titleEn ? project.titleEn : project.title;
  const displaySummary =
    isEn && project.summaryEn ? project.summaryEn : project.summary;
  const displayTheme =
    isEn && project.chemicalThemeEn
      ? project.chemicalThemeEn
      : project.chemicalTheme;
  const displayMetric =
    isEn && project.highlightMetricEn
      ? project.highlightMetricEn
      : project.highlightMetric;

  // Interactive state for Project 03: Lab Tour Reaction Simulator
  const [activeLabIdx, setActiveLabIdx] = useState(0);
  const [reactionTriggered, setReactionTriggered] = useState(false);

  // Interactive state for Project 04: Valentine Chemistry Collection
  const [selectedProductIdx, setSelectedProductIdx] = useState(0);

  // Interactive state for Project 01 & Project 02 frame expansion & link copying
  const [copiedProjectLink, setCopiedProjectLink] = useState(false);
  const [isStudioExpanded, setIsStudioExpanded] = useState(false);

  const handleCopyCurrentProjectLink = () => {
    const url = `${window.location.origin}/du-an/${project.slug}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedProjectLink(true);
    window.setTimeout(() => setCopiedProjectLink(false), 2200);
  };

  const isExpandableProject =
    project.slug === 'giai-ma-18-nguyen-to-nhan-cach' ||
    project.slug === '3d-molecular-studio' ||
    project.slug === 'bwan-draw';

  if (
    standaloneFullscreen &&
    project.slug === 'giai-ma-18-nguyen-to-nhan-cach'
  ) {
    return (
      <div
        data-testid="experience-18-elements"
        className="w-full h-screen bg-[#0D0B18] overflow-hidden"
      >
        <iframe
          src="/18-nguyen-to-nhan-cach.html"
          title="Which Element Are You? — BWAN Gen 6"
          className="w-full h-screen border-0 block"
        />
      </div>
    );
  }

  return (
    <section
      data-testid="project-experience-page"
      className="pt-8 sm:pt-10 pb-0 transition-colors duration-300"
    >
      <div
        className={`${
          isExpandableProject && isStudioExpanded
            ? 'max-w-[96vw]'
            : 'max-w-6xl'
        } mx-auto px-6 space-y-6 transition-all duration-300`}
      >
        {/* Top Navigation Bar back to Projects list */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10">
          <button
            type="button"
            onClick={onBackToProjects}
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#6C63FF] dark:hover:text-[#8B85FF] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#6C63FF] dark:text-[#8B85FF] transition-transform group-hover:-translate-x-0.5" />
            <span>
              {lang === 'vi'
                ? 'Quay lại danh sách Dự án'
                : 'Back to All Projects'}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF]">
              {project.code}
            </span>
            <span
              aria-hidden="true"
              className="text-slate-300 dark:text-white/25"
            >
              ·
            </span>
            <span className="text-sm font-medium text-[#4B5063] dark:text-[#A6ADC4] tabular-nums">
              {project.semester}
            </span>
            {!isExpandableProject && (
              <>
                <span
                  aria-hidden="true"
                  className="text-slate-300 dark:text-white/25"
                >
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleCopyCurrentProjectLink}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4B5063] dark:text-[#A6ADC4] hover:text-[#6C63FF] dark:hover:text-[#8B85FF] transition-colors cursor-pointer"
                >
                  {copiedProjectLink ? (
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
              </>
            )}
          </div>
        </div>

        {/* CASE 1 (DỰ ÁN SỐ 1): PROJECT "BẠN LÀ NGUYÊN TỐ NÀO?" — 100% UNTOUCHED ORIGINAL SOURCE CODE */}
        {project.slug === 'giai-ma-18-nguyen-to-nhan-cach' ? (
          <div
            data-testid="experience-18-elements"
            className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-5 sm:p-7 space-y-6"
          >
            {/* Project 1 Top Control Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-200 dark:border-white/10">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
                  <Atom className="w-4 h-4" />
                  <span>
                    {isEn
                      ? 'BWAN GEN 6 · 18 PERSONALITY ELEMENTS'
                      : 'BWAN GEN 6 · 18 NGUYÊN TỐ NHÂN CÁCH'}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
                  {displayTitle}
                </h1>
                <p className="text-sm sm:text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'The original 18 Personality Elements Decoding System of BWAN CLUB Gen 6: 15 questions across 5 dimensions (Personality, Thinking, Teamwork, Pressure Handling, Creative Style), element compatibility, and PNG card export.'
                    : 'Hệ thống giải mã 18 Nguyên tố Nhân cách nguyên bản của BWAN CLUB Gen 6: 15 câu hỏi qua 5 chiều sâu (Tính cách, Tư duy, Làm việc nhóm, Xử lý áp lực, Phong cách sáng tạo), đo độ hợp nguyên tố & xuất thẻ PNG.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCurrentProjectLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-white/12 text-sm font-semibold text-[#11131D] dark:text-white hover:border-[#6C63FF] transition-colors cursor-pointer"
                >
                  {copiedProjectLink ? (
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
                  onClick={() => setIsStudioExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] dark:text-[#8B85FF] hover:bg-[#6C63FF] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isStudioExpanded ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      <span>{isEn ? 'Collapse frame' : 'Thu gọn khung'}</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span>{isEn ? 'Expand frame' : 'Mở rộng khung'}</span>
                    </>
                  )}
                </button>

                <a
                  href="/18-nguyen-to-nhan-cach.html"
                  data-testid="open-standalone-18-elements-btn"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6C63FF] hover:bg-[#564CE8] text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <span>
                    {isEn ? 'Open fullscreen' : 'Mở toàn màn hình'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* 100% Untouched Original HTML Application Embedded */}
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 bg-[#0D0B18] shadow-lg">
              <iframe
                src="/18-nguyen-to-nhan-cach.html"
                title="Which Element Are You? — BWAN Gen 6"
                className={`w-full border-0 transition-all duration-300 ${
                  isStudioExpanded ? 'h-[92vh] min-h-[860px]' : 'h-[860px]'
                }`}
              />
            </div>
          </div>
        ) : project.slug === '3d-molecular-studio' ? (
          /* CASE 2 (DỰ ÁN SỐ 2): BWAN 3D ORGANIC MOLECULAR STUDIO */
          <div
            data-testid="experience-3d-molecular-studio"
            className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-5 sm:p-7 space-y-6"
          >
            {/* Studio Top Control Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-200 dark:border-white/10">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
                  <Box className="w-4 h-4" />
                  <span>
                    BWAN CLUB · 3D ORGANIC MOLECULAR STUDIO · WEBGL THREE.JS
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
                  {displayTitle}
                </h1>
                <p className="text-sm sm:text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Free 360° Quaternion rotation · 25+ organic molecules & coordination complexes · Live cloud lookup via PubChem 3D, NIH Cactus, RCSB PDB & ChEMBL · Measure bond lengths (Å), bond angles (°), and sp/sp²/sp³ hybridization.'
                    : 'Xoay tự do 360° Quaternion · 25+ phân tử hữu cơ & phức chất sinh học · Tra cứu trực tuyến PubChem 3D, NIH Cactus, RCSB PDB & ChEMBL · Đo độ dài (Å), góc liên kết (°) và lai hóa sp/sp²/sp³.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCurrentProjectLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-white/12 text-sm font-semibold text-[#11131D] dark:text-white hover:border-[#6C63FF] transition-colors cursor-pointer"
                >
                  {copiedProjectLink ? (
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
                  onClick={() => setIsStudioExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] dark:text-[#8B85FF] hover:bg-[#6C63FF] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isStudioExpanded ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      <span>
                        {isEn ? 'Collapse 3D frame' : 'Thu gọn khung 3D'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span>
                        {isEn ? 'Expand 3D frame' : 'Mở rộng khung 3D'}
                      </span>
                    </>
                  )}
                </button>

                <a
                  href="/3d-molecular-studio.html"
                  data-testid="open-standalone-3d-studio-link"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6C63FF] hover:bg-[#564CE8] text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <span>
                    {isEn ? 'Open fullscreen' : 'Mở toàn màn hình'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Interactive Embedded 3D Molecular Studio Workbench */}
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 bg-[#0F1322] shadow-lg">
              <iframe
                src="/3d-molecular-studio.html"
                title="BWAN CLUB - 3D Organic Molecular Studio"
                className={`w-full border-0 transition-all duration-300 ${
                  isStudioExpanded ? 'h-[86vh] min-h-[760px]' : 'h-[740px]'
                }`}
              />
            </div>

            {/* Quick Guide Columns */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-slate-200 dark:border-white/10">
              <div className="pt-3">
                <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? '01 · FREE 360° 3D CAMERA'
                    : '01 · CAMERA 3D TỰ DO 360°'}
                </span>
                <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Hold left click to orbit 360° in any direction (Quaternion), scroll wheel to zoom, hold right click to pan the molecule center.'
                    : 'Giữ chuột trái để xoay tự do 360° mọi hướng (Quaternion), cuộn con lăn để thu phóng, giữ chuột phải để di chuyển tâm phân tử.'}
                </p>
              </div>
              <div className="pt-3">
                <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? '02 · HYBRIDIZATION & ANGLES'
                    : '02 · LAI HÓA & GÓC LIÊN KẾT'}
                </span>
                <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Click 1 atom to inspect hybridization (sp/sp²/sp³), click 2 atoms to measure bond length (Å), click 3 atoms to draw the bond angle arc (°).'
                    : 'Click 1 nguyên tử để xem lai hóa (sp/sp²/sp³), click 2 nguyên tử để đo khoảng cách (Å), click 3 nguyên tử để vẽ cung góc liên kết (°).'}
                </p>
              </div>
              <div className="pt-3">
                <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? '03 · CLOUD LOOKUP & EXPORT'
                    : '03 · TRA CỨU CLOUD & XUẤT FILE'}
                </span>
                <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Query real 3D structures directly from PubChem, NIH Cactus, RCSB PDB & ChEMBL, and import/export standard .SDF, .MOL & .XYZ files.'
                    : 'Tra cứu trực tuyến cấu trúc 3D thực từ PubChem, NIH Cactus, RCSB PDB & ChEMBL và mở/xuất file chuẩn .SDF, .MOL, .XYZ.'}
                </p>
              </div>
            </div>
          </div>
        ) : project.slug === 'bwan-draw' ? (
          /* CASE 3 (DỰ ÁN SỐ 3): BWAN DRAW — 2D CHEMICAL STRUCTURE EDITOR & 3D STUDIO */
          <div
            data-testid="experience-bwan-draw"
            className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-5 sm:p-7 space-y-6"
          >
            {/* BWAN Draw Top Control Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-200 dark:border-white/10">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
                  <PenTool className="w-4 h-4" />
                  <span>
                    BWAN CLUB · BWAN DRAW · 2D ACS EDITOR · PDF 300 DPI &amp; 3D STUDIO
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
                  {displayTitle}
                </h1>
                <p className="text-sm sm:text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'ACS-standard 2D structure editor · 118 elements & 150+ templates · ¹H/¹³C NMR & EI-MS spectra · Stoichiometry grid · Multi-page A4 PDF (300 DPI), SVG, PNG, MOL & CDXML export · Direct 3D Orbit & Full 3D Studio.'
                    : 'Trình vẽ công thức hóa học chuẩn ACS · 118 nguyên tố & 150+ hợp chất mẫu · Dự đoán phổ ¹H/¹³C NMR & EI-MS · Bảng tính mol · Xuất PDF 300 DPI (hỗ trợ A4 đa trang), SVG, PNG, MOL & CDXML · Xoay 3D trực tiếp & Cửa sổ 3D Studio.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCurrentProjectLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-white/12 text-sm font-semibold text-[#11131D] dark:text-white hover:border-[#6C63FF] transition-colors cursor-pointer"
                >
                  {copiedProjectLink ? (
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
                  onClick={() => setIsStudioExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C63FF]/10 text-[#6C63FF] dark:text-[#8B85FF] hover:bg-[#6C63FF] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isStudioExpanded ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      <span>
                        {isEn ? 'Collapse workspace' : 'Thu gọn khung vẽ'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span>
                        {isEn ? 'Expand workspace' : 'Mở rộng khung vẽ'}
                      </span>
                    </>
                  )}
                </button>

                <a
                  href="/bwan-draw/index.html"
                  data-testid="open-standalone-bwan-draw-link"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6C63FF] hover:bg-[#564CE8] text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <span>
                    {isEn ? 'Open fullscreen' : 'Mở toàn màn hình'}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Interactive Embedded BWAN Draw Application */}
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/12 bg-white dark:bg-[#0F1322] shadow-lg">
              <iframe
                src="/bwan-draw/index.html"
                title="BWAN Draw — 2D Chemical Structure Editor & 3D Studio"
                className={`w-full border-0 transition-all duration-300 ${
                  isStudioExpanded ? 'h-[90vh] min-h-[780px]' : 'h-[780px]'
                }`}
              />
            </div>

            {/* Quick Guide Columns */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-slate-200 dark:border-white/10">
              <div className="pt-3">
                <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? '01 · 2D ACS DRAWING & A4 PDF'
                    : '01 · VẼ CHUẨN ACS & XUẤT PDF A4'}
                </span>
                <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Draw bonds, stereochemistry, rings, chair flips, and Fischer projections. Switch to multi-page A4 paper mode and export crisp 300 DPI PDF, SVG, PNG, MOL V2000/V3000 & CDXML.'
                    : 'Vẽ liên kết, hóa lập thể, vòng thơm, lật ghế và công thức chiếu Fischer. Bật chế độ trang A4 nhiều trang để soạn đề/tài liệu và lưu trực tiếp PDF 300 DPI, SVG, PNG, MOL & CDXML.'}
                </p>
              </div>
              <div className="pt-3">
                <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? '02 · NMR / EI-MS & STOICHIOMETRY'
                    : '02 · DỰ ĐOÁN PHỔ & BẢNG TÍNH MOL'}
                </span>
                <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Predict symmetry-grouped ¹H / ¹³C NMR and isotope EI-MS spectra, inspect IUPAC names, cLogP & TPSA, and calculate limiting reagent & reaction yields automatically.'
                    : 'Dự đoán phổ ¹H / ¹³C NMR và phổ khối EI-MS theo đồng vị NIST, tra cứu tên IUPAC, cLogP, TPSA và tự động tính chất giới hạn & hiệu suất phản ứng.'}
                </p>
              </div>
              <div className="pt-3">
                <span className="font-chem text-xs font-semibold uppercase tracking-wider text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? '03 · DUAL 3D WORKFLOW'
                    : '03 · HỆ THỐNG 3D KÉP TIỆN LỢI'}
                </span>
                <p className="mt-1.5 text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? 'Use 3D Orbit directly on the 2D canvas for instant inspection, open the floating 3D Studio preview widget, or expand into the full standalone BWAN 3D Molecular Studio.'
                    : 'Dùng Xoay 3D ngay trên khung vẽ 2D để quan sát tức thì, mở cửa sổ xem trước BWAN 3D Studio nổi, hoặc bung sang cửa sổ 3D Studio toàn màn hình đầy đủ tính năng.'}
                </p>
              </div>
            </div>
          </div>
        ) : project.slug === 'chuoi-lab-tour-noi-bo-va-workshop-gen-6' ? (
          /* CASE 3: INTERACTIVE VIRTUAL LAB TOUR & REACTION SIMULATOR */
          <div className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-6 sm:p-10 space-y-8">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
                <FlaskConical className="w-4 h-4" />
                <span>
                  {isEn
                    ? 'VIRTUAL LAB EXPERIENCE STATION · BWAN LAB TOURS I–III'
                    : 'TRẠM TRẢI NGHIỆM PHÒNG THÍ NGHIỆM ẢO · BWAN LAB TOUR I–III'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
                {displayTitle}
              </h1>
              <p className="text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed max-w-3xl">
                {isEn
                  ? 'Select one of the 3 internal Lab Tour sessions to simulate reaction equations, observe color transitions, and review safety protocols at Le Quy Don High School for the Gifted, Da Nang.'
                  : 'Chọn một trong 3 đợt thực nghiệm Lab Tour nội bộ để kích hoạt mô phỏng phương trình phản ứng, quan sát sự chuyển đổi màu sắc và quy trình an toàn tại phòng Lab Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.'}
              </p>
            </div>

            {/* Experiment Selector Tabs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {LAB_TOUR_SIMULATIONS.map((lab, idx) => {
                const isSelected = activeLabIdx === idx;
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => {
                      setActiveLabIdx(idx);
                      setReactionTriggered(false);
                    }}
                    className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#6C63FF]/[0.07] dark:bg-[#6C63FF]/15 border-[#6C63FF]'
                        : 'bg-[#FAFAFC] dark:bg-[#0A0B12] border-slate-200 dark:border-white/10 hover:border-[#6C63FF]/50'
                    }`}
                  >
                    <span className="font-chem text-xs font-semibold text-[#6C63FF] dark:text-[#8B85FF] block tabular-nums">
                      {isEn
                        ? `EXPERIMENT 0${idx + 1}`
                        : `THÍ NGHIỆM 0${idx + 1}`}
                    </span>
                    <span className="font-display text-[15px] sm:text-base font-bold text-[#11131D] dark:text-white mt-1.5 block leading-snug">
                      {isEn ? lab.titleEn : lab.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Simulation Panel */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#FAFAFC] dark:bg-[#0A0B12] border border-slate-200 dark:border-white/10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6C63FF] dark:text-[#8B85FF] block">
                    {isEn
                      ? 'CORE CHEMICAL REACTION EQUATION'
                      : 'PHƯƠNG TRÌNH HÓA HỌC TRỌNG TÂM'}
                  </span>
                  <code className="font-chem text-sm sm:text-base font-bold text-[#11131D] dark:text-white mt-1.5 block">
                    {LAB_TOUR_SIMULATIONS[activeLabIdx].equation}
                  </code>
                </div>

                <button
                  type="button"
                  onClick={() => setReactionTriggered(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6C63FF] hover:bg-[#564CE8] text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>
                    {reactionTriggered
                      ? isEn
                        ? 'Experimental Reaction Triggered'
                        : 'Đã Kích Hoạt Phản Ứng Thực Nghiệm'
                      : isEn
                      ? 'Trigger Experimental Reaction'
                      : 'Kích Hoạt Phản Ứng Thử Nghiệm'}
                  </span>
                </button>
              </div>

              <div className="p-5 rounded-xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#047857] dark:text-emerald-400">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {isEn ? 'Color transition: ' : 'Hiện tượng chuyển màu: '}
                    {isEn
                      ? LAB_TOUR_SIMULATIONS[activeLabIdx].colorTransitionEn
                      : LAB_TOUR_SIMULATIONS[activeLabIdx].colorTransition}
                  </span>
                </div>
                <p className="text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                  {isEn
                    ? LAB_TOUR_SIMULATIONS[activeLabIdx].observationEn
                    : LAB_TOUR_SIMULATIONS[activeLabIdx].observation}
                </p>
                <p className="text-sm font-medium text-[#6C63FF] dark:text-[#8B85FF] pt-1">
                  {isEn ? 'Lab Safety Note: ' : 'Lưu ý an toàn Lab: '}
                  {isEn
                    ? LAB_TOUR_SIMULATIONS[activeLabIdx].safetyTipEn
                    : LAB_TOUR_SIMULATIONS[activeLabIdx].safetyTip}
                </p>
              </div>
            </div>
          </div>
        ) : project.slug ===
          'du-an-preorder-valentine-va-san-pham-hoa-hoc' ? (
          /* CASE 4: PREORDER VALENTINE MOLECULAR COLLECTION EXPLORER */
          <div className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-6 sm:p-10 space-y-8">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
                <Gift className="w-4 h-4" />
                <span>
                  {isEn
                    ? 'APPLIED CHEMISTRY COLLECTION · VALENTINE GEN 6'
                    : 'BỘ SƯU TẬP HÓA HỌC ỨNG DỤNG · VALENTINE GEN 6'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
                {displayTitle}
              </h1>
              <p className="text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed max-w-3xl">
                {isEn
                  ? 'Explore the molecular structures and chemical principles behind each handcrafted item in the BWAN CLUB Valentine Preorder campaign (Jan – Feb 2027).'
                  : 'Khám phá cấu trúc phân tử và nguyên lý Hóa học đằng sau từng sản phẩm thủ công trong chiến dịch Preorder Valentine (Tháng 01 – 02/2027) của BWAN CLUB.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {VALENTINE_CHEM_PRODUCTS.map((item, idx) => {
                const isSelected = selectedProductIdx === idx;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedProductIdx(idx)}
                    className={`p-6 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[#6C63FF]/[0.07] dark:bg-[#6C63FF]/15 border-[#6C63FF]'
                        : 'bg-[#FAFAFC] dark:bg-[#0A0B12] border-slate-200 dark:border-white/10 hover:border-[#6C63FF]/50'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <span className="font-chem text-xs font-semibold text-[#6C63FF] dark:text-[#8B85FF] block tabular-nums">
                        {isEn ? `PRODUCT 0${idx + 1}` : `SẢN PHẨM 0${idx + 1}`}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#11131D] dark:text-white leading-snug">
                        {isEn ? item.nameEn : item.name}
                      </h3>
                      <code className="text-xs font-chem font-semibold text-[#4B5063] dark:text-[#CBD5E1] block">
                        {item.formula}
                      </code>
                      <p className="text-sm text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed">
                        {isEn ? item.detailEn : item.detail}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 text-sm font-semibold text-[#047857] dark:text-emerald-400">
                      {isEn ? item.highlightEn : item.highlight}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* CASE 5: TIẾP SỨC MÙA THI & BWAN CAMP 2027 / GENERAL PROJECT INTERACTIVE VIEW */
          <div className="rounded-2xl bg-white dark:bg-[#11131F] border border-slate-200 dark:border-white/10 p-6 sm:p-10 space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6C63FF] dark:text-[#8B85FF]">
              <Compass className="w-4 h-4" />
              <span>
                {isEn
                  ? 'PROJECT EXPERIENCE PORTAL · BWAN CLUB GEN 6'
                  : 'KHÔNG GIAN TRẢI NGHIỆM DỰ ÁN · BWAN CLUB GEN 6'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#11131D] dark:text-white tracking-[-0.025em]">
              {displayTitle}
            </h1>

            <p className="text-[15px] text-[#4B5063] dark:text-[#A6ADC4] leading-relaxed max-w-3xl">
              {displaySummary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-5 rounded-2xl bg-[#FAFAFC] dark:bg-[#0A0B12] border border-slate-200 dark:border-white/10">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? 'CORE CHEMICAL THEME & EQUATION'
                    : 'CHỦ ĐỀ HÓA HỌC & PHƯƠNG TRÌNH TRỌNG TÂM'}
                </span>
                <p className="text-[15px] font-bold text-[#11131D] dark:text-white mt-1.5">
                  {displayTheme}
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAFAFC] dark:bg-[#0A0B12] border border-slate-200 dark:border-white/10">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6C63FF] dark:text-[#8B85FF] block">
                  {isEn
                    ? 'PARTICIPANT EXPERIENCE HIGHLIGHT'
                    : 'DẤU ẤN TRẢI NGHIỆM DÀNH CHO NGƯỜI THAM GIA'}
                </span>
                <p className="text-[15px] font-bold text-[#11131D] dark:text-white mt-1.5 tabular-nums">
                  {displayMetric} · {project.semester}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#6C63FF]/[0.07] dark:bg-[#6C63FF]/15 border border-[#6C63FF]/25 flex items-start sm:items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#6C63FF] dark:text-[#8B85FF] shrink-0 mt-0.5 sm:mt-0" />
              <p className="text-sm sm:text-[15px] text-[#11131D] dark:text-[#E2E8F0] leading-relaxed">
                {isEn ? (
                  <>
                    You are viewing the participant experience portal for{' '}
                    <strong>{displayTitle}</strong>. You can also explore{' '}
                    <strong>
                      “Which Element Are You?” (18 Personality Elements)
                    </strong>{' '}
                    and the <strong>3D Molecular Studio</strong> from the
                    Projects list.
                  </>
                ) : (
                  <>
                    Bạn đang ở trang trải nghiệm trực tuyến dành cho người tham
                    gia của dự án <strong>{displayTitle}</strong>. Bạn cũng có
                    thể thử nghiệm ngay bài trắc nghiệm{' '}
                    <strong>
                      “Bạn là nguyên tố nào?” (18 Nguyên tố nhân cách)
                    </strong>{' '}
                    và <strong>3D Molecular Studio</strong> tại danh sách Dự án.
                  </>
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
