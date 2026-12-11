import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { configSupabase } from '@/lib/entorno';

let cliente: SupabaseClient | null = null;

/** Cliente con service role: SOLO en el servidor. Se salta RLS. */
export function supabaseServidor(): SupabaseClient {
  if (cliente) return cliente;
  const cfg = configSupabase();
  if (!cfg) throw new Error('Supabase no configurado');
  cliente = createClient(cfg.url, cfg.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cliente;
}

export interface Contacto {
  id: string;
  nombre: string;
  relacion: string | null;
  telegram_chat_id: string;
}
