import { handleChatWarmupRequest } from './_lib/chatService.js';
import { getClientIp } from './_lib/security.js';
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
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const ip = getClientIp(req);
  const result = await handleChatWarmupRequest(ip);
  sendServiceResponse(res, result);
}
