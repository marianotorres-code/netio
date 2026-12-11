# Netio

Asistente por voz para adultos mayores que no saben de tecnología. Tocas un botón enorme, hablas, y Netio te ayuda a mandar mensajes, poner recordatorios, entender documentos con una foto o buscar algo. Antes de hacer cualquier cosa real te pide confirmación, y tu familia recibe un resumen corto. Nunca maneja dinero ni datos sensibles.

## Cómo funciona (agentes de IA)
- **Recepcionista**: entiende lo que dijo la persona y decide qué especialista lo atiende.
- **Especialistas**: mensajes, recordatorios, documentos por foto y búsqueda.
- **Guardián de confianza**: revisa toda acción real y pide un "sí" antes de ejecutarla.

## Stack
Next.js (App Router, TypeScript, Tailwind) en Vercel · Supabase · LLM vía OpenRouter · voz del navegador (Chrome).

## Correr en local
```bash
npm install
cp .env.example .env.local   # llena los valores en .env.local (nunca se sube)
npm run dev                  # http://localhost:3000
```

## API (contrato en `lib/contrato.ts`)
| Método | Ruta | Entrada | Salida |
|---|---|---|---|
| POST | `/api/turno` | `TurnoEntrada` | `TurnoSalida` |
| POST | `/api/confirmar` | `ConfirmarEntrada` | `TurnoSalida` |
| GET | `/api/avisos?sesionId=...` | — | `Aviso[]` |

Por ahora las rutas devuelven respuestas de prueba fijas (sin modelo).
