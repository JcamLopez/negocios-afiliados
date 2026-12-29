import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, test} from 'node:test';
import {rutasDe} from '../scripts/comun.ts';
import {preparar} from '../scripts/preparar.ts';
import {buscarFrase, calcularInicios, normalizar, type EscenaTiempo} from '../scripts/tiempos.ts';

// Una palabra por segundo: la palabra n empieza en el segundo n (frame 30·n).
const palabras = '¿Te quedas sin batería? Esta Powerbank de 10.000 mAh, puerto USB-C y batería extra.'
  .replace('10.000 mAh,', '10.000_mAh,')
  .split(' ')
  .map((texto, i) => ({texto: texto.replace('_', ' '), inicio: i, fin: i + 0.8}));

const escena = (desde: string | null = null, duracion: number | null = null): EscenaTiempo => ({
  archivo: 'x',
  duracion,
  desde,
});
const inicios = (escenas: EscenaTiempo[], total = 15) =>
  calcularInicios(escenas, palabras, total, 'config.json');

test('ignora mayúsculas, acentos, espacios y puntuación, pero no la ñ ni los decimales', () => {
  assert.equal(normalizar('¿BATERÍA?'), 'bateria');
  assert.equal(normalizar('10.000'), '10000');
  assert.equal(normalizar('2,5W.'), '2.5w');
  assert.notEqual(normalizar('2,5'), normalizar('25'));
  assert.notEqual(normalizar('año'), normalizar('ano'));
  assert.deepEqual(buscarFrase(palabras, 'sin   bateria'), [[2, 3]]);
  assert.deepEqual(buscarFrase(palabras, '10000 MAH'), [[7, 7]]);
  assert.deepEqual(buscarFrase(palabras, 'usb c'), [[9, 9]]);
  // No coincide a mitad de palabra.
  assert.deepEqual(buscarFrase(palabras, 'power'), []);
  assert.deepEqual(buscarFrase(palabras, 'ida'), []);
});

test('el ancla adelanta 4 frames la escena y las libres se reparten entre anclas', () => {
  // "Esta" empieza en 4 s (frame 120) y "puerto" en 8 s (frame 240).
  assert.deepEqual(
    inicios([escena(), escena(), escena('esta powerbank'), escena('puerto'), escena()]),
    [0, 58, 116, 236, 343],
  );
});

test('sin anclas el reparto es el de siempre', () => {
  assert.deepEqual(inicios([escena(null, 3), escena(), escena()]), [0, 90, 270]);
});

test('el adelanto no produce tiempos negativos', () => {
  const temprano = [{texto: 'hola', inicio: 0, fin: 0.1}, {texto: 'ya', inicio: 0.7, fin: 1}];
  const resultado = calcularInicios([escena(), escena('ya')], temprano, 5, 'c');
  assert.deepEqual(resultado, [0, 17]); // 0,7 s = frame 21, menos 4
  // "hola" se dice en 0 s: el frame se queda en 0 (no -4) y la escena anterior no cabe.
  assert.throws(() => calcularInicios([escena(), escena('hola')], temprano, 5, 'c'), /imposibles/);
});

test('"duracion" y "desde" conviven si cuadran', () => {
  // Primera escena fija de 3 s; la siguiente libre llega hasta el ancla.
  assert.deepEqual(inicios([escena(null, 3), escena(), escena('esta')]), [0, 90, 116]);
  // Ancla y duración en la misma escena: la que sigue empieza al terminar.
  assert.deepEqual(inicios([escena(), escena('esta', 2), escena()]), [0, 116, 176]);
  // Todas fijas entre dos puntos: deben sumar lo que mide el tramo (± 1 frame).
  assert.deepEqual(inicios([escena(null, 116 / 30), escena('esta')]), [0, 116]);
  assert.throws(() => inicios([escena(null, 3), escena('esta')]), /duraciones imposibles/);
  assert.throws(() => inicios([escena(null, 5), escena(), escena('esta')]), /duraciones imposibles/);
});

test('detecta frases inexistentes, ambiguas y desordenadas', () => {
  assert.throws(() => inicios([escena(), escena('cargador solar')]), /escenas\[1\]\.desde.*no aparece/);
  assert.throws(() => inicios([escena(), escena('batería')]), /ambigua.*3\.00 s y 11\.00 s/);
  assert.throws(() => inicios([escena(), escena('puerto'), escena('esta')]), /desordenadas/);
  assert.throws(() => inicios([escena('te')]), /primera escena/);
  // Repetida en la voz, pero única después del ancla anterior: el orden la decide.
  assert.deepEqual(inicios([escena(), escena('puerto'), escena('batería')]), [0, 236, 326]);
});

test('detecta anclas demasiado juntas o pegadas al final', () => {
  assert.throws(
    () => calcularInicios([escena(), escena('a'), escena('b')], [
      {texto: 'a', inicio: 2, fin: 2.1},
      {texto: 'b', inicio: 2.3, fin: 2.4},
    ], 10, 'c'),
    /imposibles en escenas\[1\]/,
  );
  assert.throws(() => inicios([escena(), escena('extra')], 12.2), /imposibles/);
});

test('la variante "anclas" de 02-powerbank entra con las frases de la voz', async () => {
  const temporal = mkdtempSync(path.join(os.tmpdir(), 'anclas-'));
  after(() => rmSync(temporal, {recursive: true, force: true}));
  const rutas = {
    ...rutasDe('02-powerbank', 'anclas'),
    publico: path.join(temporal, 'public'),
    props: path.join(temporal, 'props.json'),
  };
  const props = await preparar(rutas, {estricto: true});
  assert.equal(props.duracionFrames, 965);
  assert.deepEqual(
    props.escenas.map((e) => e.inicioFrame),
    [0, 119, 262, 327, 368, 400, 627, 853],
  );
  assert.equal(JSON.parse(readFileSync(rutas.props, 'utf8')).escenas.length, 8);
});

test('con un ancla inválida, render se detiene y dev avisa y muestra sin anclas', async (t) => {
  const temporal = mkdtempSync(path.join(os.tmpdir(), 'anclas-mal-'));
  after(() => rmSync(temporal, {recursive: true, force: true}));
  const config = path.join(temporal, 'config.json');
  writeFileSync(
    config,
    JSON.stringify({producto: 'x', escenas: [{archivo: '01-gancho'}, {archivo: '02-frente', desde: 'no se dice'}]}),
  );
  const rutas = {
    ...rutasDe('02-powerbank'),
    config,
    publico: path.join(temporal, 'public'),
    props: path.join(temporal, 'props.json'),
  };
  await assert.rejects(preparar(rutas, {estricto: true}), /no aparece en subtitulos\.json/);

  const avisos = t.mock.method(console, 'warn', () => {});
  const props = await preparar(rutas, {estricto: false});
  assert.deepEqual(props.escenas.map((e) => e.inicioFrame), [0, 482]);
  assert.match(String(avisos.mock.calls[0]?.arguments[0]), /sin anclas/);
});
