'use client';

// Página de PRUEBA de la persona mayor. El diseño final lo hace UI/UX.
import { useState } from 'react';
import type { TurnoSalida } from '@/lib/contrato';

export default function Home() {
  const [salida, setSalida] = useState<TurnoSalida | null>(null);

  async function probar() {
    const res = await fetch('/api/turno', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sesionId: 'demo', texto: 'quiero mandar un mensaje' }),
    });
    setSalida(await res.json());
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 p-8 text-center">
      <h1 className="text-5xl font-bold">Netio</h1>
      <button
        onClick={probar}
        className="h-64 w-64 rounded-full bg-emerald-600 text-3xl font-bold text-white shadow-xl active:scale-95"
      >
        Toque y hable
      </button>
      {salida && <p className="max-w-xl text-3xl">{salida.habla}</p>}
    </main>
  );
}
