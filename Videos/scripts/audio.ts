// Normalización del audio ya mezclado (voz + música) de un MP4 renderizado.
// El video se copia sin recodificar; voz.mp3 y subtitulos.json no se tocan.
import {ALL_FORMATS, FilePathSource, Input} from 'mediabunny';
import {ErrorUsuario, remotion} from './comun.ts';

export type Medicion = {
  /** Sonoridad integrada, LUFS. */
  lufs: number;
  /** Pico verdadero, dBTP. */
  pico: number;
  lra: number;
  umbral: number;
  desfase: number;
};

export type Objetivo = {lufs: number; picoMaximo: number};

/** Diferencia de sonoridad a partir de la cual se avisa (el objetivo es orientativo). */
const TOLERANCIA_LUFS = 1;
const INTENTOS = 3;

/** Lee el bloque JSON que loudnorm escribe al final de la salida de FFmpeg. */
export const leerMedicion = (salida: string): Medicion => {
  const bloque = salida.match(/\{[^{}]*"input_i"[^{}]*\}/g)?.at(-1);
  if (!bloque) throw new ErrorUsuario(`FFmpeg no devolvió la medición de audio:\n${salida.slice(-800)}`);
  const datos = JSON.parse(bloque) as Record<string, string>;
  const medicion = {
    lufs: Number(datos.input_i),
    pico: Number(datos.input_tp),
    lra: Number(datos.input_lra),
    umbral: Number(datos.input_thresh),
    desfase: Number(datos.target_offset),
  };
  if (!Object.values(medicion).every(Number.isFinite)) {
    throw new ErrorUsuario('No se puede medir el audio: parece estar en silencio.');
  }
  return medicion;
};

const ffmpeg = (args: string[]) => remotion(['ffmpeg', '-hide_banner', '-nostats', '-y', ...args], true);

export const medirAudio = async (archivo: string): Promise<Medicion> =>
  leerMedicion(
    await ffmpeg(['-i', archivo, '-map', '0:a:0', '-af', 'loudnorm=print_format=json', '-f', 'null', '-']),
  );

export const duracion = async (archivo: string): Promise<number> => {
  const input = new Input({source: new FilePathSource(archivo), formats: ALL_FORMATS});
  try {
    return await input.computeDuration();
  } finally {
    input.dispose();
  }
};

/**
 * Segunda pasada de loudnorm con los datos medidos. Si subir el volumen no cabe
 * bajo el pico máximo, loudnorm pasa solo a modo dinámico y limita los picos.
 * loudnorm trabaja a 192 kHz: se vuelve a 48 kHz.
 */
export const filtroLoudnorm = (m: Medicion, lufs: number, pico: number) =>
  `loudnorm=I=${lufs}:TP=${pico.toFixed(2)}:LRA=${Math.min(50, Math.max(11, m.lra))}` +
  `:measured_I=${m.lufs}:measured_TP=${m.pico}:measured_LRA=${m.lra}:measured_thresh=${m.umbral}` +
  `:offset=${m.desfase}:linear=true,aresample=48000`;

/** Escribe `salida` a partir de `entrada` y devuelve las mediciones del archivo real. */
export const normalizarAudio = async (entrada: string, salida: string, objetivo: Objetivo) => {
  const antes = await medirAudio(entrada);
  // Al recodificar, el último paquete de audio se declara entero: se recorta.
  const largo = (await duracion(entrada)).toFixed(6);
  // Margen inicial: al codificar en AAC los picos pueden subir unas décimas.
  let pico = objetivo.picoMaximo - 0.3;
  for (let intento = 1; ; intento++) {
    await ffmpeg([
      ...['-i', entrada, '-map', '0:v:0', '-map', '0:a:0', '-map_metadata', '0'],
      ...['-c:v', 'copy'],
      ...['-af', filtroLoudnorm(antes, objetivo.lufs, pico)],
      ...['-c:a', 'libfdk_aac', '-b:a', '320k', '-t', largo, '-movflags', '+faststart', salida],
    ]);
    const despues = await medirAudio(salida);
    const exceso = despues.pico - objetivo.picoMaximo;
    if (exceso <= 0) {
      const lejos = Math.abs(despues.lufs - objetivo.lufs) > TOLERANCIA_LUFS;
      return {antes, despues, lejos};
    }
    if (intento === INTENTOS) {
      throw new ErrorUsuario(
        `No se logró dejar el pico bajo ${objetivo.picoMaximo} dBTP (quedó en ${despues.pico}). No se exporta el video.`,
      );
    }
    pico -= exceso + 0.2;
  }
};
