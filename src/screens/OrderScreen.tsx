import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ShoppingCart, CheckCircle2, Share2, Clock, MapPin, ExternalLink, Plus, Minus, History, Sparkles } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { useFamily } from '../hooks/useFamily';
import { geminiService } from '../services/gemini';

// Define the platform options
const PLATFORMS = [
  { id: 'blinkit', name: 'Blinkit', color: 'bg-yellow-500', time: '10 min', markupRate: -0.02, url: 'https://blinkit.com/s/?q=' },
  { id: 'zepto', name: 'Zepto', color: 'bg-purple-600', time: '15 min', markupRate: 0, url: 'https://www.zeptonow.com/search?query=' },
  { id: 'swiggy', name: 'Instamart', color: 'bg-orange-500', time: '20 min', markupRate: 0.05, url: 'https://www.swiggy.com/instamart/search?query=' }
];

const CATEGORIES = ['Vegetables', 'Dairy', 'Grains', 'Spices', 'Beverages', 'Snacks', 'Other'];

interface ShoppingItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  estimatedPrice: number;
  inStock: boolean;
}

export function OrderScreen() {
  const navigate = useNavigate();
  const { family } = useFamily();
  
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlatform, setSelectedPlatform] = useState(PLATFORMS[0].id);
  const [isOrdering, setIsOrdering] = useState(false);
  
  const [swappingItemId, setSwappingItemId] = useState<string | null>(null);
  const [swapSuggestion, setSwapSuggestion] = useState<{ itemId: string, alternative: string, price_estimate: number, reason: string } | null>(null);

  useEffect(() => {
    if (!family?.id) return;
    
    const fetchShoppingData = async () => {
      setLoading(true);
      try {
        // 1. Fetch latest weekly plan
        const { data: plans, error: planError } = await supabase
          .from('weekly_plans')
          .select('plan_data')
          .eq('family_id', family.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (planError) throw planError;

        // 2. Fetch pantry items
        const { data: pantry, error: pantryError } = await supabase
          .from('pantry_items')
          .select('name')
          .eq('family_id', family.id);

        if (pantryError) throw pantryError;

        const pantrySet = new Set(pantry.map(p => p.name.toLowerCase()));
        
        // 3. Process shopping list
        if (plans && plans.length > 0 && plans[0].plan_data.shoppingList) {
          const rawList = plans[0].plan_data.shoppingList;
          const processedList: ShoppingItem[] = rawList.map((item: any) => ({
            id: item.id || Math.random().toString(36).substr(2, 9),
            name: item.name,
            quantity: item.quantity || 1,
            unit: item.unit || 'pcs',
            category: item.category || 'Other',
            estimatedPrice: item.estimatedPrice || 50,
            inStock: pantrySet.has(item.name.toLowerCase())
          }));
          
          setItems(processedList);
        } else {
          setItems([]);
        }
      } catch (error: any) {
        console.error('Error fetching shopping data:', error);
        toast.error('Failed to load shopping list');
      } finally {
        setLoading(false);
      }
    };

    fetchShoppingData();
  }, [family?.id]);

  const handleUpdateQuantity = (id: string, delta: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQuantity = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const handleGetSmartSwap = async (item: ShoppingItem) => {
    setSwappingItemId(item.id);
    setSwapSuggestion(null);
    try {
      // Pass family dietary preferences as health conditions for context
      const healthConditions = family?.dietary_preferences ? [family.dietary_preferences] : [];
      const suggestion = await geminiService.getSmartSwap(item.name, item.estimatedPrice, healthConditions);
      
      if (suggestion && suggestion.alternative) {
        setSwapSuggestion({
          itemId: item.id,
          alternative: suggestion.alternative,
          price_estimate: suggestion.price_estimate,
          reason: suggestion.reason
        });
      } else {
        toast.error('Could not find a suitable swap.');
      }
    } catch (error) {
      console.error('Swap error:', error);
      toast.error('Failed to get smart swap suggestion.');
    } finally {
      setSwappingItemId(null);
    }
  };

  const handleAcceptSwap = (itemId: string) => {
    if (!swapSuggestion) return;
    
    setItems(prev => prev.map(item => {
      if (item.id === itemId) {
        return { 
          ...item, 
          name: swapSuggestion.alternative, 
          estimatedPrice: swapSuggestion.price_estimate 
        };
      }
      return item;
    }));
    
    toast.success('Swap accepted!');
    setSwapSuggestion(null);
  };

  const handleOrderAll = async () => {
    if (!family?.id) return;
    
    const itemsToBuy = items.filter(i => !i.inStock && i.quantity > 0);
    if (itemsToBuy.length === 0) {
      toast.error('No items to order!');
      return;
    }

    setIsOrdering(true);
    try {
      const platform = PLATFORMS.find(p => p.id === selectedPlatform)!;
      
      // 1. Save order to Supabase
      const baseTotal = itemsToBuy.reduce((sum, item) => sum + (item.estimatedPrice * item.quantity), 0);
      const priceDiff = Math.round(baseTotal * platform.markupRate);
      const totalAmount = baseTotal + priceDiff;
      
      const { error } = await supabase
        .from('orders')
        .insert({
          family_id: family.id,
          platform: platform.id,
          items: itemsToBuy,
          total_amount: totalAmount,
          status: 'pending'
        });

      if (error) throw error;

      // 2. Open top 5 items in new tabs sequentially
      toast.success('Opening items in new tabs...', { duration: 4000 });
      
      const topItems = itemsToBuy.slice(0, 5);
      topItems.forEach((item, index) => {
        setTimeout(() => {
          window.open(`${platform.url}${encodeURIComponent(item.name)}`, '_blank');
        }, index * 800); // Stagger to prevent popup blockers
      });

      if (itemsToBuy.length > 5) {
        toast.info(`Opened top 5 items. ${itemsToBuy.length - 5} remaining to search manually.`);
      }

    } catch (error: any) {
      console.error('Order error:', error);
      toast.error('Failed to process order');
    } finally {
      setIsOrdering(false);
    }
  };

  const handleWhatsAppShare = () => {
    const itemsToBuy = items.filter(i => !i.inStock && i.quantity > 0);
    if (itemsToBuy.length === 0) {
      toast.error('No items to share!');
      return;
    }

    let text = `🛒 *GharPlus Shopping List*\n\n`;
    
    // Group by category for the message
    const grouped = itemsToBuy.reduce((acc, item) => {
      const cat = CATEGORIES.includes(item.category) ? item.category : 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {} as Record<string, typeof itemsToBuy>);

    Object.entries(grouped).forEach(([cat, catItems]) => {
      text += `*${cat}*\n`;
      catItems.forEach(item => {
        text += `• ${item.name} - ${item.quantity}${item.unit}\n`;
      });
      text += `\n`;
    });

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  // Group items for UI
  const groupedItems = useMemo(() => {
    return items.reduce((acc, item) => {
      const cat = CATEGORIES.includes(item.category) ? item.category : 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {} as Record<string, ShoppingItem[]>);
  }, [items]);

  const itemsToBuy = items.filter(i => !i.inStock && i.quantity > 0);
  const baseTotal = itemsToBuy.reduce((sum, item) => sum + (item.estimatedPrice * item.quantity), 0);
  const activePlatform = PLATFORMS.find(p => p.id === selectedPlatform)!;
  const activePriceDiff = Math.round(baseTotal * activePlatform.markupRate);
  const finalTotal = baseTotal > 0 ? baseTotal + activePriceDiff : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="p-6 flex items-center gap-4 sticky top-0 bg-background z-40">
        <button 
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-foreground"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-[22px] font-bold text-foreground flex-1">Smart Shopping</h1>
        <button 
          onClick={() => navigate('/order-history')}
          className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-foreground"
          title="Order History"
        >
          <History size={20} />
        </button>
      </div>

      <div className="px-6 space-y-6">
        {/* Platform Selector */}
        <div className="space-y-3">
          <h3 className="text-[14px] font-bold text-muted-foreground uppercase tracking-wider">Select Platform</h3>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x hide-scrollbar">
            {PLATFORMS.map((platform) => {
              const priceDiff = Math.round(baseTotal * platform.markupRate);
              const platformTotal = baseTotal > 0 ? baseTotal + priceDiff : 0;
              return (
                <button
                  key={platform.id}
                  onClick={() => setSelectedPlatform(platform.id)}
                  className={cn(
                    "flex-shrink-0 w-[140px] p-4 rounded-[16px] border-2 text-left transition-all snap-start",
                    selectedPlatform === platform.id 
                      ? `border-primary bg-primary/5` 
                      : `border-border bg-card hover:border-primary/50`
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className={cn("w-3 h-3 rounded-full", platform.color)} />
                    {selectedPlatform === platform.id && <CheckCircle2 size={16} className="text-primary" />}
                  </div>
                  <h4 className="font-bold text-foreground">{platform.name}</h4>
                  <div className="flex items-center gap-1 text-[12px] text-muted-foreground mt-1">
                    <Clock size={12} /> {platform.time}
                  </div>
                  <div className="mt-3">
                    <div className="text-lg font-bold text-foreground">₹{platformTotal}</div>
                    <div className="text-[11px] font-medium mt-0.5">
                      {priceDiff > 0 ? (
                        <span className="text-destructive">+{priceDiff}₹ markup</span>
                      ) : priceDiff < 0 ? (
                        <span className="text-green-500">{priceDiff}₹ saved</span>
                      ) : (
                        <span className="text-muted-foreground">Base price</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Shopping List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-muted-foreground uppercase tracking-wider">Shopping List</h3>
            <button 
              onClick={handleWhatsAppShare}
              className="text-primary flex items-center gap-1.5 text-sm font-bold bg-primary/10 px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors"
            >
              <Share2 size={14} /> Share
            </button>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground bg-card rounded-[16px] border border-border">
              <ShoppingCart size={40} className="mx-auto mb-3 opacity-20" />
              <p>No items in your shopping list.</p>
              <p className="text-sm mt-1">Generate a meal plan first!</p>
            </div>
          ) : (
            CATEGORIES.map(category => {
              const categoryItems = groupedItems[category];
              if (!categoryItems || categoryItems.length === 0) return null;

              return (
                <div key={category} className="space-y-3">
                  <h4 className="text-[16px] font-bold text-foreground border-b border-border pb-2">{category}</h4>
                  <div className="space-y-2">
                    {categoryItems.map(item => (
                      <GharCard 
                        key={item.id} 
                        className={cn(
                          "p-3 flex flex-col transition-opacity",
                          item.inStock ? "opacity-60 bg-card/50" : "bg-card"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className={cn("font-medium", item.inStock ? "line-through text-muted-foreground" : "text-foreground")}>
                                {item.name}
                              </span>
                              {item.inStock ? (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-500/10 text-green-500 uppercase">In Stock</span>
                              ) : (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-destructive/10 text-destructive uppercase">Buy</span>
                              )}
                            </div>
                            <div className="text-[12px] text-muted-foreground mt-0.5 flex items-center gap-3">
                              <span>Est. ₹{item.estimatedPrice} / {item.unit}</span>
                              {!item.inStock && (
                                <button 
                                  onClick={() => handleGetSmartSwap(item)}
                                  disabled={swappingItemId === item.id}
                                  className="text-primary flex items-center gap-1 hover:underline font-medium"
                                >
                                  {swappingItemId === item.id ? (
                                    <span className="animate-pulse">Thinking...</span>
                                  ) : (
                                    <><Sparkles size={12} /> Smart Swap</>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Quantity Controls */}
                          {!item.inStock && (
                            <div className="flex items-center gap-3 bg-background border border-border rounded-full p-1">
                              <button 
                                onClick={() => handleUpdateQuantity(item.id, -1)}
                                className="w-6 h-6 rounded-full bg-card flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                              <button 
                                onClick={() => handleUpdateQuantity(item.id, 1)}
                                className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Swap Suggestion UI */}
                        {swapSuggestion?.itemId === item.id && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="mt-3 pt-3 border-t border-border overflow-hidden"
                          >
                            <div className="bg-primary/5 rounded-[12px] p-3 border border-primary/20">
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <p className="text-sm font-bold text-foreground flex items-center gap-1.5">
                                    <Sparkles size={14} className="text-primary" /> {swapSuggestion.alternative}
                                  </p>
                                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{swapSuggestion.reason}</p>
                                  <p className="text-xs font-bold text-green-600 mt-1.5">Est. ₹{swapSuggestion.price_estimate} / {item.unit}</p>
                                </div>
                                <div className="flex flex-col gap-2 flex-shrink-0">
                                  <button 
                                    onClick={() => handleAcceptSwap(item.id)}
                                    className="bg-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-full hover:bg-primary/90 transition-colors shadow-sm"
                                  >
                                    Accept
                                  </button>
                                  <button 
                                    onClick={() => setSwapSuggestion(null)}
                                    className="text-muted-foreground text-xs font-medium hover:text-foreground transition-colors py-1"
                                  >
                                    Dismiss
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </GharCard>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Checkout Bar */}
      {itemsToBuy.length > 0 && (
        <motion.div 
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-0 left-0 right-0 p-6 bg-background/80 backdrop-blur-xl border-t border-border z-50"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Estimated Total</p>
              <p className="text-2xl font-bold text-foreground">₹{finalTotal}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Items</p>
              <p className="text-lg font-bold text-foreground">{itemsToBuy.length}</p>
            </div>
          </div>
          <GharButton 
            onClick={handleOrderAll}
            isLoading={isOrdering}
            className="w-full h-[56px] text-[16px] gap-2"
          >
            Order on {activePlatform.name} <ExternalLink size={18} />
          </GharButton>
        </motion.div>
      )}
    </div>
  );
}
