import { supabase, isSupabaseConfigured } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
};

export const relationshipService = {
  async getActiveRelationship(userId) {
    const client = requireClient();
    const { data, error } = await client
      .from('relationships')
      .select('*')
      .or(`boyfriend_id.eq.${userId},girlfriend_id.eq.${userId}`)
      .in('status', ['active', 'pending'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  async createInvite() {
    const client = requireClient();
    const { data, error } = await client.rpc('create_relationship_invite');
    if (error) throw error;
    return data;
  },

  async joinByCode(inviteCode) {
    const client = requireClient();
    const trimmed = inviteCode?.trim();
    if (!trimmed) throw new Error('Please enter an invite code.');

    const { data, error } = await client.functions.invoke('join-relationship', {
      body: { invite_code: trimmed }
    });

    if (error) {
      let message = error.message || 'Failed to join relationship.';
      if (error.context && typeof error.context.json === 'function') {
        try {
          const payload = await error.context.json();
          if (payload?.error) message = payload.error;
        } catch {
          // Fall back to default error message
        }
      }
      throw new Error(message);
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    return data?.relationship ?? null;
  }
};
