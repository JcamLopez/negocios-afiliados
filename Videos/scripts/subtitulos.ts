import {
  copyFileSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {Readable, Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import type {Palabra} from '../src/tipos.ts';
import {CACHE, ErrorUsuario, RAIZ, correr, ejecutar, huella, leerProyecto, remotion} from './comun.ts';
import {leerConfig} from './config.ts';
import {corregirMarcas} from './marcas.ts';
import type {ArchivoSubtitulos} from './preparar.ts';

// Versiones fijas y verificadas por checksum: mismo resultado siempre.
const MOTOR = {
  carpeta: path.join(CACHE, 'whisper-1.9.2'),
  url: 'https://github.com/ggml-org/whisper.cpp/releases/download/v1.9.2/whisper-bin-x64.zip',
  sha256: '49dcc16de826f20bd53d44f947a1ae49dfa81f86cad67a64d80820cb192d674a',
};
const MODELO = {
  ruta: path.join(CACHE, 'modelos', 'ggml-large-v3-turbo.bin'),
  url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin',
  sha256: '1fc70f774d38eb169993ac391eea357ef47c88757ef72ee5943879b7e8e2bc69',
};

const descargar = async (url: string, destino: string, sha256: string, nombre: string) => {
  mkdirSync(path.dirname(destino), {recursive: true});
  const parcial = `${destino}.descarga`;
  const respuesta = await fetch(url).catch(() => null);
  if (!respuesta?.ok || !respuesta.body) {
    throw new ErrorUsuario(`No se pudo descargar ${nombre}. Revisa tu conexión y repite el comando.`);
  }
  const total = Number(respuesta.headers.get('content-length'));
  let recibido = 0;
  let mostrado = -1;
  const progreso = new Transform({
    transform(trozo: Buffer, _, listo) {
      recibido += trozo.length;
      const porcentaje = Math.floor((recibido / total) * 20) * 5;
      if (porcentaje > mostrado) {
        mostrado = porcentaje;
        console.log(`  ${nombre}: ${porcentaje}%`);
      }
      listo(null, trozo);
    },
  });
  await pipeline(Readable.fromWeb(respuesta.body as never), progreso, createWriteStream(parcial));

  const hash = createHash('sha256');
  await pipeline(createReadStream(parcial), hash);
  if (hash.digest('hex') !== sha256) {
    rmSync(parcial);
    throw new ErrorUsuario(`La descarga de ${nombre} llegó dañada. Repite el comando.`);
  }
  renameSync(parcial, destino);
};

const instalarMotor = async () => {
  const ejecutable = path.join(MOTOR.carpeta, 'Release', 'whisper-cli.exe');
  if (existsSync(ejecutable)) return ejecutable;
  if (process.platform !== 'win32') {
    throw new ErrorUsuario('La instalación automática de whisper.cpp está preparada solo para Windows.');
  }
  console.log('Primera vez: instalando whisper.cpp…');
  const zip = `${MOTOR.carpeta}.zip`;
  await descargar(MOTOR.url, zip, MOTOR.sha256, 'whisper.cpp');
  mkdirSync(MOTOR.carpeta, {recursive: true});
  // tar.exe viene con Windows 10/11 y descomprime zip.
  const tar = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe');
  await correr(tar, ['-xf', zip, '-C', MOTOR.carpeta], true);
  rmSync(zip);
  return ejecutable;
};

type SalidaWhisper = {
  transcription: {text: string; offsets: {from: number; to: number}; tokens: {t_dtw: number}[]}[];
};

/**
 * DTW marca cada token hacia el final de su sonido. Medido contra un audio con
 * tiempos conocidos, el retraso es estable (mediana 0,17 s). Los `offsets` de
 * whisper.cpp se desvían hasta 0,6 s, así que solo sirven de respaldo.
 */
const RETRASO_DTW = 0.17;

const extraerPalabras = (salida: SalidaWhisper): Palabra[] => {
  const palabras: Palabra[] = [];
  for (const {text, offsets, tokens} of salida.transcription) {
    const texto = text.trim();
    if (!texto) continue;
    const marcas = tokens.map((t) => t.t_dtw / 100).filter((t) => t >= 0);
    const fin = marcas.at(-1) ?? offsets.to / 1000;
    const anterior = palabras.at(-1);
    // Signos sueltos o trozos sin espacio delante pertenecen a la palabra anterior.
    if (anterior && (!text.startsWith(' ') || !/[\p{L}\p{N}]/u.test(texto))) {
      anterior.texto += texto;
      anterior.fin = Math.max(anterior.fin, fin);
      continue;
    }
    const inicio = marcas[0] === undefined ? offsets.from / 1000 : marcas[0] - RETRASO_DTW;
    palabras.push({texto, inicio: Math.max(inicio, (anterior?.inicio ?? -0.05) + 0.05), fin});
  }
  const redondear = (n: number) => Math.round(n * 1000) / 1000;
  return palabras.map(({texto, inicio, fin}, i) => {
    const siguiente = palabras[i + 1]?.inicio ?? Infinity;
    return {
      texto,
      inicio: redondear(inicio),
      fin: redondear(Math.min(siguiente, Math.max(fin, inicio + 0.1))),
    };
  });
};

ejecutar(async () => {
  const rutas = leerProyecto('subtitulos');
  if (rutas.variante) {
    throw new ErrorUsuario(
      `Las variantes comparten voz y subtítulos. Ejecuta sin "--variante": npm run subtitulos -- ${rutas.slug}`,
    );
  }
  const config = leerConfig(rutas);
  if (!existsSync(rutas.voz)) {
    throw new ErrorUsuario(`Falta el audio de ElevenLabs en:\n  ${rutas.voz}`);
  }
  const whisper = await instalarMotor();
  if (!existsSync(MODELO.ruta)) {
    console.log('Primera vez: descargando el modelo de voz (1,6 GB, solo una vez)…');
    await descargar(MODELO.url, MODELO.ruta, MODELO.sha256, 'modelo');
  }

  const temporal = mkdtempSync(path.join(CACHE, 'transcripcion-'));
  try {
    const wav = path.join(temporal, 'voz.wav');
    const base = path.join(temporal, 'salida');
    await remotion(['ffmpeg', '-y', '-i', rutas.voz, '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav], true);

    console.log('Transcribiendo en este equipo…');
    // En forma de frase, whisper respeta mucho mejor la escritura de las marcas.
    const {producto, subtitulos} = config;
    const pista = [`Reseña de ${producto}. ${producto} es un dispositivo.`, ...subtitulos.vocabulario].join(' ');
    await correr(
      whisper,
      [
        ...['-m', MODELO.ruta, '-f', wav, '-l', 'es'],
        ...['-t', String(Math.max(1, os.availableParallelism() - 1))],
        ...['-ml', '1', '-sow', '-sns'],
        ...['--dtw', 'large.v3.turbo', '-nfa'],
        ...['--prompt', pista],
        ...['-ojf', '-of', base],
      ],
      true,
    );

    const salida = JSON.parse(readFileSync(`${base}.json`, 'utf8')) as SalidaWhisper;
    const palabras = corregirMarcas(extraerPalabras(salida), [producto, ...subtitulos.vocabulario]);
    if (!palabras.length) throw new ErrorUsuario('No se detectó voz en voz.mp3.');

    // Conserva las correcciones hechas a mano en la versión anterior.
    if (existsSync(rutas.subtitulos)) {
      copyFileSync(rutas.subtitulos, path.join(rutas.carpeta, 'subtitulos.anterior.json'));
    }
    const archivo: ArchivoSubtitulos = {voz: huella(rutas.voz), palabras};
    // Una palabra por línea: fácil de corregir a mano.
    const lineas = palabras.map((p) => `    ${JSON.stringify(p)}`).join(',\n');
    writeFileSync(
      rutas.subtitulos,
      `{\n  "voz": ${JSON.stringify(archivo.voz)},\n  "palabras": [\n${lineas}\n  ]\n}\n`,
    );
    console.log(`\n${palabras.map((p) => p.texto).join(' ')}\n`);
    console.log(`✔ ${palabras.length} palabras en ${path.relative(RAIZ, rutas.subtitulos)}`);
    console.log('  Si algún nombre quedó mal escrito, corrige su "texto" en ese archivo.');
  } finally {
    rmSync(temporal, {recursive: true, force: true});
  }
});
