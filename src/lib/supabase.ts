import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://YOUR_SUPABASE_URL.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

if (supabaseUrl.includes('YOUR_SUPABASE_URL')) {
  console.warn('Supabase URL is not configured. Please set VITE_SUPABASE_URL in your environment variables.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
