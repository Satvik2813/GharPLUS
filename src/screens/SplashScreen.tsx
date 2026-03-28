import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { AppLogo } from '../components/AppLogo';

export function SplashScreen() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      // Check if user is logged in or first time
      const isFirstTime = !localStorage.getItem('has_onboarded');
      if (isFirstTime) {
        navigate('/onboarding');
      } else {
        navigate('/login');
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        className="flex flex-col items-center"
      >
        <AppLogo className="w-96 h-96" />
        
        <h1 className="text-[28px] font-bold text-foreground mt-8 tracking-wide">
          GHARPLUS
        </h1>
        <p className="text-[16px] italic text-primary mt-2">
          Your Kitchen Brain
        </p>
      </motion.div>
    </div>
  );
}
