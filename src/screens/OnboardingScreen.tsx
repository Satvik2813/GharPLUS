import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Calendar, IndianRupee } from 'lucide-react';
import { GharButton, cn } from '../components/UI';

const ONBOARDING_PAGES = [
  {
    icon: Users,
    title: "Your Family, Our Priority",
    body: "Plan meals that everyone loves, from kids to grandparents.",
    iconColor: "text-secondary"
  },
  {
    icon: Calendar,
    title: "Never Miss a Festival",
    body: "Auto-detect Indian festivals and get ingredient lists 1 week early.",
    iconColor: "text-primary"
  },
  {
    icon: IndianRupee,
    title: "Budget Never Broken",
    body: "AI-powered grocery lists that strictly follow your weekly budget.",
    iconColor: "text-secondary"
  }
];

export function OnboardingScreen() {
  const [currentPage, setCurrentPage] = useState(0);
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentPage < ONBOARDING_PAGES.length - 1) {
      setCurrentPage(currentPage + 1);
    } else {
      localStorage.setItem('has_onboarded', 'true');
      navigate('/login');
    }
  };

  const handleSkip = () => {
    localStorage.setItem('has_onboarded', 'true');
    navigate('/login');
  };

  const Page = ONBOARDING_PAGES[currentPage];
  const Icon = Page.icon;

  return (
    <div className="flex flex-col h-screen bg-background p-6">
      <div className="flex justify-end">
        {currentPage < 2 && (
          <button 
            onClick={handleSkip}
            className="text-muted-foreground text-[14px] font-medium p-2"
          >
            Skip
          </button>
        )}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center"
          >
            <div className={cn("w-[120px] h-[120px] rounded-full bg-card flex items-center justify-center mb-8", Page.iconColor)}>
              <Icon size={64} />
            </div>
            
            <h2 className="text-[22px] font-bold text-foreground mb-4">
              {Page.title}
            </h2>
            <p className="text-[16px] text-muted-foreground leading-relaxed max-w-[280px]">
              {Page.body}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="pb-12 space-y-8">
        <div className="flex justify-center gap-2">
          {ONBOARDING_PAGES.map((_, i) => (
            <div
              key={i}
              className={cn(
                "w-2 h-2 rounded-full transition-all duration-300",
                i === currentPage ? "bg-primary w-6" : "bg-muted"
              )}
            />
          ))}
        </div>

        <GharButton onClick={handleNext}>
          {currentPage === 2 ? "Get Started" : "Next"}
        </GharButton>
      </div>
    </div>
  );
}
