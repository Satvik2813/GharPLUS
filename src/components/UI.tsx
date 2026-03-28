import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  isLoading?: boolean;
}

export function GharButton({
  className,
  variant = 'primary',
  isLoading,
  children,
  ...props
}: ButtonProps) {
  const baseStyles = "font-bold rounded-[10px] h-[52px] flex items-center justify-center w-full transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-primary text-primary-foreground",
    secondary: "bg-transparent border border-secondary text-foreground",
    ghost: "bg-transparent text-muted-foreground h-auto p-2"
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], className)}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        children
      )}
    </button>
  );
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  noPadding?: boolean;
}

export function GharCard({ className, noPadding, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "bg-card rounded-[12px] border border-border shadow-none overflow-hidden",
        !noPadding && "p-4",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
