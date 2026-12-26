import path from 'node:path';
import {FPS} from '../src/diseno.ts';
import {RAIZ, ejecutar, leerSlug, remotion} from './comun.ts';
import {preparar} from './preparar.ts';

ejecutar(async () => {
  const rutas = leerSlug('render');
  const props = await preparar(rutas, {estricto: true});
  const salida = path.join(RAIZ, 'out', `${rutas.slug}.mp4`);
  console.log(`Renderizando ${rutas.slug} (${(props.duracionFrames / FPS).toFixed(1)} s)…`);
  await remotion(['render', 'Video', salida, `--props=${rutas.props}`, `--public-dir=${rutas.publico}`]);
  console.log(`\n✔ Video listo: ${salida}`);
});
