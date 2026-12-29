// Cuándo empieza cada escena: reparto por duración y anclas por frase ("desde").
import {FPS} from '../src/diseno.ts';
import type {Palabra} from '../src/tipos.ts';
import {ErrorUsuario} from './comun.ts';

/** La escena entra un poco antes de la palabra: la transición queda centrada en ella. */
export const ADELANTO_FRAMES = 4;
const ESCENA_MINIMA = 0.5;

export type EscenaTiempo = {archivo: string | null; duracion: number | null; desde: string | null};

/**
 * Deja solo letras y números, en minúsculas y sin acentos (la ñ se conserva).
 * "10.000" y "10000" coinciden; "2,5" y "2.5" también, pero no con "25".
 */
export const normalizar = (texto: string) =>
  texto
    .normalize('NFC')
    .toLowerCase()
    .replace(/ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/(?<=\d)[.,](?=\d{3}(?!\d))/g, '')
    .replace(/(?<=\d),(?=\d)/g, '.')
    .replace(/[^\p{L}\p{N}.\u0001]|(?<!\d)\.|\.(?!\d)/gu, '')
    .replace(/\u0001/g, 'ñ');

/**
 * Índices [primera, última] de cada aparición de la frase. No importa cómo estén
 * separadas las palabras ("USB C" encuentra "USB-C"), pero la coincidencia tiene
 * que empezar y terminar en el borde de una palabra.
 */
export const buscarFrase = (palabras: Palabra[], frase: string): [number, number][] => {
  // La frase se normaliza palabra a palabra: así "15 W" y "15W" dan lo mismo.
  const buscada = frase.split(/\s+/).map(normalizar).join('');
  if (!buscada) return [];
  const limpias = palabras.map((p) => p.texto.split(/\s+/).map(normalizar).join(''));
  const apariciones: [number, number][] = [];
  limpias.forEach((primera, i) => {
    if (!primera) return;
    let unidas = '';
    for (let j = i; j < limpias.length && unidas.length < buscada.length; j++) {
      unidas += limpias[j];
      if (unidas === buscada) apariciones.push([i, j]);
    }
  });
  return apariciones;
};

type Ancla = {escena: number; frame: number; frase: string};

const resolverAnclas = (escenas: EscenaTiempo[], palabras: Palabra[], config: string): Ancla[] => {
  const anclas: Ancla[] = [];
  let ultimaPalabra = -1;
  const segundos = (i: number) => `${palabras[i]!.inicio.toFixed(2)} s`;

  escenas.forEach(({desde}, escena) => {
    if (desde === null) return;
    const campo = `${config}: escenas[${escena}].desde ("${desde}")`;
    if (escena === 0) {
      throw new ErrorUsuario(`${campo}: la primera escena siempre empieza en 0; quita "desde".`);
    }
    const todas = buscarFrase(palabras, desde);
    if (!todas.length) {
      throw new ErrorUsuario(
        `${campo}: la frase no aparece en subtitulos.json. Cópiala tal como está escrita allí.`,
      );
    }
    const posteriores = todas.filter(([primera]) => primera > ultimaPalabra);
    if (!posteriores.length) {
      const anterior = anclas.at(-1)!;
      throw new ErrorUsuario(
        `${campo}: anclas desordenadas. La frase (${todas.map(([p]) => segundos(p)).join(', ')}) se dice antes ` +
          `que la de escenas[${anterior.escena}] ("${anterior.frase}"). Las escenas deben seguir el orden de la voz.`,
      );
    }
    if (posteriores.length > 1) {
      throw new ErrorUsuario(
        `${campo}: frase ambigua, se dice en ${posteriores.map(([p]) => segundos(p)).join(' y ')}. ` +
          'Añade palabras hasta que sea única.',
      );
    }
    const [primera, ultima] = posteriores[0]!;
    ultimaPalabra = ultima;
    const frame = Math.max(0, Math.round(palabras[primera]!.inicio * FPS) - ADELANTO_FRAMES);
    anclas.push({escena, frame, frase: desde});
  });
  return anclas;
};

/** Reparte el video: respeta las duraciones fijas y divide el resto en partes iguales. */
const repartir = (duraciones: (number | null)[], total: number, config: string): number[] => {
  const fijo = duraciones.reduce<number>((suma, d) => suma + (d ?? 0), 0);
  const libres = duraciones.filter((d) => d === null).length;
  const cadaUna = libres ? (total - fijo) / libres : 0;
  if (libres ? cadaUna < ESCENA_MINIMA : fijo - (duraciones.at(-1) ?? 0) > total - ESCENA_MINIMA) {
    throw new ErrorUsuario(
      `Las duraciones fijas de ${config} no caben en el video (${total.toFixed(1)} s según voz.mp3).`,
    );
  }
  return duraciones.map((d) => d ?? cadaUna);
};

const acumular = (segundos: number[], desde: number) => {
  let acumulado = desde;
  return segundos.map((s) => {
    const inicio = Math.round(acumulado * FPS);
    acumulado += s;
    return inicio;
  });
};

/**
 * Frame en que empieza cada escena. Sin ningún "desde" es el reparto de siempre.
 * Con anclas, cada tramo entre dos puntos fijos (el inicio, las anclas y el final)
 * se reparte por separado: "duracion" fija se respeta y las null dividen el resto.
 */
export const calcularInicios = (
  escenas: EscenaTiempo[],
  palabras: Palabra[],
  total: number,
  config: string,
): number[] => {
  const anclas = resolverAnclas(escenas, palabras, config);
  if (!anclas.length) return acumular(repartir(escenas.map((e) => e.duracion), total, config), 0);

  const puntos = [{escena: 0, frame: 0, frase: ''}, ...anclas];
  return puntos.flatMap((punto, i) => {
    const siguiente = puntos[i + 1];
    const duraciones = escenas.slice(punto.escena, siguiente?.escena).map((e) => e.duracion);
    const inicio = punto.frame / FPS;
    const largo = (siguiente ? siguiente.frame / FPS : total) - inicio;
    const fijo = duraciones.reduce<number>((suma, d) => suma + (d ?? 0), 0);
    const libres = duraciones.filter((d) => d === null).length;
    const cadaUna = libres ? (largo - fijo) / libres : 0;

    let imposible: boolean;
    if (libres) imposible = cadaUna < ESCENA_MINIMA - 1e-9;
    // La última escena del video se estira hasta el final.
    else if (!siguiente) imposible = fijo - duraciones.at(-1)! > largo - ESCENA_MINIMA;
    // Entre dos anclas, sin escenas libres, las duraciones tienen que cuadrar (± 1 frame).
    else imposible = Math.abs(fijo - largo) > 1 / FPS + 1e-9;

    if (imposible) {
      const ultima = (siguiente?.escena ?? escenas.length) - 1;
      const hasta = siguiente
        ? `"${siguiente.frase}" (${(siguiente.frame / FPS).toFixed(2)} s)`
        : `el final (${total.toFixed(2)} s)`;
      throw new ErrorUsuario(
        `${config}: duraciones imposibles en escenas[${punto.escena}]${ultima > punto.escena ? ` a escenas[${ultima}]` : ''}. ` +
          `Desde ${inicio.toFixed(2)} s hasta ${hasta} hay ${largo.toFixed(2)} s; ` +
          `las duraciones fijas suman ${fijo.toFixed(2)} s y cada escena necesita al menos ${ESCENA_MINIMA} s. ` +
          'Ajusta "duracion" (null reparte el tiempo) o las frases "desde".',
      );
    }
    return acumular(duraciones.map((d) => d ?? cadaUna), inicio);
  });
};
