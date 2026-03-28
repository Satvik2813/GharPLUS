import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { GharButton, GharCard, cn } from '../../components/UI';
import { DIET_TYPES, REGIONS, DAYS } from '../../constants';
import { FamilyMember } from '../../types';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export function DietSetupScreen() {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [region, setRegion] = useState('Telangana');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMembers = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('family_members')
        .select('*')
        .eq('user_id', user.id);

      if (!error && data) {
        setMembers(data);
        if (data.length > 0) {
          setExpandedId(data[0].id);
        }
      }
      setIsLoading(false);
    };

    fetchMembers();
  }, []);

  const updateMember = (id: string, updates: Partial<FamilyMember>) => {
    setMembers(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  const toggleDay = (id: string, dayIndex: number, field: 'nonVegRestrictedDays' | 'fastingDays') => {
    setMembers(prev => prev.map(m => {
      if (m.id !== id) return m;
      const current = m[field] || [];
      const updated = current.includes(dayIndex) 
        ? current.filter(d => d !== dayIndex) 
        : [...current, dayIndex];
      return { ...m, [field]: updated };
    }));
  };

  const handleStart = async () => {
    setIsSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user && members.length > 0) {
      // Upsert all members
      const { error } = await supabase
        .from('family_members')
        .upsert(members.map(m => ({
          ...m,
          user_id: user.id
        })));
        
      if (error) {
        console.error('Error saving diet preferences:', error);
        toast.error(`Failed to save preferences: ${error?.message || 'Unknown error'}`);
        setIsSaving(false);
        return;
      }
    }

    localStorage.setItem('region', region);
    setIsSaving(false);
    navigate('/home');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-secondary" size={32} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background p-6">
      <div className="flex justify-center gap-2 mb-8">
        <div className="w-2 h-2 rounded-full bg-secondary opacity-50" />
        <div className="w-2 h-2 rounded-full bg-secondary opacity-50" />
        <div className="w-2 h-2 rounded-full bg-secondary" />
      </div>

      <h1 className="text-[22px] font-bold text-foreground mb-8">Personalize diets</h1>

      <div className="flex-1 overflow-y-auto space-y-4 pb-32">
        {members.map((member) => (
          <GharCard key={member.id} noPadding className="overflow-hidden">
            <button 
              onClick={() => setExpandedId(expandedId === member.id ? null : member.id)}
              className="w-full p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-[12px] font-bold">
                  {member.name[0]}
                </div>
                <span className="font-bold text-foreground">{member.name}</span>
              </div>
              {expandedId === member.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>

            {expandedId === member.id && (
              <div className="p-4 pt-0 space-y-6">
                <div className="space-y-3">
                  <p className="text-[13px] text-muted-foreground uppercase tracking-wider font-bold">Diet Type</p>
                  <div className="grid grid-cols-2 gap-2">
                    {DIET_TYPES.map(type => (
                      <button
                        key={type}
                        onClick={() => updateMember(member.id, { dietType: type as any })}
                        className={cn(
                          "h-[40px] rounded-[8px] border text-[12px] font-bold transition-colors",
                          member.dietType === type ? "bg-primary border-primary text-background" : "border-border text-muted-foreground"
                        )}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[13px] text-muted-foreground uppercase tracking-wider font-bold">Non-Veg Restriction</p>
                  <div className="flex justify-between">
                    {DAYS.map((day, i) => (
                      <button
                        key={day}
                        onClick={() => toggleDay(member.id, i, 'nonVegRestrictedDays')}
                        className={cn(
                          "w-8 h-8 rounded-full text-[10px] font-bold border transition-colors",
                          member.nonVegRestrictedDays?.includes(i) ? "bg-secondary border-secondary text-foreground" : "border-border text-muted-foreground"
                        )}
                      >
                        {day[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-[13px] text-muted-foreground uppercase tracking-wider font-bold">Fasting Days</p>
                  <div className="flex justify-between">
                    {DAYS.map((day, i) => (
                      <button
                        key={day}
                        onClick={() => toggleDay(member.id, i, 'fastingDays')}
                        className={cn(
                          "w-8 h-8 rounded-full text-[10px] font-bold border transition-colors",
                          member.fastingDays?.includes(i) ? "bg-primary border-primary text-background" : "border-border text-muted-foreground"
                        )}
                      >
                        {day[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </GharCard>
        ))}

        <div className="space-y-4 mt-8">
          <h3 className="text-[16px] font-bold text-foreground">Regional Cuisine</h3>
          <div className="grid grid-cols-2 gap-2">
            {REGIONS.map(r => (
              <button
                key={r}
                onClick={() => setRegion(r)}
                className={cn(
                  "h-[48px] rounded-[10px] border text-[14px] font-bold transition-colors",
                  region === r ? "bg-primary border-primary text-background" : "border-border text-muted-foreground"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="fixed bottom-8 left-6 right-6">
        <GharButton onClick={handleStart} disabled={isSaving}>
          {isSaving ? <Loader2 className="animate-spin mx-auto" size={24} /> : 'Start Using GharPlus!'}
        </GharButton>
      </div>
    </div>
  );
}
