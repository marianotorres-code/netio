import type { ConfirmarEntrada, TurnoSalida } from '@/lib/contrato';
import { flujoRealDisponible } from '@/lib/entorno';
import { confirmarMock } from '@/lib/mock';
import { resolverConfirmacion } from '@/lib/agentes/guardian';

const ERROR_ENTRADA: TurnoSalida = { estado: 'error', habla: 'Perdón, algo falló. ¿Lo intentamos otra vez?' };

export async function POST(request: Request) {
  let entrada: ConfirmarEntrada;
  try {
    entrada = (await request.json()) as ConfirmarEntrada;
  } catch {
    return Response.json(ERROR_ENTRADA, { status: 400 });
  }

  if (
    typeof entrada?.sesionId !== 'string' ||
    typeof entrada?.confirmacionId !== 'string' ||
    !entrada.sesionId ||
    !entrada.confirmacionId
  ) {
    return Response.json(ERROR_ENTRADA, { status: 400 });
  }

  if (!flujoRealDisponible()) return Response.json(confirmarMock(entrada));

  try {
    return Response.json(await resolverConfirmacion(entrada));
  } catch {
    console.error('[confirmar] error inesperado');
    return Response.json({
      estado: 'error',
      habla: 'Perdón, algo falló de mi lado. ¿Lo intentamos otra vez en un momento?',
    } satisfies TurnoSalida);
  }
}
