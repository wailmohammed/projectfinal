
import { createClient } from '@supabase/supabase-js';

// Helper to support both Create React App (process.env) and Vite (import.meta.env)
const getEnvVar = (key: string, viteKey: string): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[viteKey]) {
      // @ts-ignore
      return import.meta.env[viteKey] as string;
    }
  } catch (e) {
    // Ignore errors in environments where import.meta is not defined
  }
  return '';
};

const supabaseUrl = getEnvVar('REACT_APP_SUPABASE_URL', 'VITE_SUPABASE_URL');
const supabaseKey = getEnvVar('REACT_APP_SUPABASE_ANON_KEY', 'VITE_SUPABASE_ANON_KEY');

// Fallback to prevent crash if env vars are missing
const validUrl = supabaseUrl && supabaseUrl.startsWith('http') ? supabaseUrl : 'https://placeholder.supabase.co';
const validKey = supabaseKey || 'placeholder-key';

// Export a flag to let the app know if we are in "Real" or "Demo" mode
export const isSupabaseConfigured = supabaseUrl && supabaseKey && supabaseUrl !== 'https://placeholder.supabase.co';

if (!isSupabaseConfigured) {
  console.warn('Supabase URL or Key is missing. Running in Demo/Mock mode.');
}

export const supabase = createClient(validUrl, validKey);
