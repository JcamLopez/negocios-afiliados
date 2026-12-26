import type {Palabra} from '../tipos.ts';

export type Bloque = {palabras: Palabra[]; inicio: number; fin: number};

const PAUSA_SEGUNDOS = 0.45;
const COLA_SEGUNDOS = 0.25;
const TERMINA_FRASE = /[.!?…]["»”)]?$/;
const TERMINA_COMA = /[,;:]$/;

/**
 * Agrupa las palabras de 2 en 2 o de 3 en 3, cortando en los signos de
 * puntuación y las pausas. Cada bloque dura hasta que empieza el siguiente,
 * salvo que haya un silencio.
 */
export const crearBloques = (palabras: Palabra[], maximo: number): Bloque[] => {
  // 1. Tramos que se leen seguidos.
  const tramos: Palabra[][] = [];
  let tramo: Palabra[] = [];
  palabras.forEach((palabra, i) => {
    tramo.push(palabra);
    const siguiente = palabras[i + 1];
    if (
      !siguiente ||
      TERMINA_FRASE.test(palabra.texto) ||
      (TERMINA_COMA.test(palabra.texto) && tramo.length > 1) ||
      siguiente.inicio - palabra.fin > PAUSA_SEGUNDOS
    ) {
      tramos.push(tramo);
      tramo = [];
    }
  });

  // 2. Cada tramo se reparte parejo, para no dejar una palabra suelta al final.
  const grupos = tramos.flatMap((t) => {
    const cantidad = Math.ceil(t.length / maximo);
    return Array.from({length: cantidad}, (_, i) =>
      t.slice(Math.round((i * t.length) / cantidad), Math.round(((i + 1) * t.length) / cantidad)),
    );
  });

  return grupos.map((grupo, i) => {
    const fin = grupo.at(-1)!.fin;
    const siguiente = grupos[i + 1]?.[0]?.inicio ?? Infinity;
    return {
      palabras: grupo,
      inicio: grupo[0]!.inicio,
      fin: siguiente - fin <= PAUSA_SEGUNDOS ? siguiente : fin + COLA_SEGUNDOS,
    };
  });
};
