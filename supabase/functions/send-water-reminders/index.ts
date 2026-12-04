import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const ROMANTIC_MESSAGES = [
  'Hey love! 💧 Time to drink some water!',
  'Kutti, konjam thanni kudichidu ❤️',
  'Your water break is waiting! 🌸',
  'Drink water now, my love! 😘'
];

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

function getSafeErrorMeta(err: unknown): {
  name: string;
  code: string;
  statusCode?: number;
} {
  if (!err || typeof err !== 'object') {
    return { name: 'UnknownError', code: 'unknown' };
  }

  const obj = err as {
    name?: unknown;
    code?: unknown;
    statusCode?: unknown;
  };

  return {
    name: typeof obj.name === 'string' ? obj.name : 'Error',
    code:
      typeof obj.code === 'string' || typeof obj.code === 'number'
        ? String(obj.code)
        : 'unknown',
    statusCode:
      typeof obj.statusCode === 'number' ? obj.statusCode : undefined
  };
}

function getLocalDateAndSlot(
  timeZone: string
): { localDate: string; currentSlot: string } {
  const now = new Date();

  let safeZone = timeZone || 'UTC';

  try {
    new Intl.DateTimeFormat('en-US', {
      timeZone: safeZone
    }).format(now);
  } catch {
    safeZone = 'UTC';
  }

  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);

  const timeStr = new Intl.DateTimeFormat('en-US', {
    timeZone: safeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
    .format(now)
    .toUpperCase();

  return {
    localDate: dateParts,
    currentSlot: timeStr
  };
}

function pickRomanticMessage(seed = 0): string {
  return ROMANTIC_MESSAGES[Math.abs(seed) % ROMANTIC_MESSAGES.length];
}

async function deliverToUserSubscriptions(
  supabaseAdmin: ReturnType<typeof createClient>,
  userId: string,
  payload: {
    title: string;
    body: string;
    tag: string;
    url: string;
  }
) {
  const { data: subs, error: subErr } = await supabaseAdmin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', userId)
    .eq('is_active', true);

  if (subErr) {
    const meta = getSafeErrorMeta(subErr);

    console.error(
      `[send-water-reminders] Failed to query push_subscriptions (code=${meta.code})`
    );

    throw subErr;
  }

  if (!subs || subs.length === 0) {
    return {
      total: 0,
      sent: 0,
      expired: 0,
      failed: 0
    };
  }

  let sent = 0;
  let expired = 0;
  let failed = 0;

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth
          }
        },
        JSON.stringify(payload)
      );

      sent += 1;
    } catch (err: unknown) {
      const meta = getSafeErrorMeta(err);

      if (meta.statusCode === 404 || meta.statusCode === 410) {
        expired += 1;

        const { error: deactivateErr } = await supabaseAdmin
          .from('push_subscriptions')
          .update({
            is_active: false,
            updated_at: new Date().toISOString()
          })
          .eq('id', sub.id);

        if (deactivateErr) {
          const dMeta = getSafeErrorMeta(deactivateErr);

          console.error(
            `[send-water-reminders] Failed to deactivate expired subscription (code=${dMeta.code})`
          );
        }
      } else {
        failed += 1;

        console.error(
          `[send-water-reminders] Push delivery failed (name=${meta.name}, status=${meta.statusCode ?? 'unknown'})`
        );
      }
    }
  }

  return {
    total: subs.length,
    sent,
    expired,
    failed
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: corsHeaders
    });
  }

  if (req.method !== 'POST') {
    return jsonResponse(
      { error: 'Method not allowed' },
      405
    );
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')?.trim();
    const supabaseServiceRoleKey =
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();

    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')?.trim();
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')?.trim();

    const vapidSubject = (
      Deno.env.get('VAPID_SUBJECT') ||
      'mailto:hello@sipmylove.app'
    ).trim();

    const cronSecret = Deno.env.get('CRON_SECRET')?.trim();

    const missingEnv: string[] = [];

    if (!supabaseUrl) missingEnv.push('SUPABASE_URL');
    if (!supabaseAnonKey) missingEnv.push('SUPABASE_ANON_KEY');
    if (!supabaseServiceRoleKey) missingEnv.push('SUPABASE_SERVICE_ROLE_KEY');
    if (!vapidPublicKey) missingEnv.push('VAPID_PUBLIC_KEY');
    if (!vapidPrivateKey) missingEnv.push('VAPID_PRIVATE_KEY');

    if (missingEnv.length > 0) {
      console.error(
        '[send-water-reminders] Missing required environment variables:',
        missingEnv.join(', ')
      );

      return jsonResponse(
        { error: 'Push notification server secrets are not configured.' },
        500
      );
    }

    try {
      webpush.setVapidDetails(
        vapidSubject,
        vapidPublicKey!,
        vapidPrivateKey!
      );
    } catch (vapidErr) {
      const meta = getSafeErrorMeta(vapidErr);

      console.error(
        `[send-water-reminders] Invalid VAPID configuration (name=${meta.name})`
      );

      return jsonResponse(
        { error: 'Invalid VAPID configuration on server.' },
        500
      );
    }

    let rawBody: Record<string, unknown> = {};

    try {
      const text = await req.text();

      if (text.trim()) {
        const parsed = JSON.parse(text);

        if (
          parsed &&
          typeof parsed === 'object' &&
          !Array.isArray(parsed)
        ) {
          rawBody = parsed as Record<string, unknown>;
        }
      }
    } catch {
      return jsonResponse(
        { error: 'Invalid JSON request body.' },
        400
      );
    }

    const supabaseAdmin = createClient(
      supabaseUrl!,
      supabaseServiceRoleKey!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      }
    );

    // Mode 1: Authenticated user sending a test push
    if (rawBody.action === 'test') {
      const authHeader = req.headers.get('Authorization');

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return jsonResponse(
          { error: 'Unauthorized' },
          401
        );
      }

      const supabaseUser = createClient(
        supabaseUrl!,
        supabaseAnonKey!,
        {
          global: {
            headers: {
              Authorization: authHeader
            }
          }
        }
      );

      const {
        data: { user },
        error: userErr
      } = await supabaseUser.auth.getUser();

      if (userErr || !user) {
        return jsonResponse(
          { error: 'Unauthorized' },
          401
        );
      }

      const result = await deliverToUserSubscriptions(
        supabaseAdmin,
        user.id,
        {
          title: 'SipMyLove Hydration Reminder 💧',
          body: pickRomanticMessage(Date.now()),
          tag: 'sipmylove-test-push',
          url: '/'
        }
      );

      if (result.total === 0) {
        return jsonResponse(
          {
            error: 'No active push subscription found on this device.'
          },
          404
        );
      }

      if (result.sent === 0) {
        return jsonResponse(
          {
            error: 'Push delivery failed. Please verify VAPID keys and re-enable notifications on this device.',
            ...result
          },
          502
        );
      }

      return jsonResponse(
        {
          ok: true,
          ...result
        },
        200
      );
    }

    // Mode 2: Scheduled background cron sweep
    const providedSecret = req.headers
      .get('x-cron-secret')
      ?.trim();

    if (!cronSecret || providedSecret !== cronSecret) {
      return jsonResponse(
        { error: 'Forbidden' },
        403
      );
    }

    const { data: reminders, error: remErr } =
      await supabaseAdmin
        .from('reminders')
        .select(
          'id, user_id, enabled, morning_time, afternoon_time, evening_time, timezone, last_notified_slot_key'
        )
        .eq('enabled', true);

    if (remErr) {
      const meta = getSafeErrorMeta(remErr);

      console.error(
        `[send-water-reminders] Failed to query reminders (code=${meta.code})`
      );

      return jsonResponse(
        { error: 'Failed to load scheduled reminders.' },
        500
      );
    }

    let totalSent = 0;
    let totalExpired = 0;
    let totalFailed = 0;
    let matchedUsers = 0;

    for (const r of reminders || []) {
      const { localDate, currentSlot } =
        getLocalDateAndSlot(r.timezone || 'UTC');

      const slots = [
        r.morning_time,
        r.afternoon_time,
        r.evening_time
      ]
        .filter(Boolean)
        .map((s: string) => s.trim().toUpperCase());

      // Normalize spaces so 07:54PM and 07:54 PM match
      const normalizedCurrentSlot =
        currentSlot.replace(/\s+/g, '');

      const normalizedSlots = slots.map(
        (slot: string) => slot.replace(/\s+/g, '')
      );

      const matchedSlotIndex =
        normalizedSlots.indexOf(normalizedCurrentSlot);

      if (matchedSlotIndex === -1) continue;

      const slotKey = `${localDate}|${currentSlot}`;

      if (r.last_notified_slot_key === slotKey) {
        continue;
      }

      // Atomic row-level claim prevents duplicate sends
      const { data: claimed, error: claimErr } =
        await supabaseAdmin
          .from('reminders')
          .update({
            last_notified_slot_key: slotKey
          })
          .eq('id', r.id)
          .or(
            `last_notified_slot_key.is.null,last_notified_slot_key.neq."${slotKey}"`
          )
          .select('id')
          .maybeSingle();

      if (claimErr) {
        const meta = getSafeErrorMeta(claimErr);

        console.error(
          `[send-water-reminders] Failed to claim reminder slot (code=${meta.code})`
        );

        continue;
      }

      if (!claimed) continue;

      matchedUsers += 1;

      const msgIndex =
        new Date().getMinutes() + matchedSlotIndex;

      const result = await deliverToUserSubscriptions(
        supabaseAdmin,
        r.user_id,
        {
          title: 'SipMyLove Hydration Reminder 💧',
          body: pickRomanticMessage(msgIndex),
          tag: `sipmylove-${slotKey}`,
          url: '/'
        }
      );

      // Release slot claim if all deliveries failed
      if (
        result.total > 0 &&
        result.sent === 0 &&
        result.failed > 0
      ) {
        await supabaseAdmin
          .from('reminders')
          .update({
            last_notified_slot_key:
              r.last_notified_slot_key ?? null
          })
          .eq('id', r.id)
          .eq('last_notified_slot_key', slotKey);
      }

      totalSent += result.sent;
      totalExpired += result.expired;
      totalFailed += result.failed;
    }

    return jsonResponse(
      {
        ok: true,
        matchedUsers,
        totalSent,
        totalExpired,
        totalFailed
      },
      200
    );

  } catch (err) {
    const meta = getSafeErrorMeta(err);

    console.error(
      `[send-water-reminders] Unhandled error (name=${meta.name}, code=${meta.code})`
    );

    return jsonResponse(
      {
        error: 'Internal server error while processing water reminders.'
      },
      500
    );
  }
});