export const ANCHO = 1080;
export const ALTO = 1920;
export const FPS = 30;

/** Márgenes que tapa la interfaz de TikTok / Reels / Shorts. */
export const MARGEN = {superior: 0.12, inferior: 0.22, derecho: 0.15};

const arriba = Math.ceil(ALTO * MARGEN.superior);
const abajo = Math.floor(ALTO * (1 - MARGEN.inferior));
const lateral = Math.ceil(ANCHO * MARGEN.derecho);

/**
 * Área donde puede ir texto y producto. El margen izquierdo iguala al derecho
 * para que todo quede centrado en la pantalla.
 */
export const SEGURA = {
  x: lateral,
  y: arriba,
  ancho: ANCHO - lateral * 2,
  alto: abajo - arriba,
};

export const BARRA_ALTO = 8;
export const SUBTITULOS_ALTO = 250;
const SEPARACION = 28;

/** Hueco de la tarjeta: entre la barra de progreso y los subtítulos. */
export const ZONA_TARJETA = {
  x: SEGURA.x,
  y: SEGURA.y + BARRA_ALTO + SEPARACION,
  ancho: SEGURA.ancho,
  alto: SEGURA.alto - BARRA_ALTO - SUBTITULOS_ALTO - SEPARACION * 2,
};

export const ZONA_SUBTITULOS = {
  x: SEGURA.x,
  y: SEGURA.y + SEGURA.alto - SUBTITULOS_ALTO,
  ancho: SEGURA.ancho,
  alto: SUBTITULOS_ALTO,
};

export const ZOOM_FINAL = 1.08;
export const FRAMES_TRANSICION = 8;
export const AMARILLO = '#FFD700';
export const FUENTE = 'Montserrat';
