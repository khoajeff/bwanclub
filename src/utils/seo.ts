export interface RouteSeoEntry {
  /** Canonical path starting with '/' (no trailing slash except root '/') */
  path: string;
  /** Output filename under dist/_seo/ (omitted for root '/') */
  seoFile?: string;
  title: string;
  description: string;
  ogType?: 'website' | 'article';
  priority: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  /** Heading & crawlable summary rendered inside #root before React mounts */
  heading: string;
  lead: string;
  highlights: string[];
  /** Extra route-specific Schema.org nodes appended to the page @graph */
  schemaType?: 'home' | 'software' | 'collection' | 'about' | 'donate';
  softwareCategory?: string;
  breadcrumbName?: string;
  parentBreadcrumb?: { name: string; path: string };
}

export const SITE_ORIGIN = 'https://www.bwanclub.com';
export const SITE_NAME = 'BWAN CLUB';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/bwan-logo-512.png`;

export const ROUTE_SEO_CATALOG: RouteSeoEntry[] = [
  {
    path: '/',
    title: 'BWAN CLUB - Website CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng',
    description:
      'BWAN CLUB là Câu lạc bộ Hóa học chính thức trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn, Đà Nẵng (thành lập 2021). Khám phá Lab ảo 3D, BWAN Draw, Mô phỏng phân tử 3D, 18 Nguyên tố và Quỹ học thuật.',
    ogType: 'website',
    priority: '1.0',
    changefreq: 'weekly',
    heading: 'BWAN CLUB - Câu lạc bộ Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng',
    lead: 'BWAN CLUB là Câu lạc bộ Hóa học chính thức trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn, thành phố Đà Nẵng, thành lập từ năm 2021 với tinh thần Learn Not Study (Học Hóa từ bản chất, thực nghiệm và sáng tạo).',
    highlights: [
      'BWAN BIT LAB - Phòng thí nghiệm Hóa học ảo 3D miễn phí với 72 hóa chất, 120 quy tắc phản ứng và 10 bài thí nghiệm định lượng cho học sinh THPT.',
      'BWAN Draw - Công cụ vẽ công thức cấu tạo Hóa học 2D chuẩn ACS/ChemDraw trực tuyến, dự đoán phổ 1H/13C NMR & EI-MS, xuất PDF 300 DPI A4 đa trang.',
      'BWAN 3D Organic Molecular Studio - Mô phỏng phân tử hữu cơ 3D WebGL/Three.js, xoay 360 độ, tra cứu PubChem/RCSB PDB/ChEMBL và đo góc liên kết.',
      'PROJECT Bạn là nguyên tố nào? - Hệ thống giải mã 18 Nguyên tố Nhân cách dành cho học sinh THPT.',
      'Nhiệm kỳ Gen 6 (2026-2027) với 4 phân ban: Hậu Cần, Nội Dung, Kỹ Thuật, Đối Ngoại cùng chuỗi sự kiện Lab Tour, Workshop và BWAN CAMP.',
    ],
    schemaType: 'home',
  },
  {
    path: '/lab-ao',
    seoFile: 'lab-ao.html',
    title: 'Phòng Thí Nghiệm Hóa Học Ảo 3D THPT - BWAN BIT LAB - BWAN CLUB',
    description:
      'Phòng thí nghiệm Hóa học ảo 3D miễn phí cho học sinh THPT từ CLB Hóa học BWAN CLUB (THPT Chuyên Lê Quý Đôn Đà Nẵng): 72 hóa chất, 120 phản ứng, thử lửa, kết tinh và 10 bài định lượng.',
    ogType: 'website',
    priority: '0.95',
    changefreq: 'weekly',
    heading: 'BWAN BIT LAB - Phòng Thí Nghiệm Hóa Học Ảo 3D THPT',
    lead: 'Thực hành thí nghiệm Hóa học trực tuyến miễn phí trên trình duyệt với 72 hóa chất, bộ giải cân bằng nước tổng quát (llnl.dat), rót nghiêng vật lý, gia nhiệt, lọc kết tủa và 10 bài thí nghiệm định lượng có xuất CSV.',
    highlights: [
      'Bàn thí nghiệm 3D tương tác: pha trộn 72 hóa chất, thử màu ngọn lửa, đốt nổ H2/Na/K, nuôi kết tinh và lọc chất rắn.',
      'Phòng thí nghiệm định lượng 10 bài mẫu: chuẩn độ axit-bazơ, động học khí H2, nhiệt lượng kế, phổ ngọn lửa, điện hóa và cân bằng NO2.',
      'Phát triển bởi BWAN CLUB - Câu lạc bộ Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.',
    ],
    schemaType: 'software',
    softwareCategory: 'EducationalApplication',
    breadcrumbName: 'Phòng Lab ảo 3D',
  },
  {
    path: '/du-an/bwan-draw',
    seoFile: 'du-an--bwan-draw.html',
    title: 'BWAN Draw - Vẽ Công Thức Hóa Học Online Chuẩn ACS Miễn Phí - BWAN CLUB',
    description:
      'BWAN Draw là công cụ vẽ cấu trúc Hóa học 2D chuẩn ChemDraw/ACS trực tuyến miễn phí của BWAN CLUB: 118 nguyên tố, dự đoán phổ 1H/13C NMR & EI-MS, bảng tính mol, xuất PDF 300 DPI A4 đa trang, SVG và CDXML.',
    ogType: 'website',
    priority: '0.95',
    changefreq: 'weekly',
    heading: 'BWAN Draw - Phần Mềm Vẽ Cấu Trúc Hóa Học 2D & 3D Trực Tuyến',
    lead: 'Trình vẽ công thức Hóa học chuẩn ACS chạy ngay trên trình duyệt, phục vụ học sinh THPT, đội tuyển HSG Hóa học và giáo viên soạn đề thi.',
    highlights: [
      'Hỗ trợ 118 nguyên tố, 150+ hợp chất mẫu, hóa lập thể, vòng thơm, lật ghế cyclohexane và công thức chiếu Fischer.',
      'Dự đoán phổ 1H/13C NMR, phổ khối EI-MS theo đồng vị NIST, tra cứu tên IUPAC, cLogP, TPSA và bảng tính mol tự động.',
      'Chế độ giấy A4 nhiều trang, xuất PDF 300 DPI, SVG, PNG, MOL V2000/V3000, CDXML và xoay 3D trực tiếp.',
    ],
    schemaType: 'software',
    softwareCategory: 'EducationalApplication',
    breadcrumbName: 'BWAN Draw',
    parentBreadcrumb: { name: 'Dự án', path: '/du-an' },
  },
  {
    path: '/du-an/3d-molecular-studio',
    seoFile: 'du-an--3d-molecular-studio.html',
    title: 'Mô Phỏng Phân Tử Hữu Cơ 3D Online - BWAN 3D Molecular Studio',
    description:
      'Phòng thí nghiệm mô phỏng phân tử Hóa học 3D thời gian thực WebGL/Three.js từ BWAN CLUB: xoay 360 độ Quaternion, tra cứu PubChem, RCSB PDB, ChEMBL, đo độ dài & góc liên kết và lai hóa sp/sp2/sp3.',
    ogType: 'website',
    priority: '0.95',
    changefreq: 'weekly',
    heading: 'BWAN 3D Organic Molecular Studio - Mô Phỏng Phân Tử 3D Trực Tuyến',
    lead: 'Khám phá hình học không gian phân tử hữu cơ và phức chất 3D ngay trên trình duyệt bằng WebGL/Three.js, kết nối trực tiếp cơ sở dữ liệu PubChem 3D, NIH Cactus, RCSB PDB và ChEMBL.',
    highlights: [
      'Xoay tự do 360 độ Quaternion không khóa trục, hỗ trợ 25+ phân tử hữu cơ và phức chất sinh học mẫu.',
      'Click nguyên tử để xem trạng thái lai hóa (sp, sp2, sp3), đo khoảng cách liên kết (Angstrom) và góc liên kết (độ).',
      'Tra cứu hàng triệu hợp chất từ PubChem/PDB/ChEMBL và nhập/xuất tệp chuẩn .SDF, .MOL, .XYZ.',
    ],
    schemaType: 'software',
    softwareCategory: 'EducationalApplication',
    breadcrumbName: '3D Molecular Studio',
    parentBreadcrumb: { name: 'Dự án', path: '/du-an' },
  },
  {
    path: '/du-an/giai-ma-18-nguyen-to-nhan-cach',
    seoFile: 'du-an--giai-ma-18-nguyen-to-nhan-cach.html',
    title: 'Bạn Là Nguyên Tố Nào? - Giải Mã 18 Nguyên Tố Nhân Cách - BWAN CLUB',
    description:
      'Trắc nghiệm 18 Nguyên tố Nhân cách của CLB Hóa học BWAN CLUB (THPT Chuyên Lê Quý Đôn Đà Nẵng): 15 câu hỏi qua 5 chiều sâu tính cách, đo độ hợp nguyên tố và xuất thẻ PNG.',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    heading: 'PROJECT Bạn Là Nguyên Tố Nào? - Giải Mã 18 Nguyên Tố Nhân Cách',
    lead: 'Chiến dịch trực tuyến mở màn Gen 6 của CLB Hóa học BWAN CLUB giúp học sinh khám phá nguyên tố hóa học đại diện cho tính cách, tư duy, phong cách làm việc nhóm và sáng tạo.',
    highlights: [
      '15 câu hỏi trắc nghiệm đa chiều ánh xạ tới 18 nguyên tố hóa học đặc trưng.',
      'Phân tích độ tương hợp giữa các nguyên tố và tạo thẻ chân dung nguyên tố dạng ảnh PNG để chia sẻ.',
    ],
    schemaType: 'software',
    softwareCategory: 'GameApplication',
    breadcrumbName: '18 Nguyên tố Nhân cách',
    parentBreadcrumb: { name: 'Dự án', path: '/du-an' },
  },
  {
    path: '/du-an',
    seoFile: 'du-an.html',
    title: 'Dự Án Hóa Học & Công Cụ Trực Tuyến THPT - BWAN CLUB',
    description:
      'Tổng hợp các dự án học thuật và nền tảng Hóa học trực tuyến của BWAN CLUB - CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng: BWAN Draw, 3D Molecular Studio, 18 Nguyên tố, Lab Tour và BWAN CAMP.',
    ogType: 'website',
    priority: '0.9',
    changefreq: 'weekly',
    heading: 'Dự Án Thực Nghiệm & Công Cụ Hóa Học Trực Tuyến - BWAN CLUB',
    lead: 'Khám phá toàn bộ hệ sinh thái dự án số hóa môn Hóa học và hoạt động thực nghiệm phòng Lab do học sinh CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng xây dựng.',
    highlights: [
      'BWAN Draw: Vẽ công thức hóa học chuẩn ACS, dự đoán phổ NMR/EI-MS và xuất PDF 300 DPI.',
      'BWAN 3D Organic Molecular Studio: Phòng thí nghiệm phân tử 3D tương tác thời gian thực.',
      'PROJECT 18 Nguyên tố Nhân cách, chuỗi Lab Tour nội bộ I-III, Preorder Valentine và BWAN CAMP 2027.',
    ],
    schemaType: 'collection',
    breadcrumbName: 'Dự án',
  },
  {
    path: '/phan-ban',
    seoFile: 'phan-ban.html',
    title: 'Cơ Cấu Tổ Chức & 4 Phân Ban Gen 6 - CLB Hóa Học BWAN CLUB',
    description:
      'Tìm hiểu Ban Quản Lý Gen 6 (2026-2027) và 4 phân ban Hậu Cần, Nội Dung, Kỹ Thuật, Đối Ngoại của BWAN CLUB - Câu lạc bộ Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.',
    ogType: 'website',
    priority: '0.85',
    changefreq: 'monthly',
    heading: 'Cơ Cấu Tổ Chức & 4 Phân Ban BWAN CLUB Gen 6 (2026-2027)',
    lead: 'BWAN CLUB Gen 6 trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn Đà Nẵng, điều hành bởi hai Đồng Chủ Nhiệm Trần Minh Trí & Nguyễn Minh Anh cùng 4 ban chuyên môn.',
    highlights: [
      'Ban Hậu Cần: Quản lý nhân sự, tài chính và hậu cần thực nghiệm phòng Lab.',
      'Ban Nội Dung: Biên soạn chuyên đề Hóa học bản chất, kịch bản thí nghiệm Lab Tour và Workshop.',
      'Ban Kỹ Thuật: Truyền thông, Media, Design và phát triển nền tảng công nghệ web.',
      'Ban Đối Ngoại: Kết nối nhà tài trợ, cựu học sinh và các CLB Hóa học, khoa học trường bạn.',
    ],
    schemaType: 'about',
    breadcrumbName: 'Phân ban',
  },
  {
    path: '/su-kien',
    seoFile: 'su-kien.html',
    title: 'Lộ Trình Sự Kiện Gen 6 & Lab Tour - CLB Hóa Học BWAN CLUB',
    description:
      'Lịch hoạt động năm học 2026-2027 của BWAN CLUB - CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng: First Meeting, chuỗi Lab Tour I-III, Preorder Valentine, Workshop, Club Fair và BWAN CAMP 2027.',
    ogType: 'website',
    priority: '0.85',
    changefreq: 'weekly',
    heading: 'Lộ Trình 12 Tháng & Sự Kiện Hóa Học - BWAN CLUB Gen 6',
    lead: 'Theo dõi lịch sự kiện thường niên của CLB Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng từ tháng 10/2026 đến tháng 09/2027.',
    highlights: [
      'Chuỗi Lab Tour nội bộ I-III: Chuẩn độ KMnO4, Phản ứng Đồng hồ Iốt, Nuôi đơn tinh thể và Hóa phát quang Luminol.',
      'Preorder Valentine Hóa học, Sinh nhật BWAN 6 tuổi (2021-2027) và Workshop thực nghiệm Gen 6.',
      'Chiến dịch Tiếp sức mùa thi, Club Fair, Trường hè Hóa học và đại sự kiện BWAN CAMP 2027 (22/08/2027).',
    ],
    schemaType: 'collection',
    breadcrumbName: 'Sự kiện',
  },
  {
    path: '/du-an/chuoi-lab-tour-noi-bo-va-workshop-gen-6',
    seoFile: 'du-an--chuoi-lab-tour-noi-bo-va-workshop-gen-6.html',
    title: 'Chuỗi Lab Tour Nội Bộ & Workshop Hóa Học Gen 6 - BWAN CLUB',
    description:
      'Trải nghiệm mô phỏng chuỗi Lab Tour thực nghiệm và Workshop Hóa học Gen 6 của BWAN CLUB tại THPT Chuyên Lê Quý Đôn Đà Nẵng: chuẩn độ oxy hóa-khử, đồng hồ Iốt và hóa phát quang Luminol.',
    ogType: 'article',
    priority: '0.8',
    changefreq: 'monthly',
    heading: 'Chuỗi Lab Tour Nội Bộ (Lần I - III) & Workshop BWAN Gen 6',
    lead: 'Chuỗi thực nghiệm phòng thí nghiệm đặc trưng của CLB Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng, đưa kiến thức sách giáo khoa ra bàn thí nghiệm thực tế.',
    highlights: [
      'Lab Tour I: Chuẩn độ oxy hóa - khử Fe2+/MnO4- và sắc màu ion kim loại chuyển tiếp.',
      'Lab Tour II: Phản ứng Đồng hồ Iốt (Iodine Clock Reaction) nghiên cứu động hóa học.',
      'Lab Tour III & Workshop: Nuôi đơn tinh thể và phản ứng hóa phát quang Luminol (425 nm).',
    ],
    schemaType: 'collection',
    breadcrumbName: 'Lab Tour & Workshop Gen 6',
    parentBreadcrumb: { name: 'Dự án', path: '/du-an' },
  },
  {
    path: '/du-an/du-an-preorder-valentine-va-san-pham-hoa-hoc',
    seoFile: 'du-an--du-an-preorder-valentine-va-san-pham-hoa-hoc.html',
    title: 'Dự Án Preorder Valentine & Sản Phẩm Hóa Học - BWAN CLUB',
    description:
      'Bộ sưu tập sản phẩm Hóa học ứng dụng mùa Valentine của BWAN CLUB (THPT Chuyên Lê Quý Đôn Đà Nẵng): nến thơm tinh dầu ester tự nhiên, bộ kit nuôi tinh thể CuSO4 và thiệp đổi màu nhiệt sắc.',
    ogType: 'article',
    priority: '0.75',
    changefreq: 'monthly',
    heading: 'Dự Án Preorder Valentine & Sản Phẩm Hóa Học Ứng Dụng',
    lead: 'Chiến dịch gây quỹ học thuật và sáng tạo STEM mùa Valentine của CLB Hóa học BWAN CLUB với các sản phẩm thủ công ứng dụng nguyên lý hóa học.',
    highlights: [
      'Nến thơm tinh dầu Ester tự nhiên (Isoamyl Acetate & Linalool) trên nền sáp đậu nành.',
      'Bộ Kit nuôi đơn tinh thể CuSO4.5H2O và phèn nhôm KAl(SO4)2.12H2O.',
      'Thiệp Hóa học đổi màu nhiệt sắc ứng dụng chuyển dịch cân bằng phức chất Cobalt.',
    ],
    schemaType: 'collection',
    breadcrumbName: 'Preorder Valentine Hóa học',
    parentBreadcrumb: { name: 'Dự án', path: '/du-an' },
  },
  {
    path: '/du-an/tiep-suc-mua-thi-truong-he-hoa-hoc-bwan-camp-2027',
    seoFile: 'du-an--tiep-suc-mua-thi-truong-he-hoa-hoc-bwan-camp-2027.html',
    title: 'Tiếp Sức Mùa Thi, Trường Hè Hóa Học & BWAN CAMP 2027 - BWAN CLUB',
    description:
      'Chuỗi chiến dịch cộng đồng lớn nhất năm của CLB Hóa học BWAN CLUB (THPT Chuyên Lê Quý Đôn Đà Nẵng): Tiếp sức mùa thi, Club Fair, Trường hè Hóa học và trại hè khoa học BWAN CAMP 2027.',
    ogType: 'article',
    priority: '0.75',
    changefreq: 'monthly',
    heading: 'Tiếp Sức Mùa Thi, Trường Hè Hóa Học & BWAN CAMP 2027',
    lead: 'Chuỗi sự kiện hè lan tỏa niềm yêu thích Hóa học của BWAN CLUB dành cho học sinh THCS và THPT tại Đà Nẵng.',
    highlights: [
      'Tiếp sức mùa thi và đồng hành cùng sĩ tử kỳ thi tuyển sinh lớp 10 Chuyên và tốt nghiệp THPT.',
      'Trường hè Hóa học và trại hè thực nghiệm khoa học BWAN CAMP 2027 (22/08/2027).',
    ],
    schemaType: 'collection',
    breadcrumbName: 'BWAN CAMP 2027',
    parentBreadcrumb: { name: 'Dự án', path: '/du-an' },
  },
  {
    path: '/donate',
    seoFile: 'donate.html',
    title: 'Quỹ Học Thuật & Ủng Hộ CLB Hóa Học BWAN CLUB - THPT Chuyên Lê Quý Đôn',
    description:
      'Cổng quyên góp Quỹ Học Thuật minh bạch của BWAN CLUB - CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng, hỗ trợ hóa chất phòng Lab, học bổng và dự án STEM qua QR PayOS xác thực tự động.',
    ogType: 'website',
    priority: '0.8',
    changefreq: 'weekly',
    heading: 'Quỹ Học Thuật & Ủng Hộ Thực Nghiệm - BWAN CLUB',
    lead: 'Đồng hành cùng CLB Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng tài trợ hóa chất phòng thí nghiệm, Lab Tour miễn phí và các dự án học thuật cộng đồng.',
    highlights: [
      'Xác thực tự động minh bạch theo thời gian thực qua cổng thanh toán QR PayOS.',
      'Vinh danh nhà hảo tâm và lưu lại lời chúc trực tiếp trên Bảng Xếp Hạng Top Donate.',
    ],
    schemaType: 'donate',
    breadcrumbName: 'Quỹ Học Thuật',
  },
  {
    path: '/leaderboard',
    seoFile: 'leaderboard.html',
    title: 'Bảng Xếp Hạng Top Donate Quỹ Học Thuật - BWAN CLUB',
    description:
      'Bảng vinh danh thời gian thực các nhà hảo tâm, cựu học sinh và thành viên ủng hộ Quỹ Học Thuật CLB Hóa học BWAN CLUB - Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.',
    ogType: 'website',
    priority: '0.75',
    changefreq: 'daily',
    heading: 'Bảng Xếp Hạng Top Donate Quỹ Học Thuật BWAN CLUB',
    lead: 'Ghi nhận minh bạch đóng góp của cựu học sinh, phụ huynh và cộng đồng yêu Hóa học dành cho các hoạt động thực nghiệm của BWAN CLUB.',
    highlights: [
      'Cập nhật tự động theo thời gian thực ngay khi giao dịch PayOS được xác nhận.',
    ],
    schemaType: 'donate',
    breadcrumbName: 'Bảng vinh danh Top Donate',
  },
];

const ROUTE_BY_PATH = new Map<string, RouteSeoEntry>(
  ROUTE_SEO_CATALOG.map((entry) => [entry.path, entry])
);

const ALIAS_PATH_MAP: Record<string, string> = {
  '/3d-molecular-studio': '/du-an/3d-molecular-studio',
  '/molecular-studio': '/du-an/3d-molecular-studio',
  '/bwan-draw': '/du-an/bwan-draw',
  '/draw': '/du-an/bwan-draw',
  '/18-nguyen-to-nhan-cach': '/du-an/giai-ma-18-nguyen-to-nhan-cach',
  '/giai-ma-18-nguyen-to-nhan-cach': '/du-an/giai-ma-18-nguyen-to-nhan-cach',
  '/bwan-bit-lab': '/lab-ao',
  '/virtual-lab': '/lab-ao',
  '/quyen-gop': '/donate',
  '/bxh': '/leaderboard',
  '/bxh-top-donate': '/leaderboard',
};

export function resolveRouteSeo(pathname: string): RouteSeoEntry {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const canonicalPath = ALIAS_PATH_MAP[clean] || clean;
  return ROUTE_BY_PATH.get(canonicalPath) || ROUTE_SEO_CATALOG[0];
}

export function getCanonicalUrl(path: string): string {
  return path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
}

function upsertMetaTag(
  attr: 'name' | 'property',
  key: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Keeps document.title, canonical URL, and Open Graph / Twitter metadata
 * synchronized with the active SPA route so both users and JS-rendering
 * search crawlers always see accurate per-route metadata.
 */
export function syncDocumentSeo(pathname: string): RouteSeoEntry {
  const seo = resolveRouteSeo(pathname);
  if (typeof document === 'undefined') return seo;

  const canonicalUrl = getCanonicalUrl(seo.path);
  document.title = seo.title;
  upsertCanonicalLink(canonicalUrl);
  upsertMetaTag('name', 'description', seo.description);
  upsertMetaTag('property', 'og:title', seo.title);
  upsertMetaTag('property', 'og:description', seo.description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:type', seo.ogType || 'website');
  upsertMetaTag('property', 'og:image', DEFAULT_OG_IMAGE);
  upsertMetaTag('name', 'twitter:title', seo.title);
  upsertMetaTag('name', 'twitter:description', seo.description);
  upsertMetaTag('name', 'twitter:image', DEFAULT_OG_IMAGE);

  return seo;
}
