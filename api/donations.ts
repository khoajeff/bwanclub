import { getPublicDonations } from './_lib/donationService.js';
import {
  applySecurityHeaders,
  sendServiceResponse,
  VercelLikeRequest,
  VercelLikeResponse,
} from './_lib/vercelAdapter.js';

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  applySecurityHeaders(res);
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const result = await getPublicDonations();
  sendServiceResponse(res, result);
}
