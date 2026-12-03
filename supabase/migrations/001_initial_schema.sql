-- ============================================================================
-- SipMyLove Production Schema, Constraints, Indexes, Functions, Triggers & RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  role text NOT NULL CHECK (role IN ('boyfriend', 'girlfriend')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. RELATIONSHIPS
CREATE TABLE IF NOT EXISTS public.relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  boyfriend_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  girlfriend_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  invite_code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_distinct_partners CHECK (
    boyfriend_id IS NULL OR girlfriend_id IS NULL OR boyfriend_id <> girlfriend_id
  ),
  CONSTRAINT chk_at_least_one_partner CHECK (
    boyfriend_id IS NOT NULL OR girlfriend_id IS NOT NULL
  )
);

-- 3. DAILY GOALS
CREATE TABLE IF NOT EXISTS public.daily_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_ml integer NOT NULL DEFAULT 5000 CHECK (target_ml >= 500 AND target_ml <= 5000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. WATER LOGS
CREATE TABLE IF NOT EXISTS public.water_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  amount_ml integer NOT NULL CHECK (amount_ml > 0 AND amount_ml <= 2000),
  note text NOT NULL DEFAULT 'Hydration boost 💧',
  logged_at timestamptz NOT NULL DEFAULT now(),
  local_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. REWARDS
CREATE TABLE IF NOT EXISTS public.rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  reward_name text NOT NULL,
  reward_type text NOT NULL CHECK (
    reward_type IN ('smile', 'kiss', 'hug', 'letter', 'rose', 'chest', 'streak_3', 'streak_7')
  ),
  milestone_ml integer CHECK (milestone_ml IS NULL OR (milestone_ml > 0 AND milestone_ml <= 5000)),
  streak_days integer CHECK (streak_days IS NULL OR streak_days > 0),
  emoji text NOT NULL DEFAULT '🎁',
  message_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (relationship_id, reward_type)
);

-- 6. UNLOCKED REWARDS
CREATE TABLE IF NOT EXISTS public.unlocked_rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  reward_id uuid NOT NULL REFERENCES public.rewards(id) ON DELETE CASCADE,
  unlock_date date NOT NULL DEFAULT CURRENT_DATE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, reward_id, unlock_date)
);

-- 7. LOVE MESSAGES
CREATE TABLE IF NOT EXISTS public.love_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(trim(message)) > 0 AND char_length(message) <= 2000),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. MEMORIES (Includes special dates & private photo paths)
CREATE TABLE IF NOT EXISTS public.memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_id uuid NOT NULL REFERENCES public.relationships(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) > 0 AND char_length(title) <= 200),
  description text NOT NULL DEFAULT '',
  image_url text,
  memory_date date NOT NULL DEFAULT CURRENT_DATE,
  is_special_date boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. REMINDERS
CREATE TABLE IF NOT EXISTS public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  reminder_time text NOT NULL DEFAULT '09:00 AM',
  morning_time text NOT NULL DEFAULT '09:00 AM',
  afternoon_time text NOT NULL DEFAULT '02:00 PM',
  evening_time text NOT NULL DEFAULT '07:00 PM',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- INDEXES & PARTIAL UNIQUE CONSTRAINTS
