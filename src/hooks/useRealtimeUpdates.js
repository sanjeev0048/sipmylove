import { useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const useRealtimeUpdates = ({ relationshipId, goalOwnerId, onDataChanged }) => {
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !relationshipId) return;

    const channel = supabase
      .channel(`relationship:${relationshipId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'water_logs',
          filter: `relationship_id=eq.${relationshipId}`
        },
        () => onDataChanged('water_logs')
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'love_messages',
          filter: `relationship_id=eq.${relationshipId}`
        },
        () => onDataChanged('love_messages')
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'unlocked_rewards',
          filter: `relationship_id=eq.${relationshipId}`
        },
        () => onDataChanged('unlocked_rewards')
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rewards',
          filter: `relationship_id=eq.${relationshipId}`
        },
        () => onDataChanged('rewards')
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'memories',
          filter: `relationship_id=eq.${relationshipId}`
        },
        () => onDataChanged('memories')
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'relationships',
          filter: `id=eq.${relationshipId}`
        },
        () => onDataChanged('relationships')
      );

    if (goalOwnerId) {
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'daily_goals',
          filter: `user_id=eq.${goalOwnerId}`
        },
        () => onDataChanged('daily_goals')
      );
    }

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [relationshipId, goalOwnerId, onDataChanged]);
};
