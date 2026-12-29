import {useRef} from 'react';
import {AbsoluteFill} from 'remotion';
import {ALTO, ANCHO, FUENTE, ZOOM_FINAL} from '../diseno.ts';
import type {Escena} from '../tipos.ts';
import type {Rect} from './encuadre.ts';
import {Medio} from './Medio.tsx';

/** El fondo sobresale de la pantalla para que el desenfoque no deje bordes. */
const SOBRA = 80;
const DESENFOQUE: React.CSSProperties = {
  position: 'absolute',
  inset: -SOBRA,
  width: `calc(100% + ${SOBRA * 2}px)`,
  height: `calc(100% + ${SOBRA * 2}px)`,
  maxWidth: 'none',
  objectFit: 'cover',
  filter: 'blur(25px)',
};
/** El lienzo del fondo de los clips va reducido: igual queda desenfocado. */
const REDUCCION = 4;

/** Tamaño máximo sin recortar el producto, dejando sitio para el zoom final. */
export const medidasTarjeta = ({ancho, alto}: {ancho: number; alto: number}, zona: Rect) => {
  const escala = Math.min(zona.ancho / ZOOM_FINAL / ancho, zona.alto / ZOOM_FINAL / alto);
  return {width: ancho * escala, height: alto * escala};
};

/** Fondo desenfocado y, encima, el producto completo en una tarjeta dentro de `zona`. */
export const Tarjeta: React.FC<{escena: Escena; zona: Rect; zoom: number}> = ({escena, zona, zoom}) => {
  // Un clip se decodifica una sola vez: la tarjeta pasa cada fotograma al fondo.
  const esClip = escena.tipo === 'video' && escena.archivo !== null;
  const lienzo = useRef<HTMLCanvasElement>(null);
  const pintarFondo = (fotograma: CanvasImageSource) => {
    const canvas = lienzo.current;
    if (!canvas) return;
    const escala = Math.max(canvas.width / escena.ancho, canvas.height / escena.alto);
    const ancho = escena.ancho * escala;
    const alto = escena.alto * escala;
    canvas
      .getContext('2d')!
      .drawImage(fotograma, (canvas.width - ancho) / 2, (canvas.height - alto) / 2, ancho, alto);
  };

  return (
    <>
      <AbsoluteFill style={{backgroundColor: '#2b2f38', overflow: 'hidden'}}>
        {esClip ? (
          <canvas
            ref={lienzo}
            width={(ANCHO + SOBRA * 2) / REDUCCION}
            height={(ALTO + SOBRA * 2) / REDUCCION}
            style={DESENFOQUE}
          />
        ) : (
          <Medio escena={escena} style={DESENFOQUE} />
        )}
        <AbsoluteFill style={{backgroundColor: 'rgba(0,0,0,0.5)'}} />
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute',
          left: zona.x,
          top: zona.y,
          width: zona.ancho,
          height: zona.alto,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            ...medidasTarjeta(escena, zona),
            flexShrink: 0,
            borderRadius: 28,
            overflow: 'hidden',
            // Fondo para los PNG con transparencia.
            backgroundColor: escena.archivo ? '#ffffff' : '#3a404c',
            boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
            transform: `scale(${zoom})`,
            willChange: 'transform',
          }}
        >
          {escena.archivo ? (
            <Medio
              escena={escena}
              alPintar={esClip ? pintarFondo : undefined}
              style={{display: 'block', width: '100%', height: '100%', objectFit: 'cover'}}
            />
          ) : (
            <Pendiente nombre={escena.nombre} />
          )}
        </div>
      </div>
    </>
  );
};

const Pendiente: React.FC<{nombre: string}> = ({nombre}) => (
  <AbsoluteFill
    style={{
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: 40,
      color: 'white',
      fontFamily: FUENTE,
      fontWeight: 800,
      fontSize: 44,
    }}
  >
    Falta en assets/
    <br />
    {nombre}
  </AbsoluteFill>
);