CREATE INDEX IF NOT EXISTS idx_relationships_boyfriend ON public.relationships(boyfriend_id);
CREATE INDEX IF NOT EXISTS idx_relationships_girlfriend ON public.relationships(girlfriend_id);
CREATE INDEX IF NOT EXISTS idx_relationships_invite ON public.relationships(invite_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_pending_boyfriend
  ON public.relationships(boyfriend_id)
  WHERE boyfriend_id IS NOT NULL AND status IN ('active', 'pending');
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_pending_girlfriend
  ON public.relationships(girlfriend_id)
  WHERE girlfriend_id IS NOT NULL AND status IN ('active', 'pending');
CREATE INDEX IF NOT EXISTS idx_water_logs_rel_date ON public.water_logs(relationship_id, local_date DESC);
CREATE INDEX IF NOT EXISTS idx_water_logs_user_date ON public.water_logs(user_id, local_date DESC);
CREATE INDEX IF NOT EXISTS idx_unlocked_rewards_user_date ON public.unlocked_rewards(user_id, unlock_date DESC);
CREATE INDEX IF NOT EXISTS idx_love_messages_rel_created ON public.love_messages(relationship_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_memories_rel_date ON public.memories(relationship_id, memory_date DESC);

-- ============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_relationship_member(rel_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.relationships r
    WHERE r.id = rel_id
      AND r.status IN ('active', 'pending')
      AND (r.boyfriend_id = auth.uid() OR r.girlfriend_id = auth.uid())
  );
$$;

-- Auto-create profile, default goal, and default reminders on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_name text;
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'girlfriend');
  IF v_role NOT IN ('boyfriend', 'girlfriend') THEN
    v_role := 'girlfriend';
  END IF;
  v_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');

  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, v_name, v_role)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.daily_goals (user_id, target_ml)
  VALUES (NEW.id, 5000)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.reminders (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Make profiles.role (and id/created_at) immutable after signup
CREATE OR REPLACE FUNCTION public.protect_profiles_immutable_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Profile id, role, and created_at are immutable';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profiles_immutable_columns ON public.profiles;
CREATE TRIGGER trg_protect_profiles_immutable_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profiles_immutable_columns();

-- Enforce that a user can belong to at most ONE active or pending relationship
-- across both boyfriend_id and girlfriend_id, safe under concurrency
CREATE OR REPLACE FUNCTION public.enforce_single_active_pending_relationship()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_first_id uuid;
  v_second_id uuid;
BEGIN
  IF NEW.status NOT IN ('active', 'pending') THEN
    RETURN NEW;
  END IF;

  -- Acquire advisory transaction locks in deterministic UUID order to prevent deadlocks
  IF NEW.boyfriend_id IS NOT NULL AND NEW.girlfriend_id IS NOT NULL THEN
    IF NEW.boyfriend_id < NEW.girlfriend_id THEN
      v_first_id := NEW.boyfriend_id;
      v_second_id := NEW.girlfriend_id;
    ELSE
      v_first_id := NEW.girlfriend_id;
      v_second_id := NEW.boyfriend_id;
    END IF;
    PERFORM pg_advisory_xact_lock(hashtext(v_first_id::text));
    PERFORM pg_advisory_xact_lock(hashtext(v_second_id::text));
  ELSIF NEW.boyfriend_id IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(NEW.boyfriend_id::text));
  ELSIF NEW.girlfriend_id IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(NEW.girlfriend_id::text));
  END IF;

  IF NEW.boyfriend_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.relationships r
    WHERE r.id <> NEW.id
      AND r.status IN ('active', 'pending')
      AND (r.boyfriend_id = NEW.boyfriend_id OR r.girlfriend_id = NEW.boyfriend_id)
  ) THEN
    RAISE EXCEPTION 'User already belongs to an active or pending relationship';
  END IF;

  IF NEW.girlfriend_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.relationships r
    WHERE r.id <> NEW.id
      AND r.status IN ('active', 'pending')
      AND (r.boyfriend_id = NEW.girlfriend_id OR r.girlfriend_id = NEW.girlfriend_id)
  ) THEN
    RAISE EXCEPTION 'User already belongs to an active or pending relationship';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_single_relationship ON public.relationships;
CREATE TRIGGER trg_enforce_single_relationship
  BEFORE INSERT OR UPDATE ON public.relationships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_single_active_pending_relationship();

-- Protect immutable columns on love_messages (only is_read may be updated by recipient)
CREATE OR REPLACE FUNCTION public.protect_love_messages_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.relationship_id IS DISTINCT FROM OLD.relationship_id
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.message IS DISTINCT FROM OLD.message
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only is_read can be updated on love_messages';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_love_messages_columns ON public.love_messages;
CREATE TRIGGER trg_protect_love_messages_columns
  BEFORE UPDATE ON public.love_messages
  FOR EACH ROW EXECUTE FUNCTION public.protect_love_messages_columns();

-- Protect structural columns on rewards (only message_text may be updated by members)
CREATE OR REPLACE FUNCTION public.protect_rewards_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.relationship_id IS DISTINCT FROM OLD.relationship_id
     OR NEW.reward_name IS DISTINCT FROM OLD.reward_name
     OR NEW.reward_type IS DISTINCT FROM OLD.reward_type
     OR NEW.milestone_ml IS DISTINCT FROM OLD.milestone_ml
     OR NEW.streak_days IS DISTINCT FROM OLD.streak_days
     OR NEW.emoji IS DISTINCT FROM OLD.emoji
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only message_text can be updated on rewards';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_rewards_columns ON public.rewards;
CREATE TRIGGER trg_protect_rewards_columns
  BEFORE UPDATE ON public.rewards
  FOR EACH ROW EXECUTE FUNCTION public.protect_rewards_columns();

-- Sync today's chest milestone & today's reward eligibility when daily_goals.target_ml changes,
-- while preserving all historical unlocked_rewards from past days (< CURRENT_DATE).
CREATE OR REPLACE FUNCTION public.on_daily_goal_updated()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rel_id uuid;
BEGIN
  IF NEW.target_ml IS NOT DISTINCT FROM OLD.target_ml THEN
    RETURN NEW;
  END IF;

  SELECT id INTO v_rel_id
  FROM public.relationships
  WHERE (boyfriend_id = NEW.user_id OR girlfriend_id = NEW.user_id)
    AND status IN ('active', 'pending')
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_rel_id IS NOT NULL THEN
    -- Update chest milestone to match the new personal target
    UPDATE public.rewards
    SET milestone_ml = NEW.target_ml
    WHERE relationship_id = v_rel_id
      AND reward_type = 'chest';

    -- Recalculate only today's rewards; historical days remain untouched
    PERFORM public.recalculate_hydration_rewards(NEW.user_id, v_rel_id, CURRENT_DATE);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_daily_goal_updated ON public.daily_goals;
