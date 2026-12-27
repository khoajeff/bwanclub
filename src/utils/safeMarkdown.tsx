import React from 'react';

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; start: number; items: string[] }
  | { type: 'paragraph'; text: string };

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  h: 'ₕ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  l: 'ₗ',
  m: 'ₘ',
  n: 'ₙ',
  o: 'ₒ',
  p: 'ₚ',
  r: 'ᵣ',
  s: 'ₛ',
  t: 'ₜ',
  u: 'ᵤ',
  v: 'ᵥ',
  x: 'ₓ',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
};

function toUnicodeSub(str: string): string {
  return [...str].map((ch) => SUBSCRIPT_MAP[ch] ?? ch).join('');
}

function toUnicodeSup(str: string): string {
  return [...str].map((ch) => SUPERSCRIPT_MAP[ch] ?? ch).join('');
}

function convertLatexChemBody(body: string): string {
  let out = body;
  // Unwrap \text{}, \ce{}, \mathrm{} (repeat twice for nested tags like \text{H}_2)
  for (let i = 0; i < 2; i += 1) {
    out = out.replace(/\\(?:ce|text|mathrm|mathbf|mathit|operatorname)\{([^{}]+)\}/g, '$1');
  }
  out = out.replace(/\\xrightarrow(?:\[[^\]]*\])?\{([^{}]+)\}/g, (_, cond: string) => {
    const cleanCond = convertLatexChemBody(cond).trim();
    return cleanCond ? ` —(${cleanCond})→ ` : ' → ';
  });
  out = out.replace(/\\(?:longrightarrow|rightarrow|to)\b/g, '→');
  out = out.replace(/\\(?:longleftarrow|leftarrow)\b/g, '←');
  out = out.replace(/\\(?:rightleftharpoons|leftrightharpoons|leftrightarrow)\b/g, '⇌');
  out = out.replace(/\\uparrow\b/g, '↑');
  out = out.replace(/\\downarrow\b/g, '↓');
  out = out.replace(/\\Delta\b/g, 'Δ');
  out = out.replace(/\\cdot\b/g, '·');
  out = out.replace(/\\times\b/g, '×');
  out = out.replace(/\\approx\b/g, '≈');
  out = out.replace(/\\(?:leq|le)\b/g, '≤');
  out = out.replace(/\\(?:geq|ge)\b/g, '≥');
  out = out.replace(/\\(?:neq|ne)\b/g, '≠');
  out = out.replace(/\\pm\b/g, '±');
  out = out.replace(/\^\{?\\circ\}?|\\degree\b/g, '°');
  // Resolve sub/superscripts BEFORE \frac so nested \frac{m_{Fe}}{M_{Fe}} matches cleanly!
  out = out.replace(/_([0-9+-])/g, (_, sub: string) => toUnicodeSub(sub));
  out = out.replace(/\^([0-9+-])/g, (_, sup: string) => toUnicodeSup(sup));
  out = out.replace(/_\{([^{}]+)\}/g, (_, sub: string) => {
    const trimmedSub = sub.trim();
    // Chemical labels with uppercase letters (e.g. n_{Fe}, V_{H₂}) look much crisper as n(Fe), V(H₂)
    if (/[A-Z]/.test(trimmedSub)) {
      return `(${trimmedSub})`;
    }
    return toUnicodeSub(trimmedSub);
  });
  out = out.replace(/_([a-zA-Z])/g, (_, sub: string) =>
    /[A-Z]/.test(sub) ? `(${sub})` : toUnicodeSub(sub)
  );
  out = out.replace(/\^\{([^{}]+)\}/g, (_, sup: string) => toUnicodeSup(sup));
  // Resolve fractions (repeat twice for nested fractions)
  for (let i = 0; i < 2; i += 1) {
    out = out.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, num: string, den: string) => {
      const a = num.trim();
      const b = den.trim();
      const wrapA = /\s[+-]\s/.test(a) ? `(${a})` : a;
      const wrapB = /\s[+-]\s/.test(b) ? `(${b})` : b;
      return `${wrapA} / ${wrapB}`;
    });
  }
  out = out.replace(/\\[,;:! ]/g, ' ');
  return out.replace(/\s{2,}/g, ' ').trim();
}

/**
 * Cleanly converts LaTeX chemistry/math formulas (e.g. `$H_2O$`, `$$2Na + 2H_2O \rightarrow 2NaOH + H_2\uparrow$$`)
 * into crisp Unicode notation (`H₂O`, `2Na + 2H₂O → 2NaOH + H₂ ↑`) so chat replies never show raw `$` tokens.
 */
