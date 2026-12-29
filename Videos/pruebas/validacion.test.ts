import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, test} from 'node:test';
import {resolverProyecto, rutasDe} from '../scripts/comun.ts';
import {camposDesconocidos, leerConfig} from '../scripts/config.ts';

const temporal = mkdtempSync(path.join(os.tmpdir(), 'validacion-'));
after(() => rmSync(temporal, {recursive: true, force: true}));

const proyecto = (raiz: string, slug: string, ...configs: string[]) => {
  mkdirSync(path.join(raiz, slug), {recursive: true});
  for (const c of configs) writeFileSync(path.join(raiz, slug, c), '{}');
};

test('muestra la ruta exacta de cada campo desconocido', () => {
  const datos = {
    producto: 'x',
    esenas: [],
    escenas: [{archivo: 'a'}, {archivo: 'b', durcion: 2}],
    musica: {volume: 0.1},
    subtitulos: {mayuscula: true},
    audio: {normalizar: true, lufts: -14},
  };
  assert.deepEqual(camposDesconocidos(datos), [
    'esenas',
    'escenas[1].durcion',
    'musica.volume',
    'subtitulos.mayuscula',
    'audio.lufts',
  ]);
});

test('las configuraciones existentes no tienen avisos ni normalización', () => {
  for (const slug of ['01-ticnote', '02-powerbank']) {
    const config = leerConfig(rutasDe(slug));
    assert.equal(config.audio.normalizar, false);
    assert.ok(config.escenas.every((e) => e.desde === null));
  }
});

test('rechaza valores inválidos de "desde" y "audio"', () => {
  const base = {producto: 'x', escenas: [{archivo: 'a'}]};
  const ruta = path.join(temporal, 'config.json');
  const malos = [
    {escenas: [{archivo: 'a', desde: ''}]},
    {escenas: [{archivo: 'a', desde: '...'}]},
    {escenas: [{archivo: 'a', desde: 4}]},
    {audio: {normalizar: 'si'}},
    {audio: {lufs: -5}},
    {audio: {picoMaximo: 0}},
  ];
  for (const malo of malos) {
    writeFileSync(ruta, JSON.stringify({...base, ...malo}));
    assert.throws(() => leerConfig({...rutasDe('x'), config: ruta}), JSON.stringify(malo));
  }
});

test('detiene dos variantes de proyectos distintos con la misma salida', () => {
  const raiz = path.join(temporal, 'colision');
  proyecto(raiz, '03-gadget', 'config.json', 'config.pro-b.json', 'config.c.json');
  proyecto(raiz, '03-gadget-pro', 'config.json', 'config.b.json');
  const resolver = (slug: string, variante: string | null) =>
    resolverProyecto('render', {slug, variante}, raiz);

  assert.throws(() => resolver('03-gadget', 'pro-b'), /03-gadget-pro-b\.mp4.*"b" de "03-gadget-pro"/);
  assert.throws(() => resolver('03-gadget-pro', 'b'), /"pro-b" de "03-gadget"/);
  // Las que no chocan siguen funcionando.
  assert.doesNotThrow(() => resolver('03-gadget', 'c'));
  assert.doesNotThrow(() => resolver('03-gadget', null));
  assert.doesNotThrow(() => resolver('03-gadget-pro', null));
});

test('sigue deteniendo el choque entre un proyecto y una variante', () => {
  const raiz = path.join(temporal, 'proyecto-variante');
  proyecto(raiz, '04-reloj', 'config.json', 'config.b.json');
  proyecto(raiz, '04-reloj-b', 'config.json');
  for (const [slug, variante] of [['04-reloj', 'b'], ['04-reloj-b', null]] as const) {
    assert.throws(() => resolverProyecto('render', {slug, variante}, raiz), /04-reloj-b\.mp4/);
  }
});
