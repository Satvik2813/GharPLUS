import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { GharButton, GharCard } from '../components/UI';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { AppLogo } from '../components/AppLogo';

export function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      console.log('Received message event:', event.origin, event.data);
      // Validate origin is from AI Studio preview or localhost
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && origin !== window.location.origin) {
        console.warn('Blocked message from untrusted origin:', origin);
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        console.log('OAUTH_AUTH_SUCCESS received via postMessage');
        processAuthSuccess(event.data);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'oauth_auth_success' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data.type === 'OAUTH_AUTH_SUCCESS') {
            processAuthSuccess(data);
            localStorage.removeItem('oauth_auth_success');
          }
        } catch (e) {
          console.error('Failed to parse oauth_auth_success from localStorage', e);
        }
      }
    };

    const processAuthSuccess = async (data: any) => {
      console.log('Received OAUTH_AUTH_SUCCESS data', data);
      try {
        if (data.url) {
          const url = new URL(data.url);
          const code = url.searchParams.get('code');
          if (code) {
            console.log('Exchanging code for session...');
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) throw error;
          } else if (url.hash) {
            const hashParams = new URLSearchParams(url.hash.substring(1));
            const access_token = hashParams.get('access_token');
            const refresh_token = hashParams.get('refresh_token');
            if (access_token && refresh_token) {
              console.log('Setting session from hash...');
              const { error } = await supabase.auth.setSession({ access_token, refresh_token });
              if (error) throw error;
            }
          }
        } else if (data.access_token && data.refresh_token) {
          console.log('Setting session from tokens...');
          const { error } = await supabase.auth.setSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token
          });
          if (error) throw error;
        }
        console.log('Authentication successful, navigating to setup...');
        navigate('/setup/family');
      } catch (error: any) {
        console.error('OAuth error:', error);
        toast.error(error.message || 'Failed to authenticate');
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('storage', handleStorage);
    
    // Check if there's a pending auth success in localStorage on mount
    const pendingAuth = localStorage.getItem('oauth_auth_success');
    if (pendingAuth) {
      try {
        const data = JSON.parse(pendingAuth);
        // Only process if it's recent (within last 5 minutes)
        if (data.timestamp && Date.now() - data.timestamp < 5 * 60 * 1000) {
          processAuthSuccess(data);
        }
        localStorage.removeItem('oauth_auth_success');
      } catch (e) {
        console.error('Failed to parse pending auth', e);
      }
    }

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('storage', handleStorage);
    };
  }, [navigate]);

  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    
    const envUrl = import.meta.env.VITE_SUPABASE_URL;
    const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    
    if (!envUrl || envUrl === '' || envUrl === 'undefined' || envUrl.includes('YOUR_SUPABASE_URL') || 
        !envKey || envKey === '' || envKey === 'undefined' || envKey.includes('YOUR_SUPABASE_ANON_KEY')) {
      toast.error('Supabase credentials missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in AI Studio settings.');
      setIsGoogleLoading(false);
      return;
    }

    const redirectTo = `${window.location.origin}/auth/callback`;

    try {
      // Open the window immediately to avoid popup blockers
      const authWindow = window.open(
        '',
        'oauth_popup',
        'width=600,height=700'
      );

      if (!authWindow) {
        toast.error('Please allow popups for this site to connect your account.');
        setIsGoogleLoading(false);
        return;
      }

      authWindow.document.write('<div style="font-family: sans-serif; padding: 20px; text-align: center;">Loading Google Login...</div>');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      
      if (error) {
        authWindow.close();
        throw error;
      }
      
      if (data?.url) {
        authWindow.location.href = data.url;
      } else {
        authWindow.close();
        toast.error('Failed to get authentication URL');
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to login with Google');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const checkConnection = async () => {
    try {
      const { error } = await supabase.auth.getSession();
      if (error) throw error;
      toast.success('Supabase connection successful!');
    } catch (error: any) {
      console.error('Connection check failed:', error);
      toast.error(`Connection failed: ${error.message}`);
    }
  };

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length === 10) {
      setIsLoading(true);
      try {
        const { error } = await supabase.auth.signInWithOtp({
          phone: `+91${phone}`,
        });
        if (error) throw error;
        
        toast.success('OTP sent successfully!');
        navigate('/otp', { state: { phone } });
      } catch (error: any) {
        toast.error(error.message || 'Failed to send OTP');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background p-6">
      <div className="flex-1 flex flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm space-y-12"
        >
          {/* Logo Section */}
          <div className="flex flex-col items-center">
            <AppLogo className="w-32 h-32" />
            <h1 className="text-[24px] font-bold text-foreground mt-6 tracking-wide">GHARPLUS</h1>
          </div>

          <div className="space-y-6">
            <GharButton 
              variant="secondary" 
              className="bg-white text-background border-none"
              onClick={handleGoogleLogin}
              isLoading={isGoogleLoading}
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5 mr-3" alt="Google" />
              Continue with Google
            </GharButton>

            <div className="flex items-center gap-4">
              <div className="flex-1 h-[1px] bg-muted" />
              <span className="text-muted-foreground text-[12px] uppercase tracking-widest">OR</span>
              <div className="flex-1 h-[1px] bg-muted" />
            </div>

            <form onSubmit={handleSendOTP} className="space-y-4">
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                   <span className="text-foreground font-medium">+91</span>
                   <div className="w-[1px] h-4 bg-muted" />
                </div>
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full h-[52px] bg-card border border-border focus:border-primary rounded-[10px] pl-16 pr-4 text-foreground outline-none transition-colors"
                />
              </div>
              
              <GharButton type="submit" disabled={phone.length !== 10 || isLoading} isLoading={isLoading}>
                Send OTP via SMS
              </GharButton>

              <GharButton 
                type="button" 
                variant="ghost" 
                onClick={checkConnection}
                className="text-[12px] opacity-50 hover:opacity-100"
              >
                Check Supabase Connection
              </GharButton>

              <GharButton 
                type="button" 
                variant="ghost" 
                onClick={() => navigate('/home')}
                className="text-[12px] opacity-50 hover:opacity-100"
              >
                Skip Login (Dev Mode)
              </GharButton>
            </form>
          </div>
        </motion.div>
      </div>

      <div className="pb-8 text-center">
        <p className="text-[11px] text-muted-foreground px-8">
          By continuing, you agree to our <span className="text-foreground">Terms of Service</span> and <span className="text-foreground">Privacy Policy</span>.
        </p>
      </div>
    </div>
  );
}
