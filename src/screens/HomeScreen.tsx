import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Bell, Mic, Camera, Calendar, Users, ShoppingCart, AlertCircle, Utensils, BellRing, Loader2, Settings } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { BottomNav } from '../components/BottomNav';
import { useNavigate } from 'react-router-dom';
import { AppLogo } from '../components/AppLogo';
import { WeeklyPlanResponse, geminiService } from '../services/gemini';
import { googleCalendarService } from '../services/googleCalendar';
import { toast } from 'sonner';
import { ThemeToggle } from '../components/ThemeToggle';
import { supabase } from '../lib/supabase';

export function HomeScreen() {
  const [userName, setUserName] = useState('Satvik');
  const [budgetUsed, setBudgetUsed] = useState(285);
  const [budgetTotal, setBudgetTotal] = useState(500);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanResponse | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [currentDate, setCurrentDate] = useState('');
  const [upcomingEvent, setUpcomingEvent] = useState<{ title: string, daysLeft: number } | null>(null);
  
  const [isListening, setIsListening] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const navigate = useNavigate();

  useEffect(() => {
    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
    setCurrentDate(now.toLocaleDateString('en-IN', options));

    const savedPlan = localStorage.getItem('weekly_plan');
    if (savedPlan) {
      try {
        setWeeklyPlan(JSON.parse(savedPlan));
      } catch (e) {
        console.error("Failed to parse saved plan", e);
      }
    }
    
    if ('Notification' in window) {
      setNotificationsEnabled(Notification.permission === 'granted');
    }

    const fetchEvents = async () => {
      if (googleCalendarService.isSynced()) {
        const events = await googleCalendarService.getUpcomingEvents();
        if (events && events.length > 0) {
          const nextEvent = events[0];
          const eventDate = new Date(nextEvent.start.dateTime || nextEvent.start.date);
          const diffTime = Math.abs(eventDate.getTime() - now.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          setUpcomingEvent({ title: nextEvent.summary, daysLeft: diffDays });
        }
      } else {
        // Fallback to hardcoded Ugadi if not synced
        // For 2026, Ugadi is March 19. If today is March 28, it's passed.
        // Let's assume the user wants to see the next big festival.
        // For demo, let's keep Ugadi but make it "in 5 days" relative to today for the UI.
        setUpcomingEvent({ title: 'Ugadi', daysLeft: 5 });
      }
    };

    fetchEvents();

    const handleSynced = () => fetchEvents();
    window.addEventListener('google_calendar_synced', handleSynced);
    return () => window.removeEventListener('google_calendar_synced', handleSynced);
  }, []);

  const enablePushNotifications = async () => {
    if (!('Notification' in window)) {
      toast.error('Push notifications are not supported by your browser.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationsEnabled(true);
      toast.success('Meal alerts enabled!');
      if (nextMeal && nextMeal.dish) {
        new Notification('GharPlus Meal Alert', {
          body: `Next up: ${nextMeal.dish} for ${nextMeal.name}!`,
          icon: '/Applogo.png'
        });
      }
    } else {
      toast.error('Permission denied for notifications.');
    }
  };

  const handleVoiceAdd = () => {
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

    recognition.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript;
      toast.success(`Heard: "${transcript}"`);
      setIsListening(false);
      
      try {
        const items = await geminiService.parseVoiceInput(transcript);
        if (items.length > 0) {
          const currentPantry = JSON.parse(localStorage.getItem('pantry_items') || '[]');
          const newPantry = [...new Set([...currentPantry, ...items])];
          localStorage.setItem('pantry_items', JSON.stringify(newPantry));
          toast.success(`Added to pantry: ${items.join(', ')}`);
          navigate('/pantry');
        } else {
          toast.error('Could not identify any grocery items.');
        }
      } catch (error) {
        toast.error('Failed to process voice input.');
      }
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

  const handleFridgeScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    toast('Scanning fridge...', { icon: '📸' });

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        const items = await geminiService.analyzeFridgeImage(base64String, file.type);
        
        if (items.length > 0) {
          const currentPantry = JSON.parse(localStorage.getItem('pantry_items') || '[]');
          const newPantry = [...new Set([...currentPantry, ...items])];
          localStorage.setItem('pantry_items', JSON.stringify(newPantry));
          toast.success(`Found ${items.length} items! Added to pantry.`);
          navigate('/pantry');
        } else {
          toast.error('Could not identify any items in the image.');
        }
        setIsScanning(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('Failed to scan image.');
      setIsScanning(false);
    }
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const progress = (budgetUsed / budgetTotal) * 100;

  const currentDayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
  const todaysPlan = weeklyPlan?.days[currentDayIndex];

  const getNextMeal = () => {
    if (!todaysPlan) return null;
    const hour = new Date().getHours();
    if (hour < 11) return { name: 'Breakfast', dish: todaysPlan.breakfast?.dish };
    if (hour < 15) return { name: 'Lunch', dish: todaysPlan.lunch?.dish };
    if (hour < 19) return { name: 'Evening Snack', dish: todaysPlan.evening?.dish };
    return { name: 'Dinner', dish: todaysPlan.dinner?.dish };
  };

  const getDailyNutrition = () => {
    if (!todaysPlan) return null;
    const meals = [todaysPlan.breakfast, todaysPlan.lunch, todaysPlan.evening, todaysPlan.dinner];
    return meals.reduce((acc, meal) => {
      if (meal?.nutrition) {
        acc.calories += meal.nutrition.calories || 0;
        acc.protein += meal.nutrition.protein || 0;
        acc.carbs += meal.nutrition.carbs || 0;
        acc.fat += meal.nutrition.fat || 0;
      }
      return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const dailyNutrition = getDailyNutrition();
  const nextMeal = getNextMeal();

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      {/* AppBar */}
      <div className="flex items-center justify-between p-4 sm:p-6 bg-background sticky top-0 z-40">
        <div className="flex items-center gap-2 sm:gap-3">
          <AppLogo className="w-10 h-10 sm:w-12 sm:h-12" />
          <h1 className="text-[18px] sm:text-[20px] font-bold text-foreground tracking-tight uppercase">GharPlus</h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          <button 
            onClick={() => navigate('/family')}
            className="p-2 text-muted-foreground hover:text-foreground transition-colors"
            title="Family Profiles"
          >
            <Users size={20} />
          </button>
          <button 
            onClick={enablePushNotifications}
            className={cn(
              "relative p-2 rounded-full transition-colors",
              notificationsEnabled ? "text-primary" : "text-muted-foreground"
            )}
          >
            {notificationsEnabled ? <BellRing size={20} /> : <Bell size={20} />}
            {!notificationsEnabled && <div className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full" />}
          </button>
          <button onClick={() => navigate('/settings')} className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-card border border-border flex items-center justify-center overflow-hidden" title="Settings">
            <Settings size={18} className="text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="px-6 space-y-6">
        {/* Greeting */}
        <div>
          <h2 className="text-[24px] font-bold text-foreground">Good morning, {userName} ■</h2>
          <p className="text-[14px] text-muted-foreground mt-1">{currentDate}</p>
        </div>

        {/* Budget Card */}
        <GharCard className="bg-secondary border-none">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-foreground/70 text-[12px] font-bold uppercase tracking-wider">Weekly Budget</p>
              <h3 className="text-[28px] font-bold text-foreground">₹{budgetTotal - budgetUsed} <span className="text-[14px] font-normal opacity-70">left</span></h3>
            </div>
            <div className="text-right">
              <p className="text-foreground/70 text-[12px] font-bold uppercase tracking-wider">Used</p>
              <p className="text-[18px] font-bold text-foreground">₹{budgetUsed}</p>
            </div>
          </div>
          <div className="w-full h-2 bg-black/20 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-primary"
            />
          </div>
        </GharCard>

        {/* Daily Nutrition Summary */}
        {dailyNutrition && dailyNutrition.calories > 0 && (
          <GharCard className="bg-card border-border">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[16px] font-bold text-foreground">Today's Nutrition</h3>
              <span className="text-[14px] font-bold text-primary">{dailyNutrition.calories} kcal</span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Protein</span>
                  <span>{dailyNutrition.protein}g</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: '40%' }} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Carbs</span>
                  <span>{dailyNutrition.carbs}g</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-secondary" style={{ width: '60%' }} />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span>Fat</span>
                  <span>{dailyNutrition.fat}g</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500" style={{ width: '30%' }} />
                </div>
              </div>
            </div>
          </GharCard>
        )}

        {/* Alert Cards (Horizontal Scroll) */}
        <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
          {nextMeal && nextMeal.dish && (
            <GharCard 
              onClick={() => navigate('/plan')}
              className="min-w-[280px] bg-primary/10 border-primary/30 flex items-center gap-4 cursor-pointer active:scale-[0.98] transition-all"
            >
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-background">
                <Utensils size={20} />
              </div>
              <div className="flex-1">
                <p className="text-foreground font-bold text-[14px]">Upcoming: {nextMeal.name}</p>
                <p className="text-muted-foreground text-[12px] line-clamp-1">{nextMeal.dish}</p>
              </div>
              {!notificationsEnabled && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    enablePushNotifications();
                  }}
                  className="text-primary text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-primary/20 rounded-full"
                >
                  Alert Me
                </button>
              )}
            </GharCard>
          )}

          <GharCard 
            onClick={() => {
              if (!googleCalendarService.isSynced()) {
                googleCalendarService.sync();
              } else {
                window.dispatchEvent(new CustomEvent('open_minani', { 
                  detail: { message: `Tell me about ${upcomingEvent?.title || 'Ugadi'} and what ingredients I need to buy.` } 
                }));
              }
            }}
            className="min-w-[280px] bg-primary/10 border-primary/30 flex items-center gap-4 cursor-pointer active:scale-[0.98] transition-all"
          >
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-background">
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-foreground font-bold text-[14px]">
                {upcomingEvent ? `${upcomingEvent.title} in ${upcomingEvent.daysLeft} days!` : 'Sync Calendar'}
              </p>
              <p className="text-muted-foreground text-[12px]">
                {googleCalendarService.isSynced() ? 'Tap to add ingredients' : 'Tap to sync with Google'}
              </p>
            </div>
          </GharCard>
          
          <GharCard className="min-w-[280px] bg-secondary/10 border-secondary/30 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-foreground">
              <AlertCircle size={20} />
            </div>
            <div>
              <p className="text-foreground font-bold text-[14px]">Non-veg restricted today</p>
              <p className="text-muted-foreground text-[12px]">Tuesday Fasting (Mom)</p>
            </div>
          </GharCard>
        </div>

        {/* This Week Section */}
        <div className="space-y-4">
          <h3 className="text-[18px] font-bold text-foreground">This Week</h3>
          <div className="grid grid-cols-3 gap-3">
            <GharCard className="flex flex-col items-center text-center p-3 gap-2">
              <div className="text-primary font-bold text-[18px]">12</div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold">Vegetables</p>
            </GharCard>
            <GharCard className="flex flex-col items-center text-center p-3 gap-2">
              <div className="text-primary font-bold text-[18px]">4</div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold">Dairy</p>
            </GharCard>
            <GharCard className="flex flex-col items-center text-center p-3 gap-2">
              <div className="text-primary font-bold text-[18px]">8</div>
              <p className="text-[10px] text-muted-foreground uppercase font-bold">Staples</p>
            </GharCard>
          </div>
        </div>

        {/* Quick Actions (2x2 Grid) */}
        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={handleVoiceAdd} 
            disabled={isListening}
            className="bg-card border border-border rounded-[12px] p-4 flex flex-col items-center gap-3 active:bg-muted transition-colors disabled:opacity-50"
          >
            <div className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center transition-all",
              isListening ? "bg-primary text-primary-foreground animate-pulse" : "bg-primary/10 text-primary"
            )}>
              <Mic size={24} />
            </div>
            <span className="text-foreground font-bold text-[14px]">
              {isListening ? 'Listening...' : 'Voice Add'}
            </span>
          </button>
          
          <button 
            onClick={() => fileInputRef.current?.click()} 
            disabled={isScanning}
            className="bg-card border border-border rounded-[12px] p-4 flex flex-col items-center gap-3 active:bg-muted transition-colors disabled:opacity-50 relative"
          >
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFridgeScan}
            />
            <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
              {isScanning ? <Loader2 size={24} className="animate-spin" /> : <Camera size={24} />}
            </div>
            <span className="text-foreground font-bold text-[14px]">
              {isScanning ? 'Scanning...' : 'Fridge Scan'}
            </span>
          </button>
          
          <button onClick={() => navigate('/plan')} className="bg-card border border-border rounded-[12px] p-4 flex flex-col items-center gap-3 active:bg-muted transition-colors">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Calendar size={24} />
            </div>
            <span className="text-foreground font-bold text-[14px]">Plan Week</span>
          </button>
          
          <button onClick={() => navigate('/pantry')} className="bg-card border border-border rounded-[12px] p-4 flex flex-col items-center gap-3 active:bg-muted transition-colors">
            <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
              <ShoppingCart size={24} />
            </div>
            <span className="text-foreground font-bold text-[14px]">Pantry</span>
          </button>
        </div>
      </div>

      {/* Fixed Bottom Order Button */}
      <div className="fixed bottom-24 left-6 right-6 z-30">
        <GharButton 
          onClick={() => navigate('/order')}
          className="shadow-lg shadow-[#E67E22]/20"
        >
          Order Now — ₹{budgetUsed}
        </GharButton>
      </div>

      <BottomNav />
    </div>
  );
}
