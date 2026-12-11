import 'server-only';
import type { TurnoSalida } from '@/lib/contrato';
import { topesTurnos } from '@/lib/entorno';
import { supabaseServidor } from '@/lib/supabase';

export type ResultadoTope = 'ok' | 'sesion' | 'global';

/**
 * Registra un turno si hay cupo en la última hora.
 * Si la base de datos falla, NIEGA el turno: preferimos no responder a gastar sin control.
 */
export async function registrarTurno(sesionId: string): Promise<ResultadoTope> {
  const { porSesion, global } = topesTurnos();
  const { data, error } = await supabaseServidor().rpc('registrar_turno', {
    p_sesion_id: sesionId,
    p_tope_sesion: porSesion,
    p_tope_global: global,
  });
  if (error || (data !== 'ok' && data !== 'sesion' && data !== 'global')) {
    console.error('[limite] no se pudo verificar el tope (¿se ejecutó la migración 0002?)');
    return 'global';
  }
  return data;
}

export const RESPUESTA_TOPE: Record<Exclude<ResultadoTope, 'ok'>, TurnoSalida> = {
  sesion: {
    estado: 'hablando',
    habla: 'Ya platicamos mucho por ahora. Descansemos un ratito y me vuelve a hablar más tarde.',
  },
  global: {
    estado: 'hablando',
    habla: 'Estoy muy ocupado en este momento. Por favor, inténtelo otra vez en un rato.',
  },
};