CREATE TRIGGER trg_on_daily_goal_updated
  AFTER UPDATE OF target_ml ON public.daily_goals
  FOR EACH ROW EXECUTE FUNCTION public.on_daily_goal_updated();

-- Seed default rewards for a relationship (internal only)
CREATE OR REPLACE FUNCTION public.seed_default_rewards(p_relationship_id uuid, p_goal_ml integer DEFAULT 5000)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_safe_goal integer := LEAST(GREATEST(COALESCE(p_goal_ml, 5000), 500), 5000);
BEGIN
  INSERT INTO public.rewards (relationship_id, reward_name, reward_type, milestone_ml, streak_days, emoji, message_text)
  VALUES
    (p_relationship_id, 'Virtual Smile', 'smile', LEAST(250, v_safe_goal), NULL, '😊', 'Your first sip brings the sweetest smile to my face! ❤️'),
    (p_relationship_id, 'Virtual Kiss', 'kiss', LEAST(500, v_safe_goal), NULL, '💋', 'Sending you a big soft kiss for staying hydrated! 😘'),
    (p_relationship_id, 'Warm Hug', 'hug', LEAST(1000, v_safe_goal), NULL, '🤗', 'Wrapping my arms around you in a big warm cuddle!'),
    (p_relationship_id, 'Love Letter', 'letter', LEAST(1500, v_safe_goal), NULL, '💌', 'You are the most precious person in my universe. Take care of your beautiful body!'),
    (p_relationship_id, 'Virtual Rose', 'rose', LEAST(1800, v_safe_goal), NULL, '🌹', 'A fresh romantic rose for my gorgeous girl! 🌹'),
    (p_relationship_id, 'Daily Goal Surprise', 'chest', v_safe_goal, NULL, '🎁', 'Daily goal completed! You unlocked your Daily Love Treasure Chest!'),
    (p_relationship_id, '3-Day Hydration Streak', 'streak_3', NULL, 3, '🔥', 'Three days of glowing care! So proud of your consistency!'),
    (p_relationship_id, '7-Day Hydration Master', 'streak_7', NULL, 7, '👑', 'A full week of taking care of yourself! You are my queen! 👑')
  ON CONFLICT (relationship_id, reward_type) DO NOTHING;
END;
$$;

-- Create relationship invite for current user (concurrency-safe, 16-char hex code)
CREATE OR REPLACE FUNCTION public.create_relationship_invite()
RETURNS public.relationships
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_role text;
  v_existing public.relationships;
  v_code text;
  v_new public.relationships;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Serialize concurrent invite/join requests for this user
  PERFORM pg_advisory_xact_lock(hashtext(v_user_id::text));

  SELECT * INTO v_existing
  FROM public.relationships
  WHERE (boyfriend_id = v_user_id OR girlfriend_id = v_user_id)
    AND status IN ('active', 'pending')
  ORDER BY created_at DESC
  LIMIT 1;

  IF FOUND THEN
    PERFORM public.seed_default_rewards(v_existing.id, 5000);
    RETURN v_existing;
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  -- 8 random bytes = 16 uppercase hexadecimal characters (64 bits of entropy)
  v_code := upper(encode(gen_random_bytes(8), 'hex'));

  INSERT INTO public.relationships (
    boyfriend_id,
    girlfriend_id,
    invite_code,
    status
  )
  VALUES (
    CASE WHEN v_role = 'boyfriend' THEN v_user_id ELSE NULL END,
    CASE WHEN v_role = 'girlfriend' THEN v_user_id ELSE NULL END,
    v_code,
    'pending'
  )
  RETURNING * INTO v_new;

  PERFORM public.seed_default_rewards(v_new.id, 5000);
  RETURN v_new;
END;
$$;

