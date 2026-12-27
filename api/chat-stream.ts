import { handleChatStreamRequest } from './_lib/chatService.js';
import { getClientIp } from './_lib/security.js';
import {
  applySecurityHeaders,
  parseJsonBody,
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

  let streamStarted = false;
  const startStreamIfNeeded = () => {
    if (streamStarted) return;
    streamStarted = true;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
  };

  const result = await handleChatStreamRequest(body, ip, {
    writeEvent(payload) {
      startStreamIfNeeded();
      res.write?.(`data: ${JSON.stringify(payload)}\n\n`);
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
}
