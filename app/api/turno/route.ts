import type { TurnoEntrada, TurnoSalida } from '@/lib/contrato';
import { flujoRealDisponible } from '@/lib/entorno';
import { turnoMock } from '@/lib/mock';
import { clasificar, RESPUESTA_NO_DISPONIBLE } from '@/lib/agentes/recepcionista';
import { prepararMensaje } from '@/lib/agentes/mensajes';
import { contieneDatoSensible, pedirConfirmacionMensaje, RESPUESTA_SENSIBLE } from '@/lib/agentes/guardian';
import { ErrorLLM } from '@/lib/agentes/llm';
import { supabaseServidor, type Contacto } from '@/lib/supabase';
import { registrarTurno, RESPUESTA_TOPE } from '@/lib/limite';

const ERROR_AMABLE: TurnoSalida = {
  estado: 'error',
  habla: 'Perdón, no le entendí bien. ¿Me lo repite con otras palabras?',
};

export async function POST(request: Request) {
  let entrada: TurnoEntrada;
  try {
    entrada = (await request.json()) as TurnoEntrada;
  } catch {
    return Response.json({ estado: 'error', habla: 'Perdón, no le entendí. ¿Me lo repite?' } satisfies TurnoSalida, {
      status: 400,
    });
  }

  if (!entrada?.sesionId || typeof entrada.sesionId !== 'string') {
    return Response.json(
      { estado: 'error', habla: 'Perdón, algo falló. Toque el botón otra vez.' } satisfies TurnoSalida,
      { status: 400 },
    );
  }

  // Sin llaves configuradas: respuestas de prueba.
  if (!flujoRealDisponible()) return Response.json(turnoMock(entrada));

  if (entrada.imagenBase64) {
    return Response.json({ estado: 'hablando', habla: RESPUESTA_NO_DISPONIBLE.documento } satisfies TurnoSalida);
  }

  const texto = (entrada.texto ?? '').trim().slice(0, 1000);
  if (!texto) {
    return Response.json({ estado: 'hablando', habla: 'No le escuché. Toque el botón y hábleme.' } satisfies TurnoSalida);
  }

  // El guardián revisa ANTES de mandar nada al modelo.
  if (contieneDatoSensible(texto)) return Response.json(RESPUESTA_SENSIBLE);

  try {
    // Tope de turnos por hora: se revisa justo antes de gastar en el modelo.
    const tope = await registrarTurno(entrada.sesionId.slice(0, 100));
    if (tope !== 'ok') return Response.json(RESPUESTA_TOPE[tope], { status: 429 });

    const categoria = await clasificar(texto);
    if (categoria !== 'mensaje') {
      return Response.json({ estado: 'hablando', habla: RESPUESTA_NO_DISPONIBLE[categoria] } satisfies TurnoSalida);
    }

    const { data: contactos, error } = await supabaseServidor()
      .from('contactos')
      .select('id, nombre, relacion, telegram_chat_id')
      .returns<Contacto[]>();
    if (error) {
      console.error('[turno] no se pudieron leer los contactos');
      return Response.json(ERROR_AMABLE);
    }

    const r = await prepararMensaje(texto, contactos ?? []);
    if (!r.ok) return Response.json({ estado: 'hablando', habla: r.habla } satisfies TurnoSalida);

    return Response.json(await pedirConfirmacionMensaje(entrada.sesionId, r.contacto, r.mensaje));
  } catch (e) {
    console.error(`[turno] ${e instanceof ErrorLLM ? `modelo: ${e.message}` : 'error inesperado'}`);
    return Response.json(ERROR_AMABLE);
  }
}
