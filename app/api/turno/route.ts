import type { TurnoEntrada, TurnoSalida } from '@/lib/contrato';

// MOCK: respuestas fijas, sin modelo todavía.
export async function POST(request: Request) {
  let entrada: TurnoEntrada;
  try {
    entrada = (await request.json()) as TurnoEntrada;
  } catch {
    return Response.json(
      { estado: 'error', habla: 'Perdón, no le entendí. ¿Me lo repite?' } satisfies TurnoSalida,
      { status: 400 },
    );
  }

  if (!entrada?.sesionId) {
    return Response.json(
      { estado: 'error', habla: 'Perdón, algo falló. Toque el botón otra vez.' } satisfies TurnoSalida,
      { status: 400 },
    );
  }

  const texto = (entrada.texto ?? '').toLowerCase();

  let salida: TurnoSalida;
  if (entrada.imagenBase64) {
    salida = {
      estado: 'hablando',
      habla:
        'Es un recibo de la luz. Dice que debe pagar antes del 20 de diciembre. No necesita hacer nada hoy.',
      hecho: [{ tipo: 'explicacion', detalle: 'Recibo de luz, vence el 20 de diciembre.' }],
    };
  } else if (texto.includes('mensaje')) {
    salida = {
      estado: 'esperando_confirmacion',
      habla: '¿Le mando a Ana el mensaje: "Llego a las cinco"? Diga sí o no.',
      confirmacion: { id: 'conf-demo-1', resumen: 'Mandar a Ana: "Llego a las cinco"' },
    };
  } else {
    salida = {
      estado: 'hablando',
      habla: 'Con gusto le ayudo. Puedo mandar mensajes, ponerle recordatorios o explicarle un papel con una foto.',
    };
  }

  return Response.json(salida);
}
