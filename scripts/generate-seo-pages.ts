import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_OG_IMAGE,
  ROUTE_SEO_CATALOG,
  RouteSeoEntry,
  SITE_NAME,
  SITE_ORIGIN,
  getCanonicalUrl,
} from '../src/utils/seo.ts';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SEO_DIR = path.join(DIST_DIR, '_seo');
const PUBLIC_SITEMAP_PATH = path.resolve(process.cwd(), 'public', 'sitemap.xml');
const DIST_SITEMAP_PATH = path.join(DIST_DIR, 'sitemap.xml');

const HOME_FAQS = [
  {
    question:
      'CLB Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng tên là gì và có website chính thức không?',
    answer:
      'BWAN CLUB là Câu lạc bộ Hóa học chính thức trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn, thành phố Đà Nẵng, thành lập từ năm 2021 với tinh thần Learn Not Study. Website chính thức của CLB là https://www.bwanclub.com.',
  },
  {
    question:
      'Website CLB Hóa học BWAN CLUB có những công cụ học Hóa THPT nổi bật nào?',
    answer:
      'Website BWAN CLUB tích hợp miễn phí BWAN BIT LAB (phòng thí nghiệm Hóa học ảo 3D với 72 hóa chất, 120 phản ứng và 10 bài thí nghiệm định lượng), BWAN Draw (vẽ công thức cấu tạo Hóa học chuẩn ACS, dự đoán phổ 1H/13C NMR & EI-MS, xuất PDF 300 DPI A4), BWAN 3D Organic Molecular Studio (mô phỏng phân tử 3D WebGL, tra cứu PubChem/RCSB PDB) và dự án trắc nghiệm 18 Nguyên tố Nhân cách.',
  },
  {
    question:
      'BWAN CLUB Gen 6 (2026-2027) gồm những phân ban và hoạt động thường niên nào?',
    answer:
      'BWAN CLUB Gen 6 do hai Đồng Chủ Nhiệm Trần Minh Trí và Nguyễn Minh Anh điều hành cùng 4 phân ban: Hậu Cần, Nội Dung, Kỹ Thuật và Đối Ngoại. Các hoạt động tiêu biểu gồm chuỗi Lab Tour nội bộ I-III, Workshop Hóa học, chiến dịch Preorder Valentine, Tiếp sức mùa thi, Trường hè Hóa học và trại hè khoa học BWAN CAMP 2027.',
  },
  {
    question:
      'Học sinh các trường THPT khác trên toàn quốc có thể dùng miễn phí công cụ trên bwanclub.com không?',
    answer:
      'Có. Toàn bộ công cụ học tập trực tuyến trên https://www.bwanclub.com bao gồm Phòng Lab ảo 3D, BWAN Draw và 3D Organic Molecular Studio đều mở miễn phí trực tiếp trên trình duyệt cho học sinh và giáo viên THPT trên toàn quốc.',
  },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildOrganizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: 'BWAN CLUB - CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng',
    alternateName: [
      'BWAN',
      'BWAN CLUB',
      'BWANCLUB',
      'BWAN Chemistry Club',
      'CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng',
      'Câu lạc bộ Hóa học Trường THPT Chuyên Lê Quý Đôn Đà Nẵng',
      'CLB Hóa học Chuyên Lê Quý Đôn Đà Nẵng',
    ],
    description:
      'BWAN CLUB là Câu lạc bộ Hóa học chính thức trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn, thành phố Đà Nẵng, thành lập từ năm 2021 với tinh thần Learn Not Study.',
    url: `${SITE_ORIGIN}/`,
    logo: {
      '@type': 'ImageObject',
      url: DEFAULT_OG_IMAGE,
      width: 512,
      height: 512,
    },
    image: DEFAULT_OG_IMAGE,
    foundingDate: '2021',
    founder: {
      '@type': 'Person',
      name: 'Đỗ Vĩnh Phúc',
    },
    slogan: 'Learn Not Study',
    parentOrganization: {
      '@type': 'HighSchool',
      name: 'Trường THPT Chuyên Lê Quý Đôn, Đà Nẵng',
      alternateName: [
        'THPT Chuyên Lê Quý Đôn Đà Nẵng',
        'Le Quy Don High School for the Gifted, Da Nang',
      ],
      url: 'https://lqddn.edu.vn',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '01 Vũ Văn Dũng, phường An Hải',
        addressLocality: 'Đà Nẵng',
        addressCountry: 'VN',
      },
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: '01 Vũ Văn Dũng, phường An Hải',
      addressLocality: 'Đà Nẵng',
      addressCountry: 'VN',
    },
    areaServed: [
      { '@type': 'City', name: 'Đà Nẵng' },
      { '@type': 'Country', name: 'Việt Nam' },
    ],
    knowsAbout: [
      'Hóa học THPT',
      'Câu lạc bộ Hóa học THPT',
      'Phòng thí nghiệm Hóa học ảo 3D',
      'Vẽ công thức cấu tạo Hóa học chuẩn ACS',
      'Mô phỏng phân tử hữu cơ 3D',
      'Thực nghiệm Hóa học phổ thông',
    ],
    sameAs: [
      'https://www.facebook.com/bwanclub',
      'https://github.com/khoajeff/bwanclub',
    ],
  };
}

