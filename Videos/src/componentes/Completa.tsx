import {AbsoluteFill} from 'remotion';
import {NEGRO, ZONA_SUBTITULOS, ZONA_TARJETA} from '../diseno.ts';
import type {Escena} from '../tipos.ts';
import {Medio} from './Medio.tsx';

/** Margen por encima de los subtítulos donde empieza el degradado inferior. */
const ENTRADA_DEGRADADO = 40;

/** El medio a pantalla completa, colocado según el marco que calculó preparar(). */
export const Completa: React.FC<{escena: Escena; zoom: number}> = ({escena, zoom}) => {
  const marco = escena.marco!;
  return (
    <AbsoluteFill style={{backgroundColor: marco.fondo ?? NEGRO, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: marco.izquierda,
          top: marco.arriba,
          width: marco.ancho,
          height: marco.alto,
          transform: `scale(${zoom})`,
          transformOrigin: `${marco.centroX - marco.izquierda}px ${marco.centroY - marco.arriba}px`,
          willChange: 'transform',
        }}
      >
        <Medio escena={escena} style={{display: 'block', width: '100%', height: '100%', maxWidth: 'none'}} />
      </div>

      {/* Degradados fuera del área del producto, para la barra y los subtítulos. */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: ZONA_TARJETA.y,
          // Sigue oscuro a la altura de la barra de progreso y se apaga antes del producto.
          background: 'linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.45) 85%, rgba(0,0,0,0))',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          top: ZONA_SUBTITULOS.y - ENTRADA_DEGRADADO,
          background: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.55) 35%)',
        }}
      />
    </AbsoluteFill>
  );
};
