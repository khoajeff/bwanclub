import {
  checkRateLimit,
  computePayosCreateSignature,
  foldVietnamese,
  sanitizePlainText,
  sanitizePublicDonorName,
  sanitizePublicMessage,
  verifyPayosWebhookSignature,
} from './security.js';
import { readCollection, writeCollection } from './storage.js';

export interface VerifiedDonationRecord {
  id: string;
  paymentLinkId: string;
  orderCode: string;
  name: string;
  affiliation: string;
  amountVnd: number;
  message: string;
  timestampIso: string;
  verifiedReceiptCode: string;
  wishLocked?: boolean;
  wishAttachedAt?: string;
  source?: 'payos-webhook' | 'payos-status' | 'apps-script';
}

export interface PendingDonationIntent {
  orderCode: string;
  paymentLinkId: string;
  name: string;
  affiliation: string;
  expectedAmountVnd: number;
  message: string;
  receiptCode: string;
  createdAtIso: string;
}

const VERIFIED_COLLECTION = 'verified-donations';
const PENDING_INTENTS_COLLECTION = 'donation-intents';

const DEFAULT_AFFILIATION = 'Thành viên & Người yêu Hóa học BWAN CLUB';

function normalizeOrderCode(raw: unknown): string {
  const clean = String(raw ?? '')
    .trim()
    .replace(/^ORD-/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return clean;
}

function donorNamesMatchServer(nameA: string, nameB: string): boolean {
  const norm = (v: string) =>
    foldVietnamese(v)
      .replace(/^.*?\bbwan\s*/i, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const a = norm(nameA);
  const b = norm(nameB);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 3 && b.includes(a)) return true;
  if (b.length >= 3 && a.includes(b)) return true;
  return false;
}

function sanitizeDonationForPublic(
  item: VerifiedDonationRecord
): VerifiedDonationRecord {
  return {
    id: sanitizePlainText(item.id, 80) || `don_${item.orderCode || Date.now()}`,
    paymentLinkId: sanitizePlainText(item.paymentLinkId, 80),
    orderCode: normalizeOrderCode(item.orderCode),
    name: sanitizePublicDonorName(item.name, 60),
    affiliation:
      sanitizePublicMessage(item.affiliation, 80) || DEFAULT_AFFILIATION,
    amountVnd: Math.max(0, Math.round(Number(item.amountVnd) || 0)),
    message: sanitizePublicMessage(item.message, 220),
    timestampIso: item.timestampIso || new Date().toISOString(),
    verifiedReceiptCode:
      sanitizePlainText(item.verifiedReceiptCode, 40) ||
      `ORD-${normalizeOrderCode(item.orderCode) || 'VERIFIED'}`,
    wishLocked: Boolean(item.wishLocked || (item.message && item.message.trim().length > 0)),
    wishAttachedAt: item.wishAttachedAt,
    source: item.source,
  };
}

/**
 * Optionally fetches legacy Google Apps Script leaderboard strictly from the server
 * (only when `DONATION_APPS_SCRIPT_URL` is configured in server env vars — never exposed to client).
 */
async function fetchAppsScriptLeaderboardServer(): Promise<
  VerifiedDonationRecord[]
> {
  const scriptUrl = process.env.DONATION_APPS_SCRIPT_URL?.trim();
  if (!scriptUrl) return [];

  try {
    const secret = process.env.DONATION_APPS_SCRIPT_SECRET?.trim();
    const url = new URL(scriptUrl);
    url.searchParams.set('action', 'leaderboard');
    if (secret) {
      url.searchParams.set('secret', secret);
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as {
      data?: Array<{
        time?: string | number;
        name?: string;
        amount?: number | string;
        message?: string;
        orderCode?: string | number;
      }>;
    };
    if (!Array.isArray(payload?.data)) return [];

    const records: VerifiedDonationRecord[] = [];
    payload.data.forEach((rawItem, idx) => {
      if (!rawItem || typeof rawItem !== 'object') return;
      const amount = Math.round(Number(rawItem.amount) || 0);
      if (!Number.isFinite(amount) || amount <= 0) return;

      const rawName = String(rawItem.name ?? '').trim();
      if (rawName.toUpperCase() === 'VQRIO123') return;

      const parsedDate = rawItem.time ? new Date(String(rawItem.time)) : null;
      const timestampIso =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate.toISOString()
          : new Date(0).toISOString();

      const orderCode =
        normalizeOrderCode(rawItem.orderCode) ||
        `GS${idx}${Math.abs(amount)}`;

      records.push(
        sanitizeDonationForPublic({
          id: `gs_${idx}_${timestampIso}_${amount}`,
          paymentLinkId: `gs_${orderCode}`,
          orderCode,
          name: sanitizePublicDonorName(rawName, 60),
          affiliation: 'Người ủng hộ qua cổng QR CLB BWAN',
          amountVnd: amount,
          message: sanitizePublicMessage(rawItem.message || '', 220),
          timestampIso,
          verifiedReceiptCode: `ORD-${orderCode}`,
          source: 'apps-script',
        })
      );
    });

    return records;
  } catch {
    return [];
  }
}

/**
 * GET /api/donations — Returns ONLY verified PAID donations with full XSS & profanity sanitization.
 * Never returns unverified client intents or unverified wishes.
 */
export async function getPublicDonations(): Promise<{
  status: number;
  body: { donations: VerifiedDonationRecord[] };
}> {
  const [verifiedStored, remoteSheet] = await Promise.all([
    readCollection<VerifiedDonationRecord>(VERIFIED_COLLECTION),
    fetchAppsScriptLeaderboardServer(),
  ]);

  const merged: VerifiedDonationRecord[] = verifiedStored.map(
    sanitizeDonationForPublic
  );

  for (const remote of remoteSheet) {
    const exists = merged.some(
      (m) =>
        (remote.orderCode &&
          m.orderCode &&
          normalizeOrderCode(m.orderCode) ===
            normalizeOrderCode(remote.orderCode)) ||
        (Math.round(m.amountVnd) === Math.round(remote.amountVnd) &&
          donorNamesMatchServer(m.name, remote.name) &&
          Math.abs(
            new Date(m.timestampIso).getTime() -
              new Date(remote.timestampIso).getTime()
          ) < 60_000 * 10)
    );
    if (!exists) {
      merged.push(remote);
    }
  }

  merged.sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));

  return {
    status: 200,
    body: { donations: merged },
  };
}

