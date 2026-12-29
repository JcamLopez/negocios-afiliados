import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '..');
export const CACHE = path.join(RAIZ, '.cache');
const PROYECTOS = path.join(RAIZ, 'proyectos');

/** Error previsto: se muestra solo el mensaje, sin la traza. */
export class ErrorUsuario extends Error {}

export const ejecutar = (tarea: () => Promise<void>) => {
  tarea().catch((error: unknown) => {
    console.error(error instanceof ErrorUsuario ? `\n✖ ${error.message}\n` : error);
    process.exit(1);
  });
};

export const rutasDe = (slug: string, variante: string | null = null) => {
  const carpeta = path.join(PROYECTOS, slug);
  const assets = path.join(carpeta, 'assets');
  // Cada variante tiene su caché: se puede previsualizar junto al original.
  const cache = variante
    ? path.join(CACHE, 'variantes', slug, variante)
    : path.join(CACHE, 'proyectos', slug);
  return {
    slug,
    variante,
    carpeta,
    assets,
    config: path.join(carpeta, variante ? `config.${variante}.json` : 'config.json'),
    subtitulos: path.join(carpeta, 'subtitulos.json'),
    voz: path.join(assets, 'voz.mp3'),
    publico: path.join(cache, 'public'),
    props: path.join(cache, 'props.json'),
    salida: path.join(RAIZ, 'out', `${variante ? `${slug}-${variante}` : slug}.mp4`),
  };
};
export type Rutas = ReturnType<typeof rutasDe>;

const NOMBRE_VARIANTE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Lee `<slug> [--variante=b] [--guias]`. Lo que no reconoce es un error: un
 * "--variante" mal escrito no debe terminar renderizando (y pisando) el original.
 */
export const leerArgumentos = (args: string[], env: NodeJS.ProcessEnv = {}) => {
  if (env.npm_config_variante !== undefined) {
    throw new ErrorUsuario(
      'npm se quedó con "--variante" y no llegó al script. Falta "--" antes del nombre:\n' +
        `  npm run ${env.npm_lifecycle_event ?? 'render'} -- <slug> --variante=b`,
    );
  }
  let slug: string | null = null;
  let variante: string | null = null;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--guias') continue;
    if (arg === '--variante' || arg.startsWith('--variante=')) {
      const valor = arg === '--variante' ? (args[++i] ?? '') : arg.slice('--variante='.length);
      if (variante !== null) throw new ErrorUsuario('Indica "--variante" una sola vez.');
      if (!NOMBRE_VARIANTE.test(valor) || valor === 'original') {
        throw new ErrorUsuario(
          `Nombre de variante no válido: "${valor}". Usa minúsculas, números y guiones ("original" está reservado).`,
        );
      }
      variante = valor;
    } else if (arg.startsWith('-') || slug !== null) {
      throw new ErrorUsuario(`Argumento no reconocido: "${arg}"`);
    } else {
      slug = arg;
    }
  }
  return {slug, variante};
};

const variantesDe = (proyectos: string, slug: string) =>
  readdirSync(path.join(proyectos, slug))
    .map((archivo) => /^config\.(.+)\.json$/.exec(archivo)?.[1])
    .filter((v): v is string => v !== undefined && NOMBRE_VARIANTE.test(v));

export const resolverProyecto = (
  comando: string,
  {slug, variante}: ReturnType<typeof leerArgumentos>,
  proyectos = PROYECTOS,
): Rutas => {
  const disponibles = readdirSync(proyectos, {withFileTypes: true})
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  if (!slug || !disponibles.includes(slug)) {
    throw new ErrorUsuario(
      `${slug ? `No existe el proyecto "${slug}".` : 'Falta el nombre del proyecto.'}\n` +
        `  Uso: npm run ${comando} -- <slug>\n` +
        `  Proyectos: ${disponibles.join(', ') || '(ninguno)'}`,
    );
  }
  if (variante !== null) {
    const variantes = variantesDe(proyectos, slug);
    if (!variantes.includes(variante)) {
      throw new ErrorUsuario(
        `No existe proyectos/${slug}/config.${variante}.json\n` +
          `  Variantes de ${slug}: ${variantes.join(', ') || '(ninguna)'}`,
      );
    }
  }
  // out/<slug>-<variante>.mp4 puede coincidir entre proyectos: "x" + "pro-b" y "x-pro" + "b".
  const nombreSalida = (s: string, v: string | null) => (v === null ? s : `${s}-${v}`);
  const nombre = nombreSalida(slug, variante);
  const describir = (s: string, v: string | null) =>
    v === null ? `el proyecto "${s}"` : `la variante "${v}" de "${s}"`;
  for (const otro of disponibles) {
    for (const v of [null, ...variantesDe(proyectos, otro)]) {
      if ((otro === slug && v === variante) || nombreSalida(otro, v) !== nombre) continue;
      throw new ErrorUsuario(
        `out/${nombre}.mp4 le correspondería a ${describir(slug, variante)} y a ${describir(otro, v)}. ` +
          'Cambia el nombre de una de las variantes.',
      );
    }
  }
  return rutasDe(slug, variante);
};

export const leerProyecto = (comando: string): Rutas =>
  resolverProyecto(comando, leerArgumentos(process.argv.slice(2), process.env));

export const leerJson = (ruta: string): unknown => {
  if (!existsSync(ruta)) throw new ErrorUsuario(`No existe ${path.relative(RAIZ, ruta)}`);
  try {
    // El Bloc de notas puede guardar el archivo con BOM.
    return JSON.parse(readFileSync(ruta, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new ErrorUsuario(
      `${path.relative(RAIZ, ruta)} no es JSON válido (revisa comas y comillas): ${(error as Error).message}`,
    );
  }
};

export const huella = (ruta: string) =>
  createHash('sha256').update(readFileSync(ruta)).digest('hex');

export const correr = (programa: string, args: string[], silencioso = false) =>
  // Con `silencioso` devuelve lo que el programa escribió en stderr.
  new Promise<string>((resolve, reject) => {
    const hijo = spawn(programa, args, {
      cwd: RAIZ,
      stdio: silencioso ? ['ignore', 'ignore', 'pipe'] : 'inherit',
    });
    let errores = '';
    hijo.stderr?.on('data', (d: Buffer) => (errores += d.toString()));
    hijo.on('error', reject);
    hijo.on('close', (codigo) =>
      codigo === 0
        ? resolve(errores)
        : reject(
            new ErrorUsuario(
              `${path.basename(programa)} terminó con código ${codigo}\n${errores.slice(-2000)}`,
            ),
          ),
    );
  });

export const remotion = (args: string[], silencioso = false) =>
  correr(
    process.execPath,
    [path.join(RAIZ, 'node_modules/@remotion/cli/remotion-cli.js'), ...args],
    silencioso,
  );