function buildWebSiteNode() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: 'BWAN CLUB - Website CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng',
    alternateName: ['BWAN CLUB', 'Website CLB Hóa học THPT'],
    url: `${SITE_ORIGIN}/`,
    inLanguage: ['vi-VN', 'en-US'],
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
  };
}

function buildJsonLdGraph(entry: RouteSeoEntry): Record<string, unknown> {
  const canonicalUrl = getCanonicalUrl(entry.path);
  const graph: Record<string, unknown>[] = [
    buildOrganizationNode(),
    buildWebSiteNode(),
  ];

  const pageType =
    entry.schemaType === 'about'
      ? 'AboutPage'
      : entry.schemaType === 'collection'
        ? 'CollectionPage'
        : 'WebPage';

  graph.push({
    '@type': pageType,
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: entry.title,
    description: entry.description,
    inLanguage: 'vi-VN',
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    about: { '@id': `${SITE_ORIGIN}/#organization` },
  });

  if (entry.schemaType === 'home') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${SITE_ORIGIN}/#faq`,
      mainEntity: HOME_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  if (entry.schemaType === 'software') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${canonicalUrl}#app`,
      name: entry.heading,
      description: entry.description,
      url: canonicalUrl,
      applicationCategory: entry.softwareCategory || 'EducationalApplication',
      operatingSystem: 'Web Browser',
      inLanguage: ['vi', 'en'],
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'VND',
      },
      author: { '@id': `${SITE_ORIGIN}/#organization` },
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    });
  }

  if (entry.path !== '/' && entry.breadcrumbName) {
    const items: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ BWAN CLUB',
        item: `${SITE_ORIGIN}/`,
      },
    ];
    if (entry.parentBreadcrumb) {
      items.push({
        '@type': 'ListItem',
        position: 2,
        name: entry.parentBreadcrumb.name,
        item: getCanonicalUrl(entry.parentBreadcrumb.path),
      });
    }
    items.push({
      '@type': 'ListItem',
      position: items.length + 1,
      name: entry.breadcrumbName,
      item: canonicalUrl,
    });
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: items,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function buildSeoHeadBlock(entry: RouteSeoEntry): string {
  const canonicalUrl = getCanonicalUrl(entry.path);
  const title = escapeHtml(entry.title);
  const description = escapeHtml(entry.description);
  const ogType = entry.ogType || 'website';
  const jsonLd = JSON.stringify(buildJsonLdGraph(entry)).replace(
    /</g,
    '\\u003c'
  );

  return [
    '<!-- SEO_HEAD_START -->',
    `    <link rel="canonical" href="${canonicalUrl}" />`,
    `    <title>${title}</title>`,
    `    <meta name="description" content="${description}" />`,
    '    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
    '    <meta property="og:locale" content="vi_VN" />',
    `    <meta property="og:title" content="${title}" />`,
    `    <meta property="og:description" content="${description}" />`,
    `    <meta property="og:url" content="${canonicalUrl}" />`,
    `    <meta property="og:site_name" content="${SITE_NAME}" />`,
    `    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />`,
    '    <meta property="og:image:alt" content="Logo BWAN CLUB - CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng" />',
    `    <meta property="og:type" content="${ogType}" />`,
    '    <meta name="twitter:card" content="summary" />',
    `    <meta name="twitter:title" content="${title}" />`,
    `    <meta name="twitter:description" content="${description}" />`,
    `    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />`,
    `    <script type="application/ld+json">${jsonLd}</script>`,
    '    <!-- SEO_HEAD_END -->',
  ].join('\n');
}