-- Join relationship by invite code (service_role only — must be invoked via rate-limited Edge Function)
CREATE OR REPLACE FUNCTION public.join_relationship_by_code(
  p_invite_code text,
  p_user_id uuid DEFAULT NULL
)
RETURNS public.relationships
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := COALESCE(p_user_id, auth.uid());
  v_role text;
  v_rel public.relationships;
  v_updated public.relationships;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_invite_code IS NULL OR char_length(trim(p_invite_code)) = 0 THEN
    RAISE EXCEPTION 'Invite code is required';
  END IF;

  -- Serialize concurrent invite/join requests for this user
  PERFORM pg_advisory_xact_lock(hashtext(v_user_id::text));

  IF EXISTS (
    SELECT 1
    FROM public.relationships
    WHERE (boyfriend_id = v_user_id OR girlfriend_id = v_user_id)
      AND status IN ('active', 'pending')
  ) THEN
    RAISE EXCEPTION 'You are already in an active or pending relationship';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  SELECT * INTO v_rel
  FROM public.relationships
  WHERE upper(invite_code) = upper(trim(p_invite_code))
    AND status = 'pending'
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or already used invite code';
  END IF;

  IF v_rel.boyfriend_id = v_user_id OR v_rel.girlfriend_id = v_user_id THEN
    RAISE EXCEPTION 'You cannot pair with yourself';
  END IF;

  IF v_role = 'boyfriend' AND v_rel.boyfriend_id IS NULL THEN
    UPDATE public.relationships
    SET boyfriend_id = v_user_id, status = 'active'
    WHERE id = v_rel.id
    RETURNING * INTO v_updated;
  ELSIF v_role = 'girlfriend' AND v_rel.girlfriend_id IS NULL THEN
    UPDATE public.relationships
    SET girlfriend_id = v_user_id, status = 'active'
    WHERE id = v_rel.id
    RETURNING * INTO v_updated;
  ELSE
    RAISE EXCEPTION 'This invite code is already occupied for your role';
  END IF;

  PERFORM public.seed_default_rewards(v_updated.id, 5000);
  RETURN v_updated;
END;
$$;

-- Display streak up to p_today (allows p_today to be in-progress while showing active streak from yesterday)
CREATE OR REPLACE FUNCTION public.get_hydration_streak(p_user_id uuid, p_today date DEFAULT CURRENT_DATE)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id uuid := auth.uid();
  v_goal integer;
  v_streak integer := 0;
  v_check_date date := p_today;
  v_day_total integer;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_caller_id <> p_user_id AND NOT EXISTS (
    SELECT 1 FROM public.relationships r
    WHERE r.status IN ('active', 'pending')
      AND (
        (r.boyfriend_id = v_caller_id AND r.girlfriend_id = p_user_id)
        OR (r.girlfriend_id = v_caller_id AND r.boyfriend_id = p_user_id)
      )
  ) THEN
    RAISE EXCEPTION 'Not authorized to view streak for this user';
  END IF;

  SELECT COALESCE(target_ml, 5000) INTO v_goal
  FROM public.daily_goals
  WHERE user_id = p_user_id;

  v_goal := COALESCE(v_goal, 5000);

  LOOP
    SELECT COALESCE(SUM(amount_ml), 0) INTO v_day_total
    FROM public.water_logs
    WHERE user_id = p_user_id
      AND local_date = v_check_date;

    IF v_day_total >= v_goal THEN
      v_streak := v_streak + 1;
      v_check_date := v_check_date - INTERVAL '1 day';
    ELSE
      -- If today isn't completed yet, allow displaying streak from yesterday
      IF v_check_date = p_today THEN
        v_check_date := v_check_date - INTERVAL '1 day';
      ELSE
        EXIT;
      END IF;
    END IF;
  END LOOP;

  RETURN v_streak;
END;
$$;

-- Strict completed-day streak (internal only): p_target_date itself MUST meet daily goal
CREATE OR REPLACE FUNCTION public.get_completed_streak_on_date(p_user_id uuid, p_target_date date)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_goal integer;
  v_streak integer := 0;
  v_check_date date := p_target_date;
  v_day_total integer;
BEGIN
  SELECT COALESCE(target_ml, 5000) INTO v_goal
  FROM public.daily_goals
  WHERE user_id = p_user_id;

  v_goal := COALESCE(v_goal, 5000);

  LOOP
    SELECT COALESCE(SUM(amount_ml), 0) INTO v_day_total
    FROM public.water_logs
    WHERE user_id = p_user_id
      AND local_date = v_check_date;

    IF v_day_total >= v_goal THEN
      v_streak := v_streak + 1;
      v_check_date := v_check_date - INTERVAL '1 day';
    ELSE
      EXIT;
    END IF;
  END LOOP;

  RETURN v_streak;
END;
$$;

-- Recalculate rewards transactionally for a user & date (internal only)
CREATE OR REPLACE FUNCTION public.recalculate_hydration_rewards(
  p_user_id uuid,
  p_relationship_id uuid,
  p_local_date date
)
RETURNS SETOF public.unlocked_rewards
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_ml integer;
  v_goal_ml integer;
  v_completed_streak integer;
  v_reward record;
  v_inserted public.unlocked_rewards;