/**
 * POST /api/payos-create — Creates a PayOS QR checkout link strictly on the server
 * using `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` (or server-side
 * `DONATION_APPS_SCRIPT_URL` proxy when configured), and records an authoritative
 * server-side PendingDonationIntent keyed by orderCode & paymentLinkId.
 */
export async function createPayosPaymentLink(
  body: Record<string, unknown>,
  clientIp: string,
  originUrl?: string
): Promise<{
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}> {
  const rl = await checkRateLimit('payos-create', clientIp, 10, 600);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rl.resetAfterSec) },
      body: {
        error: `Bạn đang tạo mã QR quá nhiều lần. Vui lòng thử lại sau ${rl.resetAfterSec} giây.`,
      },
    };
  }

  const rawName = sanitizePlainText(body?.donorName ?? body?.name ?? '', 60);
  const amountVnd = Math.round(Number(body?.amountVnd ?? body?.amount) || 0);
  const rawAffiliation = sanitizePublicMessage(body?.affiliation ?? '', 80);
  const rawMessage = sanitizePublicMessage(body?.message ?? '', 220);

  if (!rawName || rawName.length < 2) {
    return {
      status: 400,
      body: { error: 'Vui lòng nhập tên người ủng hộ (tối thiểu 2 ký tự).' },
    };
  }

  if (!Number.isFinite(amountVnd) || amountVnd < 2000 || amountVnd > 10_000_000_000) {
    return {
      status: 400,
      body: {
        error: 'Số tiền ủng hộ phải từ 2.000 VNĐ đến 10.000.000.000 VNĐ.',
      },
    };
  }

  const safeDonorName = sanitizePublicDonorName(rawName, 60);
  const safeAffiliation = rawAffiliation || DEFAULT_AFFILIATION;

  const payosClientId = process.env.PAYOS_CLIENT_ID?.trim();
  const payosApiKey = process.env.PAYOS_API_KEY?.trim();
  const payosChecksumKey = process.env.PAYOS_CHECKSUM_KEY?.trim();
  const appsScriptUrl = process.env.DONATION_APPS_SCRIPT_URL?.trim();

  let checkoutUrl = '';
  let paymentLinkId = '';
  let orderCodeStr = '';

  // Priority 1: Direct official PayOS API v2 (most secure, signed with PAYOS_CHECKSUM_KEY)
  if (payosClientId && payosApiKey && payosChecksumKey) {
    const numericOrderCode = Number(
      `${Date.now().toString().slice(-9)}${Math.floor(10 + Math.random() * 89)}`
    );
    const asciiShortName = foldVietnamese(safeDonorName)
      .replace(/[^a-z0-9 ]/gi, '')
      .trim()
      .toUpperCase()
      .slice(0, 18);
    const description = `BWAN ${asciiShortName || 'DONOR'}`.slice(0, 25);

    const baseAppUrl = (
      process.env.APP_URL ||
      originUrl ||
      'https://www.bwanclub.com'
    ).replace(/\/+$/, '');
    const returnUrl = `${baseAppUrl}/donate?payment=success`;
    const cancelUrl = `${baseAppUrl}/donate?payment=cancelled`;

    const signature = computePayosCreateSignature(
      {
        amount: amountVnd,
        cancelUrl,
        description,
        orderCode: numericOrderCode,
        returnUrl,
      },
      payosChecksumKey
    );

    try {
      const payosRes = await fetch(
        'https://api-merchant.payos.vn/v2/payment-requests',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-id': payosClientId,
            'x-api-key': payosApiKey,
          },
          body: JSON.stringify({
            orderCode: numericOrderCode,
            amount: amountVnd,
            description,
            buyerName: safeDonorName,
            items: [
              {
                name: 'Quỹ Học Thuật BWAN CLUB',
                quantity: 1,
                price: amountVnd,
              },
            ],
            cancelUrl,
            returnUrl,
            signature,
          }),
        }
      );

      const payosJson = (await payosRes.json()) as {
        code?: string;
        desc?: string;
        data?: {
          checkoutUrl?: string;
          paymentLinkId?: string;
          orderCode?: number;
        };
      };

      if (!payosRes.ok || !payosJson?.data?.checkoutUrl) {
        return {
          status: 502,
          body: {
            error:
              payosJson?.desc ||
              'Cổng PayOS tạm thời không phản hồi. Vui lòng thử lại sau.',
          },
        };
      }

      checkoutUrl = payosJson.data.checkoutUrl;
      paymentLinkId =
        payosJson.data.paymentLinkId ||
        checkoutUrl.split('/web/')[1]?.split(/[/?#]/)[0] ||
        `payos_${numericOrderCode}`;
      orderCodeStr = String(payosJson.data.orderCode || numericOrderCode);
    } catch {
      return {
        status: 502,
        body: {
          error: 'Không thể kết nối đến máy chủ PayOS. Vui lòng thử lại.',
        },
      };
    }
  } else if (appsScriptUrl) {
    // Priority 2: Server-side proxy to hardened Google Apps Script (URL stays hidden from browser)
    try {
      const secret = process.env.DONATION_APPS_SCRIPT_SECRET?.trim();
      const target = new URL(appsScriptUrl);
      target.searchParams.set('action', 'create');
      target.searchParams.set('amount', String(amountVnd));
      target.searchParams.set('name', safeDonorName);
      if (secret) {
        target.searchParams.set('secret', secret);
      }

      const scriptRes = await fetch(target.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!scriptRes.ok) {
        return {
          status: 502,
          body: {
            error: 'Cổng thanh toán tạm thời không phản hồi. Vui lòng thử lại.',
          },
        };
      }

      const json = (await scriptRes.json()) as {
        checkoutUrl?: string;
        data?: {
          checkoutUrl?: string;
          paymentLinkId?: string;
          orderCode?: string | number;
        };
      };
      checkoutUrl = json?.data?.checkoutUrl || json?.checkoutUrl || '';
      if (!checkoutUrl) {
        return {
          status: 502,
          body: {
            error: 'Hệ thống thanh toán không trả về đường dẫn mã QR hợp lệ.',
          },
        };
      }

      paymentLinkId =
        json?.data?.paymentLinkId ||
        checkoutUrl.split('/web/')[1]?.split(/[/?#]/)[0] ||
        `qr_${Date.now()}`;
      orderCodeStr = normalizeOrderCode(
        json?.data?.orderCode || Date.now().toString().slice(-8)
      );
    } catch {
      return {
        status: 502,
        body: {
          error: 'Không thể kết nối đến cổng tạo mã QR. Vui lòng thử lại.',
        },
      };
    }
  } else {
    return {
      status: 503,
      body: {
        error:
          'Cổng PayOS chưa được cấu hình biến môi trường trên máy chủ (PAYOS_CLIENT_ID / PAYOS_API_KEY / PAYOS_CHECKSUM_KEY). Vui lòng liên hệ Ban Quản Lý.',
      },
    };
  }

  const receiptCode = `ORD-${orderCodeStr}`;
  const intent: PendingDonationIntent = {
    orderCode: orderCodeStr,
    paymentLinkId,
    name: safeDonorName,
    affiliation: safeAffiliation,
    expectedAmountVnd: amountVnd,
    message: rawMessage,
    receiptCode,
    createdAtIso: new Date().toISOString(),
  };

  const existingIntents = await readCollection<PendingDonationIntent>(
    PENDING_INTENTS_COLLECTION
  );
  const updatedIntents = [
    intent,
    ...existingIntents.filter(
      (i) => i.orderCode !== orderCodeStr && i.paymentLinkId !== paymentLinkId
    ),
  ];
  await writeCollection(PENDING_INTENTS_COLLECTION, updatedIntents, 300);

  return {
    status: 200,
    body: {
      ok: true,
      data: {
        checkoutUrl,
        paymentLinkId,
        orderCode: orderCodeStr,
        receiptCode,
      },
    },
  };
}

/**
 * Records a server-verified PAID donation with strict idempotency on orderCode & paymentLinkId.
 */
async function upsertVerifiedDonationIdempotent(params: {
  orderCode: string;
  paymentLinkId: string;
  verifiedAmountVnd: number;
  fallbackName?: string;
  source: 'payos-webhook' | 'payos-status';
}): Promise<{ record: VerifiedDonationRecord; duplicate: boolean }> {
  const cleanOrderCode = normalizeOrderCode(params.orderCode);
  const cleanLinkId = sanitizePlainText(params.paymentLinkId, 80);
  const verifiedAmount = Math.round(Number(params.verifiedAmountVnd) || 0);

  const existing = await readCollection<VerifiedDonationRecord>(
    VERIFIED_COLLECTION
  );

  const alreadyRecorded = existing.find(
    (d) =>
      (cleanOrderCode && normalizeOrderCode(d.orderCode) === cleanOrderCode) ||
      (cleanLinkId && d.paymentLinkId === cleanLinkId)
  );
  if (alreadyRecorded) {
    return {
      record: sanitizeDonationForPublic(alreadyRecorded),
      duplicate: true,
    };
  }

  // Look up server-stored intent (created during /api/payos-create) for donor name/affiliation/message
  const intents = await readCollection<PendingDonationIntent>(
    PENDING_INTENTS_COLLECTION
  );
  const matchedIntent = intents.find(
    (i) =>
      (cleanOrderCode && normalizeOrderCode(i.orderCode) === cleanOrderCode) ||
      (cleanLinkId && i.paymentLinkId === cleanLinkId)
  );

  const finalName = sanitizePublicDonorName(
    matchedIntent?.name || params.fallbackName || 'Nhà hảo tâm',
    60
  );
  const finalAffiliation =
    sanitizePublicMessage(matchedIntent?.affiliation || '', 80) ||
    DEFAULT_AFFILIATION;
  const finalMessage = sanitizePublicMessage(matchedIntent?.message || '', 220);

  const newRecord: VerifiedDonationRecord = sanitizeDonationForPublic({
    id: `don_${cleanOrderCode || cleanLinkId || Date.now()}`,
    paymentLinkId: cleanLinkId || `link_${cleanOrderCode}`,
    orderCode: cleanOrderCode || cleanLinkId,
    name: finalName,
    affiliation: finalAffiliation,
    amountVnd: verifiedAmount,
    message: finalMessage,
    timestampIso: new Date().toISOString(),
    verifiedReceiptCode:
      matchedIntent?.receiptCode || `ORD-${cleanOrderCode || cleanLinkId.slice(0, 8)}`,
    wishLocked: finalMessage.length > 0,
    wishAttachedAt: finalMessage.length > 0 ? new Date().toISOString() : undefined,
    source: params.source,
  });

  await writeCollection(VERIFIED_COLLECTION, [newRecord, ...existing], 500);
  return { record: newRecord, duplicate: false };
}

/**
 * POST /api/payos-webhook — Official PayOS Webhook handler.
 * Verifies HMAC-SHA256 signature with `PAYOS_CHECKSUM_KEY` (timing-safe), validates positive amount,
 * and enforces strict idempotency on `orderCode`.
 */
export async function handlePayosWebhook(
  rawBody: unknown
): Promise<{ status: number; body: Record<string, unknown> }> {
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY?.trim();
  if (!checksumKey) {
    return {
      status: 503,
      body: { error: 'PAYOS_CHECKSUM_KEY is not configured on the server.' },
    };
  }

  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Invalid webhook payload.' } };
  }

  const payload = rawBody as {
    code?: string;
    desc?: string;
    success?: boolean;
    data?: Record<string, unknown>;
    signature?: string;
  };

  if (
    !payload.data ||
    typeof payload.data !== 'object' ||
    typeof payload.signature !== 'string' ||
    !payload.signature.trim()
  ) {
    return {
      status: 400,
      body: { error: 'Missing webhook data or signature.' },
    };
  }

  const isSignatureValid = verifyPayosWebhookSignature(
    payload.data,
    payload.signature,
    checksumKey
  );

  if (!isSignatureValid) {
    return {
      status: 401,
      body: { error: 'Invalid PayOS webhook signature.' },
    };
  }

  // PayOS sends a test/ping webhook on setup (orderCode 123 / desc "success")
  const orderCode = normalizeOrderCode(payload.data.orderCode);
  const amount = Math.round(Number(payload.data.amount) || 0);
  const paymentLinkId = sanitizePlainText(payload.data.paymentLinkId || '', 80);
  const description = sanitizePlainText(payload.data.description || '', 120);

  if (
    orderCode === '123' &&
    String(payload.data.description || '').toLowerCase().includes('vqr')
  ) {
    return { status: 200, body: { ok: true, ping: true } };
  }

  const isSuccess =
    payload.code === '00' ||
    payload.success === true ||
    payload.data.code === '00';

  if (!isSuccess || !orderCode || !Number.isFinite(amount) || amount <= 0) {
    return {
      status: 400,
      body: { error: 'Webhook transaction is not paid or amount is invalid.' },
    };
  }

  const { record, duplicate } = await upsertVerifiedDonationIdempotent({
    orderCode,
    paymentLinkId: paymentLinkId || `payos_${orderCode}`,
    verifiedAmountVnd: amount,
    fallbackName: description || 'Nhà hảo tâm',
    source: 'payos-webhook',
  });

  return {
    status: 200,
    body: {
      ok: true,
      duplicate,
      verifiedRecord: record,
    },
  };
}

