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

Si faltan variables de entorno, las rutas devuelven respuestas de prueba fijas (mocks), útiles para diseñar la UI.

## Configurar la habilidad de mensajes
1. En Supabase > SQL Editor ejecuta, en orden, `supabase/migrations/0001_mensajes.sql` y `0002_tope_turnos.sql`.
2. Crea un bot con @BotFather y pon el token en `TELEGRAM_BOT_TOKEN`.
3. El familiar abre el bot y le manda cualquier mensaje; obtén su `chat_id` en `https://api.telegram.org/bot<TOKEN>/getUpdates`.
4. Inserta el contacto: `insert into contactos (nombre, relacion, telegram_chat_id) values ('Ana', 'hija', '123456789');`
5. Llena `.env.local` (local) y las variables de entorno en Vercel.

## Modelos (dos niveles)
| Variable | Quién la usa | Sugerencia |
|---|---|---|
| `OPENROUTER_MODEL_RAPIDO` | recepcionista (clasificar) | un modelo barato y rápido |
| `OPENROUTER_MODEL_FUERTE` | especialistas (mensajes, documentos, respuestas habladas) | un Claude Sonnet |
| `OPENROUTER_MODEL` | respaldo si falta alguno de los dos | — |

Si no hay llave o algún nivel se queda sin modelo, la API usa mocks.

## Tope de turnos (demo pública)
Para que nadie gaste el presupuesto con el enlace público, cada turno que llega al modelo se cuenta en Supabase:
máximo **40 por sesión por hora** y **300 en total por hora** (ajustables con `NETIO_TOPE_SESION_HORA` y `NETIO_TOPE_GLOBAL_HORA`).
Al pasarse, `/api/turno` responde 429 con una frase amable en `habla`. Si no se puede verificar el tope, el turno se niega.
