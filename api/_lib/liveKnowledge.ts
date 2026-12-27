import { getPublicDonations } from './donationService.js';
import { foldVietnamese, sanitizePlainText } from './security.js';

export interface LiveGroundingResult {
  /** Trusted internal live context (current VN date/time + live verified club donation totals). */
  internalContext: string;
  /** External web/database reference snippets (PubChem + Wikipedia), routed through ChemShield-MI `document` probe. */
  externalDocument: string;
  /** Source tags used (internal telemetry only; never exposed to visitors). */
  usedSources: string[];
}

const FETCH_TIMEOUT_MS = 1200;

/**
 * Current Vietnam date (`Asia/Ho_Chi_Minh`) — intentionally DATE-ONLY (no HH:mm)
 * so the 650-token BWAN CLUB system prompt stays 100% byte-identical for 24h,
 * maximizing llama.cpp KV/recurrent prefix cache hits (sub-second TTFT!).
 */
export function getVietnamDateTimeContext(): string {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return `Ngày hiện tại (giờ Việt Nam): ${formatted}.`;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BWANClubAssistant/1.0 (https://www.bwanclub.com)',
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function isDonationOrLeaderboardQuery(message: string): boolean {
  const folded = foldVietnamese(message);
  return /\b(donate|quyen gop|ung ho|quy|bxh|bang xep hang|leaderboard|top donate|nha hao tam|bao nhieu tien|tong quy|payos)\b/i.test(
    folded
  );
}

function isPurelyInternalClubQuery(message: string): boolean {
  const folded = foldVietnamese(message);
  const hasClubTerms =
    /\b(bwan|clb|cau lac bo|gen [1-7]|phan ban|ban ky thuat|ban noi dung|ban doi ngoai|ban hau can|tieu ban|dong chu nhiem|chu nhiem|ban chu nhiem|truong ban|bcn|mai tran anh khoa|anh khoa|tran minh tri|nguyen minh anh|thai viet duc|phan nhat nam|duong pham nguyen thy|nguyen anh thu|nguyen luong minh duc|do vinh phuc|lab tour|bwan camp|lo trinh|du an|tuyen quan|tuyen thanh vien|dang ky|donate|quyen gop|leaderboard|bxh|le quy don)\b/i.test(
      folded
    );
  const hasExternalChemOrScience =
    /\b(phan ung|phuong trinh|axit|bazo|muoi|kim loai|phi kim|mol|nong do|ph |o hoa|hidrocacbon|este|amin|amino|polime|glucozo|saccarozo|etanol|benzen|pubchem|nobel|nguyen tu|phan tu|bang tuan hoan|nhiet do soi|khoi luong mol|iupac|cong thuc|h2so4|naoh|hcl|hno3|kmno4|cuso4|nh3|h2o|co2|fe|cu|na|al|zn|ag|ch4|c2h5oh|ch3cooh)\b/i.test(
      folded
    );
  return hasClubTerms && !hasExternalChemOrScience;
}

function isQuantitativeChemProblem(message: string): boolean {
  const folded = foldVietnamese(message);
  return /(\b\d+(?:[.,]\d+)?\s*(?:g|gam|kg|mg|mol|mmol|lit|ml|m|%|atm|kj|kcal)\b|\b(?:hoa tan hoan toan|cho hon hop|dot chay hoan toan|thuy phan hoan toan|xa phong hoa|tinh the tich|tinh khoi luong|tinh nong do|tinh so mol|can bang.*oxi hoa|thang bang electron|hieu suat)\b)/i.test(
    folded
  );
}

function isTrivialShortMessage(message: string): boolean {
  const clean = foldVietnamese(message)
    .replace(/[!.,?~❤️👋✨🙏]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length < 4) return true;
  return /^(hi|hello|hey|yo|chao|xin chao|alo|chao ban|cam on|thanks|thank you|ok|oke|okay|yes|no|vang|da)$/.test(
    clean
  );
}

/**
 * Read-only snapshot of live verified BWAN CLUB donations & Top 5 leaderboard from Upstash Redis.
 * Never mutates donation or PayOS records.
 */
async function fetchLiveClubFundSnapshot(): Promise<string | null> {
  try {
    const res = await Promise.race([
      getPublicDonations(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), FETCH_TIMEOUT_MS)),
    ]);
    if (!res || !res.body?.donations) return null;

    const donations = res.body.donations;
    const totalCount = donations.length;
    const totalVnd = donations.reduce((acc, d) => acc + (Number(d.amountVnd) || 0), 0);

    // Aggregate top donors by normalized name
    const byDonor = new Map<string, { displayName: string; total: number; count: number }>();
    for (const d of donations) {
      const key = foldVietnamese(d.name || 'nha hao tam').trim() || 'nha hao tam';
      const prev = byDonor.get(key);
      if (prev) {
        prev.total += Number(d.amountVnd) || 0;
        prev.count += 1;
      } else {
        byDonor.set(key, {
          displayName: d.name || 'Nhà hảo tâm',
          total: Number(d.amountVnd) || 0,
          count: 1,
        });
      }
    }

    const topDonors = [...byDonor.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const fmtVnd = (n: number) => `${n.toLocaleString('vi-VN')} VNĐ`;
    const topLines = topDonors
      .map(
        (d, idx) =>
          `  ${idx + 1}. ${d.displayName}: ${fmtVnd(d.total)} (${d.count} lượt)`
      )
      .join('\n');

    const recentLines = donations
      .slice(0, 3)
      .map((d) => {
        const wish = d.message ? ` — lời chúc: "${d.message}"` : '';
        return `  • ${d.name}: ${fmtVnd(d.amountVnd)}${wish}`;
      })
      .join('\n');

    return [
      `DỮ LIỆU QUỸ QUYÊN GÓP BWAN CLUB THỜI GIAN THỰC (xác thực PayOS):`,
      `- Tổng số tiền đã quyên góp: ${fmtVnd(totalVnd)} (${totalCount} lượt xác thực).`,
      topLines ? `- Top Bảng Xếp Hạng (/leaderboard):\n${topLines}` : '',
      recentLines ? `- Đóng góp gần nhất:\n${recentLines}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  } catch {
    return null;
  }
}

// Common Vietnamese & high-school chemistry compound aliases -> official PubChem compound names
const CHEM_ALIAS_TO_PUBCHEM: Array<[RegExp, string]> = [
  [/\b(?:axit sunfuric|acid sulfuric|h2so4|h₂so₄)\b/i, 'sulfuric acid'],
  [/\b(?:axit clohidric|acid hydrochloric|hcl)\b/i, 'hydrochloric acid'],
  [/\b(?:axit nitric|hno3|hno₃)\b/i, 'nitric acid'],
  [/\b(?:axit photphoric|h3po4|h₃po₄)\b/i, 'phosphoric acid'],
  [/\b(?:axit axetic|acid acetic|ch3cooh|ch₃cooh)\b/i, 'acetic acid'],
  [/\b(?:axit fomic|hcooh)\b/i, 'formic acid'],
  [/\b(?:axit oleic|c17h33cooh)\b/i, 'oleic acid'],
  [/\b(?:axit stearic|c17h35cooh)\b/i, 'stearic acid'],
  [/\b(?:axit palmitic|c15h31cooh)\b/i, 'palmitic acid'],
  [/\b(?:axit glutamic)\b/i, 'glutamic acid'],
  [/\b(?:glucozo|glucose|c6h12o6|c₆h₁₂o₆)\b/i, 'glucose'],
  [/\b(?:fructozo|fructose)\b/i, 'fructose'],
  [/\b(?:saccarozo|sucrose|c12h22o11|c₁₂h₂₂o₁₁)\b/i, 'sucrose'],
  [/\b(?:etanol|ethanol|ancol etylic|c2h5oh|c₂h₅oh)\b/i, 'ethanol'],
  [/\b(?:metanol|methanol|ch3oh|ch₃oh)\b/i, 'methanol'],
  [/\b(?:glixerol|glycerol|glycerin|c3h5\(oh\)3)\b/i, 'glycerol'],
  [/\b(?:phenol|c6h5oh|c₆h₅oh)\b/i, 'phenol'],
  [/\b(?:anilin|aniline|c6h5nh2)\b/i, 'aniline'],
  [/\b(?:benzen|benzene|c6h6|c₆h₆)\b/i, 'benzene'],
  [/\b(?:toluen|toluene|c7h8)\b/i, 'toluene'],
  [/\b(?:stiren|styrene)\b/i, 'styrene'],
  [/\b(?:metan|methane|ch4|ch₄)\b/i, 'methane'],
  [/\b(?:etilen|ethylene|c2h4|c₂h₄)\b/i, 'ethylene'],
  [/\b(?:axetilen|acetylene|c2h2|c₂h₂)\b/i, 'acetylene'],
  [/\b(?:etyl axetat|ethyl acetate|ch3cooc2h5)\b/i, 'ethyl acetate'],
  [/\b(?:aspirin|axit axetylsalixylic)\b/i, 'aspirin'],
  [/\b(?:caffeine|cafein|caffein)\b/i, 'caffeine'],
  [/\b(?:paracetamol|acetaminophen)\b/i, 'acetaminophen'],
  [/\b(?:vitamin c|axit ascorbic|ascorbic acid)\b/i, 'ascorbic acid'],
  [/\b(?:amoniac|ammonia|nh3|nh₃)\b/i, 'ammonia'],
  [/\b(?:ure|urea|\(nh2\)2co)\b/i, 'urea'],
  [/\b(?:natri hidroxit|natri hidroxid|xut|naoh)\b/i, 'sodium hydroxide'],
  [/\b(?:kali hidroxit|koh)\b/i, 'potassium hydroxide'],
  [/\b(?:kali pemanganat|thuoc tim|kmno4|kmno₄)\b/i, 'potassium permanganate'],
  [/\b(?:dong sunfat|cuso4|cuso₄)\b/i, 'copper sulfate'],
  [/\b(?:canxi cacbonat|da voi|caco3|caco₃)\b/i, 'calcium carbonate'],
  [/\b(?:natri hidrocacbonat|baking soda|nahco3|nahco₃)\b/i, 'sodium bicarbonate'],
  [/\b(?:natri clorua|muoi an|nacl)\b/i, 'sodium chloride'],
  [/\b(?:hidro peoxit|nuoc oxi gia|h2o2|h₂o₂)\b/i, 'hydrogen peroxide'],
  [/\b(?:luminol)\b/i, 'luminol'],
  [/\b(?:glyxin|glycine)\b/i, 'glycine'],
  [/\b(?:alanin|alanine)\b/i, 'alanine'],
  [/\b(?:valin|valine)\b/i, 'valine'],
  [/\b(?:lysin|lysine)\b/i, 'lysine'],
];

interface PubChemPropertyResponse {
  PropertyTable?: {
    Properties?: Array<{
      CID?: number;
      MolecularFormula?: string;
      MolecularWeight?: string | number;
      IUPACName?: string;
      ConnectivitySMILES?: string;
      CanonicalSMILES?: string;
    }>;
  };
}

function extractPubChemCandidates(message: string): string[] {
  const folded = foldVietnamese(message);
  const found: string[] = [];
  for (const [rx, pubchemName] of CHEM_ALIAS_TO_PUBCHEM) {
    if (rx.test(folded) || rx.test(message)) {
      if (!found.includes(pubchemName)) {
        found.push(pubchemName);
      }
      if (found.length >= 2) break;
    }
  }
  return found;
}

async function fetchPubChemFacts(message: string): Promise<string | null> {
  const candidates = extractPubChemCandidates(message);
  if (candidates.length === 0) return null;

  const results = await Promise.all(
    candidates.map(async (name) => {
      const url = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(
        name
      )}/property/MolecularFormula,MolecularWeight,IUPACName,ConnectivitySMILES/JSON`;
      const data = await fetchJsonWithTimeout<PubChemPropertyResponse>(url);
      const prop = data?.PropertyTable?.Properties?.[0];
      if (!prop) return null;
      const parts = [
        `Chất: ${name} (PubChem CID ${prop.CID ?? 'N/A'})`,
        prop.MolecularFormula ? `CTPT: ${prop.MolecularFormula}` : '',
        prop.MolecularWeight ? `Phân tử khối (M): ${prop.MolecularWeight} g/mol` : '',
        prop.IUPACName ? `Tên IUPAC: ${sanitizePlainText(prop.IUPACName, 140)}` : '',
        prop.ConnectivitySMILES || prop.CanonicalSMILES
          ? `SMILES: ${sanitizePlainText(prop.ConnectivitySMILES || prop.CanonicalSMILES, 100)}`
          : '',
      ].filter(Boolean);
      return parts.join(' | ');
    })
  );

  const valid = results.filter((r): r is string => Boolean(r));
  if (valid.length === 0) return null;
  return `TRA CỨU PUBCHEM (NIH):\n${valid.map((v) => `- ${v}`).join('\n')}`;
}

