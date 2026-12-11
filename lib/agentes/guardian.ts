import 'server-only';
import { z } from 'zod';
import type { ConfirmarEntrada, TurnoSalida } from '@/lib/contrato';
import { supabaseServidor, type Contacto } from '@/lib/supabase';
import { enviarTelegram } from '@/lib/telegram';
import { nombreParaHablar } from '@/lib/agentes/mensajes';

// ── Regla 1: nada de dinero ni datos sensibles ──────────────────────────────

const PALABRAS_SENSIBLES = [
  'tarjeta', 'contrasena', 'password', 'clave', 'nip', 'pin', 'cvv', 'cvc', 'clabe',
  'cuenta bancaria', 'numero de cuenta', 'banco', 'transferencia', 'transferir', 'deposito',
  'depositar', 'depositame', 'prestamo', 'dinero', 'curp', 'rfc', 'codigo de verificacion', 'token',
];
const RE_PALABRAS = new RegExp(`\\b(${PALABRAS_SENSIBLES.join('|')})\\b`, 'i');
const RE_NUMERO_LARGO = /\d(?:[\s-]?\d){7,}/; // 8+ dígitos: tarjetas, cuentas, CLABE, teléfonos

function normalizar(t: string) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function contieneDatoSensible(texto: string): boolean {
  const t = normalizar(texto);
  return RE_PALABRAS.test(t) || RE_NUMERO_LARGO.test(t);
}

export const RESPUESTA_SENSIBLE: TurnoSalida = {
  estado: 'hablando',
  habla:
    'Por su seguridad, yo no manejo dinero, contraseñas ni datos personales. Si lo necesita, llame a un familiar de confianza.',
};

// ── Regla 2: toda acción real se confirma antes ─────────────────────────────

const ERROR_AMABLE: TurnoSalida = {
  estado: 'error',
  habla: 'Perdón, algo falló de mi lado. ¿Lo intentamos otra vez en un momento?',
};

/** Guarda la acción pendiente y pide el "sí". */
export async function pedirConfirmacionMensaje(
  sesionId: string,
  contacto: Contacto,
  mensaje: string,
): Promise<TurnoSalida> {
  if (contieneDatoSensible(mensaje)) return RESPUESTA_SENSIBLE;

  const resumen = `Voy a mandarle a ${nombreParaHablar(contacto)}: "${mensaje}". ¿Lo mando?`;

  const { data, error } = await supabaseServidor()
    .from('confirmaciones_pendientes')
    .insert({ sesion_id: sesionId, tipo: 'mensaje', contacto_id: contacto.id, texto: mensaje, resumen })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[guardian] no se pudo guardar la confirmación');
    return ERROR_AMABLE;
  }

  return {
    estado: 'esperando_confirmacion',
    habla: resumen,
    confirmacion: { id: data.id as string, resumen },
  };
}

/** Ejecuta (o cancela) una acción pendiente. Solo envía si acepta === true. */
export async function resolverConfirmacion(entrada: ConfirmarEntrada): Promise<TurnoSalida> {
  if (!z.uuid().safeParse(entrada.confirmacionId).success) {
    return { estado: 'error', habla: 'No encontré nada pendiente. ¿Me lo pide otra vez?' };
  }

  const db = supabaseServidor();

  if (entrada.acepta !== true) {
    await db
      .from('confirmaciones_pendientes')
      .update({ estado: 'cancelada', resuelta_en: new Date().toISOString() })
      .eq('id', entrada.confirmacionId)
      .eq('sesion_id', entrada.sesionId)
      .eq('estado', 'pendiente');
    return { estado: 'listo', habla: 'Está bien, no lo mando.' };
  }

  // "Apartar" la confirmación de forma atómica: solo una petición puede pasarla
  // de 'pendiente' a 'procesando'. Así un doble toque no manda el mensaje dos veces.
  const { data: pendiente, error } = await db
    .from('confirmaciones_pendientes')
    .update({ estado: 'procesando' })
    .eq('id', entrada.confirmacionId)
    .eq('sesion_id', entrada.sesionId)
    .eq('estado', 'pendiente')
    .gt('expira_en', new Date().toISOString())
    .select('id, texto, contacto_id')
    .maybeSingle();

  if (error) {
    console.error('[guardian] error al leer la confirmación');
    return ERROR_AMABLE;
  }
  if (!pendiente) {
    return {
      estado: 'error',
      habla: 'Esa petición ya no está vigente. ¿Me la pide otra vez?',
    };
  }

  const { data: contacto } = await db
    .from('contactos')
    .select('id, nombre, relacion, telegram_chat_id')
    .eq('id', pendiente.contacto_id)
    .maybeSingle<Contacto>();

  const marcar = (estado: 'enviada' | 'error') =>
    db
      .from('confirmaciones_pendientes')
      .update({ estado, resuelta_en: new Date().toISOString() })
      .eq('id', pendiente.id);

  const enviado =
    contacto != null &&
    (await enviarTelegram(contacto.telegram_chat_id, `${pendiente.texto}\n\n— Enviado con Netio`));

  if (!contacto || !enviado) {
    await marcar('error');
    return {
      estado: 'error',
      habla: 'Perdón, no pude mandar el mensaje. ¿Lo intentamos otra vez en un momento?',
    };
  }

  await marcar('enviada');

  const quien = nombreParaHablar(contacto);
  const detalle = `Mensaje a ${quien}: "${pendiente.texto}"`;
  const { error: errorActividad } = await db
    .from('actividad')
    .insert({ sesion_id: entrada.sesionId, tipo: 'mensaje', detalle, contacto_id: contacto.id });
  if (errorActividad) console.error('[guardian] no se pudo registrar la actividad');

  return {
    estado: 'listo',
    habla: `Listo, ya le mandé el mensaje a ${quien}.`,
    hecho: [{ tipo: 'mensaje', detalle }],
  };
}
