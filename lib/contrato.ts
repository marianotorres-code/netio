// Contrato compartido entre frontend (UI) y backend (agentes).
// No cambiar sin avisar a los dos.

export type Estado =
  | 'escuchando'
  | 'pensando'
  | 'hablando'
  | 'esperando_confirmacion'
  | 'listo'
  | 'error';

/** Lo que el frontend manda en cada turno: texto reconocido por voz y/o una foto. */
export interface TurnoEntrada {
  sesionId: string;
  texto?: string;
  /** Imagen en base64 (sin o con prefijo data:image/...;base64,). */
  imagenBase64?: string;
}

export type TipoHecho = 'mensaje' | 'recordatorio' | 'explicacion';

export interface Hecho {
  tipo: TipoHecho;
  detalle: string;
}

export interface Confirmacion {
  id: string;
  /** Frase corta que se lee en voz alta: "¿Le mando a Ana: 'llego a las 5'?" */
  resumen: string;
}

/** Lo que el backend responde. `habla` es lo que el navegador debe decir en voz alta. */
export interface TurnoSalida {
  estado: Estado;
  habla: string;
  confirmacion?: Confirmacion;
  hecho?: Hecho[];
}

export interface ConfirmarEntrada {
  sesionId: string;
  confirmacionId: string;
  acepta: boolean;
}

/** Aviso pendiente para leer en voz alta (p. ej. un recordatorio que ya toca). */
export interface Aviso {
  habla: string;
}
