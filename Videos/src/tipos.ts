import type {ClipCorto} from './componentes/clip.ts';
import type {Marco} from './componentes/encuadre.ts';

// Datos que los scripts preparan y la plantilla recibe ya resueltos.
// Son `type` (no `interface`) porque Remotion lo exige para las props.

export type Palabra = {
  texto: string;
  /** Segundos desde el inicio de voz.mp3 */
  inicio: number;
  fin: number;
};

export type Composicion = 'tarjeta' | 'completa' | 'titular' | 'cierre';

export type Escena = {
  /** Nombre pedido en config.json; se muestra si falta el archivo. */
  nombre: string;
  /** Ruta dentro de la carpeta pública, o null si el archivo aún no existe. */
  archivo: string | null;
  tipo: 'imagen' | 'video';
  ancho: number;
  alto: number;
  /** Solo clips: duración real del archivo, para repetirlo si queda corto. */
  duracionClip: number | null;
  inicioFrame: number;
  duracionFrames: number;
  /** La que se dibuja de verdad: "completa" sin encuadre seguro llega como "tarjeta". */
  composicion: Composicion;
  titular: string | null;
  /** Solo "completa": dónde va el medio. */
  marco: Marco | null;
  /** Solo clips: segundo del archivo en el que empieza. */
  inicioClip: number;
  clipCorto: ClipCorto;
  /** Solo "cierre": datos del catálogo. */
  cierre: {numero: string; nombre: string} | null;
};

export type PropsVideo = {
  duracionFrames: number;
  escenas: Escena[];
  voz: string | null;
  musica: {archivo: string; volumen: number} | null;
  palabras: Palabra[];
  palabrasPorBloque: number;
  mayusculas: boolean;
  /** Dibuja las zonas prohibidas. Solo se puede activar en `npm run dev`. */
  guias: boolean;
};
