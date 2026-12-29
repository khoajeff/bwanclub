import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import {
  handleChatRequest,
  handleChatStreamRequest,
  handleChatWarmupRequest,
  handleChemShieldRegisterRequest,
} from './api/_lib/chatService';
import {
  attachVerifiedDonationWish,
  checkPayosPaymentStatus,
  createPayosPaymentLink,
  getPublicDonations,
  handlePayosWebhook,
} from './api/_lib/donationService';
import { submitClubRegistration } from './api/_lib/formsService';
import { getClientIp } from './api/_lib/security';
import { resolveRouteSeo } from './src/utils/seo';

dotenv.config();

const app = express();
const PORT = 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '256kb' }));

// Standard AppSec response headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

function sendExpressResult(
  res: express.Response,
  result: {
    status: number;
    body: unknown;
    headers?: Record<string, string>;
  }
) {
  if (result.headers) {
    for (const [key, val] of Object.entries(result.headers)) {
      res.setHeader(key, val);
    }
  }
  res.status(result.status).json(result.body);
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BWAN CLUB Server' });
});

// 1. Open-Weight / Gemini AI Assistant endpoints (/api/chat, /api/chat-warmup + legacy /api/club/chat)
app.post(['/api/chat', '/api/club/chat'], async (req, res) => {
  const ip = getClientIp(req);
  const result = await handleChatRequest(req.body || {}, ip);
  sendExpressResult(res, result);
});

app.post('/api/chat-stream', async (req, res) => {
  const ip = getClientIp(req);
  let streamStarted = false;
  const startStream = () => {
    if (streamStarted) return;
    streamStarted = true;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
  };

  const result = await handleChatStreamRequest(req.body || {}, ip, {
    writeEvent(payload) {
      startStream();
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    },
  });

  if (!streamStarted && result.status !== 200) {
    if (result.headers) {
      for (const [k, v] of Object.entries(result.headers)) {
        res.setHeader(k, v);
      }
    }
    res.status(result.status).json(result.errorBody || { error: 'Request failed' });
    return;
  }

  res.end();
});

app.post('/api/chat-warmup', async (req, res) => {
  const ip = getClientIp(req);
  const result = await handleChatWarmupRequest(ip);
  sendExpressResult(res, result);
});

app.post('/api/chemshield-register', async (req, res) => {
  const ip = getClientIp(req);
  const authHeader = req.get('authorization') || undefined;
  const result = await handleChemShieldRegisterRequest(
    req.body || {},
    authHeader,
    ip
  );
  sendExpressResult(res, result);
});

// 2. Public Sanitized Verified Donations Leaderboard (GET only)
app.get('/api/donations', async (_req, res) => {
  const result = await getPublicDonations();
  sendExpressResult(res, result);
});

// 2b. Deprecated public intent endpoint — locked to prevent unverified leaderboard/wish injection
app.post('/api/donation-intents', (_req, res) => {
  res.status(403).json({
    ok: false,
    error:
      'Endpoint đã bị khóa để bảo mật. Lời chúc và đơn quyên góp chỉ được ghi nhận qua /api/payos-create và /api/donation-wish có xác thực.',
  });
});

// 3. Server-side PayOS Payment Link Creation (no PayOS or Apps Script secrets on client)
app.post('/api/payos-create', async (req, res) => {
  const ip = getClientIp(req);
  const originUrl =
    (typeof req.headers.origin === 'string' && req.headers.origin) ||
    `${req.protocol}://${req.get('host')}`;
  const result = await createPayosPaymentLink(req.body || {}, ip, originUrl);
  sendExpressResult(res, result);
});

// 4. Official PayOS Webhook with HMAC-SHA256 verification & orderCode idempotency
app.post('/api/payos-webhook', async (req, res) => {
  const result = await handlePayosWebhook(req.body);
  sendExpressResult(res, result);
});

// 5. Server-authoritative PayOS payment status check (never trusts client amountVnd/donorName)
app.post('/api/payos-status', async (req, res) => {
  const ip = getClientIp(req);
  const id = String(
    req.body?.paymentLinkId || req.body?.orderCode || ''
  ).trim();
  const result = await checkPayosPaymentStatus(id, ip);
  sendExpressResult(res, result);
});

app.post('/api/payos-status/:paymentLinkId', async (req, res) => {
  const ip = getClientIp(req);
  const result = await checkPayosPaymentStatus(req.params.paymentLinkId, ip);
  sendExpressResult(res, result);
});

// 6. Verified One-Time Donor Wish Attachment ("Bổ sung lời chúc đã donate")
app.post('/api/donation-wish', async (req, res) => {
  const ip = getClientIp(req);
  const result = await attachVerifiedDonationWish(req.body || {}, ip);
  sendExpressResult(res, result);
});

// 7. Hardened Club Registration endpoint (private storage, honeypot + rate-limit + validation)
app.post('/api/register', async (req, res) => {
  const ip = getClientIp(req);
  const result = await submitClubRegistration(req.body || {}, ip);
  sendExpressResult(res, result);
});

async function startServer() {
  const publicPath = path.join(process.cwd(), 'public');
  const distPath = path.join(process.cwd(), 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));

  if (fs.existsSync(publicPath)) {
    app.get(
      ['/18-nguyen-to-nhan-cach', '/giai-ma-18-nguyen-to-nhan-cach'],
      (_req, res) => {
        res.sendFile(path.join(publicPath, '18-nguyen-to-nhan-cach.html'));
      }
    );
    app.use(express.static(publicPath));
  }

  if (process.env.NODE_ENV !== 'production') {
    const vitePromise = import('vite').then(({ createServer }) =>
      createServer({
        server: { middlewareMode: true },
        appType: 'spa',
      })
    );

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else if (hasBuiltDist) {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      const seo = resolveRouteSeo(req.path);
      if (seo.seoFile) {
        const seoHtmlPath = path.join(distPath, '_seo', seo.seoFile);
        if (fs.existsSync(seoHtmlPath)) {
          res.sendFile(seoHtmlPath);
          return;
        }
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind port 3000 immediately so Nginx reverse proxy never gets 502 Bad Gateway during Vite cold start
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BWAN CLUB Server running on http://localhost:${PORT}`);
  });
}

startServer();
