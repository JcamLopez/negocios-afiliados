import {FPS} from '../src/diseno.ts';
import {ejecutar, leerProyecto, remotion} from './comun.ts';
import {preparar} from './preparar.ts';

ejecutar(async () => {
  const rutas = leerProyecto('render');
  const props = await preparar(rutas, {estricto: true});
  const {salida} = rutas;
  const nombre = rutas.variante ? `${rutas.slug} (variante ${rutas.variante})` : rutas.slug;
  console.log(`Renderizando ${nombre} (${(props.duracionFrames / FPS).toFixed(1)} s)…`);
  await remotion(['render', 'Video', salida, `--props=${rutas.props}`, `--public-dir=${rutas.publico}`]);
  console.log(`\n✔ Video listo: ${salida}`);
});
