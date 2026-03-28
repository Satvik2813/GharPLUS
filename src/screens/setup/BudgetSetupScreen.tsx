import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { GharButton, GharCard, cn } from '../../components/UI';

const BUDGET_CHIPS = [300, 500, 1000, 2000];
const PANTRY_ITEMS = ["Rice", "Dal", "Oil", "Atta", "Sugar", "Salt", "Spices", "Tea"];

export function BudgetSetupScreen() {
  const [budget, setBudget] = useState(500);
  const [selectedPantry, setSelectedPantry] = useState<string[]>([]);
  const navigate = useNavigate();

  const togglePantry = (item: string) => {
    setSelectedPantry(prev => 
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const handleContinue = () => {
    localStorage.setItem('weekly_budget', budget.toString());
    localStorage.setItem('pantry_items', JSON.stringify(selectedPantry));
    navigate('/setup/diet');
  };

  return (
    <div className="flex flex-col h-screen bg-background p-6">
      <div className="flex justify-center gap-2 mb-8">
        <div className="w-2 h-2 rounded-full bg-secondary opacity-50" />
        <div className="w-2 h-2 rounded-full bg-secondary" />
        <div className="w-2 h-2 rounded-full bg-muted" />
      </div>

      <h1 className="text-[22px] font-bold text-foreground mb-12">Set your weekly budget</h1>

      <div className="flex-1 overflow-y-auto space-y-12 pb-24">
        <div className="text-center space-y-6">
          <div className="text-[48px] font-bold text-foreground">₹{budget}</div>
          <input
            type="range"
            min="100"
            max="5000"
            step="100"
            value={budget}
            onChange={(e) => setBudget(parseInt(e.target.value))}
            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-[#E67E22]"
          />
          <div className="flex justify-between gap-2">
            {BUDGET_CHIPS.map(val => (
              <button
                key={val}
                onClick={() => setBudget(val)}
                className={cn(
                  "flex-1 h-[40px] rounded-full border text-[14px] font-bold transition-colors",
                  budget === val ? "bg-primary border-primary text-background" : "border-border text-muted-foreground"
                )}
              >
                ₹{val}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-[16px] font-bold text-foreground">What's already in your pantry?</h3>
          <div className="grid grid-cols-2 gap-3">
            {PANTRY_ITEMS.map(item => (
              <button
                key={item}
                onClick={() => togglePantry(item)}
                className={cn(
                  "h-[48px] rounded-[10px] border flex items-center px-4 gap-3 transition-colors",
                  selectedPantry.includes(item) ? "bg-card border-primary text-foreground" : "bg-transparent border-border text-muted-foreground"
                )}
              >
                <div className={cn(
                  "w-4 h-4 rounded border flex items-center justify-center",
                  selectedPantry.includes(item) ? "bg-primary border-primary" : "border-[#AAAAAA]"
                )}>
                  {selectedPantry.includes(item) && <div className="w-2 h-2 bg-black rounded-sm" />}
                </div>
                {item}
              </button>
            ))}
          </div>
        </div>

        <GharCard className="flex items-center gap-4 border-dashed">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
            💡
          </div>
          <p className="text-[13px] text-muted-foreground">
            Example: <span className="text-foreground font-bold">₹300</span> budget → vegetables only example
          </p>
        </GharCard>
      </div>

      <div className="fixed bottom-8 left-6 right-6">
        <GharButton onClick={handleContinue}>
          Continue
        </GharButton>
      </div>
    </div>
  );
}
