// Dónde se dibuja un medio a pantalla completa para que su área importante quede
// dentro de la zona segura, sin deformarlo. No usa el navegador: se prueba desde pruebas/.
import {ALTO, ANCHO, ZOOM_FINAL} from '../diseno.ts';

/** Área que no puede recortarse ni taparse, en proporciones (0 a 1) del medio original. */
export type Encuadre = {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  /**
   * Color del fondo de la foto. Con él, el medio puede quedar más pequeño que la
   * pantalla y el hueco se rellena; sin él tiene que cubrirla entera.
   */
  fondo: string | null;
};

export type Rect = {x: number; y: number; ancho: number; alto: number};

/** Posición del medio en la pantalla, en píxeles. */
export type Marco = {
  izquierda: number;
  arriba: number;
  ancho: number;
  alto: number;
  /** Centro del área importante: desde ahí crece el zoom. */
  centroX: number;
  centroY: number;
  fondo: string | null;
};

const TOLERANCIA = 1e-6;

/** Devuelve null si no hay forma segura de encuadrar el medio. */
export const calcularMarco = (
  medio: {ancho: number; alto: number},
  encuadre: Encuadre,
  zona: Rect,
): Marco | null => {
  const cubre = Math.max(ANCHO / medio.ancho, ALTO / medio.alto);
  // Mayor escala con la que el área, ya con el zoom final, cabe en la zona.
  const cabe = Math.min(
    zona.ancho / (encuadre.ancho * medio.ancho * ZOOM_FINAL),
    zona.alto / (encuadre.alto * medio.alto * ZOOM_FINAL),
  );
  if (encuadre.fondo === null && cubre > cabe + TOLERANCIA) return null;
  const escala = encuadre.fondo === null ? cubre : Math.min(cubre, cabe);
  const ancho = medio.ancho * escala;
  const alto = medio.alto * escala;

  // En cada eje: dónde poner el centro del área en la pantalla.
  const situar = (
    pantalla: number,
    tamano: number,
    centro: number,
    mitad: number,
    inicio: number,
    largo: number,
  ): number | null => {
    let minimo = inicio + mitad;
    let maximo = inicio + largo - mitad;
    if (tamano >= pantalla - TOLERANCIA) {
      // Sin bordes vacíos, mientras no saque el área de la zona segura.
      const min = Math.max(minimo, pantalla - tamano + centro);
      const max = Math.min(maximo, centro);
      if (min <= max + TOLERANCIA) [minimo, maximo] = [min, max];
      else if (encuadre.fondo === null) return null;
    }
    return Math.min(maximo, Math.max(minimo, inicio + largo / 2));
  };

  const dentroX = (encuadre.x + encuadre.ancho / 2) * ancho;
  const dentroY = (encuadre.y + encuadre.alto / 2) * alto;
  const centroX = situar(ANCHO, ancho, dentroX, (encuadre.ancho * ancho * ZOOM_FINAL) / 2, zona.x, zona.ancho);
  const centroY = situar(ALTO, alto, dentroY, (encuadre.alto * alto * ZOOM_FINAL) / 2, zona.y, zona.alto);
  if (centroX === null || centroY === null) return null;

  return {
    izquierda: centroX - dentroX,
    arriba: centroY - dentroY,
    ancho,
    alto,
    centroX,
    centroY,
    fondo: encuadre.fondo,
  };
};
