import 'server-only';

// Lee variables de entorno. NUNCA imprimir sus valores.

function leer(nombre: string): string | undefined {
  const v = process.env[nombre]?.trim();
  return v ? v : undefined;
}

export function configLLM() {
  const apiKey = leer('OPENROUTER_API_KEY');
  const model = leer('OPENROUTER_MODEL');
  return apiKey && model ? { apiKey, model } : null;
}

export function configSupabase() {
  const url = leer('SUPABASE_URL');
  const serviceRoleKey = leer('SUPABASE_SERVICE_ROLE_KEY');
  return url && serviceRoleKey ? { url, serviceRoleKey } : null;
}

export function configTelegram() {
  const token = leer('TELEGRAM_BOT_TOKEN');
  return token ? { token } : null;
}

/** El flujo real de mensajes necesita modelo + base de datos + Telegram. Si falta algo, se usa el mock. */
export function flujoRealDisponible(): boolean {
  return Boolean(configLLM() && configSupabase() && configTelegram());
}