function buildPrerenderedBodyShell(entry: RouteSeoEntry): string {
  const navItems = [
    { href: '/', label: 'Tổng quan BWAN CLUB' },
    { href: '/phan-ban', label: 'Phân ban Gen 6' },
    { href: '/du-an', label: 'Dự án Hóa học' },
    { href: '/lab-ao', label: 'Phòng Lab ảo 3D' },
    { href: '/du-an/bwan-draw', label: 'BWAN Draw' },
    { href: '/du-an/3d-molecular-studio', label: '3D Molecular Studio' },
    { href: '/su-kien', label: 'Sự kiện & Lab Tour' },
    { href: '/donate', label: 'Quỹ Học Thuật' },
  ];

  const faqHtml =
    entry.schemaType === 'home'
      ? `
        <section aria-label="Câu hỏi thường gặp về BWAN CLUB" style="margin-top:32px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.12)">
          <h2 style="font-size:20px;font-weight:700;margin:0 0 16px;color:#fff">Câu hỏi thường gặp về CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng</h2>
          ${HOME_FAQS.map(
            (faq) => `
          <article style="margin-bottom:16px">
            <h3 style="font-size:16px;font-weight:600;margin:0 0 6px;color:#c4b5fd">${escapeHtml(faq.question)}</h3>
            <p style="margin:0;color:#cbd5e1;font-size:14px;line-height:1.6">${escapeHtml(faq.answer)}</p>
          </article>`
          ).join('')}
        </section>`
      : '';

  return `<div id="root"><div data-bwan-seo-shell="1" style="min-height:100vh;background:#060711;color:#f5f6fa;font-family:'Be Vietnam Pro',system-ui,sans-serif;padding:48px 24px">
      <div style="max-width:880px;margin:0 auto">
        <header style="margin-bottom:28px;padding-bottom:16px;border-bottom:1px solid rgba(255,255,255,0.12)">
          <p style="margin:0 0 12px;font-size:13px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#a5a0ff">BWAN CLUB - CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng</p>
          <nav aria-label="Điều hướng chính BWAN CLUB" style="display:flex;flex-wrap:wrap;gap:12px;font-size:14px">
            ${navItems
              .map(
                (item) =>
                  `<a href="${item.href}" style="color:#c4b5fd;text-decoration:none">${escapeHtml(item.label)}</a>`
              )
              .join('')}
          </nav>
        </header>
        <main>
          <h1 style="font-size:32px;font-weight:800;line-height:1.2;margin:0 0 16px;color:#ffffff">${escapeHtml(entry.heading)}</h1>
          <p style="font-size:16px;line-height:1.7;color:#cbd5e1;margin:0 0 24px">${escapeHtml(entry.lead)}</p>
          <ul style="padding-left:20px;margin:0;display:grid;gap:10px;color:#e2e8f0;font-size:15px;line-height:1.6">
            ${entry.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
          ${faqHtml}
        </main>
        <footer style="margin-top:40px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.12);font-size:13px;color:#94a3b8">
          <p style="margin:0">© 2026 BWAN CLUB - Câu lạc bộ Hóa học trực thuộc Đoàn Trường THPT Chuyên Lê Quý Đôn Đà Nẵng (01 Vũ Văn Dũng, phường An Hải, Đà Nẵng). Slogan: Learn Not Study.</p>
        </footer>
      </div>
    </div></div>`;
}

function buildSitemapXml(lastmod: string): string {
  const urlEntries = ROUTE_SEO_CATALOG.map((entry) => {
    const loc = getCanonicalUrl(entry.path);
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlEntries,
    '</urlset>',
    '',
  ].join('\n');
}

function main(): void {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Missing built index.html at ${indexPath}. Run vite build first.`);
  }

  const baseHtml = fs.readFileSync(indexPath, 'utf8');
  const headPattern = /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/;
  const rootPattern = /<div id="root"><\/div>/;

  if (!headPattern.test(baseHtml)) {
    throw new Error('dist/index.html is missing SEO_HEAD_START / SEO_HEAD_END markers.');
  }
  if (!rootPattern.test(baseHtml)) {
    throw new Error('dist/index.html is missing <div id="root"></div> mount point.');
  }

  fs.mkdirSync(SEO_DIR, { recursive: true });

  for (const entry of ROUTE_SEO_CATALOG) {
    const html = baseHtml
      .replace(headPattern, buildSeoHeadBlock(entry))
      .replace(rootPattern, buildPrerenderedBodyShell(entry));

    const targetPath =
      entry.path === '/'
        ? indexPath
        : path.join(SEO_DIR, entry.seoFile || `${entry.path.slice(1).replace(/\//g, '--')}.html`);

    fs.writeFileSync(targetPath, html, 'utf8');
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const sitemapXml = buildSitemapXml(todayIso);
  fs.writeFileSync(DIST_SITEMAP_PATH, sitemapXml, 'utf8');
  if (fs.existsSync(path.dirname(PUBLIC_SITEMAP_PATH))) {
    fs.writeFileSync(PUBLIC_SITEMAP_PATH, sitemapXml, 'utf8');
  }

  console.log(
    `[seo] Generated ${ROUTE_SEO_CATALOG.length} static SEO pages and updated sitemap.xml (${todayIso}).`
  );
}

main();
