import { type SupabaseClient, createClient } from '@supabase/supabase-js';

/**
 * Conexão com o Supabase (banco de dados na nuvem).
 * Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.local.
 * Sem essas variáveis, o app funciona só com armazenamento local.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

export const cloudEnabled = supabase !== null;

export const DATA_TABLE = 'user_data';
