import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { LoginScreen } from './screens/LoginScreen';
import { OTPScreen } from './screens/OTPScreen';
import { AuthCallbackScreen } from './screens/AuthCallbackScreen';
import { FamilySetupScreen } from './screens/setup/FamilySetupScreen';
import { BudgetSetupScreen } from './screens/setup/BudgetSetupScreen';
import { DietSetupScreen } from './screens/setup/DietSetupScreen';
import { HomeScreen } from './screens/HomeScreen';
import { WeeklyPlanScreen } from './screens/WeeklyPlanScreen';
import { FamilyScreen } from './screens/FamilyScreen';
import { BudgetScreen } from './screens/BudgetScreen';
import { OrderScreen } from './screens/OrderScreen';
import { OrderHistoryScreen } from './screens/OrderHistoryScreen';
import { PantryScreen } from './screens/PantryScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { MinaniChat } from './components/MinaniChat';
import { ThemeProvider } from './components/ThemeProvider';
import { supabase, supabaseUrl } from './lib/supabase';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    // Check if Supabase is configured
    if (supabaseUrl.includes('YOUR_SUPABASE_URL')) {
      setConfigError('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.');
      setLoading(false);
      return;
    }

    // Check current session
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Session error:', error);
        if (error.message === 'Failed to fetch') {
          setConfigError('Network error: Failed to connect to Supabase. Please check your internet connection and Supabase configuration.');
        }
      }
      setSession(session);
      setLoading(false);
    });

    // Safety timeout for loading state
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 3000);

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state changed:', _event, session?.user?.email);
      setSession(session);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  if (configError) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background p-6 text-center">
        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center text-destructive mb-4">
          <AlertCircle size={32} />
        </div>
        <h1 className="text-xl font-bold text-foreground mb-2">Configuration Error</h1>
        <p className="text-muted-foreground max-w-md mb-6">{configError}</p>
        <div className="bg-card p-4 rounded-lg border border-border text-left text-sm font-mono overflow-auto max-w-full">
          <p className="text-primary font-bold mb-2">Required Environment Variables:</p>
          <p>VITE_SUPABASE_URL</p>
          <p>VITE_SUPABASE_ANON_KEY</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ThemeProvider defaultTheme="dark">
      <Router>
        <div className="min-h-screen bg-background text-foreground selection:bg-primary selection:text-background transition-colors duration-300">
          <Routes>
            <Route 
              path="/" 
              element={session ? <Navigate to="/home" replace /> : <LoginScreen />} 
            />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/otp" element={<OTPScreen />} />
            <Route path="/auth/callback" element={<AuthCallbackScreen />} />
            
            {/* Setup Flow */}
            <Route 
              path="/setup/family" 
              element={session ? <FamilySetupScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/setup/budget" 
              element={session ? <BudgetSetupScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/setup/diet" 
              element={session ? <DietSetupScreen /> : <Navigate to="/login" replace />} 
            />
            
            {/* Main App */}
            <Route 
              path="/home" 
              element={session ? <HomeScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/plan" 
              element={session ? <WeeklyPlanScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/family" 
              element={session ? <FamilyScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/budget" 
              element={session ? <BudgetScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/order" 
              element={session ? <OrderScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/order-history" 
              element={session ? <OrderHistoryScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/pantry" 
              element={session ? <PantryScreen /> : <Navigate to="/login" replace />} 
            />
            <Route 
              path="/settings" 
              element={session ? <SettingsScreen /> : <Navigate to="/login" replace />} 
            />
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          
          {/* Global AI Assistant */}
          <MinaniChat />

          <Toaster 
            position="top-center" 
            toastOptions={{
              className: "bg-card text-foreground border-border",
              style: {
                borderRadius: '12px'
              }
            }}
          />
        </div>
      </Router>
    </ThemeProvider>
  );
}
