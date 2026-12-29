import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, test} from 'node:test';
import {rutasDe} from '../scripts/comun.ts';
import {camposDesconocidos, leerConfig} from '../scripts/config.ts';
import {preparar} from '../scripts/preparar.ts';
import {calcularMarco, type Encuadre} from '../src/componentes/encuadre.ts';
import {ALTO, ANCHO, ZONA_BAJO_TITULAR, ZONA_TARJETA, ZOOM_FINAL} from '../src/diseno.ts';
import {conAvisos, crearProyecto} from './ayuda/proyecto.ts';

const temporal = mkdtempSync(path.join(os.tmpdir(), 'composiciones-'));
after(() => rmSync(temporal, {recursive: true, force: true}));

/** El área, ya con el zoom final, tiene que quedar dentro de la zona. */
const dentro = (
  medio: {ancho: number; alto: number},
  e: Encuadre,
  zona = ZONA_TARJETA,
) => {
  const marco = calcularMarco(medio, e, zona)!;
  assert.ok(marco, 'debe haber un encuadre');
  const mitadX = (e.ancho * marco.ancho * ZOOM_FINAL) / 2;
  const mitadY = (e.alto * marco.alto * ZOOM_FINAL) / 2;
  assert.ok(marco.centroX - mitadX >= zona.x - 0.01 && marco.centroX + mitadX <= zona.x + zona.ancho + 0.01);
  assert.ok(marco.centroY - mitadY >= zona.y - 0.01 && marco.centroY + mitadY <= zona.y + zona.alto + 0.01);
  // Sin deformar.
  assert.ok(Math.abs(marco.ancho / marco.alto - medio.ancho / medio.alto) < 1e-9);
  return marco;
};

test('sin fondo, el medio cubre la pantalla y el producto queda en la zona', () => {
  const marco = dentro({ancho: 1080, alto: 1920}, {x: 0.3, y: 0.3, ancho: 0.4, alto: 0.2, fondo: null});
  assert.ok(marco.izquierda <= 0 && marco.izquierda + marco.ancho >= ANCHO - 0.01);
  assert.ok(marco.arriba <= 0 && marco.arriba + marco.alto >= ALTO - 0.01);
});

test('sin fondo, un producto que no cabe o queda descentrado no tiene encuadre', () => {
  const medio = {ancho: 1080, alto: 1920};
  // Demasiado grande.
  assert.equal(calcularMarco(medio, {x: 0.05, y: 0.05, ancho: 0.9, alto: 0.9, fondo: null}, ZONA_TARJETA), null);
  // Pequeño pero pegado al borde inferior: no se puede subir sin dejar un hueco.
  assert.equal(calcularMarco(medio, {x: 0.4, y: 0.85, ancho: 0.2, alto: 0.1, fondo: null}, ZONA_TARJETA), null);
});

test('con fondo, cualquier foto recortada queda dentro de la zona, con o sin titular', () => {
  const e: Encuadre = {x: 0.02, y: 0.02, ancho: 0.96, alto: 0.96, fondo: '#ffffff'};
  for (const medio of [{ancho: 458, alto: 801}, {ancho: 1187, alto: 735}, {ancho: 700, alto: 700}]) {
    dentro(medio, e);
    dentro(medio, e, ZONA_BAJO_TITULAR);
  }
});

test('valida composición, titular, encuadre y campos de clip', () => {
  const malos = [
    {archivo: 'foto', composicion: 'mosaico'},
    {composicion: 'tarjeta'},
    {archivo: 'foto', composicion: 'titular'},
    {archivo: 'foto', titular: 'Hola'},
    {archivo: 'foto', composicion: 'titular', titular: 'a'.repeat(21)},
    {archivo: 'foto', composicion: 'titular', titular: 'muy largo '.repeat(7)},
    {archivo: 'foto', encuadre: {x: 0, y: 0, ancho: 1, alto: 1}},
    {archivo: 'foto', composicion: 'completa', encuadre: {x: 0.5, y: 0, ancho: 0.6, alto: 1}},
    {archivo: 'foto', composicion: 'completa', encuadre: {x: 0, y: 0, ancho: 1, alto: 1, fondo: 'blanco'}},
    {archivo: 'foto', inicioClip: -1},
    {archivo: 'foto', clipCorto: 'parar'},
  ];
  malos.forEach((escena, i) => {
    const rutas = crearProyecto(temporal, `malo-${i}`, [escena]);
    assert.throws(() => leerConfig(rutas), JSON.stringify(escena));
  });
});