interface WikiSearchExtractResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        extract?: string;
        index?: number;
      }
    >;
  };
}

function buildWikipediaSearchQuery(message: string): string {
  return message
    .replace(
      /\b(cho mình hỏi|cho em hỏi|cho hỏi|hãy|giải thích|phân tích|trình bày|tóm tắt|chi tiết|ngắn gọn|kèm theo|phương trình phản ứng|phương trình minh họa|là gì|là ai|tại sao|vì sao|như thế nào|ở đâu|khi nào|bao nhiêu|giúp mình|với nha|nhé|nha|bạn ơi|please|explain|what is|who is|tell me about|how does)\b/gi,
      ' '
    )
    .replace(/[?!.,;:"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110);
}

function shouldQueryWikipedia(message: string): boolean {
  const folded = foldVietnamese(message);
  // Only hit Wikipedia for explicit real-world entities, Nobel prizes, scientists, history, or external lookups —
  // NOT standard high-school chemistry reactions/concepts that Qwen3.5-9B already knows natively.
  return /\b(nobel|nha khoa hoc|nha hoa hoc|nha vat ly|phat minh|phat hien|lich su|nguon goc|ai la|ai phat minh|who invented|who discovered|history of|wikipedia|wiki|nam \d{4}|moi nhat|hien nay|ung dung thuc te|dinh nghia.*thuoc|duoc pham)\b/i.test(
    folded
  );
}

function isRelevantWikiTitle(query: string, title: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[?!.,;:"'()[\]{}]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const qRaw = norm(query);
  const tRaw = norm(title);
  if (!tRaw) return false;

  // Reject accent-collision false positives (e.g. "bạc" matching "Bác Hồ"):
  // compare exact accented words (>= 3 chars) so "bạc" NEVER matches "bác"!
  const qWords = qRaw.split(' ').filter((w) => w.length >= 3);
  const tWords = tRaw.split(' ').filter((w) => w.length >= 3);
  if (qWords.length === 0 || tWords.length === 0) return false;

  const exactOverlap = tWords.filter((tw) => qWords.includes(tw)).length;
  // Require strong title relevance: either title phrase appears in query or >= half of title words match exact accented query words
  if (qRaw.includes(tRaw)) return true;
  return exactOverlap >= Math.max(1, Math.ceil(tWords.length * 0.6));
}

async function fetchWikipediaFacts(
  message: string,
  lang: 'vi' | 'en'
): Promise<string | null> {
  if (!shouldQueryWikipedia(message)) return null;
  const searchQuery = buildWikipediaSearchQuery(message);
  if (searchQuery.length < 3) return null;

  const wikiHost = lang === 'en' ? 'en.wikipedia.org' : 'vi.wikipedia.org';
  const url =
    `https://${wikiHost}/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=3` +
    `&prop=extracts&exintro=1&explaintext=1&exchars=380&format=json`;

  const data = await fetchJsonWithTimeout<WikiSearchExtractResponse>(url);
  const pagesObj = data?.query?.pages;
  if (!pagesObj) return null;

  const pages = Object.values(pagesObj)
    .filter(
      (p) =>
        p &&
        typeof p.title === 'string' &&
        typeof p.extract === 'string' &&
        p.extract.trim().length > 40 &&
        isRelevantWikiTitle(searchQuery, p.title)
    )
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
    .slice(0, 1);

  if (pages.length === 0) return null;

  const lines = pages.map((p) => {
    const title = sanitizePlainText(p.title || '', 80);
    const extract = sanitizePlainText(p.extract || '', 360);
    return `- [${title}]: ${extract}`;
  });
  return `TRA CỨU WIKIPEDIA (${lang.toUpperCase()}):\n${lines.join('\n')}`;
}

/**
 * Parallel low-latency live knowledge lookup (<2.4s max):
 *  1. Always adds real-time Vietnam date/time.
 *  2. Adds live BWAN CLUB verified donation fund & Top 5 leaderboard when donation/fund is mentioned.
 *  3. Adds PubChem (NIH) exact molecular data + Wikipedia summaries for external/chemistry lookups,
 *     returned in `externalDocument` so ChemShield-MI inspects all external text for prompt injection.
 */
export async function gatherLiveGrounding(
  message: string,
  lang: 'vi' | 'en'
): Promise<LiveGroundingResult> {
  const internalParts: string[] = [getVietnamDateTimeContext()];
  const usedSources: string[] = ['time'];

  if (isTrivialShortMessage(message)) {
    return {
      internalContext: internalParts.join('\n'),
      externalDocument: '',
      usedSources,
    };
  }

  const wantDonations = isDonationOrLeaderboardQuery(message);
  const purelyClub = isPurelyInternalClubQuery(message);
  const quantitative = isQuantitativeChemProblem(message);

  const [donationText, pubchemText, wikiText] = await Promise.all([
    wantDonations ? fetchLiveClubFundSnapshot() : Promise.resolve(null),
    !purelyClub ? fetchPubChemFacts(message) : Promise.resolve(null),
    !purelyClub && !quantitative ? fetchWikipediaFacts(message, lang) : Promise.resolve(null),
  ]);

  if (donationText) {
    internalParts.push(donationText);
    usedSources.push('live-donations');
  }

  const externalParts: string[] = [];
  if (pubchemText) {
    externalParts.push(pubchemText);
    usedSources.push('pubchem');
  }
  if (wikiText) {
    externalParts.push(wikiText);
    usedSources.push('wikipedia');
  }

  return {
    internalContext: internalParts.join('\n\n'),
    externalDocument: externalParts.join('\n\n'),
    usedSources,
  };
}
