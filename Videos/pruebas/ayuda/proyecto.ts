// Proyectos temporales para probar preparar() sin tocar los publicados.
import {copyFileSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {rutasDe} from '../../scripts/comun.ts';

/** PNG de 1x1: preparar() solo necesita leer sus medidas. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpfcwAAAABJRU5ErkJggg==',
  'base64',
);

/** Proyecto sin voz: cada escena dura lo que diga su "duracion" (o 3 s). */
export const crearProyecto = (raiz: string, slug: string, escenas: object[], clip?: string) => {
  const carpeta = path.join(raiz, slug);
  const assets = path.join(carpeta, 'assets');
  mkdirSync(assets, {recursive: true});
  writeFileSync(path.join(assets, 'foto.png'), PIXEL);
  if (clip) copyFileSync(clip, path.join(assets, 'clip.mp4'));
  writeFileSync(path.join(carpeta, 'config.json'), JSON.stringify({producto: 'x', escenas}));
  return {
    ...rutasDe(slug),
    carpeta,
    assets,
    config: path.join(carpeta, 'config.json'),
    voz: path.join(assets, 'voz.mp3'),
    subtitulos: path.join(carpeta, 'subtitulos.json'),
    publico: path.join(carpeta, 'public'),
    props: path.join(carpeta, 'props.json'),
  };
};

/** Ejecuta sin ensuciar la salida y devuelve los avisos. */
export const conAvisos = async <T>(tarea: () => Promise<T>) => {
  const original = console.warn;
  const avisos: string[] = [];
  console.warn = (mensaje: string) => void avisos.push(mensaje);
  try {
    return {resultado: await tarea(), avisos: avisos.join('\n')};
  } finally {
    console.warn = original;
  }
};
