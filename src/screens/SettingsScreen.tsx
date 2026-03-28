import { motion } from 'motion/react';
import { ArrowLeft, User, LogOut, Bell, Shield, Info, ChevronRight, Settings as SettingsIcon } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useFamily } from '../hooks/useFamily';
import { toast } from 'sonner';

export function SettingsScreen() {
  const navigate = useNavigate();
  const { currentUserProfile, family } = useFamily();

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate('/login');
      toast.success('Logged out successfully');
    } catch (error: any) {
      toast.error('Error logging out');
      console.error(error);
    }
  };

  const settingsGroups = [
    {
      title: 'Account',
      items: [
        { icon: <User size={20} />, label: 'Profile Information', sublabel: currentUserProfile?.full_name || 'Loading...', onClick: () => {} },
        { icon: <Bell size={20} />, label: 'Notifications', sublabel: 'Manage alerts', onClick: () => {} },
      ]
    },
    {
      title: 'Family',
      items: [
        { icon: <Shield size={20} />, label: 'Family Management', sublabel: family?.name || 'Join a family', onClick: () => navigate('/family') },
      ]
    },
    {
      title: 'App',
      items: [
        { icon: <Info size={20} />, label: 'About GharPlus', sublabel: 'v1.0.0', onClick: () => {} },
      ]
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background pb-12">
      {/* Header */}
      <div className="p-6 flex items-center gap-4 sticky top-0 bg-background z-40 border-b border-border/50">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-foreground"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-[22px] font-bold text-foreground flex-1">Settings</h1>
        <div className="w-10 h-10 flex items-center justify-center text-muted-foreground">
          <SettingsIcon size={20} />
        </div>
      </div>

      <div className="px-6 py-8 space-y-8">
        {/* Profile Header */}
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary border-2 border-primary/30">
            <User size={32} />
          </div>
          <div>
            <h2 className="text-[20px] font-bold text-foreground">{currentUserProfile?.full_name || 'User'}</h2>
            <p className="text-muted-foreground text-[14px]">{family?.name || 'No Family'}</p>
          </div>
        </div>

        {/* Settings List */}
        <div className="space-y-8">
          {settingsGroups.map((group, idx) => (
            <div key={idx} className="space-y-3">
              <h3 className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider px-1">{group.title}</h3>
              <GharCard className="p-0 overflow-hidden">
                {group.items.map((item, itemIdx) => (
                  <button
                    key={itemIdx}
                    onClick={item.onClick}
                    className={cn(
                      "w-full flex items-center gap-4 p-4 text-left hover:bg-muted/50 transition-colors",
                      itemIdx !== group.items.length - 1 && "border-b border-border/50"
                    )}
                  >
                    <div className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center text-foreground">
                      {item.icon}
                    </div>
                    <div className="flex-1">
                      <p className="text-[15px] font-medium text-foreground">{item.label}</p>
                      <p className="text-[13px] text-muted-foreground">{item.sublabel}</p>
                    </div>
                    <ChevronRight size={18} className="text-muted-foreground" />
                  </button>
                ))}
              </GharCard>
            </div>
          ))}
        </div>

        {/* Logout Button */}
        <div className="pt-4">
          <GharButton 
            variant="secondary" 
            className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 flex items-center justify-center gap-2 h-14 rounded-[16px]"
            onClick={handleLogout}
          >
            <LogOut size={20} />
            Logout from GharPlus
          </GharButton>
          <p className="text-center text-[12px] text-muted-foreground mt-6">
            GharPlus &copy; 2026. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
