import 'server-only';
import type { z } from 'zod';
import { configLLM, type NivelModelo } from '@/lib/entorno';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export class ErrorLLM extends Error {}

type Mensaje = { role: 'system' | 'user'; content: string };

/** Saca el primer objeto JSON del texto (por si el modelo lo envuelve en ```json ... ```). */
export function extraerJSON(texto: string): unknown {
  const inicio = texto.indexOf('{');
  const fin = texto.lastIndexOf('}');
  if (inicio === -1 || fin <= inicio) throw new ErrorLLM('sin JSON');
  try {
    return JSON.parse(texto.slice(inicio, fin + 1));
  } catch {
    throw new ErrorLLM('JSON mal formado');
  }
}

/**
 * Llama al modelo de OpenRouter del nivel indicado ('rapido' o 'fuerte') y valida la respuesta con zod.
 * Lanza ErrorLLM si falla la red o si el modelo devuelve algo inválido.
 * Nunca registra la llave ni el contenido de la conversación.
 */
export async function pedirJSON<T>(
  esquema: z.ZodType<T>,
  mensajes: Mensaje[],
  opciones: { nivel: NivelModelo; maxTokens?: number },
): Promise<T> {
  const cfg = configLLM(opciones.nivel);
  if (!cfg) throw new ErrorLLM('LLM no configurado');

  let res: Response;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'Netio',
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: mensajes,
        temperature: 0.1,
        max_tokens: opciones.maxTokens ?? 300,
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ErrorLLM('sin conexión con el modelo');
  }

  if (!res.ok) throw new ErrorLLM(`OpenRouter respondió ${res.status}`);

  const datos = (await res.json().catch(() => null)) as
    | { choices?: { message?: { content?: string } }[] }
    | null;
  const contenido = datos?.choices?.[0]?.message?.content;
  if (typeof contenido !== 'string') throw new ErrorLLM('respuesta vacía');

  const validado = esquema.safeParse(extraerJSON(contenido));
  if (!validado.success) throw new ErrorLLM('JSON no cumple el esquema');
  return validado.data;
}
