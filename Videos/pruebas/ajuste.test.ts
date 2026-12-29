import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ajustarBloque, ajustarEquilibrado, type Limites} from '../src/componentes/ajuste.ts';
import {ZONA_SUBTITULOS} from '../src/diseno.ts';

// Los mismos límites que usan los subtítulos.
const limites: Limites = {
  ancho: ZONA_SUBTITULOS.ancho,
  alto: ZONA_SUBTITULOS.alto,
  tamanoMaximo: 84,
  lineasMaximas: 2,
  interlineado: 1.25,
  separacion: 0.42,
  borde: 16,
  escalaPico: 1.12,
  holgura: 6,
};

/** Ancho a 100 px de una palabra en Montserrat 800 en mayúsculas (aproximado). */
const ancho = (letras: number) => letras * 72;

/** Comprueba la caja de cada línea, contando que cualquier palabra puede estar activa. */
const comprobar = (anchos: number[], l: Limites = limites) => {
  const {tamano, lineas} = ajustarBloque(anchos, l);
  assert.deepEqual(lineas.flat(), anchos.map((_, i) => i), 'todas las palabras, en orden');
  assert.ok(lineas.length <= l.lineasMaximas);
  for (const linea of lineas) {
    const reales = linea.map((i) => (anchos[i]! * tamano) / 100);
    const total =
      reales.reduce((s, a) => s + a, 0) +
      l.separacion * tamano * (linea.length - 1) +
      l.borde +
      (l.escalaPico - 1) * (Math.max(...reales) + l.borde) +
      2 * l.holgura;
    assert.ok(total <= l.ancho + 1e-9, `línea de ${total.toFixed(0)} px en ${l.ancho}`);
  }
  const altura = (lineas.length + l.escalaPico - 1) * l.interlineado * tamano + l.borde + 2 * l.holgura;
  assert.ok(altura <= l.alto + 1e-9);
  return {tamano, lineas};
};

test('palabras cortas caben en una línea al tamaño máximo', () => {
  assert.deepEqual(comprobar([ancho(2), ancho(2)]), {tamano: 84, lineas: [[0, 1]]});
});

test('tres palabras medianas pasan a dos líneas, casi sin reducir la letra', () => {
  const {tamano, lineas} = comprobar([ancho(6), ancho(5), ancho(5)]);
  // Dos líneas a 84 px medirían 250,6 px en una caja de 250: baja un punto.
  assert.equal(tamano, 83);
  assert.equal(lineas.length, 2);
});

test('una palabra muy larga reduce la letra y no se parte', () => {
  const {tamano, lineas} = comprobar([ancho(23)]);
  assert.ok(tamano < 84);
  assert.deepEqual(lineas, [[0]]);
});

test('todas las combinaciones de 1 a 3 palabras caben en dos líneas', () => {
  const largos = [1, 3, 6, 10, 15, 22];
  for (const a of largos) {
    comprobar([ancho(a)]);
    for (const b of largos) {
      comprobar([ancho(a), ancho(b)]);
      for (const c of largos) comprobar([ancho(a), ancho(b), ancho(c)]);
    }
  }
});

test('el reparto parejo no cambia el tamaño ni deja una palabra sola de más', () => {
  const titular = {...limites, lineasMaximas: 3, separacion: 0.26, borde: 0, escalaPico: 1};
  // Tres palabras caben en la primera línea; parejo queda 2 + 2.
  const anchos = [ancho(3), ancho(3), ancho(3), ancho(3)];
  const normal = ajustarBloque(anchos, titular);
  const parejo = ajustarEquilibrado(anchos, titular);
  assert.equal(parejo.tamano, normal.tamano);
  assert.deepEqual(normal.lineas, [[0, 1, 2], [3]]);
  assert.deepEqual(parejo.lineas, [[0, 1], [2, 3]]);
});
