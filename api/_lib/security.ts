import crypto from 'crypto';

/**
 * Shared AppSec utilities for BWAN CLUB backend (both Vercel Serverless Functions and Express server.ts).
 * - Distributed IP rate limiting (Upstash Redis REST API + safe in-memory fallback)
 * - Optional Cloudflare Turnstile CAPTCHA verification
 * - XSS / HTML stripping & control-character sanitization
 * - Vietnamese (accented & unaccented) + English profanity filtering
 * - PayOS HMAC-SHA256 signature creation & constant-time verification
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSec: number;
  backend: 'upstash-redis' | 'memory-fallback';
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

function pruneMemoryBuckets(now: number): void {
  if (memoryBuckets.size < 1000) return;
  for (const [key, bucket] of memoryBuckets.entries()) {
    if (bucket.resetAt <= now) {
      memoryBuckets.delete(key);
    }
  }
}

/**
 * Extracts client IP safely from standard proxy headers (Vercel / Cloudflare / Nginx / Express).
 */
export function getClientIp(req: {
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
}): string {
  const headers = req.headers || {};
  const cfIp = headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();

  const xRealIp = headers['x-real-ip'];
  if (typeof xRealIp === 'string' && xRealIp.trim()) return xRealIp.trim();

  const xff = headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0 && xff[0]) {
    return xff[0].split(',')[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * Distributed IP rate limiter supporting Upstash Redis REST API (`UPSTASH_REDIS_REST_URL` &
 * `UPSTASH_REDIS_REST_TOKEN`), with an automatic safe in-memory sliding-window fallback
 * when Redis is not configured or temporarily unreachable.
 */
export async function checkRateLimit(
  namespace: string,
  identifier: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  const safeId = identifier.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'unknown';
  const redisUrl = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  ).trim();
  const redisToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (redisUrl && redisToken) {
    try {
      const windowBucket = Math.floor(Date.now() / (windowSec * 1000));
      const key = `bwan:rl:${namespace}:${safeId}:${windowBucket}`;
      const res = await fetch(`${redisUrl.replace(/\/+$/, '')}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, windowSec + 2],
        ]),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[0]?.result ?? 1);
        const resetAfterSec = Math.max(
          1,
          windowSec - (Math.floor(Date.now() / 1000) % windowSec)
        );
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetAfterSec,
          backend: 'upstash-redis',
        };
      }
    } catch {
      // Fall through to safe in-memory rate limit if Redis has a transient error
    }
  }

  const now = Date.now();
  pruneMemoryBuckets(now);
  const bucketKey = `${namespace}:${safeId}`;
  const existing = memoryBuckets.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    memoryBuckets.set(bucketKey, {
      count: 1,
      resetAt: now + windowSec * 1000,
    });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAfterSec: windowSec,
      backend: 'memory-fallback',
    };
  }

  existing.count += 1;
  const resetAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAfterSec,
    backend: 'memory-fallback',
  };
}

/**
 * Resets in-memory rate-limit buckets (for deterministic unit tests only).
 */
export function _resetMemoryRateLimitsForTests(): void {
  memoryBuckets.clear();
}

/**
 * Verifies Cloudflare Turnstile token when `TURNSTILE_SECRET_KEY` is configured.
 * If `TURNSTILE_SECRET_KEY` is unset, gracefully passes (non-blocking optional integration).
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true };
  }

  if (!token || typeof token !== 'string' || token.trim().length < 10) {
    return { ok: false, error: 'Missing Turnstile security verification token.' };
  }

  try {
    const formData = new URLSearchParams();
    formData.set('secret', secret);
    formData.set('response', token.trim());
    if (remoteIp && remoteIp !== 'unknown') {
      formData.set('remoteip', remoteIp);
    }

    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      }
    );

    if (!res.ok) {
      return { ok: false, error: 'Turnstile verification service error.' };
    }

    const json = (await res.json()) as { success?: boolean };
    if (json.success === true) {
      return { ok: true };
    }
    return { ok: false, error: 'Turnstile verification failed.' };
  } catch {
    return { ok: false, error: 'Turnstile verification request failed.' };
  }
}

/**
 * Strips HTML tags, dangerous protocol payloads, and control characters,
 * collapsing excess whitespace and capping string length.
 */
export function sanitizePlainText(raw: unknown, maxLength: number): string {
  const str = typeof raw === 'string' ? raw : String(raw ?? '');
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/(?:javascript|vbscript|data):/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalizes Vietnamese diacritics to ASCII lowercase for reliable matching & profanity checks.
 */
export function foldVietnamese(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

/**
 * Profanity & sensitive-word patterns covering both accented and unaccented Vietnamese
 * plus common English slurs/profanity. Uses word-boundary aware matching so innocent
 * Vietnamese words (like "học", "lớn", "cục") are never falsely flagged.
 */
const PROFANITY_FOLDED_PATTERNS: RegExp[] = [
  /\b(d[i1!]t|d[e3]t|d[i1!]t\s*m[e3]|d[m]|d[k]m|d[c]m|v[c]l|v[l]|c[c]|c[l]|d[u]m[a]|du\s*ma|do\s*ma|dit\s*con\s*me|con\s*cac|cai\s*lon|mat\s*lon|xao\s*lon|xao\s*l|buoi|cak|cac|lon|l0n|dmm|cmn|cmm|ngu\s*lon|cho\s*de|thang\s*cho|con\s*cho|suc\s*vat|me\s*may|bo\s*may|cha\s*may|cut\s*me|che\s*t\s*me|khon\s*nan|mat\s*day|vo\s*hoc|dien\s*khung)\b/gi,
  /\b(f+u+c+k+|s+h+i+t+|b+i+t+c+h+|a+s+s+h+o+l+e+|c+u+n+t+|w+h+o+r+e+|s+l+u+t+|d+i+c+k+|p+u+s+s+y+|n+i+g+g+a+|n+i+g+g+e+r+|f+a+g+g+o+t+|m+o+t+h+e+r+f+u+c+k+e+r+)\b/gi,
];

// Explicit accented Vietnamese profanity that shouldn't collide with clean words like "lớn" (big) or "cần"
const ACCENTED_VI_PROFANITY: RegExp[] = [
  /(?:^|[\s,.;:!?()'"-])(địt|đụ|đéo|đếch|đm|đkm|đcm|lồn|cặc|buồi|chó đẻ|súc vật|khốn nạn|mất dạy|đồ ngu|óc chó)(?=$|[\s,.;:!?()'"-])/gi,
];

/**
 * Checks whether a string contains profane or sensitive language.
 */
export function containsProfanity(text: string): boolean {
  if (!text) return false;

  for (const rx of ACCENTED_VI_PROFANITY) {
    rx.lastIndex = 0;
    if (rx.test(text)) return true;
  }

  // Distinguish clean Vietnamese "lớn" (big) from unaccented "lon" (profanity):
  // If original text contains accented "lớn" / "lợn" / "lòn", strip those safe words before unaccented check.
  const withoutSafeWords = text
    .replace(/\b(lớn|lợn|lòn|cần|cận|cắn|đứt|đất|đặt|đút|buổi|buội|cục|cực|cốc|cóc|các)\b/gi, ' ');
  const folded = foldVietnamese(withoutSafeWords);

  for (const rx of PROFANITY_FOLDED_PATTERNS) {
    rx.lastIndex = 0;
    if (rx.test(folded)) return true;
  }

  return false;
}

/**
 * Masks profane words in public messages/affiliations while preserving clean text.
 */
export function sanitizePublicMessage(raw: unknown, maxLength = 220): string {
  let clean = sanitizePlainText(raw, maxLength);
  if (!clean) return '';

  // Mask accented Vietnamese profanity first
  for (const rx of ACCENTED_VI_PROFANITY) {
    clean = clean.replace(rx, (match, word) => match.replace(word, '***'));
  }

  // Mask token-by-token for unaccented/English profanity while preserving safe accented Vietnamese words
  const tokens = clean.split(/(\s+)/);
  const maskedTokens = tokens.map((tok) => {
    if (!tok.trim()) return tok;
    if (/^(lớn|lợn|lòn|cần|cận|cắn|đứt|đất|đặt|đút|buổi|buội|cục|cực|cốc|cóc|các)[.,!?;:]*$/i.test(tok)) {
      return tok;
    }
    const foldedTok = foldVietnamese(tok);
    for (const rx of PROFANITY_FOLDED_PATTERNS) {
      rx.lastIndex = 0;
      if (rx.test(foldedTok)) {
        return '***';
      }
    }
    return tok;
  });

  // Also catch 2-word profane phrases like "du ma", "con cac", "mat day"
  let result = maskedTokens.join('');
  if (containsProfanity(result)) {
    // Fallback full phrase masking on unaccented two-word matches
    result = result.replace(
      /\b(du\s+ma|do\s+ma|dit\s+me|dit\s+con\s+me|con\s+cac|cai\s+lon|mat\s+lon|xao\s+lon|ngu\s+lon|cho\s+de|thang\s+cho|con\s+cho|suc\s+vat|me\s+may|bo\s+may|cha\s+may|khon\s+nan|mat\s+day|vo\s+hoc)\b/gi,
      '***'
    );
  }

  return result.trim().slice(0, maxLength);
}

/**
 * Sanitizes a public donor name: strips HTML/control chars, removes bank transfer prefixes like "BWAN ",
 * enforces max length, and replaces any profane/inappropriate name with "Nhà hảo tâm".
 */
export function sanitizePublicDonorName(raw: unknown, maxLength = 60): string {
  const stripped = sanitizePlainText(raw, maxLength)
    .replace(/^.*?\bBWAN\s*/i, '')
    .trim();

  if (!stripped || stripped.length < 1) {
    return 'Nhà hảo tâm';
  }

  if (containsProfanity(stripped)) {
    return 'Nhà hảo tâm';
  }

  return stripped;
}

/**
 * Validates common email format strictly.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && email.trim().length <= 120;
}

/**
 * Validates Vietnamese phone number or general international phone format.
 */
export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-().+]/g, '');
  return /^[0-9]{9,15}$/.test(digits);
}

/**
 * Checks hidden honeypot field — bots auto-fill hidden fields; real users leave them empty.
 */
export function isHoneypotTriggered(body: Record<string, unknown> | undefined): boolean {
  if (!body || typeof body !== 'object') return false;
  const hpFields = ['website', 'company_hp', 'honeypot', '_hp'];
  return hpFields.some((field) => {
    const val = body[field];
    return typeof val === 'string' && val.trim().length > 0;
  });
}

/**
 * Computes PayOS canonical data string (alphabetically sorted keys, `key=value&...`)
 * and HMAC-SHA256 hex digest using `PAYOS_CHECKSUM_KEY`.
 */
export function computePayosDataSignature(
  data: Record<string, unknown>,
  checksumKey: string
): string {
  const sortedKeys = Object.keys(data).sort();
  const canonical = sortedKeys
    .map((key) => {
      let val = data[key];
      if (val === null || val === undefined || val === 'null' || val === 'undefined') {
        val = '';
      } else if (typeof val === 'object') {
        val = JSON.stringify(val);
      }
      return `${key}=${String(val)}`;
    })
    .join('&');

  return crypto
    .createHmac('sha256', checksumKey)
    .update(canonical)
    .digest('hex');
}

/**
 * Constant-time verification of PayOS Webhook HMAC-SHA256 signature.
 */
export function verifyPayosWebhookSignature(
  webhookData: Record<string, unknown>,
  providedSignature: string,
  checksumKey: string
): boolean {
  if (
    !webhookData ||
    typeof webhookData !== 'object' ||
    !providedSignature ||
    typeof providedSignature !== 'string' ||
    !checksumKey
  ) {
    return false;
  }

  const expectedHex = computePayosDataSignature(webhookData, checksumKey);
  const providedClean = providedSignature.trim().toLowerCase();

  if (expectedHex.length !== providedClean.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedHex, 'hex'),
      Buffer.from(providedClean, 'hex')
    );
  } catch {
    return false;
  }
}

/**
 * Builds PayOS Payment Link creation signature per PayOS v2 API spec:
 * `amount=$amount&cancelUrl=$cancelUrl&description=$description&orderCode=$orderCode&returnUrl=$returnUrl`
 */
export function computePayosCreateSignature(
  params: {
    amount: number;
    cancelUrl: string;
    description: string;
    orderCode: number;
    returnUrl: string;
  },
  checksumKey: string
): string {
  return computePayosDataSignature(
    {
      amount: params.amount,
      cancelUrl: params.cancelUrl,
      description: params.description,
      orderCode: params.orderCode,
      returnUrl: params.returnUrl,
    },
    checksumKey
  );
}
