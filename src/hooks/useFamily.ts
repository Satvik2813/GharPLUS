import { useState, useEffect, useCallback } from 'react';
import { supabase, supabaseUrl } from '../lib/supabase';
import { SupabaseFamily, SupabaseProfile } from '../types';
import { toast } from 'sonner';

export function useFamily() {
  const [family, setFamily] = useState<SupabaseFamily | null>(null);
  const [members, setMembers] = useState<SupabaseProfile[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<SupabaseProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFamilyData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Check if Supabase is configured
      if (supabaseUrl.includes('YOUR_SUPABASE_URL')) {
        throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.');
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      
      const user = session?.user;
      if (!user) {
        // If no session, we just stop loading and wait for App.tsx to redirect
        setLoading(false);
        return;
      }

      // 1. Get or create profile
      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it
        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({ 
            id: user.id, 
            full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'New User', 
            role: 'member' 
          })
          .select()
          .single();
        
        if (insertError) throw insertError;
        profile = newProfile;
      } else if (profileError) {
        throw profileError;
      }

      setCurrentUserProfile(profile as SupabaseProfile);

      // 2. Fetch family and members if part of a family
      if (profile?.family_id) {
        const { data: familyData, error: familyErr } = await supabase
          .from('families')
          .select('*')
          .eq('id', profile.family_id)
          .single();
        
        if (familyErr) throw familyErr;
        setFamily(familyData as SupabaseFamily);

        const { data: membersData, error: membersErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('family_id', profile.family_id);
        
        if (membersErr) throw membersErr;
        setMembers((membersData as SupabaseProfile[]) || []);
      } else {
        setFamily(null);
        setMembers([]);
      }
    } catch (err: any) {
      const message = err.message === 'Failed to fetch' 
        ? 'Network error: Failed to connect to Supabase. Please check your internet connection and Supabase configuration.'
        : err.message;
      setError(message);
      console.error('Failed to load family data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFamilyData();
    
    // Listen for custom event triggered by realtime hook
    const handleUpdate = () => fetchFamilyData();
    window.addEventListener('family_updated', handleUpdate);
    return () => window.removeEventListener('family_updated', handleUpdate);
  }, [fetchFamilyData]);

  const removeMember = async (memberId: string) => {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    // Optimistic update
    const previousMembers = [...members];
    setMembers(members.filter(m => m.id !== memberId));
    
    try {
      if (member.is_manual) {
        const { error } = await supabase
          .from('profiles')
          .delete()
          .eq('id', memberId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('profiles')
          .update({ family_id: null, role: 'member' })
          .eq('id', memberId);
        if (error) throw error;
      }
      toast.success('Member removed successfully');
      await fetchFamilyData();
    } catch (err: any) {
      setMembers(previousMembers);
      toast.error('Failed to remove member');
    }
  };

  return { family, members, currentUserProfile, loading, error, refetch: fetchFamilyData, removeMember };
}
