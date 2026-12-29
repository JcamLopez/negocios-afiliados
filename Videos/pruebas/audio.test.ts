import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {after, test} from 'node:test';
import {duracion, leerMedicion, normalizarAudio} from '../scripts/audio.ts';
import {huella, remotion, rutasDe} from '../scripts/comun.ts';

const temporal = mkdtempSync(path.join(os.tmpdir(), 'audio-'));
after(() => rmSync(temporal, {recursive: true, force: true}));

const salidaFfmpeg = (i: string) =>
  `[Parsed_loudnorm_0]\n{\n"input_i" : "${i}",\n"input_tp" : "-7.33",\n"input_lra" : "2.80",\n` +
  '"input_thresh" : "-32.73",\n"target_offset" : "0.71"\n}\n';

test('lee la medición de loudnorm y rechaza el silencio', () => {
  assert.equal(leerMedicion(salidaFfmpeg('-22.62')).lufs, -22.62);
  assert.equal(leerMedicion(salidaFfmpeg('-22.62')).pico, -7.33);
  assert.throws(() => leerMedicion(salidaFfmpeg('-inf')), /silencio/);
  assert.throws(() => leerMedicion('nada'), /medición/);
});

test('normaliza un MP4 sin recodificar el video ni tocar la voz', async () => {
  const voz = rutasDe('02-powerbank').voz;
  const antesVoz = huella(voz);
  const entrada = path.join(temporal, 'entrada.mp4');
  const salida = path.join(temporal, 'salida.mp4');
  // Video mínimo con la voz real en estéreo, como lo exporta Remotion.
  const imagen = path.join(rutasDe('02-powerbank').assets, '02-frente.png');
  await remotion(
    ['ffmpeg', '-y', '-loop', '1', '-framerate', '30', '-i', imagen, '-i', voz, '-shortest',
      '-vf', 'scale=108:192', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ac', '2', entrada],
    true,
  );

  const {despues} = await normalizarAudio(entrada, salida, {lufs: -14, picoMaximo: -1.5});
  assert.ok(Math.abs(despues.lufs + 14) <= 1, `quedó en ${despues.lufs} LUFS`);
  assert.ok(despues.pico <= -1.5, `pico ${despues.pico} dBTP`);
  assert.equal(huella(voz), antesVoz);
  assert.ok(Math.abs((await duracion(salida)) - (await duracion(entrada))) < 0.002, 'cambió la duración');

  const video = async (mp4: string) => {
    const destino = `${mp4}.h264`;
    await remotion(['ffmpeg', '-y', '-i', mp4, '-map', '0:v:0', '-c', 'copy', '-f', 'h264', destino], true);
    return readFileSync(destino);
  };
  assert.ok((await video(entrada)).equals(await video(salida)), 'el video cambió');
});
