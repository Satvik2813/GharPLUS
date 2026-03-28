import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

export function useFamilyRealtime(familyId?: string, currentUserId?: string) {
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    if (!familyId || !currentUserId) return;

    // 1. Setup Realtime Channel
    const channel = supabase.channel(`family_${familyId}`, {
      config: {
        presence: { key: currentUserId },
      },
    });

    // 2. Listen to Presence (Online Status)
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const onlineIds = Object.keys(state);
      setOnlineUsers(onlineIds);
    });

    // 3. Listen to Postgres Changes (Pantry & Weekly Plans)
    channel
      .on(
        'postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'pantry_items', filter: `family_id=eq.${familyId}` }, 
        (payload) => {
          toast.info('A family member added a new item to the pantry!');
          window.dispatchEvent(new CustomEvent('pantry_updated'));
        }
      )
      .on(
        'postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'weekly_plans', filter: `family_id=eq.${familyId}` }, 
        (payload) => {
          toast.info('A family member generated a new meal plan!');
          window.dispatchEvent(new CustomEvent('plan_updated'));
        }
      )
      .on(
        'postgres_changes', 
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `family_id=eq.${familyId}` }, 
        (payload) => {
          // Trigger a refetch in useFamily hook
          window.dispatchEvent(new CustomEvent('family_updated'));
        }
      );

    // 4. Subscribe and Track Presence
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [familyId, currentUserId]);

  return { onlineUsers };
}
