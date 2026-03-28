export function AppLogo({ className = "w-32 h-32" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <img 
        src="/Applogo.png" 
        alt="GharPlus Logo" 
        className="w-full h-full object-contain pointer-events-none"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
