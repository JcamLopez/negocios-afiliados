import path from 'node:path';
import {ErrorUsuario, leerJson, type Rutas} from './comun.ts';

export type Config = {
  producto: string;
  escenas: {archivo: string; duracion: number | null; desde: string | null}[];
  musica: {archivo: string | null; volumen: number};
  subtitulos: {palabrasPorBloque: number; mayusculas: boolean; vocabulario: string[]};
  audio: {normalizar: boolean; lufs: number; picoMaximo: number};
};

const CAMPOS = {
  config: ['producto', 'escenas', 'musica', 'subtitulos', 'audio'],
  escena: ['archivo', 'duracion', 'desde'],
  musica: ['archivo', 'volumen'],
  subtitulos: ['palabrasPorBloque', 'mayusculas', 'vocabulario'],
  audio: ['normalizar', 'lufs', 'picoMaximo'],
};

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Rutas de los campos que nadie va a leer, casi siempre por estar mal escritos. */
export const camposDesconocidos = (datos: unknown): string[] => {
  const sobran = (v: unknown, campos: string[], prefijo: string) =>
    esObjeto(v) ? Object.keys(v).filter((k) => !campos.includes(k)).map((k) => prefijo + k) : [];
  if (!esObjeto(datos)) return [];
  const escenas = Array.isArray(datos.escenas) ? datos.escenas : [];
  return [
    ...sobran(datos, CAMPOS.config, ''),
    ...escenas.flatMap((e, i) => sobran(e, CAMPOS.escena, `escenas[${i}].`)),
    ...sobran(datos.musica, CAMPOS.musica, 'musica.'),
    ...sobran(datos.subtitulos, CAMPOS.subtitulos, 'subtitulos.'),
    ...sobran(datos.audio, CAMPOS.audio, 'audio.'),
  ];
};

export const leerConfig = (rutas: Rutas): Config => {
  const falla = (mensaje: string): never => {
    throw new ErrorUsuario(`proyectos/${rutas.slug}/${path.basename(rutas.config)}: ${mensaje}`);
  };
  const objeto = (v: unknown, campo: string) =>
    esObjeto(v) ? v : falla(`"${campo}" debe ser un objeto { }`);

  const datos = objeto(leerJson(rutas.config), 'config');
  for (const campo of camposDesconocidos(datos)) {
    console.warn(
      `⚠ proyectos/${rutas.slug}/${path.basename(rutas.config)}: campo desconocido "${campo}" (se ignora)`,
    );
  }
  const musica = objeto(datos.musica ?? {}, 'musica');
  const subtitulos = objeto(datos.subtitulos ?? {}, 'subtitulos');
  const audio = objeto(datos.audio ?? {}, 'audio');

  if (typeof datos.producto !== 'string' || !datos.producto.trim()) {
    return falla('"producto" debe ser el nombre del producto');
  }
  if (!Array.isArray(datos.escenas) || datos.escenas.length === 0) {
    return falla('"escenas" debe ser una lista con al menos una escena');
  }

  const escenas = datos.escenas.map((valor: unknown, i) => {
    const escena = objeto(valor, `escenas[${i}]`);
    const archivo = escena.archivo;
    if (typeof archivo !== 'string' || !archivo || /[\\/]/.test(archivo)) {
      return falla(`escenas[${i}].archivo debe ser un nombre dentro de assets/, sin carpetas`);
    }
    const duracion = escena.duracion ?? null;
    if (duracion !== null && (typeof duracion !== 'number' || duracion < 0.5)) {
      return falla(`escenas[${i}].duracion debe ser null o un número de segundos desde 0.5`);
    }
    const desde = escena.desde ?? null;
    if (desde !== null && (typeof desde !== 'string' || !/[\p{L}\p{N}]/u.test(desde))) {
      return falla(`escenas[${i}].desde debe ser una frase que se diga en la voz`);
    }
    return {archivo, duracion, desde};
  });

  const pista = musica.archivo || null;
  if (
    pista !== null &&
    (typeof pista !== 'string' ||
      pista.includes('..') ||
      !(pista.startsWith('musica/') || pista === 'assets/musica.mp3'))
  ) {
    return falla('musica.archivo debe ser null, "musica/<pista>.mp3" o "assets/musica.mp3"');
  }
  const volumen = musica.volumen ?? 0.11;
  if (typeof volumen !== 'number' || volumen < 0.1 || volumen > 0.12) {
    return falla('musica.volumen debe estar entre 0.10 y 0.12');
  }

  const palabrasPorBloque = subtitulos.palabrasPorBloque ?? 3;
  if (palabrasPorBloque !== 2 && palabrasPorBloque !== 3) {
    return falla('subtitulos.palabrasPorBloque debe ser 2 o 3');
  }
  const mayusculas = subtitulos.mayusculas ?? true;
  if (typeof mayusculas !== 'boolean') return falla('subtitulos.mayusculas debe ser true o false');
  const vocabulario = subtitulos.vocabulario ?? [];
  if (!Array.isArray(vocabulario) || !vocabulario.every((v) => typeof v === 'string')) {
    return falla('subtitulos.vocabulario debe ser una lista de textos');
  }

  const normalizar = audio.normalizar ?? false;
  if (typeof normalizar !== 'boolean') return falla('audio.normalizar debe ser true o false');
  const lufs = audio.lufs ?? -14;
  if (typeof lufs !== 'number' || lufs < -24 || lufs > -10) {
    return falla('audio.lufs debe ser un número entre -24 y -10');
  }
  const picoMaximo = audio.picoMaximo ?? -1.5;
  if (typeof picoMaximo !== 'number' || picoMaximo < -8 || picoMaximo > -1.5) {
    return falla('audio.picoMaximo debe ser un número entre -8 y -1.5');
  }

  return {
    producto: datos.producto.trim(),
    escenas,
    musica: {archivo: pista, volumen},
    subtitulos: {palabrasPorBloque, mayusculas, vocabulario},
    audio: {normalizar, lufs, picoMaximo},
  };
};