/**
 * POST /api/payos-status — Server-verified payment status polling.
 * NEVER trusts client-supplied `amountVnd`, `donorName`, or `message` in req.body!
 * Reads official status & amount strictly from PayOS API + server-stored PendingDonationIntent.
 */
export async function checkPayosPaymentStatus(
  paymentLinkIdOrOrderCode: string,
  clientIp: string
): Promise<{
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}> {
  const rl = await checkRateLimit('payos-status', clientIp, 60, 60);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rl.resetAfterSec) },
      body: { status: 'PENDING', error: 'Rate limit exceeded for status polling.' },
    };
  }

  const cleanId = String(paymentLinkIdOrOrderCode || '').replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  if (!cleanId) {
    return { status: 400, body: { error: 'Invalid paymentLinkId.' } };
  }

  // If webhook already verified this transaction, return immediately
  const existingVerified = await readCollection<VerifiedDonationRecord>(
    VERIFIED_COLLECTION
  );
  const alreadyVerified = existingVerified.find(
    (d) => d.paymentLinkId === cleanId || normalizeOrderCode(d.orderCode) === normalizeOrderCode(cleanId)
  );
  if (alreadyVerified) {
    return {
      status: 200,
      body: {
        status: 'PAID',
        amountRemaining: 0,
        verifiedRecord: sanitizeDonationForPublic(alreadyVerified),
      },
    };
  }

  const payosClientId = process.env.PAYOS_CLIENT_ID?.trim();
  const payosApiKey = process.env.PAYOS_API_KEY?.trim();

  try {
    let paymentStatus = 'PENDING';
    let verifiedAmountVnd = 0;
    let resolvedOrderCode = '';
    let resolvedPaymentLinkId = cleanId;

    if (payosClientId && payosApiKey) {
      // Official PayOS merchant v2 API — authoritative amountPaid & status
      const merchantRes = await fetch(
        `https://api-merchant.payos.vn/v2/payment-requests/${encodeURIComponent(cleanId)}`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'x-client-id': payosClientId,
            'x-api-key': payosApiKey,
          },
        }
      );

      if (!merchantRes.ok) {
        return {
          status: 200,
          body: { status: 'PENDING' },
        };
      }

      const merchantJson = (await merchantRes.json()) as {
        data?: {
          id?: string;
          orderCode?: number | string;
          amount?: number;
          amountPaid?: number;
          amountRemaining?: number;
          status?: string;
        };
      };

      paymentStatus = merchantJson?.data?.status || 'PENDING';
      verifiedAmountVnd = Math.round(
        Number(merchantJson?.data?.amountPaid || merchantJson?.data?.amount || 0)
      );
      resolvedOrderCode = normalizeOrderCode(merchantJson?.data?.orderCode || cleanId);
      resolvedPaymentLinkId = merchantJson?.data?.id || cleanId;
    } else {
      // Fallback: check PayOS public link status, but ONLY trust amount stored in our server-side PendingDonationIntent!
      const intents = await readCollection<PendingDonationIntent>(
        PENDING_INTENTS_COLLECTION
      );
      const serverIntent = intents.find(
        (i) =>
          i.paymentLinkId === cleanId ||
          normalizeOrderCode(i.orderCode) === normalizeOrderCode(cleanId)
      );

      if (!serverIntent) {
        return {
          status: 404,
          body: {
            status: 'UNKNOWN',
            error: 'Không tìm thấy phiên giao dịch hợp lệ trên máy chủ.',
          },
        };
      }

      const payosRes = await fetch(
        `https://pay.payos.vn/api/web/${encodeURIComponent(cleanId)}/check-status/`,
        {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
        }
      );

      if (!payosRes.ok) {
        return {
          status: 200,
          body: { status: 'PENDING' },
        };
      }

      const json = (await payosRes.json()) as {
        data?: {
          status?: string;
          amountRemaining?: number;
        };
      };

      paymentStatus = json?.data?.status || 'PENDING';
      const amountRemaining = Number(json?.data?.amountRemaining ?? 1);
      if (paymentStatus === 'PAID' && amountRemaining === 0) {
        verifiedAmountVnd = serverIntent.expectedAmountVnd;
        resolvedOrderCode = serverIntent.orderCode;
        resolvedPaymentLinkId = serverIntent.paymentLinkId;
      }
    }

    if (paymentStatus === 'PAID' && verifiedAmountVnd > 0) {
      const { record } = await upsertVerifiedDonationIdempotent({
        orderCode: resolvedOrderCode || cleanId,
        paymentLinkId: resolvedPaymentLinkId,
        verifiedAmountVnd,
        source: 'payos-status',
      });

      return {
        status: 200,
        body: {
          status: 'PAID',
          amountRemaining: 0,
          verifiedRecord: record,
        },
      };
    }

    return {
      status: 200,
      body: {
        status: paymentStatus,
      },
    };
  } catch {
    return {
      status: 500,
      body: {
        status: 'PENDING',
        error: 'Không thể kiểm tra trạng thái giao dịch PayOS.',
      },
    };
  }
}

