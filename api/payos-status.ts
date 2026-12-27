import { checkPayosPaymentStatus } from './_lib/donationService.js';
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
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const body = parseJsonBody(req.body);
  const queryId = req.query?.paymentLinkId || req.query?.id || req.query?.orderCode;
  const targetId =
    (typeof body.paymentLinkId === 'string' && body.paymentLinkId) ||
    (typeof body.orderCode === 'string' && body.orderCode) ||
    (typeof body.orderCode === 'number' && String(body.orderCode)) ||
    (typeof queryId === 'string' ? queryId : '');

  const ip = getClientIp(req);
  const result = await checkPayosPaymentStatus(targetId, ip);
  sendServiceResponse(res, result);
}
