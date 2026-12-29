// Fija los tiempos de los videos publicados (etiqueta linea-base-v1).
// Pasan por el mismo preparar() que usa el render, escribiendo en una carpeta temporal.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, test} from 'node:test';
import {rutasDe} from '../scripts/comun.ts';
import {preparar} from '../scripts/preparar.ts';

const temporal = mkdtempSync(path.join(os.tmpdir(), 'tiempos-'));
after(() => rmSync(temporal, {recursive: true, force: true}));

const LINEA_BASE = [
  {
    slug: '01-ticnote',
    duracionFrames: 908,
    // [archivo, frame de inicio, duración en frames]
    escenas: [
      ['01-gancho', 0, 90],
      ['02-producto', 90, 204],
      ['03-detalle', 294, 205],
      ['04-uso', 499, 204],
      ['05-cierre', 703, 205],
    ],
    palabras: 90,
    huellaTiempos: 'ba2298334ae23c2e2354eda26da6063b554b9a8bf46cf4a7a3ee91904c3074ce',
  },
  {
    slug: '02-powerbank',
    duracionFrames: 965,
    escenas: [
      ['01-gancho', 0, 90],
      ['02-frente', 90, 146],
      ['03-soporte', 236, 146],
      ['04-estuche', 382, 145],
      ['05-puertos', 527, 146],
      ['ref-specs-soporte', 673, 146],
      ['ref-specs-etiqueta', 819, 146],
    ],
    palabras: 85,
    huellaTiempos: '2cd49d62f568428606978a7b917ef50e2c04464764925c49f2d900f343cb6028',
  },
];

for (const base of LINEA_BASE) {
  test(`${base.slug}: conserva los tiempos de la línea base`, async () => {
    const carpeta = path.join(temporal, base.slug);
    const rutas = {
      ...rutasDe(base.slug),
      publico: path.join(carpeta, 'public'),
      props: path.join(carpeta, 'props.json'),
    };
    const props = await preparar(rutas, {estricto: true});

    assert.equal(props.duracionFrames, base.duracionFrames);
    assert.deepEqual(
      props.escenas.map((e) => [e.nombre, e.inicioFrame, e.duracionFrames]),
      base.escenas,
    );
    assert.equal(props.palabras.length, base.palabras);
    // Solo los tiempos: corregir a mano la escritura de una palabra no rompe la prueba.
    const tiempos = JSON.stringify(props.palabras.map((p) => [p.inicio, p.fin]));
    assert.equal(createHash('sha256').update(tiempos).digest('hex'), base.huellaTiempos);
  });
}
