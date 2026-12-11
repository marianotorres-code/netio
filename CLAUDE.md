# Netio: contexto para agentes de código

@AGENTS.md

## Producto
Netio es un asistente por voz para adultos mayores que no saben de tecnología.
- La persona toca un botón enorme y habla.
- Un agente **recepcionista** entiende y reparte la tarea a **especialistas**: mensajes, recordatorios, documentos por foto y búsqueda.
- Un **guardián de confianza** pide confirmación antes de cualquier acción real (enviar, agendar…).
- La familia recibe un resumen corto (por Telegram, más adelante).
- **Nunca** maneja dinero ni datos sensibles (bancos, contraseñas, tarjetas, CURP, NIP…). Si se lo piden, se niega con amabilidad y sugiere llamar a un familiar.

Hackathon: cierra el **sábado 12 de diciembre de 2026 a las 12:00 (hora de México)**.
Entrega: repo público, video de 2 minutos y una descripción (qué problema resuelve, cómo se usa, cómo usamos agentes de IA).

## Equipo
- Mariano: backend y agentes (`app/api/`, `lib/`).
- Compañero: UI/UX (`app/page.tsx`, `app/familia/`, componentes).
- El punto de unión es `lib/contrato.ts`. **No cambies el contrato sin avisar a los dos.**

## Stack
- Next.js (App Router, TypeScript, Tailwind) desplegado en Vercel.
- Supabase (Postgres).
- LLM vía OpenRouter (API compatible con OpenAI, base URL `https://openrouter.ai/api/v1`).
  Llave en `OPENROUTER_API_KEY`. Dos niveles de modelo: `OPENROUTER_MODEL_RAPIDO` (recepcionista) y
  `OPENROUTER_MODEL_FUERTE` (especialistas y respuestas habladas); `OPENROUTER_MODEL` es el respaldo.
  Toda llamada a `pedirJSON` declara su `nivel`. **Nada hardcodeado** (ni llave ni id de modelo).
- Voz: reconocimiento y síntesis del navegador (Chrome, Web Speech API) en el frontend. El backend solo recibe y devuelve texto (y, si acaso, una imagen en base64).
- Avisos a la familia por Telegram (después).

## Estructura
```
app/page.tsx              pantalla de la persona mayor
app/familia/page.tsx      panel familiar
app/api/turno/            POST TurnoEntrada -> TurnoSalida
app/api/confirmar/        POST ConfirmarEntrada -> TurnoSalida
app/api/avisos/           GET ?sesionId=... -> Aviso[]
lib/contrato.ts           tipos compartidos front/back
lib/agentes/              llm (OpenRouter+zod), recepcionista, mensajes, guardián
lib/entorno.ts            lee env; si falta algo -> mocks (lib/mock.ts)
lib/supabase.ts           cliente service role (solo servidor)
lib/telegram.ts           envío por Bot API
lib/limite.ts             tope de turnos por hora (sesión y global) vía Supabase
supabase/migrations/      SQL que se ejecuta a mano en el SQL Editor
```

## Flujo de mensajes (paso 3)
`/api/turno`: guardián filtra datos sensibles -> recepcionista clasifica (mensaje|recordatorio|documento|busqueda|charla)
-> especialista de mensajes elige contacto de la BD y redacta -> guardián guarda en `confirmaciones_pendientes` y responde `esperando_confirmacion`.
`/api/confirmar`: con `acepta: true` pasa la fila de `pendiente` a `procesando` (atómico, evita doble envío), envía por Telegram, registra en `actividad` y responde `listo`.
Si el modelo responde algo inválido: mensaje amable de error, nunca datos inventados.
Antes de la primera llamada al modelo, `/api/turno` registra el turno con `registrar_turno` (40/sesión/h, 300/h global); si falla la BD, se niega (429).
Todo módulo con secretos importa `server-only`.

## Reglas de seguridad (obligatorias)
1. `.gitignore` excluye `.env*`; solo `.env.example` se sube, y **solo con nombres de variables, sin valores**.
2. Ninguna llave en el repo, en el código, en logs ni impresa en consola. No hagas `console.log(process.env...)`.
3. Los secretos viven solo en `.env.local` (local) y en las variables de entorno de Vercel.
4. Las variables secretas nunca llevan prefijo `NEXT_PUBLIC_` y solo se leen en código de servidor (`app/api/`, `lib/`).
5. Toda acción real (enviar mensaje, crear recordatorio, avisar a alguien) pasa por el guardián y requiere `acepta: true` en `/api/confirmar`.
6. Nada de dinero ni datos sensibles.

## Forma de trabajar
- No hacer commit ni push sin aprobación de Mariano.
- Explicar cada paso en lenguaje simple y cómo se probó.
- Respuestas al usuario final (`habla`): frases cortas, cálidas, en español de México, sin tecnicismos.