export function formatChemistryUnicode(rawText: string): string {
  if (!rawText) return '';
  let text = rawText;

  // Display math: $$...$$ or \[...\]
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, inner: string) =>
    `\n**${convertLatexChemBody(inner)}**\n`
  );
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_, inner: string) =>
    `\n**${convertLatexChemBody(inner)}**\n`
  );

  // Inline math: $...$ (avoid matching lone currency like "$30") and \(...\)
  text = text.replace(/\\\((.+?)\\\)/g, (_, inner: string) =>
    convertLatexChemBody(inner)
  );
  text = text.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, inner: string) =>
    convertLatexChemBody(inner)
  );

  return text;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(trimmed) && trimmed.includes('-');
}

/**
 * Pure, deterministic block parser for safe chat Markdown rendering.
 * Supports: headings (#/##/###), blockquotes (>), Markdown tables, unordered lists (-, *, •),
 * ordered lists (1., 2.), and paragraphs. Never produces raw HTML.
 */
export function parseMarkdownBlocks(rawText: string): MarkdownBlock[] {
  const normalized = formatChemistryUnicode(rawText || '')
    .replace(/\r\n/g, '\n')
    .trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    // Markdown table: header row + |---| separator + data rows
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        !isTableSeparatorLine(lines[i])
      ) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      if (headers.length > 0) {
        blocks.push({ type: 'table', headers, rows });
        continue;
      }
    }

    // Heading: #, ##, ###
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote: > ...
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Unordered list: -, *, •
    if (/^([-*•])\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^([-*•])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*•])\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list: 1. ... (preserve explicit start index when paragraphs split items)
    const olStartMatch = line.match(/^(\d+)[.)]\s+/);
    if (olStartMatch) {
      const start = Math.max(1, parseInt(olStartMatch[1], 10) || 1);
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', start, items });
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim().length > 0 &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^([-*•])\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes('|') &&
        i + 1 < lines.length &&
        isTableSeparatorLine(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join('\n') });
    }
  }

  return blocks;
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

const SAFE_CLUB_PATH_RX =
  /^\/(du-an(?:\/[a-z0-9-]+)?|3d-molecular-studio|molecular-studio|bwan-draw|draw|18-nguyen-to-nhan-cach|giai-ma-18-nguyen-to-nhan-cach|phan-ban|su-kien|lab-ao|bwan-bit-lab|virtual-lab|donate|quyen-gop|leaderboard|bxh|bxh-top-donate)$/i;

/**
 * Strictly validates internal BWAN CLUB routes (rejecting javascript:, data:, or arbitrary external URLs).
 */
