import { supabase, isSupabaseConfigured } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
};

export const rewardService = {
  async getRewards(relationshipId) {
    const client = requireClient();
    const { data, error } = await client
      .from('rewards')
      .select('*')
      .eq('relationship_id', relationshipId)
      .order('milestone_ml', { ascending: true, nullsFirst: false });
    if (error) throw error;
    return data || [];
  },

  async updateRewardMessage(rewardId, messageText) {
    const client = requireClient();
    const { data, error } = await client
      .from('rewards')
      .update({ message_text: messageText.trim() })
      .eq('id', rewardId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getUnlockedRewards(relationshipId) {
    const client = requireClient();
    const { data, error } = await client
      .from('unlocked_rewards')
      .select(`
        id,
        user_id,
        relationship_id,
        reward_id,
        unlock_date,
        unlocked_at,
        rewards (
          id,
          reward_name,
          reward_type,
          milestone_ml,
          streak_days,
          emoji,
          message_text
        )
      `)
      .eq('relationship_id', relationshipId)
      .order('unlocked_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }
};