BEGIN
  SELECT COALESCE(SUM(amount_ml), 0) INTO v_total_ml
  FROM public.water_logs
  WHERE user_id = p_user_id
    AND relationship_id = p_relationship_id
    AND local_date = p_local_date;

  SELECT COALESCE(target_ml, 5000) INTO v_goal_ml
  FROM public.daily_goals
  WHERE user_id = p_user_id;
  v_goal_ml := COALESCE(v_goal_ml, 5000);

  -- Strict completed-day streak: incomplete days return 0 and cannot unlock streak rewards
  v_completed_streak := public.get_completed_streak_on_date(p_user_id, p_local_date);

  -- Remove daily milestone rewards for this date that are no longer met after edit/delete
  DELETE FROM public.unlocked_rewards ur
  USING public.rewards r
  WHERE ur.reward_id = r.id
    AND ur.user_id = p_user_id
    AND ur.relationship_id = p_relationship_id
    AND ur.unlock_date = p_local_date
    AND r.milestone_ml IS NOT NULL
    AND LEAST(r.milestone_ml, v_goal_ml) > v_total_ml;

  -- Remove streak rewards for this date if strict completed streak dropped below threshold
  DELETE FROM public.unlocked_rewards ur
  USING public.rewards r
  WHERE ur.reward_id = r.id
    AND ur.user_id = p_user_id
    AND ur.relationship_id = p_relationship_id
    AND ur.unlock_date = p_local_date
    AND r.streak_days IS NOT NULL
    AND r.streak_days > v_completed_streak;

  -- Unlock eligible hydration milestone & completed-streak rewards
  FOR v_reward IN
    SELECT * FROM public.rewards
    WHERE relationship_id = p_relationship_id
      AND (
        (milestone_ml IS NOT NULL AND v_total_ml >= LEAST(milestone_ml, v_goal_ml))
        OR (streak_days IS NOT NULL AND v_completed_streak >= streak_days)
      )
    ORDER BY COALESCE(milestone_ml, 0) ASC, COALESCE(streak_days, 0) ASC
  LOOP
    INSERT INTO public.unlocked_rewards (user_id, relationship_id, reward_id, unlock_date)
    VALUES (p_user_id, p_relationship_id, v_reward.id, p_local_date)
    ON CONFLICT (user_id, reward_id, unlock_date) DO NOTHING
    RETURNING * INTO v_inserted;

    IF v_inserted.id IS NOT NULL THEN
      RETURN NEXT v_inserted;
    END IF;
  END LOOP;

  RETURN;
END;
$$;

