import { supabase, isSupabaseConfigured } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
};

export const reminderService = {
  async getReminders(userId) {
    const client = requireClient();
    const { data, error } = await client
      .from('reminders')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async upsertReminders(userId, { enabled, morning, afternoon, evening, timezone }) {
    const client = requireClient();
    const resolvedTimezone =
      timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const { data, error } = await client
      .from('reminders')
      .upsert(
        {
          user_id: userId,
          enabled: Boolean(enabled),
          reminder_time: morning,
          morning_time: morning,
          afternoon_time: afternoon,
          evening_time: evening,
          timezone: resolvedTimezone
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();
    if (error) throw error;
    return data;
  }
};
