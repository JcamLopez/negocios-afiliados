// Qué parte de un clip se reproduce y cuántas veces. Se prueba desde pruebas/.

export type ClipCorto = 'repetir' | 'congelar';

export const planClip = (
  duracionClip: number,
  inicioClip: number,
  framesEscena: number,
  fps: number,
) => {
  /** Primer frame del clip que se muestra. */
  const inicio = Math.round(inicioClip * fps);
  /** Frames disponibles desde ahí hasta el final del archivo. */
  const largo = Math.max(1, Math.floor(duracionClip * fps) - inicio);
  return {inicio, largo, veces: Math.ceil(framesEscena / largo)};
};
