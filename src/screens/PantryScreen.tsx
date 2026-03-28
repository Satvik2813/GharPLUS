import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Plus, Trash2, Search, Mic } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { useFamily } from '../hooks/useFamily';
import { useFamilyRealtime } from '../hooks/useFamilyRealtime';

interface PantryItem {
  id: string;
  name: string;
}

export function PantryScreen() {
  const [items, setItems] = useState<PantryItem[]>([]);
  const [newItem, setNewItem] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();
  const { family, currentUserProfile } = useFamily();
  
  // Setup realtime listener
  useFamilyRealtime(family?.id, currentUserProfile?.id);

  const fetchPantryItems = useCallback(async () => {
    if (!family?.id) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('pantry_items')
        .select('id, name')
        .eq('family_id', family.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      console.error('Error fetching pantry:', error);
      toast.error('Failed to load pantry items');
    } finally {
      setLoading(false);
    }
  }, [family?.id]);

  useEffect(() => {
    fetchPantryItems();

    // Listen for realtime updates
    const handleUpdate = () => fetchPantryItems();
    window.addEventListener('pantry_updated', handleUpdate);
    return () => window.removeEventListener('pantry_updated', handleUpdate);
  }, [fetchPantryItems]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim() || !family?.id) return;

    const itemName = newItem.trim();
    
    if (items.some(item => item.name.toLowerCase() === itemName.toLowerCase())) {
      toast.error('Item already exists in pantry');
      return;
    }
    
    // Optimistic update
    const tempId = Math.random().toString();
    const newItems = [{ id: tempId, name: itemName }, ...items];
    setItems(newItems);
    setNewItem('');

    try {
      const { error } = await supabase
        .from('pantry_items')
        .insert({
          family_id: family.id,
          name: itemName,
          quantity: 1,
          unit: 'pcs',
          category: 'Other'
        });

      if (error) throw error;
      toast.success('Added to pantry');
      // Refetch to get actual ID
      fetchPantryItems();
    } catch (error: any) {
      // Revert optimistic update
      setItems(items);
      toast.error('Failed to add item');
      console.error(error);
    }
  };

  const handleRemoveItem = async (idToRemove: string) => {
    // Optimistic update
    const previousItems = [...items];
    setItems(items.filter(item => item.id !== idToRemove));

    try {
      const { error } = await supabase
        .from('pantry_items')
        .delete()
        .eq('id', idToRemove);

      if (error) throw error;
      toast.success('Removed from pantry');
    } catch (error: any) {
      // Revert optimistic update
      setItems(previousItems);
      toast.error('Failed to remove item');
      console.error(error);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice recognition is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      toast('Listening...', { icon: '🎙️' });
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      const cleanTranscript = transcript.replace(/[.,!?]$/, '').trim();
      setNewItem(cleanTranscript);
      toast.success(`Heard: "${cleanTranscript}"`);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      toast.error(`Voice error: ${event.error}`);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!family) {
    return (
      <div className="flex flex-col min-h-screen bg-background p-6 items-center justify-center text-center space-y-6">
        <h2 className="text-2xl font-bold text-foreground">No Family Found</h2>
        <p className="text-muted-foreground max-w-[250px]">
          You need to be part of a family to manage the pantry.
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
        <h1 className="text-[22px] font-bold text-foreground flex-1">My Pantry</h1>
      </div>

      <div className="px-6 space-y-6">
        {/* Add Item Form */}
        <form onSubmit={handleAddItem} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add a new item (e.g., Rice)"
              className="w-full h-[52px] bg-card border border-border focus:border-primary rounded-[10px] pl-4 pr-12 text-foreground outline-none transition-colors"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              disabled={isListening}
              className={cn(
                "absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full transition-colors",
                isListening ? "text-primary bg-primary/10 animate-pulse" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Mic size={20} />
            </button>
          </div>
          <GharButton type="submit" className="w-[52px] h-[52px] p-0 flex-shrink-0">
            <Plus size={24} />
          </GharButton>
        </form>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pantry..."
            className="w-full h-[44px] bg-card/50 border border-border rounded-[10px] pl-12 pr-4 text-foreground outline-none focus:border-primary transition-colors"
          />
        </div>

        {/* Items List */}
        <div className="space-y-3">
          {filteredItems.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              {searchQuery ? "No items match your search." : "Your pantry is empty. Add some items above!"}
            </div>
          ) : (
            filteredItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <GharCard className="flex items-center justify-between p-4">
                  <span className="text-foreground font-medium">{item.name}</span>
                  <button 
                    onClick={() => handleRemoveItem(item.id)}
                    className="text-secondary p-2 hover:bg-secondary/10 rounded-full transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </GharCard>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
