import 'server-only';

// Lee variables de entorno. NUNCA imprimir sus valores.

function leer(nombre: string): string | undefined {
  const v = process.env[nombre]?.trim();
  return v ? v : undefined;
}

/**
 * Dos niveles de modelo:
 * - 'rapido': recepcionista (clasificar). Barato y veloz.
 * - 'fuerte': especialistas (mensajes, documentos, respuestas habladas).
 * Si falta el específico, se usa OPENROUTER_MODEL como respaldo.
 */
export type NivelModelo = 'rapido' | 'fuerte';

const VARIABLE_NIVEL: Record<NivelModelo, string> = {
  rapido: 'OPENROUTER_MODEL_RAPIDO',
  fuerte: 'OPENROUTER_MODEL_FUERTE',
};

export function configLLM(nivel: NivelModelo) {
  const apiKey = leer('OPENROUTER_API_KEY');
  const model = leer(VARIABLE_NIVEL[nivel]) ?? leer('OPENROUTER_MODEL');
  return apiKey && model ? { apiKey, model } : null;
}

function enteroPositivo(nombre: string, porDefecto: number): number {
  const n = Number(leer(nombre));
  return Number.isInteger(n) && n > 0 ? n : porDefecto;
}

/** Topes de turnos por hora (protegen el presupuesto si se comparte el enlace de la demo). */
export function topesTurnos() {
  return {
    porSesion: enteroPositivo('NETIO_TOPE_SESION_HORA', 40),
    global: enteroPositivo('NETIO_TOPE_GLOBAL_HORA', 300),
  };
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
  return Boolean(configLLM('rapido') && configLLM('fuerte') && configSupabase() && configTelegram());
}
