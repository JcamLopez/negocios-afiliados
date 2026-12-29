import {watch} from 'node:fs';
import {ErrorUsuario, ejecutar, leerProyecto, remotion} from './comun.ts';
import {preparar} from './preparar.ts';

ejecutar(async () => {
  const rutas = leerProyecto('dev');
  const opciones = {estricto: false, guias: process.argv.includes('--guias')};
  await preparar(rutas, opciones);

  // Al soltar imágenes o editar config.json, la vista previa se actualiza sola.
  let espera: NodeJS.Timeout | undefined;
  watch(rutas.carpeta, {recursive: true}, () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      preparar(rutas, opciones).catch((error: unknown) =>
        console.error(error instanceof ErrorUsuario ? `\n✖ ${error.message}\n` : error),
      );
    }, 400);
  });

  await remotion(['studio', `--props=${rutas.props}`, `--public-dir=${rutas.publico}`]);
  process.exit(0);
});
