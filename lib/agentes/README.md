# lib/agentes

Aquí vivirán los agentes (aún no implementados; las rutas usan respuestas de prueba):

- `recepcionista.ts`: entiende el texto y elige especialista.
- `especialistas/`: mensajes, recordatorios, documentos (foto), búsqueda.
- `guardian.ts`: convierte toda acción real en una `Confirmacion` y solo la ejecuta con `acepta: true`. Bloquea dinero y datos sensibles.
- `llm.ts`: cliente OpenRouter (lee `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` del entorno; nunca los imprime).
