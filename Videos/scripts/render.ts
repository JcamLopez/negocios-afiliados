import {mkdirSync, renameSync, rmSync} from 'node:fs';
import path from 'node:path';
import {FPS} from '../src/diseno.ts';
import {normalizarAudio} from './audio.ts';
import {ejecutar, leerProyecto, remotion} from './comun.ts';
import {leerConfig} from './config.ts';
import {preparar} from './preparar.ts';

ejecutar(async () => {
  const rutas = leerProyecto('render');
  const config = leerConfig(rutas);
  const props = await preparar(rutas, {estricto: true, config});
  const {salida} = rutas;
  const nombre = rutas.variante ? `${rutas.slug} (variante ${rutas.variante})` : rutas.slug;
  console.log(`Renderizando ${nombre} (${(props.duracionFrames / FPS).toFixed(1)} s)…`);
  const exportar = (destino: string) =>
    remotion(['render', 'Video', destino, `--props=${rutas.props}`, `--public-dir=${rutas.publico}`]);

  const {audio} = config;
  if (!audio.normalizar) {
    await exportar(salida);
  } else {
    // Se trabaja en .cache/: out/ solo recibe un video que ya pasó la comprobación.
    const cache = path.dirname(rutas.props);
    const bruto = path.join(cache, 'sin-normalizar.mp4');
    const listo = path.join(cache, 'normalizado.mp4');
    try {
      await exportar(bruto);
      console.log('\nNormalizando el audio…');
      const {antes, despues, lejos} = await normalizarAudio(bruto, listo, audio);
      mkdirSync(path.dirname(salida), {recursive: true});
      renameSync(listo, salida);
      console.log(`  antes:   ${antes.lufs} LUFS, pico ${antes.pico} dBTP`);
      console.log(`  después: ${despues.lufs} LUFS, pico ${despues.pico} dBTP`);
      if (lejos) {
        console.warn(`⚠ La sonoridad quedó a más de 1 LU del objetivo (${audio.lufs} LUFS).`);
      }
    } finally {
      rmSync(bruto, {force: true});
      rmSync(listo, {force: true});
    }
  }
  console.log(`\n✔ Video listo: ${salida}`);
});
