import { useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, IndianRupee, PieChart, BarChart3, Heart, ShoppingBag } from 'lucide-react';
import { GharCard, GharButton, cn } from '../components/UI';
import { BottomNav } from '../components/BottomNav';

export function BudgetScreen() {
  const [activeTab, setActiveTab] = useState<'budget' | 'health'>('budget');

  return (
    <div className="flex flex-col min-h-screen bg-background pb-32">
      <div className="p-6 flex flex-col gap-4 sticky top-0 bg-background z-40">
        <div className="flex items-center justify-between">
          <h1 className="text-[22px] font-bold text-foreground">Budget Intelligence</h1>
        </div>
        <div className="flex bg-card rounded-full p-1 self-start">
          <button 
            onClick={() => setActiveTab('budget')}
            className={cn(
              "px-4 py-1.5 rounded-full text-[12px] font-bold transition-all",
              activeTab === 'budget' ? "bg-secondary text-secondary-foreground" : "text-muted-foreground"
            )}
          >
            Budget
          </button>
          <button 
            onClick={() => setActiveTab('health')}
            className={cn(
              "px-4 py-1.5 rounded-full text-[12px] font-bold transition-all",
              activeTab === 'health' ? "bg-secondary text-secondary-foreground" : "text-muted-foreground"
            )}
          >
            Health
          </button>
        </div>
      </div>

      <div className="px-6 space-y-6">
        {activeTab === 'budget' ? (
          <>
            {/* This Week Summary */}
            <GharCard className="bg-secondary border-none text-foreground">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <p className="text-foreground/70 text-[12px] font-bold uppercase tracking-wider">This Week</p>
                  <h2 className="text-[32px] font-bold">₹285 <span className="text-[14px] font-normal opacity-70">/ ₹500</span></h2>
                </div>
                <div className="w-16 h-16 rounded-full bg-black/20 flex items-center justify-center border-4 border-primary">
                  <span className="text-[14px] font-bold">57%</span>
                </div>
              </div>
              <div className="flex justify-between text-[12px] font-bold uppercase tracking-wider text-foreground/70">
                <span>Used: ₹285</span>
                <span>Left: ₹215</span>
              </div>
            </GharCard>

            {/* Monthly Savings Report (F24) */}
            <div className="space-y-4">
              <h3 className="text-[16px] font-bold text-foreground">Monthly Savings Report</h3>
              <GharCard className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <ShoppingBag size={20} />
                    </div>
                    <div>
                      <p className="text-foreground font-bold text-[14px]">Smart Split Cart</p>
                      <p className="text-muted-foreground text-[12px]">Saved via price comparison</p>
                    </div>
                  </div>
                  <span className="text-[#27AE60] font-bold">₹120</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
                      <TrendingDown size={20} />
                    </div>
                    <div>
                      <p className="text-foreground font-bold text-[14px]">Smart Swaps</p>
                      <p className="text-muted-foreground text-[12px]">Saved via alternatives</p>
                    </div>
                  </div>
                  <span className="text-[#27AE60] font-bold">₹85</span>
                </div>

                <div className="pt-4 border-t border-border flex items-center justify-between">
                  <span className="text-foreground font-bold">Total Saved</span>
                  <span className="text-[20px] font-bold text-primary">₹640 saved!</span>
                </div>
                
                <div className="bg-primary/10 rounded-[8px] p-3 text-center">
                  <p className="text-[13px] text-primary font-medium">
                    Equivalent to <span className="font-bold">2 biryani meals</span> for family
                  </p>
                </div>
              </GharCard>
            </div>

            {/* Yearly Tracker (F25) */}
            <div className="space-y-4">
              <h3 className="text-[16px] font-bold text-foreground">Yearly Savings Tracker</h3>
              <GharCard className="space-y-6">
                <div className="flex items-end justify-between h-32 gap-1">
                  {[40, 60, 30, 80, 45, 90, 55, 70, 40, 65, 35, 50].map((h, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2">
                      <div 
                        className={cn(
                          "w-full rounded-t-[4px] transition-all",
                          i === 5 ? "bg-primary" : "bg-muted"
                        )}
                        style={{ height: `${h}%` }}
                      />
                      <span className="text-[8px] text-muted-foreground uppercase">{['J','F','M','A','M','J','J','A','S','O','N','D'][i]}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-muted-foreground text-[12px]">Running Total</p>
                    <p className="text-[20px] font-bold text-foreground">₹7,800 saved in 2026</p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted-foreground text-[12px]">Goal: ₹10,000</p>
                    <div className="w-24 h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                      <div className="w-[78%] h-full bg-primary" />
                    </div>
                  </div>
                </div>
              </GharCard>
            </div>
          </>
        ) : (
          <>
            {/* Weekly Nutrition Report (F38) */}
            <div className="space-y-4">
              <h3 className="text-[16px] font-bold text-foreground">Weekly Nutrition Report</h3>
              <GharCard className="space-y-6">
                {[
                  { label: 'Protein', val: 75, color: 'bg-secondary' },
                  { label: 'Carbs', val: 90, color: 'bg-primary' },
                  { label: 'Fats', val: 45, color: 'bg-[#3498DB]' },
                  { label: 'Fibre', val: 55, color: 'bg-[#27AE60]' },
                ].map((n) => (
                  <div key={n.label} className="space-y-2">
                    <div className="flex justify-between text-[12px] font-bold">
                      <span className="text-foreground uppercase tracking-wider">{n.label}</span>
                      <span className={cn(n.val < 60 ? "text-secondary" : "text-muted-foreground")}>{n.val}%</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${n.val}%` }}
                        className={cn("h-full", n.color)}
                      />
                    </div>
                    {n.val < 60 && (
                      <p className="text-[11px] text-secondary font-medium">
                        {n.label} low — add dal/eggs to next week's list
                      </p>
                    )}
                  </div>
                ))}
              </GharCard>
            </div>

            {/* Health Trend Tracker (F40) */}
            <div className="space-y-4">
              <h3 className="text-[16px] font-bold text-foreground">Health Trends</h3>
              <GharCard className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#27AE60]/10 flex items-center justify-center text-[#27AE60]">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <p className="text-foreground font-bold text-[14px]">Dad: 8 weeks consistent</p>
                  <p className="text-muted-foreground text-[12px]">Sugar intake reduced 60% over 3 months</p>
                </div>
              </GharCard>
              
              <div className="grid grid-cols-2 gap-3">
                <GharCard className="text-center p-4 space-y-2">
                  <div className="text-[24px]">🏆</div>
                  <p className="text-foreground font-bold text-[12px]">Consistency King</p>
                  <p className="text-muted-foreground text-[10px]">3 month milestone</p>
                </GharCard>
                <GharCard className="text-center p-4 space-y-2">
                  <div className="text-[24px]">🍎</div>
                  <p className="text-foreground font-bold text-[12px]">Nutrition Pro</p>
                  <p className="text-muted-foreground text-[10px]">1 month milestone</p>
                </GharCard>
              </div>
            </div>
          </>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
