import path from 'node:path';
import type {ClipCorto} from '../src/componentes/clip.ts';
import type {Encuadre} from '../src/componentes/encuadre.ts';
import type {Composicion} from '../src/tipos.ts';
import {ErrorUsuario, leerJson, type Rutas} from './comun.ts';

export type EscenaConfig = {
  /** null solo en un "cierre" sin foto. */
  archivo: string | null;
  duracion: number | null;
  desde: string | null;
  composicion: Composicion;
  titular: string | null;
  encuadre: Encuadre | null;
  inicioClip: number | null;
  clipCorto: ClipCorto;
};

const COMPOSICIONES: Composicion[] = ['tarjeta', 'completa', 'titular', 'cierre'];
export const TITULAR_MAXIMO = 60;
export const PALABRA_MAXIMA = 20;

export type Config = {
  producto: string;
  escenas: EscenaConfig[];
  musica: {archivo: string | null; volumen: number};
  subtitulos: {palabrasPorBloque: number; mayusculas: boolean; vocabulario: string[]};
  audio: {normalizar: boolean; lufs: number; picoMaximo: number};
};

const CAMPOS = {
  config: ['producto', 'escenas', 'musica', 'subtitulos', 'audio'],
  escena: ['archivo', 'duracion', 'desde', 'composicion', 'titular', 'encuadre', 'inicioClip', 'clipCorto'],
  encuadre: ['x', 'y', 'ancho', 'alto', 'fondo'],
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
    ...escenas.flatMap((e, i) => [
      ...sobran(e, CAMPOS.escena, `escenas[${i}].`),
      ...sobran(esObjeto(e) ? e.encuadre : null, CAMPOS.encuadre, `escenas[${i}].encuadre.`),
    ]),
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
    const composicion = (escena.composicion ?? 'tarjeta') as Composicion;
    if (!COMPOSICIONES.includes(composicion)) {
      return falla(`escenas[${i}].composicion debe ser ${COMPOSICIONES.map((c) => `"${c}"`).join(', ')}`);
    }
    const archivo = escena.archivo ?? null;
    if (
      !(archivo === null && composicion === 'cierre') &&
      (typeof archivo !== 'string' || !archivo || /[\\/]/.test(archivo))
    ) {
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

    const titular = escena.titular ?? null;
    if (titular !== null) {
      if (composicion !== 'titular' && composicion !== 'completa') {
        return falla(`escenas[${i}].titular solo se muestra con "composicion": "titular" o "completa"`);
      }
      if (typeof titular !== 'string' || !titular.trim()) {
        return falla(`escenas[${i}].titular debe ser un texto`);
      }
      const palabra = titular.split(/\s+/).find((p) => p.length > PALABRA_MAXIMA);
      if (titular.trim().length > TITULAR_MAXIMO || palabra) {
        return falla(
          `escenas[${i}].titular es demasiado largo: máximo ${TITULAR_MAXIMO} caracteres y ` +
            `${PALABRA_MAXIMA} por palabra`,
        );
      }
    } else if (composicion === 'titular') {
      return falla(`escenas[${i}].titular es obligatorio en la composición "titular"`);
    }

    let encuadre: Encuadre | null = null;
    if (escena.encuadre !== undefined && escena.encuadre !== null) {
      if (composicion !== 'completa') {
        return falla(`escenas[${i}].encuadre solo se usa con "composicion": "completa"`);
      }
      const e = objeto(escena.encuadre, `escenas[${i}].encuadre`);
      const {x, y, ancho, alto} = e;
      const proporcion = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1;
      if (
        !proporcion(x) || !proporcion(y) || !proporcion(ancho) || !proporcion(alto) ||
        ancho === 0 || alto === 0 || x + ancho > 1.0001 || y + alto > 1.0001
      ) {
        return falla(
          `escenas[${i}].encuadre necesita x, y, ancho y alto entre 0 y 1, sin salirse de la imagen`,
        );
      }
      const fondo = e.fondo ?? null;
      if (fondo !== null && (typeof fondo !== 'string' || !/^#[0-9a-f]{6}$/i.test(fondo))) {
        return falla(`escenas[${i}].encuadre.fondo debe ser un color como "#ffffff"`);
      }
      encuadre = {x, y, ancho, alto, fondo};
    }

    const inicioClip = escena.inicioClip ?? null;
    if (inicioClip !== null && (typeof inicioClip !== 'number' || !(inicioClip >= 0))) {
      return falla(`escenas[${i}].inicioClip debe ser un número de segundos desde 0`);
    }
    const clipCorto = (escena.clipCorto ?? 'repetir') as ClipCorto;
    if (clipCorto !== 'repetir' && clipCorto !== 'congelar') {
      return falla(`escenas[${i}].clipCorto debe ser "repetir" o "congelar"`);
    }

    return {
      archivo: archivo as string | null,
      duracion,
      desde,
      composicion,
      titular: typeof titular === 'string' ? titular.trim() : null,
      encuadre,
      inicioClip,
      clipCorto,
    };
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
