import {useEffect, useMemo, useState} from 'react';
import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from 'remotion';
import {AMARILLO, FUENTE, ZONA_SUBTITULOS} from '../diseno.ts';
import {fuenteLista} from '../fuente.ts';
import type {Palabra} from '../tipos.ts';
import {ajustarBloque} from './ajuste.ts';
import {crearBloques} from './bloques.ts';

const TAMANO = 84;
const ESCALA_ACTIVA = 1.1;
const BORDE = 16;
const INTERLINEADO = 1.25;
const SEPARACION = 0.42;
const HOLGURA = 6;
const RESORTE = {damping: 13, stiffness: 220, mass: 0.6};

type Props = {palabras: Palabra[]; porBloque: number; mayusculas: boolean};

export const Subtitulos: React.FC<Props> = ({palabras, porBloque, mayusculas}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const bloques = useMemo(() => crearBloques(palabras, porBloque), [palabras, porBloque]);

  // Para medir el texto hay que esperar a la fuente real.
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [espera] = useState(() => delayRender('Fuente de los subtítulos'));
  const [medidor, setMedidor] = useState<CanvasRenderingContext2D | null>(null);
  useEffect(() => {
    fuenteLista.then(() => {
      const contexto = document.createElement('canvas').getContext('2d')!;
      contexto.font = `800 100px ${FUENTE}`;
      setMedidor(contexto);
      continueRender(espera);
    }, cancelRender);
  }, [espera, continueRender, cancelRender]);

  const escalaPico = useMemo(() => {
    const rebote = Array.from({length: fps}, (_, f) => spring({frame: f, fps, config: RESORTE}));
    return interpolate(Math.max(...rebote), [0, 1], [1, ESCALA_ACTIVA]);
  }, [fps]);

  const aFrame = (segundos: number) => Math.round(segundos * fps);
  const bloque = bloques.find((b) => frame >= aFrame(b.inicio) && frame < aFrame(b.fin));
  if (!bloque || !medidor) return null;

  // La última palabra que ya empezó es la activa.
  const activa = bloque.palabras.findLastIndex((p) => frame >= aFrame(p.inicio));

  const anchos = bloque.palabras.map(
    ({texto}) => medidor.measureText(mayusculas ? texto.toLocaleUpperCase('es') : texto).width,
  );
  const {tamano, lineas} = ajustarBloque(anchos, {
    ancho: ZONA_SUBTITULOS.ancho,
    alto: ZONA_SUBTITULOS.alto,
    tamanoMaximo: TAMANO,
    lineasMaximas: 2,
    interlineado: INTERLINEADO,
    separacion: SEPARACION,
    borde: BORDE,
    escalaPico,
    holgura: HOLGURA,
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: ZONA_SUBTITULOS.x,
        top: ZONA_SUBTITULOS.y,
        width: ZONA_SUBTITULOS.ancho,
        height: ZONA_SUBTITULOS.alto,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        fontFamily: FUENTE,
        fontWeight: 800,
        fontSize: tamano,
        lineHeight: INTERLINEADO,
        textTransform: mayusculas ? 'uppercase' : 'none',
      }}
    >
      {lineas.map((linea, n) => (
        <div key={n} style={{display: 'flex', justifyContent: 'center', columnGap: tamano * SEPARACION}}>
          {linea.map((i) => {
            const palabra = bloque.palabras[i]!;
            const pulso =
              i === activa
                ? spring({frame: frame - aFrame(palabra.inicio), fps, config: RESORTE})
                : 0;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  whiteSpace: 'nowrap',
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
      ))}
    </div>
  );
};
