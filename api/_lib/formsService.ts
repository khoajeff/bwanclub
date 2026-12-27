import {
  checkRateLimit,
  isHoneypotTriggered,
  isValidEmail,
  isValidPhone,
  sanitizePlainText,
  sanitizePublicMessage,
  verifyTurnstileToken,
} from './security.js';
import { readCollection, writeCollection } from './storage.js';

const REGISTRATIONS_COLLECTION = 'club-registrations';

export const ALLOWED_CLUB_DIVISIONS = [
  'Ban Hậu Cần',
  'Ban Nội Dung',
  'Ban Kỹ Thuật',
  'Ban Đối Ngoại',
] as const;

export interface StoredRegistration {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  gradeClass: string;
  division: string;
  motivation: string;
  createdAtIso: string;
}

/**
 * POST /api/register — Hardened Club Registration endpoint (ready when RECRUITMENT_OPEN=true).
 * Enforces: recruitment window flag, honeypot trap, IP rate limit, optional Turnstile,
 * strict email/phone/division validation, XSS sanitization, private storage only.
 */
export async function submitClubRegistration(
  body: Record<string, unknown>,
  clientIp: string
): Promise<{
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}> {
  const safeLang: 'vi' | 'en' = body?.lang === 'en' ? 'en' : 'vi';

  if (process.env.RECRUITMENT_OPEN !== 'true') {
    return {
      status: 403,
      body: {
        ok: false,
        error:
          safeLang === 'en'
            ? 'BWAN CLUB Gen 6 recruitment is currently closed. Please apply during next year’s Gen 7 season.'
            : 'Hiện tại đã hết kỳ mở đơn tuyển thành viên BWAN CLUB Gen 6. Hẹn gặp bạn vào kỳ mở đơn Gen 7 năm sau!',
      },
    };
  }

  if (isHoneypotTriggered(body)) {
    return {
      status: 400,
      body: {
        ok: false,
        error:
          safeLang === 'en'
            ? 'Submission blocked by anti-spam protection.'
            : 'Đơn đăng ký không hợp lệ (bộ lọc chống spam).',
      },
    };
  }

  const rl = await checkRateLimit('club-register', clientIp, 5, 900);
  if (!rl.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rl.resetAfterSec) },
      body: {
        ok: false,
        error:
          safeLang === 'en'
            ? `Too many registration attempts. Please try again in ${rl.resetAfterSec}s.`
            : `Bạn gửi đơn đăng ký quá nhiều lần. Vui lòng thử lại sau ${rl.resetAfterSec} giây.`,
      },
    };
  }

  const turnstileCheck = await verifyTurnstileToken(
    typeof body?.turnstileToken === 'string' ? body.turnstileToken : undefined,
    clientIp
  );
  if (!turnstileCheck.ok) {
    return {
      status: 403,
      body: {
        ok: false,
        error:
          safeLang === 'en'
            ? 'Security verification failed. Please retry.'
            : 'Xác thực chống bot thất bại. Vui lòng thử lại.',
      },
    };
  }

  const fullName = sanitizePlainText(body?.fullName ?? '', 80);
  const email = sanitizePlainText(body?.email ?? '', 120).toLowerCase();
  const phone = sanitizePlainText(body?.phone ?? '', 25);
  const gradeClass = sanitizePlainText(body?.gradeClass ?? '', 60);
  const division = sanitizePlainText(body?.division ?? '', 40);
  const motivation = sanitizePublicMessage(body?.motivation ?? '', 800);

  if (fullName.length < 2) {
    return {
      status: 400,
      body: { ok: false, error: 'Họ và tên không hợp lệ (tối thiểu 2 ký tự).' },
    };
  }
  if (!isValidEmail(email)) {
    return {
      status: 400,
      body: { ok: false, error: 'Địa chỉ email không hợp lệ.' },
    };
  }
  if (phone && !isValidPhone(phone)) {
    return {
      status: 400,
      body: { ok: false, error: 'Số điện thoại không hợp lệ.' },
    };
  }
  if (gradeClass.length < 2) {
    return {
      status: 400,
      body: { ok: false, error: 'Vui lòng nhập lớp / khóa học.' },
    };
  }
  if (
    !ALLOWED_CLUB_DIVISIONS.includes(
      division as (typeof ALLOWED_CLUB_DIVISIONS)[number]
    )
  ) {
    return {
      status: 400,
      body: { ok: false, error: 'Phân ban đăng ký không hợp lệ.' },
    };
  }

  const entry: StoredRegistration = {
    id: `reg_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
    fullName,
    email,
    phone: phone || undefined,
    gradeClass,
    division,
    motivation,
    createdAtIso: new Date().toISOString(),
  };

  const existing = await readCollection<StoredRegistration>(
    REGISTRATIONS_COLLECTION
  );
  await writeCollection(REGISTRATIONS_COLLECTION, [entry, ...existing], 1000);

  return {
    status: 201,
    body: {
      ok: true,
      id: entry.id,
      registeredAt: entry.createdAtIso,
    },
  };
}