/**
 * POST /api/donation-wish — Hardened "Bổ sung lời chúc đã donate" endpoint.
 * Security guarantees:
 * 1. Rate limited per IP.
 * 2. Requires a confirmed PAID transaction (`orderCode` / `receiptCode`) on the server.
 * 3. Verifies donor name matches the PAID transaction (prevents impersonation).
 * 4. Enforces ONE-TIME wish attachment per PAID transaction (prevents overwriting existing wishes).
 * 5. Strips HTML/XSS and filters Vietnamese/English profanity before saving.
 */
export async function attachVerifiedDonationWish(
  body: Record<string, unknown>,
  clientIp: string
): Promise<{
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}> {
  const rl = await checkRateLimit('donation-wish', clientIp, 8, 600);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rl.resetAfterSec) },
      body: {
        ok: false,
        error: `Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ${rl.resetAfterSec} giây.`,
      },
    };
  }

  const rawDonorName = sanitizePlainText(body?.donorName ?? '', 60);
  const rawOrderCode = normalizeOrderCode(
    body?.orderCode ?? body?.receiptCode ?? ''
  );
  const rawMessage = sanitizePublicMessage(body?.message ?? '', 220);
  const rawAffiliation = sanitizePublicMessage(body?.affiliation ?? '', 80);

  if (!rawOrderCode || rawOrderCode.length < 3) {
    return {
      status: 400,
      body: {
        ok: false,
        error:
          'Vui lòng nhập Mã đơn / Mã biên lai (VD: ORD-123456) của giao dịch đã thanh toán.',
      },
    };
  }

  if (!rawDonorName || rawDonorName.length < 2) {
    return {
      status: 400,
      body: {
        ok: false,
        error: 'Vui lòng nhập tên người ủng hộ trùng khớp với giao dịch.',
      },
    };
  }

  if (!rawMessage || rawMessage.length < 2) {
    return {
      status: 400,
      body: {
        ok: false,
        error: 'Vui lòng nhập lời chúc hợp lệ (tối thiểu 2 ký tự, tối đa 220 ký tự).',
      },
    };
  }

  const verifiedList = await readCollection<VerifiedDonationRecord>(
    VERIFIED_COLLECTION
  );

  const matchIdx = verifiedList.findIndex((item) => {
    const itemOrder = normalizeOrderCode(item.orderCode);
    const itemReceipt = normalizeOrderCode(item.verifiedReceiptCode);
    return (
      itemOrder === rawOrderCode ||
      itemReceipt === rawOrderCode ||
      item.paymentLinkId === rawOrderCode
    );
  });

  if (matchIdx === -1) {
    return {
      status: 404,
      body: {
        ok: false,
        error:
          'Không tìm thấy giao dịch đã thanh toán (PAID) với mã biên lai này. Chỉ giao dịch đã được PayOS xác thực mới có thể gửi lời chúc.',
      },
    };
  }

  const target = verifiedList[matchIdx];

  // Verify donor identity against the verified transaction
  if (!donorNamesMatchServer(target.name, rawDonorName)) {
    return {
      status: 403,
      body: {
        ok: false,
        error:
          'Tên người ủng hộ không khớp với chủ giao dịch đã xác thực. Vui lòng kiểm tra lại.',
      },
    };
  }

  // Enforce one-time wish lock per verified transaction
  if (target.wishLocked || (target.message && target.message.trim().length > 0)) {
    return {
      status: 409,
      body: {
        ok: false,
        error:
          'Giao dịch này đã được gắn lời chúc trước đó và đã khóa để bảo vệ nội dung gốc.',
      },
    };
  }

  const updatedRecord: VerifiedDonationRecord = sanitizeDonationForPublic({
    ...target,
    message: rawMessage,
    affiliation: rawAffiliation || target.affiliation,
    wishLocked: true,
    wishAttachedAt: new Date().toISOString(),
  });

  const updatedList = [...verifiedList];
  updatedList[matchIdx] = updatedRecord;
  await writeCollection(VERIFIED_COLLECTION, updatedList, 500);

  return {
    status: 200,
    body: {
      ok: true,
      matchedName: updatedRecord.name,
      record: updatedRecord,
    },
  };
}
