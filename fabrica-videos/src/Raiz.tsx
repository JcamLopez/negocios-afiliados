import {Composition} from 'remotion';
import {ALTO, ANCHO, FPS} from './diseno.ts';
import type {PropsVideo} from './tipos.ts';
import {Video} from './Video.tsx';

const vacio: PropsVideo = {
  duracionFrames: FPS,
  escenas: [],
  voz: null,
  musica: null,
  palabras: [],
  palabrasPorBloque: 3,
  mayusculas: true,
  guias: false,
};

// Las props reales llegan de scripts/ con --props.
export const Raiz: React.FC = () => (
  <Composition
    id="Video"
    component={Video}
    width={ANCHO}
    height={ALTO}
    fps={FPS}
    durationInFrames={FPS}
    defaultProps={vacio}
    calculateMetadata={({props}) => ({durationInFrames: props.duracionFrames})}
  />
);
