import type { NextRequest } from 'next/server';
import type { Aviso } from '@/lib/contrato';

// MOCK: sin avisos pendientes todavía.
export async function GET(request: NextRequest) {
  const sesionId = request.nextUrl.searchParams.get('sesionId');
  if (!sesionId) {
    return Response.json({ error: 'Falta sesionId' }, { status: 400 });
  }
  const avisos: Aviso[] = [];
  return Response.json(avisos);
}
