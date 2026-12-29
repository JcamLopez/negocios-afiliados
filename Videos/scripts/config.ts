import path from 'node:path';
import {ErrorUsuario, leerJson, type Rutas} from './comun.ts';

export type Config = {
  producto: string;
  escenas: {archivo: string; duracion: number | null}[];
  musica: {archivo: string | null; volumen: number};
  subtitulos: {palabrasPorBloque: number; mayusculas: boolean; vocabulario: string[]};
};

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const leerConfig = (rutas: Rutas): Config => {
  const falla = (mensaje: string): never => {
    throw new ErrorUsuario(`proyectos/${rutas.slug}/${path.basename(rutas.config)}: ${mensaje}`);
  };
  const objeto = (v: unknown, campo: string) =>
    esObjeto(v) ? v : falla(`"${campo}" debe ser un objeto { }`);

  const datos = objeto(leerJson(rutas.config), 'config');
  const musica = objeto(datos.musica ?? {}, 'musica');
  const subtitulos = objeto(datos.subtitulos ?? {}, 'subtitulos');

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
    return {archivo, duracion};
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

  return {
    producto: datos.producto.trim(),
    escenas,
    musica: {archivo: pista, volumen},
    subtitulos: {palabrasPorBloque, mayusculas, vocabulario},
  };
};
