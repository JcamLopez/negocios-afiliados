import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, test} from 'node:test';
import {buscarProducto} from '../scripts/catalogo.ts';
import {preparar} from '../scripts/preparar.ts';
import {conAvisos, crearProyecto} from './ayuda/proyecto.ts';

const temporal = mkdtempSync(path.join(os.tmpdir(), 'cierre-'));
after(() => rmSync(temporal, {recursive: true, force: true}));

const catalogo = (nombre: string, productos: unknown) => {
  const ruta = path.join(temporal, `${nombre}.json`);
  writeFileSync(ruta, JSON.stringify(productos));
  return ruta;
};

test('el número y el nombre salen de Web/productos.json según el prefijo del slug', () => {
  assert.deepEqual(buscarProducto('01-ticnote'), {numero: '01', nombre: 'Mobvoi TicNote'});
  assert.deepEqual(buscarProducto('02-powerbank'), {numero: '02', nombre: 'Sisdata SD-H2 Power Bank'});
});

test('exige una coincidencia única y un slug numerado', () => {
  const doble = catalogo('doble', [{numero: '07', nombre: 'A'}, {numero: '7', nombre: 'B'}]);
  const sinNombre = catalogo('sin-nombre', [{numero: '07'}]);
  assert.throws(() => buscarProducto('07-x', doble), /2 productos/);
  assert.throws(() => buscarProducto('08-x', doble), /no hay ningún producto/);
  assert.throws(() => buscarProducto('07-x', sinNombre), /no tiene "nombre"/);
  assert.throws(() => buscarProducto('gadget', doble), /slug debe empezar/);
});

test('un cierre no necesita foto', async () => {
  const rutas = crearProyecto(temporal, '07-gadget', [{archivo: 'foto'}, {composicion: 'cierre'}]);
  const ruta = catalogo('uno', [{numero: '07', nombre: 'Gadget'}]);
  const {resultado, avisos} = await conAvisos(() => preparar(rutas, {estricto: false, catalogo: ruta}));
  const [primera, ultima] = resultado.escenas;
  assert.equal(primera!.cierre, null);
  assert.equal(ultima!.archivo, null);
  assert.deepEqual(ultima!.cierre, {numero: '07', nombre: 'Gadget'});
  // Sin voz solo falta la voz: el cierre no cuenta como archivo ausente.
  assert.doesNotMatch(avisos, /assets\/cierre/);
});

test('sin cierre no se exige que el producto esté en el catálogo', async () => {
  const rutas = crearProyecto(temporal, '42-sin-catalogo', [{archivo: 'foto'}]);
  const inexistente = path.join(temporal, 'no-existe.json');
  await conAvisos(() => preparar(rutas, {estricto: false, catalogo: inexistente}));
  const conCierre = crearProyecto(temporal, '43-sin-catalogo', [{composicion: 'cierre'}]);
  await assert.rejects(preparar(conCierre, {estricto: false}), /no hay ningún producto con el número 43/);
});
