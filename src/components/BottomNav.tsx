import { Home, ClipboardList, Users, PieChart } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from './UI';

export function BottomNav() {
  const location = useLocation();

  const navItems = [
    { icon: Home, label: 'Home', path: '/home' },
    { icon: ClipboardList, label: 'Plan', path: '/plan' },
    { icon: Users, label: 'Family', path: '/family' },
    { icon: PieChart, label: 'Budget', path: '/budget' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border h-[70px] flex items-center justify-around px-4 pb-safe z-50">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;

        return (
          <Link
            key={item.path}
            to={item.path}
            className="flex flex-col items-center justify-center gap-1 relative"
          >
            <Icon
              className={cn(
                "w-6 h-6 transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            />
            <span
              className={cn(
                "text-[10px] font-medium transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              {item.label}
            </span>
            {isActive && (
              <div className="absolute -top-2 w-1 h-1 bg-primary rounded-full" />
            )}
          </Link>
        );
      })}
    </div>
  );
}
