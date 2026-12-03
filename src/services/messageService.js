import { supabase, isSupabaseConfigured } from '../lib/supabase';

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
};

export const messageService = {
  async getMessages(relationshipId) {
    const client = requireClient();
    const { data, error } = await client
      .from('love_messages')
      .select(`
        id,
        relationship_id,
        sender_id,
        message,
        is_read,
        created_at,
        profiles:sender_id (
          full_name,
          role
        )
      `)
      .eq('relationship_id', relationshipId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async sendMessage({ relationshipId, senderId, message }) {
    const client = requireClient();
    const trimmed = message?.trim();
    if (!trimmed) throw new Error('Message cannot be empty.');
    if (trimmed.length > 2000) throw new Error('Message is too long (max 2000 characters).');

    const { data, error } = await client
      .from('love_messages')
      .insert({
        relationship_id: relationshipId,
        sender_id: senderId,
        message: trimmed
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async markAsRead(messageId) {
    const client = requireClient();
    const { error } = await client
      .from('love_messages')
      .update({ is_read: true })
      .eq('id', messageId);
    if (error) throw error;
  }
};
