// Clip sintético para las pruebas: fotogramas dibujados aquí y codificados con el
// FFmpeg que trae Remotion. Sin material externo.
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {crc32, deflateSync} from 'node:zlib';
import {remotion} from '../../scripts/comun.ts';

const trozo = (tipo: string, datos: Buffer) => {
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
  const caja = Buffer.alloc(cuerpo.length + 8);
  caja.writeUInt32BE(datos.length, 0);
  cuerpo.copy(caja, 4);
  caja.writeUInt32BE(crc32(cuerpo), cuerpo.length + 4);
  return caja;
};

const png = (ancho: number, alto: number, color: (x: number, y: number) => number[]) => {
  const filas = Buffer.alloc(alto * (ancho * 3 + 1));
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) filas.set(color(x, y), y * (ancho * 3 + 1) + 1 + x * 3);
  }
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera.set([8, 2], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    trozo('IHDR', cabecera),
    trozo('IDAT', deflateSync(filas)),
    trozo('IEND', Buffer.alloc(0)),
  ]);
};

/**
 * Fondo azul que pasa a verde, un "producto" blanco en el centro (x 0.3, y 0.28,
 * ancho 0.4, alto 0.2), una barra amarilla que avanza con el tiempo y un tono,
 * para comprobar que el render no lo incluye.
 */
export const crearClip = async (destino: string, segundos = 2, ancho = 720, alto = 1280) => {
  const carpeta = `${destino}-fotogramas`;
  mkdirSync(carpeta, {recursive: true});
  const total = Math.round(segundos * 30);
  for (let f = 0; f < total; f++) {
    const avance = f / (total - 1);
    const imagen = png(ancho, alto, (x, y) => {
      const u = x / ancho;
      const v = y / alto;
      if (v > 0.5 && v < 0.53 && u > 0.3 && u < 0.3 + 0.4 * avance) return [255, 215, 0];
      if (u > 0.3 && u < 0.7 && v > 0.28 && v < 0.48) return [240, 240, 240];
      return [30, Math.round(60 + 140 * avance), Math.round(200 - 140 * avance)];
    });
    writeFileSync(path.join(carpeta, `${String(f).padStart(4, '0')}.png`), imagen);
  }
  await remotion(
    [
      ...['ffmpeg', '-hide_banner', '-y', '-framerate', '30', '-i', path.join(carpeta, '%04d.png')],
      ...['-f', 'lavfi', '-i', `sine=frequency=440:duration=${segundos}`],
      ...['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', destino],
    ],
    true,
  );
  rmSync(carpeta, {recursive: true, force: true});
};
