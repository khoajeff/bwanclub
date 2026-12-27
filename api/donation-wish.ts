import { attachVerifiedDonationWish } from './_lib/donationService.js';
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
  const result = await attachVerifiedDonationWish(body, ip);
  sendServiceResponse(res, result);
}
