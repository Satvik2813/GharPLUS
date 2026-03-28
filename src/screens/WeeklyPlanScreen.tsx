import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, Plus, Mic, Sparkles, ShoppingCart, AlertCircle, Calendar, BellRing, X } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { BottomNav } from '../components/BottomNav';
import { DAYS } from '../constants';
import { geminiService, WeeklyPlanResponse, DayPlan } from '../services/gemini';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function WeeklyPlanScreen() {
  const [selectedDayIndex, setSelectedDayIndex] = useState(new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
  const [plan, setPlan] = useState<WeeklyPlanResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [expandedSlot, setExpandedSlot] = useState<string | null>('breakfast');
  
  // Custom Dish Modal State
  const [isCustomDishModalOpen, setIsCustomDishModalOpen] = useState(false);
  const [customDishSlot, setCustomDishSlot] = useState<'breakfast' | 'lunch' | 'evening' | 'dinner' | null>(null);
  const [customDishName, setCustomDishName] = useState('');
  const [customDishIngredients, setCustomDishIngredients] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const savedPlan = localStorage.getItem('weekly_plan');
    if (savedPlan) {
      try {
        setPlan(JSON.parse(savedPlan));
      } catch (e) {
        console.error("Failed to parse saved plan", e);
      }
    }
  }, []);

  const enablePushNotifications = async () => {
    if (!('Notification' in window)) {
      toast.error('Push notifications are not supported by your browser.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      toast.success('Meal alerts enabled!');
      const currentDayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
      const todaysPlan = plan?.days[currentDayIndex];
      if (todaysPlan) {
        new Notification('GharPlus Meal Alert', {
          body: `Next up: ${todaysPlan.lunch?.dish || 'Delicious meal'}!`,
          icon: '/logo.png'
        });
      }
    } else {
      toast.error('Permission denied for notifications.');
    }
  };

  const handleAddCustomDish = () => {
    if (!customDishName.trim() || !customDishSlot || !plan) {
      toast.error('Please enter a dish name.');
      return;
    }

    const ingredientsList = customDishIngredients
      .split(',')
      .map(i => i.trim())
      .filter(i => i)
      .map(name => ({ name, qty: 1, unit: 'unit' }));

    const updatedPlan = { ...plan };
    const dayPlan = updatedPlan.days[selectedDayIndex];
    
    if (dayPlan) {
      dayPlan[customDishSlot] = {
        dish: customDishName,
        ingredients: ingredientsList
      };
      
      setPlan(updatedPlan);
      localStorage.setItem('weekly_plan', JSON.stringify(updatedPlan));
      toast.success(`Added ${customDishName} to ${customDishSlot}!`);
      
      setIsCustomDishModalOpen(false);
      setCustomDishName('');
      setCustomDishIngredients('');
    }
  };

  const generatePlan = async () => {
    setIsGenerating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let familyMembers: any[] = [];
      
      if (user) {
        const { data } = await supabase
          .from('family_members')
          .select('*')
          .eq('user_id', user.id);
        if (data) familyMembers = data;
      }

      const budget = parseInt(localStorage.getItem('weekly_budget') || '500');
      const region = localStorage.getItem('region') || 'Telangana';
      const pantry = JSON.parse(localStorage.getItem('pantry_items') || '[]');

      const result = await geminiService.generateWeeklyPlan({
        familySize: familyMembers.length || 4,
        region,
        diets: familyMembers.map((m: any) => `${m.name}: ${m.dietType || 'No diet set'}`).join(', '),
        budget,
        fastingDays: familyMembers.map((m: any) => `${m.name}: ${m.fastingDays?.join(',')}`).join('; '),
        nonVegRestrictions: familyMembers.map((m: any) => `${m.name}: ${m.nonVegRestrictedDays?.join(',')}`).join('; '),
        pantryItems: pantry
      });

      setPlan(result);
      localStorage.setItem('weekly_plan', JSON.stringify(result));
      toast.success('7-day meal plan generated!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate plan. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const currentDayPlan = plan?.days[selectedDayIndex];

  return (
    <div className="flex flex-col min-h-screen bg-background pb-32">
      {/* Header */}
      <div className="p-6 flex items-center justify-between sticky top-0 bg-background z-40">
        <h1 className="text-[22px] font-bold text-foreground">Weekly Plan</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={enablePushNotifications}
            className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground active:bg-muted"
            title="Enable Meal Alerts"
          >
            <BellRing size={16} />
          </button>
          <button 
            onClick={generatePlan}
            disabled={isGenerating}
            className="flex items-center gap-2 text-primary font-bold text-[14px] disabled:opacity-50"
          >
            <Sparkles size={18} />
            {isGenerating ? 'Generating...' : 'AI Generate'}
          </button>
        </div>
      </div>

      {/* Day Selector */}
      <div className="flex gap-3 overflow-x-auto px-6 pb-4 no-scrollbar">
        {DAYS.map((day, i) => (
          <button
            key={day}
            onClick={() => setSelectedDayIndex(i)}
            className={cn(
              "flex flex-col items-center justify-center min-w-[56px] h-[70px] rounded-[12px] border transition-all",
              selectedDayIndex === i ? "bg-secondary border-secondary" : "bg-card border-border"
            )}
          >
            <span className={cn("text-[10px] font-bold uppercase", selectedDayIndex === i ? "text-foreground/70" : "text-muted-foreground")}>
              {day.slice(0, 3)}
            </span>
            <span className="text-[18px] font-bold text-foreground mt-1">
              {i + 1}
            </span>
            {/* Indicators */}
            <div className="flex gap-1 mt-1">
              <div className="w-1 h-1 rounded-full bg-primary" />
            </div>
          </button>
        ))}
      </div>

      <div className="px-6 space-y-6">
        {!plan ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-card flex items-center justify-center text-muted-foreground">
              <Calendar size={32} />
            </div>
            <p className="text-muted-foreground max-w-[200px]">No plan generated yet. Tap AI Generate to start.</p>
            <GharButton onClick={generatePlan} isLoading={isGenerating} className="max-w-[200px]">
              Generate Now
            </GharButton>
          </div>
        ) : (
          <>
            {/* Alerts for the day */}
            {currentDayPlan?.isNonVegRestricted && (
              <div className="bg-secondary/10 border border-secondary/30 rounded-[12px] p-3 flex items-center gap-3">
                <AlertCircle size={18} className="text-secondary" />
                <span className="text-[13px] text-foreground font-medium">Non-veg restricted today</span>
              </div>
            )}

            {/* Meal Slots */}
            {['breakfast', 'lunch', 'evening', 'dinner'].map((slot) => {
              const meal = (currentDayPlan as any)?.[slot];
              const isExpanded = expandedSlot === slot;

              return (
                <GharCard key={slot} noPadding className="overflow-hidden">
                  <button 
                    onClick={() => setExpandedSlot(isExpanded ? null : slot)}
                    className="w-full p-4 flex items-center justify-between"
                  >
                    <div className="flex flex-col items-start">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{slot}</span>
                      <span className="text-[16px] font-bold text-foreground mt-1">{meal?.dish || 'No dish planned'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[12px] text-primary font-bold">{meal?.ingredients?.length || 0} items</span>
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="overflow-hidden bg-black/20"
                      >
                        <div className="p-4 space-y-3">
                          {meal?.nutrition && (
                            <div className="mb-4 p-3 bg-primary/5 rounded-lg border border-primary/10">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-[12px] font-bold text-primary uppercase tracking-wider">Nutrition Info</span>
                                <span className="text-[14px] font-bold text-foreground">{meal.nutrition.calories} kcal</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-[11px]">
                                <div className="flex flex-col items-center p-1 bg-background/50 rounded">
                                  <span className="text-muted-foreground uppercase font-bold">Protein</span>
                                  <span className="text-foreground font-bold">{meal.nutrition.protein}g</span>
                                </div>
                                <div className="flex flex-col items-center p-1 bg-background/50 rounded">
                                  <span className="text-muted-foreground uppercase font-bold">Carbs</span>
                                  <span className="text-foreground font-bold">{meal.nutrition.carbs}g</span>
                                </div>
                                <div className="flex flex-col items-center p-1 bg-background/50 rounded">
                                  <span className="text-muted-foreground uppercase font-bold">Fat</span>
                                  <span className="text-foreground font-bold">{meal.nutrition.fat}g</span>
                                </div>
                              </div>
                              {meal.nutrition.micronutrients && meal.nutrition.micronutrients.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {meal.nutrition.micronutrients.map((micro: string) => (
                                    <span key={micro} className="text-[9px] px-1.5 py-0.5 bg-primary/10 text-primary rounded-full border border-primary/20">
                                      {micro}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Ingredients</span>
                            {meal?.ingredients?.map((ing: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-center text-[14px]">
                                <span className="text-foreground/80">{ing.name}</span>
                                <span className="text-muted-foreground font-mono">{ing.qty}{ing.unit}</span>
                              </div>
                            ))}
                          </div>
                          <button 
                            onClick={() => {
                              setCustomDishSlot(slot as 'breakfast' | 'lunch' | 'evening' | 'dinner');
                              setIsCustomDishModalOpen(true);
                            }}
                            className="w-full mt-4 h-[44px] bg-primary/15 border border-primary/30 text-primary rounded-[8px] flex items-center justify-center gap-2 font-bold text-[14px] active:bg-primary/25 transition-all"
                          >
                            <Plus size={16} /> Add Custom Dish
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </GharCard>
              );
            })}
          </>
        )}
      </div>

      {/* Bottom Action */}
      <div className="fixed bottom-24 left-6 right-6 z-30">
        <GharButton 
          onClick={() => navigate('/order')}
          className="bg-primary text-primary-foreground shadow-lg shadow-[#E67E22]/20"
        >
          Generate Shopping List
        </GharButton>
      </div>

      {/* Custom Dish Modal */}
      <AnimatePresence>
        {isCustomDishModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-[24px] p-6 w-full max-w-md shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-foreground">Add Custom Dish</h2>
                <button 
                  onClick={() => setIsCustomDishModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#2C2C2E] flex items-center justify-center text-muted-foreground active:bg-muted"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-1">Dish Name</label>
                  <input
                    type="text"
                    value={customDishName}
                    onChange={(e) => setCustomDishName(e.target.value)}
                    placeholder="e.g. Paneer Butter Masala"
                    className="w-full bg-background border border-border rounded-[12px] px-4 py-3 text-foreground placeholder-[#555555] focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-1">Ingredients (comma separated)</label>
                  <textarea
                    value={customDishIngredients}
                    onChange={(e) => setCustomDishIngredients(e.target.value)}
                    placeholder="e.g. Paneer, Butter, Tomatoes, Onions"
                    rows={3}
                    className="w-full bg-background border border-border rounded-[12px] px-4 py-3 text-foreground placeholder-[#555555] focus:outline-none focus:border-primary resize-none"
                  />
                </div>

                <GharButton 
                  onClick={handleAddCustomDish}
                  className="w-full mt-2 bg-primary text-primary-foreground"
                >
                  Save Dish
                </GharButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav />
    </div>
  );
}
