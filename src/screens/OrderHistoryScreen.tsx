import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, History, ShoppingBag, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { GharCard, cn } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { useFamily } from '../hooks/useFamily';
import { SupabaseOrder } from '../types';

export function OrderHistoryScreen() {
  const navigate = useNavigate();
  const { family } = useFamily();
  
  const [orders, setOrders] = useState<SupabaseOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!family?.id) return;
    
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('family_id', family.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setOrders(data as SupabaseOrder[]);
      } catch (error: any) {
        console.error('Error fetching orders:', error);
        toast.error('Failed to load order history');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [family?.id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    }).format(date);
  };

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'blinkit': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      case 'zepto': return 'text-purple-500 bg-purple-500/10 border-purple-500/20';
      case 'swiggy': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      default: return 'text-primary bg-primary/10 border-primary/20';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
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
        <h1 className="text-[22px] font-bold text-foreground flex-1">Order History</h1>
      </div>

      <div className="px-6 space-y-6">
        {orders.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground bg-card rounded-[16px] border border-border">
            <History size={48} className="mx-auto mb-4 opacity-20" />
            <h3 className="text-lg font-bold text-foreground mb-2">No Orders Yet</h3>
            <p className="text-sm px-6">Your past grocery orders will appear here once you place them from the Smart Shopping screen.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {orders.map((order, index) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <GharCard className="p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold uppercase border", getPlatformColor(order.platform))}>
                            {order.platform}
                          </span>
                          <span className={cn(
                            "flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded",
                            order.status === 'completed' ? "bg-green-500/10 text-green-500" : "bg-blue-500/10 text-blue-500"
                          )}>
                            {order.status === 'completed' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                            {order.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2">
                          <Calendar size={12} />
                          {formatDate(order.created_at)}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-foreground">₹{order.total_amount}</p>
                        <p className="text-xs text-muted-foreground">{order.items.length} items</p>
                      </div>
                    </div>

                    <div className="border-t border-border pt-3">
                      <div className="flex items-center gap-2 text-sm text-foreground/80 mb-2">
                        <ShoppingBag size={14} className="text-muted-foreground" />
                        <span className="font-medium">Items Ordered:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {order.items.slice(0, 5).map((item: any, i: number) => (
                          <span key={i} className="text-[11px] bg-background border border-border px-2 py-1 rounded-full text-muted-foreground">
                            {item.name} <span className="opacity-50">x{item.quantity}</span>
                          </span>
                        ))}
                        {order.items.length > 5 && (
                          <span className="text-[11px] bg-background border border-border px-2 py-1 rounded-full text-muted-foreground font-medium">
                            +{order.items.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>
                  </GharCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