export function resolveSafeClubPath(raw: string): string | null {
  const trimmed = (raw || '').trim().replace(/[.,;:!?)]+$/, '');
  const withoutOrigin = trimmed.replace(/^https?:\/\/(?:www\.)?bwanclub\.com(?=\/)/i, '');
  const normalized = withoutOrigin.replace(/\/+$/, '');
  if (!SAFE_CLUB_PATH_RX.test(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Pure inline tokenizer for clickable internal BWAN links, `code`, **bold**, and *italic* without HTML injection.
 * Gracefully hides incomplete trailing `**` markers mid-stream to prevent visual flicker.
 */
export function parseInlineTokens(text: string): InlineToken[] {
  let safeText = text;
  const boldMarkers = safeText.match(/\*\*/g);
  if (boldMarkers && boldMarkers.length % 2 === 1) {
    const lastOpen = safeText.lastIndexOf('**');
    if (lastOpen !== -1) {
      safeText = safeText.slice(0, lastOpen) + safeText.slice(lastOpen + 2);
    }
  }
  const tokens: InlineToken[] = [];
  // Match: [label](url), `code`, **bold**, *italic*, or bare internal BWAN paths (/du-an..., /donate, /leaderboard, etc.)
  const regex =
    /(\[[^\]\n]+\]\([^)\s]+\)|`[^`\n]+`|\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|(?:^|(?<=[\s([{"'–—:]))(?:https?:\/\/(?:www\.)?bwanclub\.com)?\/(?:du-an(?:\/[a-z0-9-]+)?|3d-molecular-studio|molecular-studio|bwan-draw|draw|18-nguyen-to-nhan-cach|giai-ma-18-nguyen-to-nhan-cach|phan-ban|su-kien|lab-ao|bwan-bit-lab|virtual-lab|donate|quyen-gop|leaderboard|bxh|bxh-top-donate)(?=$|[\s.,;:!?)}\]'"–—]))/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(safeText)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: safeText.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('[') && raw.includes('](') && raw.endsWith(')')) {
      const splitIdx = raw.indexOf('](');
      const label = raw.slice(1, splitIdx).trim();
      const target = raw.slice(splitIdx + 2, -1).trim();
      const safeHref = resolveSafeClubPath(target);
      if (safeHref && label) {
        tokens.push({ type: 'link', label, href: safeHref });
      } else {
        tokens.push({ type: 'text', value: label || raw });
      }
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length > 2) {
      const inner = raw.slice(1, -1);
      const safeHref = resolveSafeClubPath(inner);
      if (safeHref) {
        tokens.push({ type: 'link', label: safeHref, href: safeHref });
      } else {
        tokens.push({ type: 'code', value: inner });
      }
    } else if (raw.startsWith('**') && raw.endsWith('**') && raw.length > 4) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      tokens.push({ type: 'italic', value: raw.slice(1, -1) });
    } else {
      const safeHref = resolveSafeClubPath(raw);
      if (safeHref) {
        tokens.push({ type: 'link', label: safeHref, href: safeHref });
      } else {
        tokens.push({ type: 'text', value: raw });
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < safeText.length) {
    tokens.push({ type: 'text', value: safeText.slice(lastIndex) });
  }

  return tokens;
}

function renderInline(
  text: string,
  onNavigatePath?: (path: string) => void
): React.ReactNode {
  const tokens = parseInlineTokens(text);
  return tokens.map((token, idx) => {
    if (token.type === 'bold') {
      return (
        <strong key={idx} className="font-bold text-[#1F1F2E] dark:text-white">
          {renderInline(token.value, onNavigatePath)}
        </strong>
      );
    }
    if (token.type === 'italic') {
      return (
        <em key={idx} className="italic text-[#312E81] dark:text-[#DDD6FE]">
          {renderInline(token.value, onNavigatePath)}
        </em>
      );
    }
    if (token.type === 'link') {
      return (
        <a
          key={idx}
          href={token.href}
          onClick={(e) => {
            if (onNavigatePath) {
              e.preventDefault();
              onNavigatePath(token.href);
            }
          }}
          className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#EFEFFE] dark:bg-[#6C63FF]/25 text-[#4F46E5] dark:text-[#C4B5FD] hover:bg-[#6C63FF] hover:text-white dark:hover:bg-[#6C63FF] dark:hover:text-white font-semibold text-[13px] underline decoration-[#6C63FF]/45 underline-offset-2 transition-colors cursor-pointer break-all"
        >
          {token.label}
        </a>
      );
    }
    if (token.type === 'code') {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-[#EFEFFE] dark:bg-[#6C63FF]/25 text-[#4F46E5] dark:text-[#C4B5FD] font-mono text-[12px] font-semibold"
        >
          {token.value}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token.value}</React.Fragment>;
  });
}

/**
 * XSS-safe React Markdown renderer for BWAN CLUB Assistant messages.
 * Renders headings, tables, blockquotes, ordered/unordered lists, bold, italic,
 * clickable internal club links, and inline code purely as React nodes.
 */
export const SafeMarkdown: React.FC<{
  text: string;
  onNavigatePath?: (path: string) => void;
}> = ({ text, onNavigatePath }) => {
  const blocks = parseMarkdownBlocks(text);

  return (
    <div className="space-y-2 leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          const sizeClass =
            block.level === 1
              ? 'text-[15px] font-extrabold'
              : block.level === 2
              ? 'text-[14.5px] font-extrabold'
              : 'text-[13.5px] font-bold';
          return (
            <h4
              key={idx}
              className={`${sizeClass} text-[#1F1F2E] dark:text-white tracking-tight pt-0.5`}
            >
              {renderInline(block.text, onNavigatePath)}
            </h4>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="my-1.5 overflow-x-auto rounded-xl border border-[var(--surface-border)]"
            >
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EFEFFE] dark:bg-[#6C63FF]/20 border-b border-[var(--surface-border)]">
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-2.5 py-1.5 font-bold text-[#1F1F2E] dark:text-white"
                      >
                        {renderInline(h, onNavigatePath)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {block.headers.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-2.5 py-1.5 align-top text-[var(--text-primary)]"
                        >
                          {renderInline(row[cIdx] ?? '', onNavigatePath)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="border-l-3 border-[#6C63FF] pl-3 py-1 my-1 bg-[#F5F4FF] dark:bg-[#6C63FF]/15 rounded-r-lg text-[13px] italic text-[#3F3D56] dark:text-[#CBD5E1]"
            >
              {block.lines.map((qLine, qIdx) => (
                <p key={qIdx}>{renderInline(qLine, onNavigatePath)}</p>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-4 space-y-1">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item, onNavigatePath)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol
              key={idx}
              start={block.start}
              className="list-decimal pl-5 space-y-1"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInline(item, onNavigatePath)}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {renderInline(block.text, onNavigatePath)}
          </p>
        );
      })}
    </div>
  );
};
