import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, before, test} from 'node:test';
import {preparar} from '../scripts/preparar.ts';
import {planClip} from '../src/componentes/clip.ts';
import {crearClip} from './ayuda/clip.ts';
import {conAvisos, crearProyecto} from './ayuda/proyecto.ts';

const temporal = mkdtempSync(path.join(os.tmpdir(), 'clips-'));
const clip = path.join(temporal, 'clip.mp4');
before(() => crearClip(clip, 2, 180, 320));
after(() => rmSync(temporal, {recursive: true, force: true}));

const preparado = (slug: string, escena: object) =>
  conAvisos(() => preparar(crearProyecto(temporal, slug, [escena], clip), {estricto: false}));

test('el plan de un clip cuenta desde "inicioClip"', () => {
  assert.deepEqual(planClip(2, 0, 90, 30), {inicio: 0, largo: 60, veces: 2});
  assert.deepEqual(planClip(2, 0.5, 90, 30), {inicio: 15, largo: 45, veces: 2});
  assert.deepEqual(planClip(2, 0, 60, 30), {inicio: 0, largo: 60, veces: 1});
});

test('lee medidas y duración de un MP4 real', async () => {
  const {resultado} = await preparado('clip-medidas', {archivo: 'clip', duracion: 2, inicioClip: 0.5});
  const [escena] = resultado.escenas;
  assert.deepEqual([escena!.tipo, escena!.ancho, escena!.alto, escena!.inicioClip], ['video', 180, 320, 0.5]);
  assert.ok(Math.abs(escena!.duracionClip! - 2) < 0.1);
});

test('avisa de repeticiones excesivas y de un congelado largo', async () => {
  const dos = await preparado('clip-dos', {archivo: 'clip', duracion: 4});
  assert.doesNotMatch(dos.avisos, /se repite/);
  const muchas = await preparado('clip-muchas', {archivo: 'clip', duracion: 7});
  assert.match(muchas.avisos, /se repite 4 veces/);
  const congelado = await preparado('clip-congelado', {archivo: 'clip', duracion: 7, clipCorto: 'congelar'});
  assert.match(congelado.avisos, /congelado/);
  assert.doesNotMatch(congelado.avisos, /se repite/);
});

test('rechaza un "inicioClip" incompatible o puesto en una foto', async () => {
  await assert.rejects(preparado('clip-tarde', {archivo: 'clip', inicioClip: 1.8}), /no es compatible/);
  await assert.rejects(preparado('clip-foto', {archivo: 'foto', inicioClip: 1}), /solo sirve para clips/);
});
