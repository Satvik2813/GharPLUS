import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, UserPlus, Trash2, ShieldAlert, Share2, RefreshCw, Crown, Users, Plus, X, Edit2, Check } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useFamily } from '../hooks/useFamily';
import { useFamilyRealtime } from '../hooks/useFamilyRealtime';
import { useInvite } from '../hooks/useInvite';
import { supabase } from '../lib/supabase';

export function FamilyScreen() {
  const navigate = useNavigate();
  const { family, members, currentUserProfile, loading, error, removeMember, refetch } = useFamily();
  const { onlineUsers } = useFamilyRealtime(family?.id, currentUserProfile?.id);
  const { regenerateCode, loading: inviteLoading } = useInvite();
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // Edit states
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRelation, setEditRelation] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const isAdmin = currentUserProfile?.role === 'admin';

  const handleShareInvite = () => {
    if (!family?.invite_code) return;
    
    const text = `Join my family "${family.name}" on GharPlus! Use invite code: ${family.invite_code}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Join GharPlus',
        text: text,
      }).catch(console.error);
    } else {
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(whatsappUrl, '_blank');
    }
  };

  const handleRegenerateCode = async () => {
    if (!family?.id) return;
    setIsRegenerating(true);
    await regenerateCode(family.id);
    await refetch();
    setIsRegenerating(false);
  };

  const handleAddManually = async () => {
    if (!newMemberName.trim() || !newMemberRelation || !family?.id) return;
    setIsAdding(true);
    try {
      const newId = crypto.randomUUID();
      const { error } = await supabase
        .from('profiles')
        .insert({
          id: newId,
          full_name: newMemberName.trim(),
          family_id: family.id,
          role: 'member',
          is_manual: true,
          relation: newMemberRelation
        });

      if (error) throw error;
      
      toast.success('Member added successfully!');
      setIsAddModalOpen(false);
      setNewMemberName('');
      setNewMemberRelation('');
      await refetch();
    } catch (err: any) {
      toast.error(err.message || 'Failed to add member');
    } finally {
      setIsAdding(false);
    }
  };

  const handleSaveEdit = async (memberId: string) => {
    if (!editName.trim() || !editRelation) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editName.trim(),
          relation: editRelation
        })
        .eq('id', memberId);

      if (error) throw error;
      
      toast.success('Member updated successfully!');
      setEditingMemberId(null);
      await refetch();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update member');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col min-h-screen bg-background p-6 items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center text-destructive">
          <ShieldAlert size={40} />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Error Loading Family</h2>
        <p className="text-muted-foreground max-w-[300px]">
          {error}
        </p>
        <GharButton onClick={() => refetch()} className="w-full max-w-[200px]">
          Try Again
        </GharButton>
      </div>
    );
  }

  if (!family) {
    return (
      <div className="flex flex-col min-h-screen bg-background p-6 items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 bg-card rounded-full flex items-center justify-center text-muted-foreground">
          <Users size={40} />
        </div>
        <h2 className="text-2xl font-bold text-foreground">No Family Found</h2>
        <p className="text-muted-foreground max-w-[250px]">
          You are not part of any family yet. Create or join one to get started.
        </p>
        <GharButton onClick={() => navigate('/setup/family')} className="w-full max-w-[200px]">
          Setup Family
        </GharButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="p-6 flex items-center gap-4 sticky top-0 bg-background z-40">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-foreground"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-[22px] font-bold text-foreground flex-1">Family Members</h1>
      </div>

      <div className="px-6 space-y-6">
        {/* Family Info Card */}
        <GharCard className="bg-gradient-to-br from-primary/20 to-secondary/20 border-primary/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Users size={100} />
          </div>
          <div className="relative z-10">
            <span className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1 block">Your Family</span>
            <h2 className="text-2xl font-bold text-foreground">{family.name}</h2>
            <div className="flex items-center gap-2 mt-2 text-sm text-foreground/80">
              <span className="px-2 py-0.5 bg-background/50 rounded-full border border-border">{family.region}</span>
              <span className="px-2 py-0.5 bg-background/50 rounded-full border border-border">{family.dietary_preferences}</span>
            </div>
          </div>
        </GharCard>

        {/* Invite Section */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-[16px] font-bold text-foreground">Members</h3>
            <span className="px-2 py-0.5 bg-primary/10 text-primary text-[12px] font-bold rounded-full">
              {members?.length || 0}
            </span>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <GharButton 
                onClick={() => setIsAddModalOpen(true)}
                className="h-9 px-4 text-[13px] gap-2 bg-primary text-primary-foreground"
              >
                <Plus size={16} /> Add
              </GharButton>
            )}
            <GharButton 
              onClick={handleShareInvite}
              className="h-9 px-4 text-[13px] gap-2 bg-card text-foreground border border-border hover:bg-muted"
            >
              <UserPlus size={16} /> Invite
            </GharButton>
          </div>
        </div>

        {/* Members List */}
        <div className="space-y-3">
          <AnimatePresence>
            {members && members.map((member, index) => {
              const isOnline = onlineUsers?.includes(member.id);
              const isMe = member.id === currentUserProfile?.id;
              
              return (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <GharCard className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      {/* Avatar with Online Indicator */}
                      <div className="relative">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-lg font-bold text-foreground">
                          {member.avatar_url ? (
                            <img src={member.avatar_url} alt={member.full_name || 'User'} className="w-full h-full rounded-full object-cover" />
                          ) : (
                            (member.full_name || 'U').charAt(0).toUpperCase()
                          )}
                        </div>
                        {isOnline && (
                          <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-card rounded-full" />
                        )}
                      </div>
                      
                      {/* Details */}
                      <div className="flex-1">
                        {editingMemberId === member.id ? (
                          <div className="space-y-3 py-1">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full bg-background border border-border rounded-[8px] px-3 py-2 text-sm text-foreground focus:border-primary outline-none transition-colors"
                              placeholder="Full Name"
                              autoFocus
                            />
                            <select
                              value={editRelation}
                              onChange={(e) => setEditRelation(e.target.value)}
                              className="w-full bg-background border border-border rounded-[8px] px-3 py-2 text-sm text-foreground focus:border-primary outline-none transition-colors"
                            >
                              <option value="">Select Relation</option>
                              <option value="Father">Father</option>
                              <option value="Mother">Mother</option>
                              <option value="Son">Son</option>
                              <option value="Daughter">Daughter</option>
                              <option value="Spouse">Spouse</option>
                              <option value="Sibling">Sibling</option>
                              <option value="Grandparent">Grandparent</option>
                              <option value="Other">Other</option>
                            </select>
                            <div className="flex gap-2">
                              <GharButton 
                                onClick={() => handleSaveEdit(member.id)}
                                disabled={isSaving || (editName === member.full_name && editRelation === member.relation)}
                                isLoading={isSaving}
                                className="h-8 px-4 text-[12px] w-auto"
                              >
                                <Check size={14} className="mr-1.5" /> Save
                              </GharButton>
                              <GharButton 
                                variant="ghost" 
                                onClick={() => setEditingMemberId(null)}
                                className="h-8 px-4 text-[12px] w-auto border border-border"
                              >
                                <X size={14} className="mr-1.5" /> Cancel
                              </GharButton>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <span className="text-foreground font-bold text-[16px]">
                                {member.full_name || 'Unknown User'}
                              </span>
                              {isMe && (
                                <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded uppercase">You</span>
                              )}
                              {!isMe && member.role !== 'admin' && (
                                <button 
                                  onClick={() => {
                                    setEditingMemberId(member.id);
                                    setEditName(member.full_name || '');
                                    setEditRelation(member.relation || '');
                                  }}
                                  className="p-1 text-muted-foreground hover:text-primary transition-colors"
                                  title="Edit Member"
                                >
                                  <Edit2 size={14} />
                                </button>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {member.role === 'admin' ? (
                                <Crown size={12} className="text-yellow-500" />
                              ) : (
                                <Users size={12} className="text-muted-foreground" />
                              )}
                              <span className="text-[12px] text-muted-foreground capitalize">
                                {member.relation || member.role}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Admin Actions */}
                    {isAdmin && !isMe && (
                      <button 
                        onClick={() => removeMember(member.id)}
                        className="w-8 h-8 rounded-full bg-destructive/10 text-destructive flex items-center justify-center hover:bg-destructive/20 transition-colors"
                        title="Remove Member"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </GharCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Admin Invite Code Management */}
        {isAdmin && (
          <GharCard className="mt-8 border-dashed border-2 bg-transparent">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <ShieldAlert size={18} />
                <span className="text-sm font-bold uppercase tracking-wider">Admin Controls</span>
              </div>
            </div>
            <div className="bg-card rounded-[12px] p-4 flex items-center justify-between border border-border">
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase mb-1">Current Invite Code</p>
                <p className="text-2xl font-mono font-bold text-foreground tracking-[0.2em]">{family.invite_code}</p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={handleShareInvite}
                  className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
                >
                  <Share2 size={18} />
                </button>
                <button 
                  onClick={handleRegenerateCode}
                  disabled={isRegenerating}
                  className="w-10 h-10 rounded-full bg-secondary/10 text-secondary flex items-center justify-center hover:bg-secondary/20 transition-colors disabled:opacity-50"
                  title="Regenerate Code"
                >
                  <RefreshCw size={18} className={cn(isRegenerating && "animate-spin")} />
                </button>
              </div>
            </div>
            <p className="text-[12px] text-muted-foreground mt-3 text-center">
              Regenerating the code will invalidate the old one. Existing members won't be affected.
            </p>
          </GharCard>
        )}
      </div>

      {/* Add Member Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card w-full max-w-sm rounded-[24px] p-6 border border-border shadow-2xl relative"
            >
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={16} />
              </button>
              
              <div className="mb-6">
                <div className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                  <UserPlus size={24} />
                </div>
                <h3 className="text-xl font-bold text-foreground">Add Family Member</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Manually add a family member (like a child or grandparent) who doesn't use the app.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Member Name
                  </label>
                  <input 
                    type="text" 
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="e.g. Grandma"
                    className="w-full h-[52px] bg-background border border-border focus:border-primary rounded-[12px] px-4 text-foreground outline-none transition-colors"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    Relation
                  </label>
                  <select 
                    value={newMemberRelation}
                    onChange={(e) => setNewMemberRelation(e.target.value)}
                    className="w-full h-[52px] bg-background border border-border focus:border-primary rounded-[12px] px-4 text-foreground outline-none transition-colors appearance-none"
                  >
                    <option value="" disabled>Select relation</option>
                    <option value="Dad">Dad</option>
                    <option value="Mom">Mom</option>
                    <option value="Son">Son</option>
                    <option value="Daughter">Daughter</option>
                    <option value="Grandpa">Grandpa</option>
                    <option value="Grandma">Grandma</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <GharButton 
                  onClick={handleAddManually}
                  isLoading={isAdding}
                  disabled={!newMemberName.trim() || !newMemberRelation}
                  className="w-full"
                >
                  Add Member
                </GharButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
