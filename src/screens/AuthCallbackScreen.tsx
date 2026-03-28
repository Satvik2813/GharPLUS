import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function AuthCallbackScreen() {
  const navigate = useNavigate();

  useEffect(() => {
    console.log('[Login] AuthCallbackScreen mounted, checking session...');
    // Supabase automatically handles the URL hash and sets the session
    // We just need to listen for the auth state change
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[Login] AuthCallback event:', event, session?.user?.email);
      if (event === 'SIGNED_IN' && session) {
        console.log('[Login] User signed in successfully, notifying opener...');
        const authData = { 
          type: 'OAUTH_AUTH_SUCCESS',
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          timestamp: Date.now()
        };

        // If opened in a popup, send message to opener and close
        if (window.opener) {
          try {
            window.opener.postMessage(authData, '*');
            console.log('[Login] Message sent to opener');
            setTimeout(() => window.close(), 500);
          } catch (e) {
            console.error('[Login] Failed to postMessage to opener', e);
            // Fallback to localStorage if postMessage fails
            localStorage.setItem('oauth_auth_success', JSON.stringify(authData));
            setTimeout(() => window.close(), 500);
          }
        } else {
          // Fallback: use localStorage to communicate with the main window
          localStorage.setItem('oauth_auth_success', JSON.stringify(authData));
          console.log('[Login] Auth data saved to localStorage');
          
          // If we are not in a popup, just navigate
          navigate('/setup/family', { replace: true });
        }
      }
    });

    // Fallback in case the event doesn't fire but we are already signed in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        console.log('[Login] Session found in fallback check');
        const authData = { 
          type: 'OAUTH_AUTH_SUCCESS',
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          timestamp: Date.now()
        };

        if (window.opener) {
          try {
            window.opener.postMessage(authData, '*');
            console.log('[Login] Fallback message sent to opener');
            setTimeout(() => window.close(), 500);
          } catch (e) {
            console.error('[Login] Fallback failed to postMessage', e);
            localStorage.setItem('oauth_auth_success', JSON.stringify(authData));
            setTimeout(() => window.close(), 500);
          }
        } else {
          navigate('/setup/family', { replace: true });
        }
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="text-center space-y-4">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-foreground font-medium">Authenticating...</p>
      </div>
    </div>
  );
}