-- Recalculate ONLY streak rewards for dates after p_from_date without touching valid historical milestone rewards
CREATE OR REPLACE FUNCTION public.recalculate_subsequent_streak_rewards(
  p_user_id uuid,
  p_relationship_id uuid,
  p_from_date date
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_date date;
  v_completed_streak integer;
  v_reward record;
BEGIN
  FOR v_date IN
    SELECT DISTINCT d
    FROM (
      SELECT ur.unlock_date AS d
      FROM public.unlocked_rewards ur
      JOIN public.rewards r ON r.id = ur.reward_id
      WHERE ur.user_id = p_user_id
        AND ur.relationship_id = p_relationship_id
        AND ur.unlock_date > p_from_date
        AND r.streak_days IS NOT NULL
      UNION
      SELECT wl.local_date AS d
      FROM public.water_logs wl
      WHERE wl.user_id = p_user_id
        AND wl.relationship_id = p_relationship_id
        AND wl.local_date > p_from_date
    ) affected_dates
    ORDER BY d ASC
  LOOP
    v_completed_streak := public.get_completed_streak_on_date(p_user_id, v_date);

    DELETE FROM public.unlocked_rewards ur
    USING public.rewards r
    WHERE ur.reward_id = r.id
      AND ur.user_id = p_user_id
      AND ur.relationship_id = p_relationship_id
      AND ur.unlock_date = v_date
      AND r.streak_days IS NOT NULL
      AND r.streak_days > v_completed_streak;

    FOR v_reward IN
      SELECT * FROM public.rewards
      WHERE relationship_id = p_relationship_id
        AND streak_days IS NOT NULL
        AND v_completed_streak >= streak_days
      ORDER BY streak_days ASC
    LOOP
      INSERT INTO public.unlocked_rewards (user_id, relationship_id, reward_id, unlock_date)
      VALUES (p_user_id, p_relationship_id, v_reward.id, v_date)
      ON CONFLICT (user_id, reward_id, unlock_date) DO NOTHING;
    END LOOP;
  END LOOP;
END;
$$;

-- Log water + evaluate rewards atomically (validates local_date, logged_at, and their consistency)
CREATE OR REPLACE FUNCTION public.log_water_and_evaluate(
  p_relationship_id uuid,
  p_amount_ml integer,
  p_note text,
  p_logged_at timestamptz,
  p_local_date date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_logged_at timestamptz := COALESCE(p_logged_at, now());
  v_local_date date := COALESCE(p_local_date, CURRENT_DATE);
  v_utc_date date;
  v_log public.water_logs;
  v_newly_unlocked jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_relationship_member(p_relationship_id) THEN
    RAISE EXCEPTION 'Not authorized for this relationship';
  END IF;

  IF p_amount_ml IS NULL OR p_amount_ml <= 0 OR p_amount_ml > 2000 THEN
    RAISE EXCEPTION 'Amount must be between 1 and 2000 ml';
  END IF;

  -- Allow +/- 1 day tolerance for global client timezones (UTC-12 to UTC+14) and up to 30 days backdated logging
  IF v_local_date > (CURRENT_DATE + INTERVAL '1 day')::date THEN
    RAISE EXCEPTION 'Cannot log water for future dates';
  END IF;

  IF v_local_date < (CURRENT_DATE - INTERVAL '30 days')::date THEN
    RAISE EXCEPTION 'Cannot backdate water logs more than 30 days';
  END IF;

  IF v_logged_at > now() + INTERVAL '1 day' OR v_logged_at < now() - INTERVAL '31 days' THEN
    RAISE EXCEPTION 'logged_at timestamp is outside the allowed window';
  END IF;

  -- Ensure p_local_date and p_logged_at are mutually consistent (within +/- 1 calendar day of UTC date)
  v_utc_date := (v_logged_at AT TIME ZONE 'UTC')::date;
  IF ABS(v_local_date - v_utc_date) > 1 THEN
    RAISE EXCEPTION 'p_local_date and p_logged_at are inconsistent';
  END IF;

  INSERT INTO public.water_logs (user_id, relationship_id, amount_ml, note, logged_at, local_date)
  VALUES (
    v_user_id,
    p_relationship_id,
    p_amount_ml,
    COALESCE(NULLIF(trim(p_note), ''), 'Hydration boost 💧'),
    v_logged_at,
    v_local_date
  )
  RETURNING * INTO v_log;

  SELECT COALESCE(jsonb_agg(row_to_json(u)), '[]'::jsonb) INTO v_newly_unlocked
  FROM public.recalculate_hydration_rewards(v_user_id, p_relationship_id, v_log.local_date) u;

  PERFORM public.recalculate_subsequent_streak_rewards(v_user_id, p_relationship_id, v_log.local_date);

  RETURN jsonb_build_object('log', row_to_json(v_log), 'newly_unlocked', v_newly_unlocked);
END;
$$;

-- Edit water log + re-evaluate rewards atomically
CREATE OR REPLACE FUNCTION public.update_water_log_and_evaluate(
  p_log_id uuid,
  p_amount_ml integer,
  p_note text
)
RETURNS public.water_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_log public.water_logs;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount_ml IS NULL OR p_amount_ml <= 0 OR p_amount_ml > 2000 THEN
    RAISE EXCEPTION 'Amount must be between 1 and 2000 ml';
  END IF;

  UPDATE public.water_logs
  SET amount_ml = p_amount_ml,
      note = COALESCE(NULLIF(trim(p_note), ''), note)
  WHERE id = p_log_id
    AND user_id = v_user_id
    AND public.is_relationship_member(relationship_id)
  RETURNING * INTO v_log;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Water log not found or unauthorized';
  END IF;

  PERFORM public.recalculate_hydration_rewards(v_user_id, v_log.relationship_id, v_log.local_date);
  PERFORM public.recalculate_subsequent_streak_rewards(v_user_id, v_log.relationship_id, v_log.local_date);
  RETURN v_log;
END;
$$;

-- Delete water log + re-evaluate rewards atomically
CREATE OR REPLACE FUNCTION public.delete_water_log_and_evaluate(p_log_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_log public.water_logs;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  DELETE FROM public.water_logs
  WHERE id = p_log_id
    AND user_id = v_user_id
    AND public.is_relationship_member(relationship_id)
  RETURNING * INTO v_log;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Water log not found or unauthorized';
  END IF;

  PERFORM public.recalculate_hydration_rewards(v_user_id, v_log.relationship_id, v_log.local_date);
  PERFORM public.recalculate_subsequent_streak_rewards(v_user_id, v_log.relationship_id, v_log.local_date);
END;
$$;

-- Update daily goal with client's local_date for accurate timezone-aware reward recalculation
CREATE OR REPLACE FUNCTION public.update_daily_goal(
  p_target_ml integer,
  p_local_date date DEFAULT CURRENT_DATE
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_local_date date := COALESCE(p_local_date, CURRENT_DATE);
  v_rel_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_target_ml IS NULL OR p_target_ml < 500 OR p_target_ml > 5000 THEN
    RAISE EXCEPTION 'Daily hydration goal must be between 500 and 5000 ml';
  END IF;

  IF v_local_date > (CURRENT_DATE + INTERVAL '1 day')::date
     OR v_local_date < (CURRENT_DATE - INTERVAL '1 day')::date THEN
    v_local_date := CURRENT_DATE;
  END IF;

  INSERT INTO public.daily_goals (user_id, target_ml, updated_at)
  VALUES (v_user_id, p_target_ml, now())
  ON CONFLICT (user_id) DO UPDATE
    SET target_ml = EXCLUDED.target_ml,
        updated_at = now();

  SELECT id INTO v_rel_id
  FROM public.relationships
  WHERE (boyfriend_id = v_user_id OR girlfriend_id = v_user_id)
    AND status IN ('active', 'pending')
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_rel_id IS NOT NULL THEN
    UPDATE public.rewards
    SET milestone_ml = p_target_ml
    WHERE relationship_id = v_rel_id
      AND reward_type = 'chest';

    PERFORM public.recalculate_hydration_rewards(v_user_id, v_rel_id, v_local_date);
  END IF;

  RETURN p_target_ml;
END;
$$;

-- ============================================================================
-- FUNCTION EXECUTION PERMISSIONS
-- ============================================================================

-- Internal-only functions: revoke from all client roles
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_profiles_immutable_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_single_active_pending_relationship() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_love_messages_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_rewards_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.on_daily_goal_updated() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.seed_default_rewards(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_completed_streak_on_date(uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recalculate_hydration_rewards(uuid, uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recalculate_subsequent_streak_rewards(uuid, uuid, date) FROM PUBLIC, anon, authenticated;

-- Service-role-only RPC (rate-limited by Edge Function)
REVOKE ALL ON FUNCTION public.join_relationship_by_code(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_relationship_by_code(text, uuid) TO service_role;

-- Authenticated-only RPCs & helpers
REVOKE ALL ON FUNCTION public.is_relationship_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_relationship_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.create_relationship_invite() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_relationship_invite() TO authenticated;

REVOKE ALL ON FUNCTION public.get_hydration_streak(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_hydration_streak(uuid, date) TO authenticated;

REVOKE ALL ON FUNCTION public.log_water_and_evaluate(uuid, integer, text, timestamptz, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_water_and_evaluate(uuid, integer, text, timestamptz, date) TO authenticated;

REVOKE ALL ON FUNCTION public.update_water_log_and_evaluate(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_water_log_and_evaluate(uuid, integer, text) TO authenticated;

REVOKE ALL ON FUNCTION public.delete_water_log_and_evaluate(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_water_log_and_evaluate(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.update_daily_goal(integer, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_daily_goal(integer, date) TO authenticated;

-- ============================================================================
-- TABLE & COLUMN-LEVEL PRIVILEGES
-- ============================================================================

-- Water logs: read-only for clients; all mutations must go through SECURITY DEFINER RPCs
REVOKE INSERT, UPDATE, DELETE ON public.water_logs FROM anon, authenticated;

-- Profiles: role, id, and created_at are immutable; only full_name and avatar_url may be updated
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;

-- Rewards: no direct INSERT/DELETE from client roles; only message_text may be updated
REVOKE INSERT, UPDATE, DELETE ON public.rewards FROM anon, authenticated;
GRANT UPDATE (message_text) ON public.rewards TO authenticated;

-- Love messages: only is_read may be updated by recipient
REVOKE UPDATE ON public.love_messages FROM anon, authenticated;
GRANT UPDATE (is_read) ON public.love_messages TO authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unlocked_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.love_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

-- Profiles: own profile + partner profile in shared relationship
DROP POLICY IF EXISTS "profiles_select_own_or_partner" ON public.profiles;
CREATE POLICY "profiles_select_own_or_partner" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM public.relationships r
      WHERE r.status IN ('active', 'pending')
        AND (
          (r.boyfriend_id = auth.uid() AND r.girlfriend_id = profiles.id)
          OR (r.girlfriend_id = auth.uid() AND r.boyfriend_id = profiles.id)
        )
    )
  );

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Relationships: read-only for paired members; all mutations go through RPCs
DROP POLICY IF EXISTS "relationships_select_member" ON public.relationships;
CREATE POLICY "relationships_select_member" ON public.relationships
  FOR SELECT USING (auth.uid() = boyfriend_id OR auth.uid() = girlfriend_id);

DROP POLICY IF EXISTS "relationships_update_member" ON public.relationships;

-- Daily goals: own or partner can view; only owner can write
DROP POLICY IF EXISTS "daily_goals_select_own_or_partner" ON public.daily_goals;
CREATE POLICY "daily_goals_select_own_or_partner" ON public.daily_goals
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.relationships r
      WHERE r.status IN ('active', 'pending')
        AND (
          (r.boyfriend_id = auth.uid() AND r.girlfriend_id = daily_goals.user_id)
          OR (r.girlfriend_id = auth.uid() AND r.boyfriend_id = daily_goals.user_id)
        )
    )
  );

DROP POLICY IF EXISTS "daily_goals_insert_own" ON public.daily_goals;
CREATE POLICY "daily_goals_insert_own" ON public.daily_goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_goals_update_own" ON public.daily_goals;
CREATE POLICY "daily_goals_update_own" ON public.daily_goals
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Water logs: relationship members can view; mutations go through SECURITY DEFINER RPCs only
DROP POLICY IF EXISTS "water_logs_select_member" ON public.water_logs;
CREATE POLICY "water_logs_select_member" ON public.water_logs
  FOR SELECT USING (public.is_relationship_member(relationship_id));

DROP POLICY IF EXISTS "water_logs_insert_own" ON public.water_logs;
DROP POLICY IF EXISTS "water_logs_update_own" ON public.water_logs;
DROP POLICY IF EXISTS "water_logs_delete_own" ON public.water_logs;

-- Rewards: relationship members can read and update message_text only (insert/delete via trusted RPCs)
DROP POLICY IF EXISTS "rewards_select_member" ON public.rewards;
CREATE POLICY "rewards_select_member" ON public.rewards
  FOR SELECT USING (public.is_relationship_member(relationship_id));

DROP POLICY IF EXISTS "rewards_insert_member" ON public.rewards;
DROP POLICY IF EXISTS "rewards_update_member" ON public.rewards;
CREATE POLICY "rewards_update_member" ON public.rewards
  FOR UPDATE
  USING (public.is_relationship_member(relationship_id))
  WITH CHECK (public.is_relationship_member(relationship_id));

-- Unlocked rewards: relationship members can read; backend RPC handles inserts/deletes
DROP POLICY IF EXISTS "unlocked_rewards_select_member" ON public.unlocked_rewards;
CREATE POLICY "unlocked_rewards_select_member" ON public.unlocked_rewards
  FOR SELECT USING (public.is_relationship_member(relationship_id));

-- Love messages: relationship members; recipient can only mark is_read
DROP POLICY IF EXISTS "love_messages_select_member" ON public.love_messages;
CREATE POLICY "love_messages_select_member" ON public.love_messages
  FOR SELECT USING (public.is_relationship_member(relationship_id));

DROP POLICY IF EXISTS "love_messages_insert_sender" ON public.love_messages;
CREATE POLICY "love_messages_insert_sender" ON public.love_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id AND public.is_relationship_member(relationship_id));

DROP POLICY IF EXISTS "love_messages_update_read" ON public.love_messages;
CREATE POLICY "love_messages_update_read" ON public.love_messages
  FOR UPDATE
  USING (public.is_relationship_member(relationship_id) AND auth.uid() <> sender_id)
  WITH CHECK (public.is_relationship_member(relationship_id) AND auth.uid() <> sender_id);

-- Memories: relationship members can view; users can only create/update/delete their own memories
DROP POLICY IF EXISTS "memories_select_member" ON public.memories;
CREATE POLICY "memories_select_member" ON public.memories
  FOR SELECT USING (public.is_relationship_member(relationship_id));

DROP POLICY IF EXISTS "memories_insert_member" ON public.memories;
DROP POLICY IF EXISTS "memories_insert_own" ON public.memories;
CREATE POLICY "memories_insert_own" ON public.memories
  FOR INSERT WITH CHECK (
    auth.uid() = created_by
    AND public.is_relationship_member(relationship_id)
  );

DROP POLICY IF EXISTS "memories_update_member" ON public.memories;
DROP POLICY IF EXISTS "memories_update_own" ON public.memories;
CREATE POLICY "memories_update_own" ON public.memories
  FOR UPDATE
  USING (auth.uid() = created_by AND public.is_relationship_member(relationship_id))
  WITH CHECK (auth.uid() = created_by AND public.is_relationship_member(relationship_id));

DROP POLICY IF EXISTS "memories_delete_member" ON public.memories;
DROP POLICY IF EXISTS "memories_delete_own" ON public.memories;
CREATE POLICY "memories_delete_own" ON public.memories
  FOR DELETE USING (
    auth.uid() = created_by
    AND public.is_relationship_member(relationship_id)
  );

-- Reminders: owner only
DROP POLICY IF EXISTS "reminders_all_own" ON public.reminders;
CREATE POLICY "reminders_all_own" ON public.reminders
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- PRIVATE STORAGE BUCKET FOR MEMORIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('memories', 'memories', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "memories_storage_select" ON storage.objects;
CREATE POLICY "memories_storage_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'memories'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_relationship_member((storage.foldername(name))[1]::uuid)
  );

DROP POLICY IF EXISTS "memories_storage_insert" ON storage.objects;
CREATE POLICY "memories_storage_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'memories'
    AND auth.uid() IS NOT NULL
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_relationship_member((storage.foldername(name))[1]::uuid)
  );

DROP POLICY IF EXISTS "memories_storage_delete" ON storage.objects;
CREATE POLICY "memories_storage_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'memories'
    AND auth.uid() IS NOT NULL
    AND owner IS NOT NULL
    AND owner = auth.uid()
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.is_relationship_member((storage.foldername(name))[1]::uuid)
  );

-- ============================================================================
-- REALTIME PUBLICATION (IDEMPOTENT)
-- ============================================================================
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'water_logs',
    'love_messages',
    'unlocked_rewards',
    'rewards',
    'daily_goals',
    'memories',
    'relationships'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
