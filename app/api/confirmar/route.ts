import type { ConfirmarEntrada, TurnoSalida } from '@/lib/contrato';

// MOCK: respuesta fija, sin modelo ni envío real todavía.
export async function POST(request: Request) {
  let entrada: ConfirmarEntrada;
  try {
    entrada = (await request.json()) as ConfirmarEntrada;
  } catch {
    return Response.json(
      { estado: 'error', habla: 'Perdón, algo falló. ¿Lo intentamos otra vez?' } satisfies TurnoSalida,
      { status: 400 },
    );
  }

  if (!entrada?.sesionId || !entrada?.confirmacionId) {
    return Response.json(
      { estado: 'error', habla: 'Perdón, algo falló. ¿Lo intentamos otra vez?' } satisfies TurnoSalida,
      { status: 400 },
    );
  }

  if (!entrada.acepta) {
    return Response.json({ estado: 'listo', habla: 'Está bien, no lo mando.' } satisfies TurnoSalida);
  }

  const salida: TurnoSalida = {
    estado: 'listo',
    habla: 'Listo, ya le mandé el mensaje a Ana.',
    hecho: [{ tipo: 'mensaje', detalle: 'Mensaje a Ana: "Llego a las cinco"' }],
  };
  return Response.json(salida);
}
