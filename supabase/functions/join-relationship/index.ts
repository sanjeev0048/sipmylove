import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const WINDOW_SECONDS = 900; // 15 minutes
const MAX_USER_ATTEMPTS = 5;
const MAX_IP_REQUESTS = 20;

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

/**
 * Atomic Redis Lua script:
 * - Executes single-threaded in Redis so concurrent requests cannot exceed max_allowed.
 * - Counts attempts pre-execution so concurrent invalid requests cannot race past the limit.
 * - Sets EXPIRE atomically on first increment and self-heals if TTL is missing (< 0).
 * - Returns { allowed (1|0), count, ttl }.
 */
const ATOMIC_RATE_LIMIT_LUA = `
local key = KEYS[1]
local window = tonumber(ARGV[1])
local max_allowed = tonumber(ARGV[2])

local current = tonumber(redis.call('GET', key) or '0')
if current >= max_allowed then
  local ttl = redis.call('TTL', key)
  if ttl < 0 then
    redis.call('EXPIRE', key, window)
    ttl = window
  end
  return {0, current, ttl}
end

local next_val = redis.call('INCR', key)
if next_val == 1 then
  redis.call('EXPIRE', key, window)
else
  local ttl = redis.call('TTL', key)
  if ttl < 0 then
    redis.call('EXPIRE', key, window)
  end
end

local final_ttl = redis.call('TTL', key)
if final_ttl < 0 then
  final_ttl = window
end

return {1, next_val, final_ttl}
`.trim();

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders: Record<string, string> = {}
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      ...extraHeaders
    }
  });
}

function getRedisConfig() {
  const redisUrl = Deno.env.get('UPSTASH_REDIS_REST_URL');
  const redisToken = Deno.env.get('UPSTASH_REDIS_REST_TOKEN');
  const isDevBypass =
    Deno.env.get('ENVIRONMENT') === 'development' &&
    Deno.env.get('ALLOW_DEV_RATE_LIMIT_BYPASS') === 'true';

  return { redisUrl, redisToken, isDevBypass };
}

/**
 * Extracts client IP using only platform-provided edge headers (`cf-connecting-ip`, `x-real-ip`).
 * Never trusts client-spoofable `x-forwarded-for` prefixes.
 */
function getTrustedClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  return 'unknown';
}

/**
 * Executes the atomic Lua rate-limit script via Upstash Redis REST EVAL.
 * Fails closed in production when Redis is unconfigured, unreachable, or returns an error.
 */
async function atomicLuaRateLimit(
  key: string,
  maxAllowed: number
): Promise<{ allowed: boolean; retryAfterSec?: number; unavailable?: boolean }> {
  const { redisUrl, redisToken, isDevBypass } = getRedisConfig();
  if (!redisUrl || !redisToken) {
    return isDevBypass ? { allowed: true } : { allowed: false, unavailable: true };
  }

  try {
    const res = await fetch(redisUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([
        'EVAL',
        ATOMIC_RATE_LIMIT_LUA,
        '1',
        key,
        String(WINDOW_SECONDS),
        String(maxAllowed)
      ])
    });

    if (!res.ok) {
      return isDevBypass ? { allowed: true } : { allowed: false, unavailable: true };
    }

    const data = await res.json();
    if (data?.error || !Array.isArray(data?.result) || data.result.length < 3) {
      return isDevBypass ? { allowed: true } : { allowed: false, unavailable: true };
    }

    const allowed = Number(data.result[0]) === 1;
    const ttl = Math.max(Number(data.result[2] ?? WINDOW_SECONDS), 1);

    return allowed ? { allowed: true } : { allowed: false, retryAfterSec: ttl };
  } catch {
    return isDevBypass ? { allowed: true } : { allowed: false, unavailable: true };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    return jsonResponse({ error: 'Server configuration error' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  // IP-level atomic Lua rate limit (20 requests / 15 minutes)
  const clientIp = getTrustedClientIp(req);
  const ipLimit = await atomicLuaRateLimit(`sml:invite_ip:${clientIp}`, MAX_IP_REQUESTS);
  if (!ipLimit.allowed) {
    if (ipLimit.unavailable) {
      return jsonResponse({ error: 'Rate limiting service unavailable. Please try again later.' }, 503);
    }
    return jsonResponse(
      { error: 'Too many requests from this network. Please try again later.' },
      429,
      { 'Retry-After': String(ipLimit.retryAfterSec || WINDOW_SECONDS) }
    );
  }

  // Verify caller JWT and identity using anon client with caller's Bearer token
  const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });

  const {
    data: { user },
    error: userError
  } = await supabaseUserClient.auth.getUser();

  if (userError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  // Per-user atomic Lua rate limit (5 attempts / 15 minutes; never cleared by DEL so concurrent requests cannot reset active counters)
  const userLimit = await atomicLuaRateLimit(`sml:invite_user:${user.id}`, MAX_USER_ATTEMPTS);
  if (!userLimit.allowed) {
    if (userLimit.unavailable) {
      return jsonResponse({ error: 'Rate limiting service unavailable. Please try again later.' }, 503);
    }
    return jsonResponse(
      { error: 'Too many invalid invite attempts. Please try again later.' },
      429,
      { 'Retry-After': String(userLimit.retryAfterSec || WINDOW_SECONDS) }
    );
  }

  // Safely parse and validate JSON request body
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  if (rawBody === null || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return jsonResponse({ error: 'Request body must be a JSON object.' }, 400);
  }

  const inviteCodeRaw = (rawBody as Record<string, unknown>).invite_code;
  const inviteCode = typeof inviteCodeRaw === 'string' ? inviteCodeRaw.trim() : '';
  if (!inviteCode || inviteCode.length > 64 || !/^[A-Za-z0-9]+$/.test(inviteCode)) {
    return jsonResponse({ error: 'Invalid invite code format.' }, 400);
  }

  // Invoke service_role-only RPC with verified user.id so direct client RPC bypass is impossible
  const supabaseAdminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { data, error } = await supabaseAdminClient.rpc('join_relationship_by_code', {
    p_invite_code: inviteCode,
    p_user_id: user.id
  });

  if (error) {
    return jsonResponse({ error: error.message }, 400);
  }

  return jsonResponse({ relationship: data }, 200);
});
