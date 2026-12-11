// Respuestas falsas fijas. Se usan cuando faltan variables de entorno,
// para que la UI pueda trabajar sin llaves.
import type { ConfirmarEntrada, TurnoEntrada, TurnoSalida } from '@/lib/contrato';

export function turnoMock(entrada: TurnoEntrada): TurnoSalida {
  const texto = (entrada.texto ?? '').toLowerCase();

  if (entrada.imagenBase64) {
    return {
      estado: 'hablando',
      habla:
        'Es un recibo de la luz. Dice que debe pagar antes del 20 de diciembre. No necesita hacer nada hoy.',
      hecho: [{ tipo: 'explicacion', detalle: 'Recibo de luz, vence el 20 de diciembre.' }],
    };
  }
  if (texto.includes('mensaje')) {
    return {
      estado: 'esperando_confirmacion',
      habla: '¿Le mando a Ana el mensaje: "Llego a las cinco"? Diga sí o no.',
      confirmacion: { id: 'conf-demo-1', resumen: 'Mandar a Ana: "Llego a las cinco"' },
    };
  }
  return {
    estado: 'hablando',
    habla: 'Con gusto le ayudo. Puedo mandar mensajes, ponerle recordatorios o explicarle un papel con una foto.',
  };
}

export function confirmarMock(entrada: ConfirmarEntrada): TurnoSalida {
  if (!entrada.acepta) {
    return { estado: 'listo', habla: 'Está bien, no lo mando.' };
  }
  return {
    estado: 'listo',
    habla: 'Listo, ya le mandé el mensaje a Ana.',
    hecho: [{ tipo: 'mensaje', detalle: 'Mensaje a Ana: "Llego a las cinco"' }],
  };
}
