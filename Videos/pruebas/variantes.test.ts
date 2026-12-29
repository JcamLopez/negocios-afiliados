import assert from 'node:assert/strict';
import path from 'node:path';
import {test} from 'node:test';
import {RAIZ, leerArgumentos, resolverProyecto, rutasDe} from '../scripts/comun.ts';

test('sin --variante los comandos usan las mismas rutas de siempre', () => {
  assert.deepEqual(leerArgumentos(['01-ticnote']), {slug: '01-ticnote', variante: null});
  assert.deepEqual(leerArgumentos(['01-ticnote', '--guias']), {slug: '01-ticnote', variante: null});

  const rutas = rutasDe('01-ticnote');
  assert.equal(rutas.config, path.join(RAIZ, 'proyectos', '01-ticnote', 'config.json'));
  assert.equal(rutas.salida, path.join(RAIZ, 'out', '01-ticnote.mp4'));
  assert.equal(rutas.props, path.join(RAIZ, '.cache', 'proyectos', '01-ticnote', 'props.json'));
});

test('una variante tiene config, salida y caché propias, con la misma voz', () => {
  const original = rutasDe('02-powerbank');
  const b = rutasDe('02-powerbank', 'b');
  assert.equal(path.basename(b.config), 'config.b.json');
  assert.equal(path.basename(b.salida), '02-powerbank-b.mp4');
  assert.notEqual(b.salida, original.salida);
  assert.notEqual(b.publico, original.publico);
  assert.notEqual(b.props, original.props);
  assert.equal(b.voz, original.voz);
  assert.equal(b.subtitulos, original.subtitulos);
  assert.equal(b.assets, original.assets);
});

test('acepta --variante=b y --variante b', () => {
  const esperado = {slug: '02-powerbank', variante: 'b'};
  assert.deepEqual(leerArgumentos(['02-powerbank', '--variante=b']), esperado);
  assert.deepEqual(leerArgumentos(['02-powerbank', '--variante', 'b']), esperado);
});

test('se detiene antes de renderizar el original por error', () => {
  const malos = [
    ['x', '--variante'],
    ['x', '--variante='],
    ['x', '--variante=../b'],
    ['x', '--variante=B'],
    ['x', '--variante=original'],
    ['x', '--variante=b', '--variante=c'],
    ['x', '--varinate=b'],
    ['x', 'b'],
  ];
  for (const args of malos) assert.throws(() => leerArgumentos(args), args.join(' '));
  // "npm run render 02-powerbank --variante=b" (sin "--"): npm se queda con la opción.
  assert.throws(() => leerArgumentos(['02-powerbank'], {npm_config_variante: 'b'}), /Falta "--"/);
});

test('una variante que no existe es un error', () => {
  assert.throws(
    () => resolverProyecto('render', {slug: '02-powerbank', variante: 'no-existe'}),
    /config\.no-existe\.json/,
  );
});
