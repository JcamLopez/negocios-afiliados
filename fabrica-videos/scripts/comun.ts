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

export const rutasDe = (slug: string) => {
  const carpeta = path.join(PROYECTOS, slug);
  const assets = path.join(carpeta, 'assets');
  return {
    slug,
    carpeta,
    assets,
    config: path.join(carpeta, 'config.json'),
    subtitulos: path.join(carpeta, 'subtitulos.json'),
    voz: path.join(assets, 'voz.mp3'),
    publico: path.join(CACHE, 'proyectos', slug, 'public'),
    props: path.join(CACHE, 'proyectos', slug, 'props.json'),
  };
};
export type Rutas = ReturnType<typeof rutasDe>;

export const leerSlug = (comando: string): Rutas => {
  const slug = process.argv.slice(2).find((a) => !a.startsWith('-'));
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
  return rutasDe(slug);
};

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
