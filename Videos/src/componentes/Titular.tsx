import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {CREMA, FRAMES_TRANSICION, NEGRO, ROJO, ZONA_TITULAR} from '../diseno.ts';
import {TextoAjustado} from './TextoAjustado.tsx';

const RELLENO = {horizontal: 36, vertical: 26};
const FILETE = {alto: 12, separacion: 16};

/**
 * Titular editorial: caja crema, texto negro y filete rojo. Se ve desde el primer
 * fotograma (solo crece y se dibuja el filete), así sirve como gancho.
 */
export const Titular: React.FC<{texto: string}> = ({texto}) => {
  const frame = useCurrentFrame();
  const avance = interpolate(frame, [0, FRAMES_TRANSICION], [0, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: ZONA_TITULAR.x,
        top: ZONA_TITULAR.y,
        width: ZONA_TITULAR.ancho,
        height: ZONA_TITULAR.alto,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          backgroundColor: CREMA,
          borderRadius: 18,
          padding: `${RELLENO.vertical}px ${RELLENO.horizontal}px`,
          boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
          textAlign: 'center',
          // Siempre por debajo de 1: nunca se sale de la zona segura.
          transform: `scale(${0.94 + 0.06 * avance})`,
        }}
      >
        <TextoAjustado
          texto={texto}
          color={NEGRO}
          ancho={ZONA_TITULAR.ancho - RELLENO.horizontal * 2}
          alto={ZONA_TITULAR.alto - RELLENO.vertical * 2 - FILETE.alto - FILETE.separacion}
          tamanoMaximo={82}
          lineasMaximas={3}
        />
        <div
          style={{
            height: FILETE.alto,
            marginTop: FILETE.separacion,
            backgroundColor: ROJO,
            transform: `scaleX(${0.25 + 0.75 * avance})`,
          }}
        />
      </div>
    </div>
  );
};
