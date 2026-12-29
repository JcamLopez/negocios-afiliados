import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import {imageSize} from 'image-size';
import {ALL_FORMATS, FilePathSource, Input} from 'mediabunny';
import {planClip} from '../src/componentes/clip.ts';
import {calcularMarco} from '../src/componentes/encuadre.ts';
import {FPS, ZONA_BAJO_TITULAR, ZONA_TARJETA} from '../src/diseno.ts';
import type {Escena, Palabra, PropsVideo} from '../src/tipos.ts';
import {buscarProducto} from './catalogo.ts';
import {ErrorUsuario, RAIZ, huella, leerJson, type Rutas} from './comun.ts';
import {leerConfig, type Config} from './config.ts';
import {calcularInicios} from './tiempos.ts';

const IMAGENES = ['.jpg', '.jpeg', '.png', '.webp'];
const EXTENSIONES = [...IMAGENES, '.mp4'];
const COLA_SEGUNDOS = 0.6;
const SEGUNDOS_POR_ESCENA_SIN_VOZ = 3;
/** Ampliación a partir de la cual una foto a pantalla completa puede verse borrosa. */
const AMPLIACION_MAXIMA = 2.5;
/** Un clip que se ve más veces que esto ya cansa. */
const REPETICIONES_MAXIMAS = 2;
/** Lo mínimo que debe quedar de un clip después de "inicioClip". */
const RESTO_MINIMO_CLIP = 0.5;

export type ArchivoSubtitulos = {
  /** sha256 de la voz.mp3 transcrita: detecta subtítulos de un audio anterior. */
  voz: string;
  palabras: Palabra[];
};

const abrir = async <T>(ruta: string, leer: (input: Input) => Promise<T>): Promise<T> => {
  const input = new Input({source: new FilePathSource(ruta), formats: ALL_FORMATS});
  try {
    return await leer(input);
  } catch (error) {
    throw new ErrorUsuario(
      `No se pudo leer ${path.relative(RAIZ, ruta)}; puede estar dañado o tener la extensión cambiada (${(error as Error).message})`,
    );
  } finally {
    input.dispose();
  }
};

/** "01-gancho" encuentra 01-gancho.jpg, .png, .webp o .mp4; con extensión busca ese archivo exacto. */
const buscarMedio = (assets: string, nombre: string): string | null => {
  const archivos = existsSync(assets) ? readdirSync(assets) : [];
  const encontrados = archivos.filter((a) => {
    const {name, ext} = path.parse(a);
    return (
      EXTENSIONES.includes(ext.toLowerCase()) &&
      [a.toLowerCase(), name.toLowerCase()].includes(nombre.toLowerCase())
    );
  });
  if (encontrados.length > 1) {
    throw new ErrorUsuario(`Hay varios archivos para "${nombre}": ${encontrados.join(', ')}. Deja solo uno.`);
  }
  return encontrados[0] ?? null;
};

const medir = async (ruta: string): Promise<Pick<Escena, 'tipo' | 'ancho' | 'alto' | 'duracionClip'>> => {
  if (path.extname(ruta).toLowerCase() === '.mp4') {
    return abrir(ruta, async (input) => {
      const pista = await input.getPrimaryVideoTrack();
      if (!pista) throw new Error('no contiene video');
      return {
        tipo: 'video',
        ancho: pista.displayWidth,
        alto: pista.displayHeight,
        duracionClip: await pista.computeDuration(),
      };
    });
  }
  try {
    const {width, height, orientation = 1} = imageSize(readFileSync(ruta));
    // Las fotos de celular pueden venir giradas por EXIF.
    const [ancho, alto] = orientation >= 5 ? [height, width] : [width, height];
    return {tipo: 'imagen', ancho, alto, duracionClip: null};
  } catch (error) {
    throw new ErrorUsuario(
      `No se pudo leer la imagen ${path.relative(RAIZ, ruta)} (${(error as Error).message}). Vuelve a exportarla como JPG o PNG.`,
    );
  }
};

const leerSubtitulos = (rutas: Rutas): ArchivoSubtitulos => {
  const datos = leerJson(rutas.subtitulos) as Partial<ArchivoSubtitulos>;
  const valido =
    typeof datos.voz === 'string' &&
    Array.isArray(datos.palabras) &&
    datos.palabras.every(
      (p) => typeof p?.texto === 'string' && typeof p.inicio === 'number' && typeof p.fin === 'number',
    );
  if (!valido) {
    throw new ErrorUsuario(`subtitulos.json está incompleto. Ejecuta: npm run subtitulos -- ${rutas.slug}`);
  }
  return datos as ArchivoSubtitulos;
};

