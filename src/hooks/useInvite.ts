import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

export function useInvite() {
  const [loading, setLoading] = useState(false);

  // Generate a random 6-character alphanumeric code
  const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();

  const joinFamily = async (inviteCode: string) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // 1. Find family by exact invite code
      const { data: family, error: familyError } = await supabase
        .from('families')
        .select('id, name')
        .eq('invite_code', inviteCode.toUpperCase())
        .single();

      if (familyError || !family) {
        throw new Error('Invalid or expired invite code');
      }

      // 2. Update user's profile to join the family
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ family_id: family.id, role: 'member' })
        .eq('id', user.id);

      if (updateError) throw updateError;

      toast.success(`Successfully joined ${family.name}!`);
      return true;
    } catch (error: any) {
      toast.error(error.message || 'Failed to join family');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const regenerateCode = async (familyId: string) => {
    setLoading(true);
    try {
      const newCode = generateCode();
      const { error } = await supabase
        .from('families')
        .update({ invite_code: newCode })
        .eq('id', familyId);

      if (error) throw error;
      toast.success('Invite code regenerated!');
      return newCode;
    } catch (error: any) {
      toast.error('Failed to regenerate code');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { joinFamily, regenerateCode, generateCode, loading };
}
