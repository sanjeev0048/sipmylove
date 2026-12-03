import { supabase, isSupabaseConfigured } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
};

/** Returns YYYY-MM-DD in the user's local timezone */
export const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const waterService = {
  async getLogsByDate(relationshipId, localDate = getLocalDateString()) {
    const client = requireClient();
    const { data, error } = await client
      .from('water_logs')
      .select('*')
      .eq('relationship_id', relationshipId)
      .eq('local_date', localDate)
      .order('logged_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getLogsInRange(relationshipId, startDate, endDate) {
    const client = requireClient();
    const { data, error } = await client
      .from('water_logs')
      .select('*')
      .eq('relationship_id', relationshipId)
      .gte('local_date', startDate)
      .lte('local_date', endDate)
      .order('local_date', { ascending: true });
    if (error) throw error;
    return data || [];
  },

  async addWaterLog({ relationshipId, amountMl, note = '' }) {
    const client = requireClient();
    const parsed = Number(amountMl);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 2000) {
      throw new Error('Please enter a healthy water amount between 1 and 2000 ml.');
    }
    const localDate = getLocalDateString();
    const { data, error } = await client.rpc('log_water_and_evaluate', {
      p_relationship_id: relationshipId,
      p_amount_ml: Math.round(parsed),
      p_note: note?.trim() || 'Hydration boost 💧',
      p_logged_at: new Date().toISOString(),
      p_local_date: localDate
    });
    if (error) throw error;
    return data;
  },

  async updateWaterLog({ logId, amountMl, note }) {
    const client = requireClient();
    const parsed = Number(amountMl);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 2000) {
      throw new Error('Amount must be between 1 and 2000 ml.');
    }
    const { data, error } = await client.rpc('update_water_log_and_evaluate', {
      p_log_id: logId,
      p_amount_ml: Math.round(parsed),
      p_note: note?.trim() || null
    });
    if (error) throw error;
    return data;
  },

  async deleteWaterLog(logId) {
    const client = requireClient();
    const { error } = await client.rpc('delete_water_log_and_evaluate', {
      p_log_id: logId
    });
    if (error) throw error;
  },

  async getDailyGoal(userId) {
    const client = requireClient();
    const { data, error } = await client
      .from('daily_goals')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data?.target_ml ?? 5000;
  },

  async updateDailyGoal(_userId, targetMl) {
    const client = requireClient();
    const parsed = Number(targetMl);
    if (!Number.isFinite(parsed) || parsed < 500 || parsed > 5000) {
      throw new Error('Daily hydration goal must be between 500 ml and 5000 ml.');
    }
    const { data, error } = await client.rpc('update_daily_goal', {
      p_target_ml: Math.round(parsed),
      p_local_date: getLocalDateString()
    });
    if (error) throw error;
    return data;
  },

  async getStreak(userId) {
    const client = requireClient();
    const { data, error } = await client.rpc('get_hydration_streak', {
      p_user_id: userId,
      p_today: getLocalDateString()
    });
    if (error) throw error;
    return data ?? 0;
  }
};
