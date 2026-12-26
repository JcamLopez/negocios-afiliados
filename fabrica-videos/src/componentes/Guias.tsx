import {AbsoluteFill} from 'remotion';
import {ALTO, ANCHO, MARGEN} from '../diseno.ts';

const rojo = 'rgba(255,0,60,0.35)';

export const Guias: React.FC = () => (
  <AbsoluteFill>
    <div style={{position: 'absolute', top: 0, width: ANCHO, height: ALTO * MARGEN.superior, background: rojo}} />
    <div style={{position: 'absolute', bottom: 0, width: ANCHO, height: ALTO * MARGEN.inferior, background: rojo}} />
    <div
      style={{
        position: 'absolute',
        right: 0,
        top: ALTO * MARGEN.superior,
        bottom: ALTO * MARGEN.inferior,
        width: ANCHO * MARGEN.derecho,
        background: rojo,
      }}
    />
  </AbsoluteFill>
);
