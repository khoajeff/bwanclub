import { handleChemShieldRegisterRequest } from './_lib/chatService.js';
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

  const rawAuth = req.headers?.authorization ?? req.headers?.Authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const body = parseJsonBody(req.body);
  const ip = getClientIp(req);
  const result = await handleChemShieldRegisterRequest(body, authHeader, ip);
  sendServiceResponse(res, result);
}
