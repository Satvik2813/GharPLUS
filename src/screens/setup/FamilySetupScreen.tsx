import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Users, UserPlus, CheckCircle2 } from 'lucide-react';
import { GharCard, GharButton, cn } from '../../components/UI';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useInvite } from '../../hooks/useInvite';

const REGIONS = ['Andhra', 'Telangana', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Other'];
const DIETS = ['Vegetarian', 'Non-Veg', 'Both'];

export function FamilySetupScreen() {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const navigate = useNavigate();
  const { joinFamily, generateCode, loading: inviteLoading } = useInvite();

  // Create State
  const [familyName, setFamilyName] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedDiet, setSelectedDiet] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Join State
  const [inviteCode, setInviteCode] = useState('');

  const handleCreateFamily = async () => {
    if (!familyName || !selectedRegion || !selectedDiet) {
      toast.error('Please fill all fields to create a family.');
      return;
    }

    setIsCreating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');

      const code = generateCode();

      // 1. Create Family
      const { data: family, error: familyError } = await supabase
        .from('families')
        .insert({
          name: familyName,
          region: selectedRegion,
          dietary_preferences: selectedDiet,
          invite_code: code,
          created_by: user.id
        })
        .select()
        .single();

      if (familyError) throw familyError;

      // 2. Update Profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ family_id: family.id, role: 'admin' })
        .eq('id', user.id);

      if (profileError) throw profileError;

      toast.success('Family created successfully!');
      navigate('/home');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create family');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinFamily = async () => {
    if (inviteCode.length !== 6) {
      toast.error('Please enter a valid 6-character invite code.');
      return;
    }
    const success = await joinFamily(inviteCode);
    if (success) {
      navigate('/home');
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <div className="p-6 flex items-center gap-4 sticky top-0 bg-background z-40">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-foreground"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-[22px] font-bold text-foreground flex-1">Family Setup</h1>
      </div>

      <div className="px-6 space-y-6 pb-12">
        {/* Mode Toggle */}
        <div className="flex p-1 bg-card border border-border rounded-full">
          <button
            onClick={() => setMode('create')}
            className={cn(
              "flex-1 py-3 text-sm font-bold rounded-full transition-all flex items-center justify-center gap-2",
              mode === 'create' ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Users size={16} /> Create Family
          </button>
          <button
            onClick={() => setMode('join')}
            className={cn(
              "flex-1 py-3 text-sm font-bold rounded-full transition-all flex items-center justify-center gap-2",
              mode === 'join' ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserPlus size={16} /> Join Family
          </button>
        </div>

        <AnimatePresence mode="wait">
          {mode === 'create' ? (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <GharCard className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-muted-foreground mb-2 uppercase tracking-wider">Family Name</label>
                  <input
                    type="text"
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder="e.g. The Sharma Family"
                    className="w-full h-[52px] bg-background border border-border focus:border-primary rounded-[12px] px-4 text-foreground outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-muted-foreground mb-2 uppercase tracking-wider">Region / Cuisine</label>
                  <div className="grid grid-cols-2 gap-2">
                    {REGIONS.map(region => (
                      <button
                        key={region}
                        onClick={() => setSelectedRegion(region)}
                        className={cn(
                          "py-3 px-4 rounded-[10px] border text-sm font-medium transition-all text-left",
                          selectedRegion === region 
                            ? "bg-primary/10 border-primary text-primary" 
                            : "bg-background border-border text-foreground hover:border-primary/50"
                        )}
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-muted-foreground mb-2 uppercase tracking-wider">Dietary Preference</label>
                  <div className="grid grid-cols-3 gap-2">
                    {DIETS.map(diet => (
                      <button
                        key={diet}
                        onClick={() => setSelectedDiet(diet)}
                        className={cn(
                          "py-3 px-2 rounded-[10px] border text-sm font-medium transition-all text-center",
                          selectedDiet === diet 
                            ? "bg-primary/10 border-primary text-primary" 
                            : "bg-background border-border text-foreground hover:border-primary/50"
                        )}
                      >
                        {diet}
                      </button>
                    ))}
                  </div>
                </div>
              </GharCard>

              <GharButton 
                onClick={handleCreateFamily} 
                isLoading={isCreating}
                className="w-full h-[56px] text-[16px]"
              >
                Create Family
              </GharButton>
            </motion.div>
          ) : (
            <motion.div
              key="join"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <GharCard className="space-y-5 text-center py-8">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
                  <UserPlus size={32} />
                </div>
                <h2 className="text-xl font-bold text-foreground">Have an Invite Code?</h2>
                <p className="text-muted-foreground text-sm px-4">
                  Enter the 6-character code shared by your family admin to join their kitchen.
                </p>
                
                <div className="pt-4">
                  <input
                    type="text"
                    maxLength={6}
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="XXXXXX"
                    className="w-full max-w-[200px] mx-auto h-[64px] bg-background border-2 border-border focus:border-primary rounded-[16px] px-4 text-center text-2xl font-mono font-bold text-foreground outline-none transition-colors uppercase tracking-[0.2em]"
                  />
                </div>
              </GharCard>

              <GharButton 
                onClick={handleJoinFamily} 
                isLoading={inviteLoading}
                disabled={inviteCode.length !== 6}
                className="w-full h-[56px] text-[16px]"
              >
                Join Family
              </GharButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
