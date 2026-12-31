import { createClient, type SupabaseClient, type User as SupabaseUser } from '@supabase/supabase-js';
import type { User } from '../types';
import type { Database } from './database.types';

let client: SupabaseClient<Database> | undefined;
let sessionPromise: Promise<SupabaseUser> | null = null;

export function getSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
  }

  if (!client) {
    client = createClient<Database>(url, publishableKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    });
  }

  return client;
}

export async function ensureAnonymousSession() {
  if (sessionPromise) return sessionPromise;

  const supabase = getSupabase();
  const pending = (async () => {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData.session) return sessionData.session.user;

    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) throw error;
    if (!data.user) throw new Error('Supabase did not return an authenticated user.');
    return data.user;
  })();

  sessionPromise = pending;
  try {
    return await pending;
  } finally {
    if (sessionPromise === pending) sessionPromise = null;
  }
}

export async function restoreProfile(): Promise<User | null> {
  const supabase = getSupabase();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const authUser = sessionData.session?.user;
  if (!authUser) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, is_anonymous, topics, intensity')
    .eq('id', authUser.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    name: data.display_name ?? '',
    isAnonymous: data.is_anonymous,
    onboarded: true,
    tags: data.topics,
    intensity: data.intensity,
    currentStruggle: '',
  };
}