test('sin "composicion" la escena es una tarjeta sin titular', () => {
  for (const e of leerConfig(rutasDe('01-ticnote')).escenas) {
    assert.deepEqual([e.composicion, e.titular, e.encuadre, e.inicioClip, e.clipCorto],
      ['tarjeta', null, null, null, 'repetir']);
  }
});

test('avisa de campos desconocidos dentro de "encuadre"', () => {
  const datos = {escenas: [{composicion: 'completa', titular: 'x', encuadre: {x: 0, anch: 1}, inicioclip: 2}]};
  assert.deepEqual(camposDesconocidos(datos), ['escenas[0].inicioclip', 'escenas[0].encuadre.anch']);
});

test('"completa" sin encuadre seguro se convierte en tarjeta y lo avisa', async () => {
  const seguro = {x: 0, y: 0, ancho: 1, alto: 1, fondo: '#ffffff'};
  const rutas = crearProyecto(temporal, '05-completa', [
    {archivo: 'foto', composicion: 'completa', encuadre: seguro},
    {archivo: 'foto', composicion: 'completa'},
    {archivo: 'foto', composicion: 'completa', encuadre: {...seguro, fondo: null}},
    {archivo: 'foto', composicion: 'completa', titular: 'Titular'},
  ]);
  const {resultado, avisos} = await conAvisos(() => preparar(rutas, {estricto: false}));
  assert.deepEqual(resultado.escenas.map((e) => e.composicion), ['completa', 'tarjeta', 'tarjeta', 'titular']);
  assert.ok(resultado.escenas[0]!.marco);
  assert.equal(resultado.escenas[1]!.marco, null);
  assert.match(avisos, /escenas\[1\]: falta "encuadre"/);
  assert.match(avisos, /escenas\[2\]: el producto no cabe/);
});

test('las variantes de 02-powerbank solo cambian lo visual', async () => {
  const preparado = async (variante: string | null) => {
    const carpeta = path.join(temporal, `pb-${variante ?? 'original'}`);
    const rutas = {
      ...rutasDe('02-powerbank', variante),
      publico: path.join(carpeta, 'public'),
      props: path.join(carpeta, 'props.json'),
    };
    const {resultado, avisos} = await conAvisos(() => preparar(rutas, {estricto: true}));
    assert.equal(avisos, '', `${variante}: ${avisos}`);
    return resultado;
  };
  const tiempos = (p: Awaited<ReturnType<typeof preparado>>) =>
    p.escenas.map((e) => [e.nombre, e.inicioFrame, e.duracionFrames]);
  const original = await preparado(null);

  for (const variante of ['titular', 'completa']) {
    const props = await preparado(variante);
    assert.deepEqual(tiempos(props), tiempos(original));
    assert.deepEqual(props.palabras, original.palabras);
  }
  assert.equal((await preparado('titular')).escenas[0]!.composicion, 'titular');
  assert.ok((await preparado('completa')).escenas.slice(1).every((e) => e.composicion === 'completa'));

  // El cierre parte la última escena en el ancla; lo anterior no se mueve.
  const cierre = await preparado('cierre');
  assert.equal(cierre.duracionFrames, original.duracionFrames);
  assert.deepEqual(tiempos(cierre).slice(0, 6), tiempos(original).slice(0, 6));
  assert.deepEqual(tiempos(cierre).slice(6), [
    ['ref-specs-etiqueta', 819, 34],
    ['02-frente', 853, 112],
  ]);
  assert.deepEqual(cierre.escenas.at(-1)!.cierre, {numero: '02', nombre: 'Sisdata SD-H2 Power Bank'});
});
