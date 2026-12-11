import 'server-only';
import { configTelegram } from '@/lib/entorno';

/**
 * Envía un mensaje de texto por la Bot API de Telegram.
 * La URL contiene el token: nunca la registres ni la incluyas en errores.
 */
export async function enviarTelegram(chatId: string, texto: string): Promise<boolean> {
  const cfg = configTelegram();
  if (!cfg) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${cfg.token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: texto }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`[telegram] sendMessage falló con estado ${res.status}`);
      return false;
    }
    return true;
  } catch {
    console.error('[telegram] sin conexión con Telegram');
    return false;
  }
}
