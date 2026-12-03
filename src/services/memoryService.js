import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getLocalDateString } from './waterService';

const requireClient = () => {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
};

export const memoryService = {
  async getMemories(relationshipId) {
    const client = requireClient();
    const { data, error } = await client
      .from('memories')
      .select('*')
      .eq('relationship_id', relationshipId)
      .order('memory_date', { ascending: false });
    if (error) throw error;

    const withSignedUrls = await Promise.all(
      (data || []).map(async (item) => {
        if (!item.image_url) return { ...item, signedUrl: null };
        const { data: signedData } = await client.storage
          .from('memories')
          .createSignedUrl(item.image_url, 3600);
        return { ...item, signedUrl: signedData?.signedUrl || null };
      })
    );

    return withSignedUrls;
  },

  async uploadMemoryPhoto(relationshipId, file) {
    const client = requireClient();
    if (!file) return null;
    if (!file.type.startsWith('image/')) {
      throw new Error('Only image files are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be smaller than 5 MB.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${relationshipId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error } = await client.storage
      .from('memories')
      .upload(filePath, file, { upsert: false });
    if (error) throw error;

    return filePath;
  },

  async createMemory({ relationshipId, userId, title, description, memoryDate, isSpecialDate = false, file = null }) {
    const client = requireClient();
    if (!title?.trim()) throw new Error('Memory title is required.');

    let imagePath = null;
    if (file) {
      imagePath = await this.uploadMemoryPhoto(relationshipId, file);
    }

    const { data, error } = await client
      .from('memories')
      .insert({
        relationship_id: relationshipId,
        created_by: userId,
        title: title.trim(),
        description: description?.trim() || '',
        image_url: imagePath,
        memory_date: memoryDate || getLocalDateString(),
        is_special_date: Boolean(isSpecialDate)
      })
      .select()
      .single();
    if (error) throw error;

    let signedUrl = null;
    if (data.image_url) {
      const { data: signedData } = await client.storage
        .from('memories')
        .createSignedUrl(data.image_url, 3600);
      signedUrl = signedData?.signedUrl || null;
    }

    return { ...data, signedUrl };
  },

  async updateMemory(memoryId, { title, description, memoryDate, isSpecialDate }) {
    const client = requireClient();
    if (!title?.trim()) throw new Error('Memory title is required.');

    const { data, error } = await client
      .from('memories')
      .update({
        title: title.trim(),
        description: description?.trim() || '',
        memory_date: memoryDate || getLocalDateString(),
        is_special_date: Boolean(isSpecialDate)
      })
      .eq('id', memoryId)
      .select()
      .single();
    if (error) throw error;

    let signedUrl = null;
    if (data.image_url) {
      const { data: signedData } = await client.storage
        .from('memories')
        .createSignedUrl(data.image_url, 3600);
      signedUrl = signedData?.signedUrl || null;
    }

    return { ...data, signedUrl };
  },

  async deleteMemory(memory) {
    const client = requireClient();
    if (memory.image_url) {
      await client.storage.from('memories').remove([memory.image_url]);
    }
    const { error } = await client.from('memories').delete().eq('id', memory.id);
    if (error) throw error;
  }
};
