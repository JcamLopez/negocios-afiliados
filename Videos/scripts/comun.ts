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

const variantesDe = (slug: string) =>
  readdirSync(path.join(PROYECTOS, slug))
    .map((archivo) => /^config\.(.+)\.json$/.exec(archivo)?.[1])
    .filter((v): v is string => v !== undefined && NOMBRE_VARIANTE.test(v));

export const resolverProyecto = (
  comando: string,
  {slug, variante}: ReturnType<typeof leerArgumentos>,
): Rutas => {
  const disponibles = readdirSync(PROYECTOS, {withFileTypes: true})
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
    const variantes = variantesDe(slug);
    if (!variantes.includes(variante)) {
      throw new ErrorUsuario(
        `No existe proyectos/${slug}/config.${variante}.json\n` +
          `  Variantes de ${slug}: ${variantes.join(', ') || '(ninguna)'}`,
      );
    }
  }
  // Un proyecto "x-b" y la variante "b" de "x" exportarían el mismo out/x-b.mp4.
  const nombre = variante === null ? slug : `${slug}-${variante}`;
  const choca =
    variante === null
      ? disponibles.some((p) => slug.startsWith(`${p}-`) && variantesDe(p).includes(slug.slice(p.length + 1)))
      : disponibles.includes(nombre);
  if (choca) {
    throw new ErrorUsuario(
      `out/${nombre}.mp4 le correspondería a un proyecto y a una variante. Cambia el nombre de la variante.`,
    );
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
  new Promise<void>((resolve, reject) => {
    const hijo = spawn(programa, args, {
      cwd: RAIZ,
      stdio: silencioso ? ['ignore', 'ignore', 'pipe'] : 'inherit',
    });
    let errores = '';
    hijo.stderr?.on('data', (d: Buffer) => (errores += d.toString()));
    hijo.on('error', reject);
    hijo.on('close', (codigo) =>
      codigo === 0
        ? resolve()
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