const copiarSiCambio = (origen: string, destino: string) => {
  const o = statSync(origen);
  const d = existsSync(destino) ? statSync(destino) : null;
  if (d && d.size === o.size && Math.abs(d.mtimeMs - o.mtimeMs) < 1000) return;
  mkdirSync(path.dirname(destino), {recursive: true});
  copyFileSync(origen, destino);
  utimesSync(destino, o.atime, o.mtime);
};

type Opciones = {
  /** Render: lo que falta es un error. En dev solo se avisa. */
  estricto: boolean;
  guias?: boolean;
  /** Ya leída por quien llama; así los avisos no se repiten. */
  config?: Config;
  /** Solo para las pruebas: otro productos.json. */
  catalogo?: string;
};

/**
 * Valida el proyecto, copia a .cache/ únicamente los archivos que usa el video
 * y escribe las props que lee Remotion.
 */
export const preparar = async (rutas: Rutas, opciones: Opciones) => {
  const {estricto, guias = false, config = leerConfig(rutas), catalogo} = opciones;
  // Se consulta antes de copiar nada: sin producto no hay cierre.
  const cierre = config.escenas.some((e) => e.composicion === 'cierre')
    ? buscarProducto(rutas.slug, catalogo)
    : null;
  const faltantes: string[] = [];
  const usados = new Map<string, string>();
  const publicar = (origen: string, nombre: string) => {
    usados.set(nombre, origen);
    return nombre;
  };

  const medios = await Promise.all(
    config.escenas.map(async ({archivo: nombre}) => {
      const sinMedio = {archivo: null, tipo: 'imagen' as const, ancho: 4, alto: 5, duracionClip: null};
      // Un cierre sin foto no busca ningún archivo.
      if (nombre === null) return {...sinMedio, nombre: 'cierre'};
      const archivo = buscarMedio(rutas.assets, nombre);
      if (!archivo) {
        faltantes.push(`assets/${nombre}${path.extname(nombre) ? '' : ' (.jpg, .png, .webp o .mp4)'}`);
        return {...sinMedio, nombre};
      }
      const ruta = path.join(rutas.assets, archivo);
      return {nombre, archivo: publicar(ruta, `escenas/${archivo}`), ...(await medir(ruta))};
    }),
  );

  let total = config.escenas.reduce((s, e) => s + (e.duracion ?? SEGUNDOS_POR_ESCENA_SIN_VOZ), 0);
  let voz: string | null = null;
  let palabras: Palabra[] = [];
  if (existsSync(rutas.voz)) {
    total = (await abrir(rutas.voz, (input) => input.computeDuration())) + COLA_SEGUNDOS;
    voz = publicar(rutas.voz, 'voz.mp3');
    if (!existsSync(rutas.subtitulos)) {
      faltantes.push(`subtitulos.json → npm run subtitulos -- ${rutas.slug}`);
    } else {
      const subtitulos = leerSubtitulos(rutas);
      palabras = subtitulos.palabras;
      if (subtitulos.voz !== huella(rutas.voz)) {
        faltantes.push(`subtítulos al día: voz.mp3 cambió → npm run subtitulos -- ${rutas.slug}`);
      }
    }
  } else {
    faltantes.push('assets/voz.mp3 (audio de ElevenLabs)');
  }

  if (faltantes.length) {
    const lista = faltantes.map((f) => `  - ${f}`).join('\n');
    if (estricto) throw new ErrorUsuario(`Falta en proyectos/${rutas.slug}:\n${lista}`);
    console.warn(`\n⚠ Vista previa incompleta, falta:\n${lista}\n`);
  }

  let musica: PropsVideo['musica'] = null;
  if (config.musica.archivo) {
    const base = config.musica.archivo.startsWith('assets/') ? rutas.carpeta : RAIZ;
    const ruta = path.join(base, config.musica.archivo);
    if (existsSync(ruta)) {
      musica = {
        archivo: publicar(ruta, `pista${path.extname(ruta)}`),
        volumen: config.musica.volumen,
      };
    } else {
      console.warn(`\n⚠ No existe ${config.musica.archivo}: el video sale sin música.\n`);
    }
  }

  const duracionFrames = Math.ceil(total * FPS);
  const nombreConfig = path.basename(rutas.config);
  let inicios: number[];
  try {
    inicios = calcularInicios(config.escenas, palabras, total, nombreConfig);
  } catch (error) {
    if (estricto || !(error instanceof ErrorUsuario) || !config.escenas.some((e) => e.desde !== null)) {
      throw error;
    }
    console.warn(`\n⚠ Vista previa sin anclas "desde":\n  ${error.message}\n`);
    const sinAnclas = config.escenas.map((e) => ({...e, desde: null}));
    inicios = calcularInicios(sinAnclas, palabras, total, nombreConfig);
  }
  const escenas = medios.map((medio, i): Escena => {
    const pedida = config.escenas[i]!;
    const campo = `${nombreConfig}: escenas[${i}]`;
    const inicioFrame = inicios[i]!;
    // La última escena siempre llega hasta el final del video.
    const largo = (inicios[i + 1] ?? duracionFrames) - inicioFrame;
    let {composicion} = pedida;
    let marco: Escena['marco'] = null;

    if (composicion === 'completa') {
      const zona = pedida.titular ? ZONA_BAJO_TITULAR : ZONA_TARJETA;
      if (medio.archivo && pedida.encuadre) marco = calcularMarco(medio, pedida.encuadre, zona);
      if (!marco) {
        composicion = pedida.titular ? 'titular' : 'tarjeta';
        const motivo = !medio.archivo
          ? 'falta el archivo'
          : !pedida.encuadre
            ? 'falta "encuadre" (no se sabe dónde está el producto)'
            : 'el producto no cabe en la zona segura al cubrir la pantalla';
        console.warn(`⚠ ${campo}: ${motivo}; se usa la composición "${composicion}".`);
      } else if (marco.ancho / medio.ancho > AMPLIACION_MAXIMA) {
        console.warn(
          `⚠ ${campo}: "${medio.nombre}" se amplía ${(marco.ancho / medio.ancho).toFixed(1)} veces; puede verse borroso.`,
        );
      }
    }

    const inicioClip = pedida.inicioClip ?? 0;
    if (medio.archivo && medio.tipo === 'imagen' && pedida.inicioClip !== null) {
      throw new ErrorUsuario(`${campo}.inicioClip solo sirve para clips MP4; "${medio.nombre}" es una foto.`);
    }
    if (medio.tipo === 'video') {
      const dura = medio.duracionClip ?? 0;
      if (inicioClip > 0 && dura - inicioClip < RESTO_MINIMO_CLIP) {
        throw new ErrorUsuario(
          `${campo}.inicioClip (${inicioClip} s) no es compatible con "${medio.nombre}", que dura ` +
            `${dura.toFixed(2)} s: deben quedar al menos ${RESTO_MINIMO_CLIP} s.`,
        );
      }
      const plan = planClip(dura, inicioClip, largo, FPS);
      const disponible = `${(plan.largo / FPS).toFixed(1)} s para una escena de ${(largo / FPS).toFixed(1)} s`;
      if (pedida.clipCorto === 'repetir' && plan.veces > REPETICIONES_MAXIMAS) {
        console.warn(`⚠ ${campo}: el clip se repite ${plan.veces} veces (${disponible}).`);
      } else if (pedida.clipCorto === 'congelar' && largo - plan.largo > FPS) {
        console.warn(`⚠ ${campo}: el clip queda congelado más de 1 s (${disponible}).`);
      }
    }

    return {
      ...medio,
      inicioFrame,
      duracionFrames: largo,
      composicion,
      titular: pedida.titular,
      marco,
      inicioClip,
      clipCorto: pedida.clipCorto,
      cierre: composicion === 'cierre' ? cierre : null,
    };
  });

  const props: PropsVideo = {
    duracionFrames,
    escenas,
    voz,
    musica,
    palabras,
    palabrasPorBloque: config.subtitulos.palabrasPorBloque,
    mayusculas: config.subtitulos.mayusculas,
    guias,
  };

  // Sincroniza la carpeta pública sin tocar lo que no cambió.
  mkdirSync(rutas.publico, {recursive: true});
  for (const anterior of readdirSync(rutas.publico, {recursive: true, withFileTypes: true})) {
    if (!anterior.isFile()) continue;
    const ruta = path.join(anterior.parentPath, anterior.name);
    if (!usados.has(path.relative(rutas.publico, ruta).replaceAll('\\', '/'))) rmSync(ruta);
  }
  for (const [nombre, origen] of usados) copiarSiCambio(origen, path.join(rutas.publico, nombre));
  writeFileSync(rutas.props, JSON.stringify(props));

  return props;
};
