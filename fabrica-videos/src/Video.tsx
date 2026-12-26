import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile} from 'remotion';
import {BarraProgreso} from './componentes/BarraProgreso.tsx';
import {EscenaProducto} from './componentes/EscenaProducto.tsx';
import {Guias} from './componentes/Guias.tsx';
import {Subtitulos} from './componentes/Subtitulos.tsx';
import {FPS, FRAMES_TRANSICION} from './diseno.ts';
import type {PropsVideo} from './tipos.ts';

const FADE_OUT_MUSICA = 2 * FPS;

export const Video: React.FC<PropsVideo> = (props) => {
  const {duracionFrames, escenas, voz, musica} = props;
  const ultima = escenas.length - 1;

  return (
    <AbsoluteFill style={{backgroundColor: '#15171c'}}>
      {escenas.map((escena, i) => (
        // Cada escena sigue viva 8 frames más, debajo de la que entra.
        <Sequence
          key={i}
          name={escena.nombre}
          from={escena.inicioFrame}
          durationInFrames={escena.duracionFrames + (i === ultima ? 0 : FRAMES_TRANSICION)}
        >
          <EscenaProducto escena={escena} primera={i === 0} />
        </Sequence>
      ))}

      <Subtitulos
        palabras={props.palabras}
        porBloque={props.palabrasPorBloque}
        mayusculas={props.mayusculas}
      />
      <BarraProgreso />
      {props.guias ? <Guias /> : null}

      {voz ? <Html5Audio src={staticFile(voz)} /> : null}
      {musica ? (
        <Html5Audio
          loop
          loopVolumeCurveBehavior="extend"
          src={staticFile(musica.archivo)}
          volume={(f) =>
            interpolate(
              f,
              [Math.max(0, duracionFrames - FADE_OUT_MUSICA), duracionFrames - 1],
              [musica.volumen, 0],
              {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
            )
          }
        />
      ) : null}
    </AbsoluteFill>
  );
};
