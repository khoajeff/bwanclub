import { createPayosPaymentLink } from './_lib/donationService.js';
import { getClientIp } from './_lib/security.js';
import {
  applySecurityHeaders,
  parseJsonBody,
  sendServiceResponse,
  VercelLikeRequest,
  VercelLikeResponse,
} from './_lib/vercelAdapter.js';

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const body = parseJsonBody(req.body);
  const ip = getClientIp(req);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const originUrl =
    typeof host === 'string' ? `${proto}://${host}` : undefined;

  const result = await createPayosPaymentLink(body, ip, originUrl);
  sendServiceResponse(res, result);
}
