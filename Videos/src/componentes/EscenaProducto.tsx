import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {FRAMES_TRANSICION, ZONA_BAJO_TITULAR, ZONA_TARJETA, ZOOM_FINAL} from '../diseno.ts';
import type {Escena} from '../tipos.ts';
import {Cierre} from './Cierre.tsx';
import {Completa} from './Completa.tsx';
import {Tarjeta} from './Tarjeta.tsx';
import {Titular} from './Titular.tsx';

/** Entrada, zoom y composición de una escena. */
export const EscenaProducto: React.FC<{escena: Escena; primera: boolean}> = ({escena, primera}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const entrada = primera
    ? 1
    : interpolate(frame, [0, FRAMES_TRANSICION], [0, 1], {
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      });
  const zoom = interpolate(frame, [0, durationInFrames - 1], [1, ZOOM_FINAL], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{opacity: entrada}}>
      {escena.composicion === 'cierre' ? (
        <Cierre escena={escena} />
      ) : escena.composicion === 'completa' ? (
        <Completa escena={escena} zoom={zoom} />
      ) : (
        <Tarjeta
          escena={escena}
          zona={escena.composicion === 'titular' ? ZONA_BAJO_TITULAR : ZONA_TARJETA}
          zoom={zoom}
        />
      )}
      {escena.titular ? <Titular texto={escena.titular} /> : null}
    </AbsoluteFill>
  );
};
