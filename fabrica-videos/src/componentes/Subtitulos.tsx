import {useMemo} from 'react';
import {interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {AMARILLO, FUENTE, ZONA_SUBTITULOS} from '../diseno.ts';
import type {Palabra} from '../tipos.ts';
import {crearBloques} from './bloques.ts';

const TAMANO = 84;
const ESCALA_ACTIVA = 1.1;
const BORDE = 16;
/** Ancho medio de una letra de Montserrat 800, en proporción al tamaño. */
const ANCHO_LETRA = {mayusculas: 0.78, minusculas: 0.66};

type Props = {palabras: Palabra[]; porBloque: number; mayusculas: boolean};

export const Subtitulos: React.FC<Props> = ({palabras, porBloque, mayusculas}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bloques = useMemo(() => crearBloques(palabras, porBloque), [palabras, porBloque]);

  const aFrame = (segundos: number) => Math.round(segundos * fps);
  const bloque = bloques.find((b) => frame >= aFrame(b.inicio) && frame < aFrame(b.fin));
  if (!bloque) return null;

  // La última palabra que ya empezó es la activa.
  const activa = bloque.palabras.findLastIndex((p) => frame >= aFrame(p.inicio));

  // Una palabra muy larga encoge el bloque en vez de salirse de la zona segura.
  const letras = Math.max(...bloque.palabras.map((p) => p.texto.length));
  const anchoLetra = mayusculas ? ANCHO_LETRA.mayusculas : ANCHO_LETRA.minusculas;
  const disponible = (ZONA_SUBTITULOS.ancho - BORDE) / ESCALA_ACTIVA;
  const tamano = Math.min(TAMANO, disponible / (letras * anchoLetra));

  return (
    <div
      style={{
        position: 'absolute',
        left: ZONA_SUBTITULOS.x,
        top: ZONA_SUBTITULOS.y,
        width: ZONA_SUBTITULOS.ancho,
        height: ZONA_SUBTITULOS.alto,
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        justifyContent: 'center',
        columnGap: tamano * 0.42,
        fontFamily: FUENTE,
        fontWeight: 800,
        fontSize: tamano,
        lineHeight: 1.25,
        textTransform: mayusculas ? 'uppercase' : 'none',
      }}
    >
      {bloque.palabras.map((palabra, i) => {
        const pulso =
          i === activa
            ? spring({
                frame: frame - aFrame(palabra.inicio),
                fps,
                config: {damping: 13, stiffness: 220, mass: 0.6},
              })
            : 0;
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              color: interpolateColors(Math.min(1, pulso * 2), [0, 1], ['#FFFFFF', AMARILLO]),
              transform: `scale(${interpolate(pulso, [0, 1], [1, ESCALA_ACTIVA])})`,
              WebkitTextStroke: `${BORDE}px #000`,
              paintOrder: 'stroke fill',
              textShadow: '0 8px 18px rgba(0,0,0,0.65)',
              zIndex: i === activa ? 1 : 0,
            }}
          >
            {palabra.texto}
          </span>
        );
      })}
    </div>
  );
};
