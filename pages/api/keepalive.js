import { timingSafeEqual } from 'node:crypto';
import { ensureMethod, sendError, setNoStore } from '@/lib/http';
import { redis } from '@/lib/priceCache';
import { supabase } from '@/lib/supabase';
import { createLogger } from '@/lib/logger';

function safeSecretMatch(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  const ensure = ensureMethod(req, res, ['GET']);
  if (ensure) return;
  setNoStore(res);

  let log = createLogger('api:keepalive');
  const requestId = req.headers['x-request-id'] || req.headers['X-Request-Id'] || null;
  if (requestId) {
    log = log.child('request', { requestId });
  }

  const expectedSecret = process.env.KEEPALIVE_SECRET;
  if (!expectedSecret) {
    log.error('Missing KEEPALIVE_SECRET');
    return sendError(res, 500, 'SERVER_MISCONFIGURED', 'Internal server error');
  }

  const rawSecret = req.headers['x-keepalive-secret'];
  const receivedSecret = Array.isArray(rawSecret) ? rawSecret[0] : rawSecret;
  if (!safeSecretMatch(receivedSecret, expectedSecret)) {
    log.warn('Unauthorized keepalive request');
    return sendError(res, 401, 'UNAUTHORIZED', 'Unauthorized');
  }

  try {
    const cached = await redis.get('prices:all');
    const { error } = await supabase
      .from('profiles')
      .select('user_id')
      .limit(1);

    if (error) throw error;

    return res.status(200).json({
      ok: true,
      redis: cached ? 'hit' : 'miss',
      supabase: 'ok',
    });
  } catch (error) {
    log.error('Keepalive failed', { error });
    return sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error');
  }
}
