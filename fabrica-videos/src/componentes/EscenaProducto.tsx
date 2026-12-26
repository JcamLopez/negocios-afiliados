import {
  AbsoluteFill,
  Easing,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {FRAMES_TRANSICION, FUENTE, ZONA_TARJETA, ZOOM_FINAL} from '../diseno.ts';
import type {Escena} from '../tipos.ts';

const Medio: React.FC<{escena: Escena; style: React.CSSProperties}> = ({escena, style}) => {
  const {fps} = useVideoConfig();
  if (!escena.archivo) return null;
  const src = staticFile(escena.archivo);
  if (escena.tipo === 'imagen') return <Img src={src} style={style} />;

  const frames = Math.max(1, Math.floor((escena.duracionClip ?? 1) * fps));
  return (
    <Loop durationInFrames={frames} layout="none">
      <OffthreadVideo muted src={src} style={style} />
    </Loop>
  );
};

/** Tamaño máximo sin recortar el producto, dejando sitio para el zoom final. */
const medidasTarjeta = ({ancho, alto}: Escena) => {
  const escala = Math.min(
    ZONA_TARJETA.ancho / ZOOM_FINAL / ancho,
    ZONA_TARJETA.alto / ZOOM_FINAL / alto,
  );
  return {width: ancho * escala, height: alto * escala};
};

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
      <AbsoluteFill style={{backgroundColor: '#2b2f38', overflow: 'hidden'}}>
        <Medio
          escena={escena}
          style={{
            // Sobresale de la pantalla para que el desenfoque no deje bordes.
            position: 'absolute',
            inset: -80,
            width: 'calc(100% + 160px)',
            height: 'calc(100% + 160px)',
            maxWidth: 'none',
            objectFit: 'cover',
            filter: 'blur(25px)',
          }}
        />
        <AbsoluteFill style={{backgroundColor: 'rgba(0,0,0,0.5)'}} />
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute',
          left: ZONA_TARJETA.x,
          top: ZONA_TARJETA.y,
          width: ZONA_TARJETA.ancho,
          height: ZONA_TARJETA.alto,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            ...medidasTarjeta(escena),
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
            <Medio escena={escena} style={{display: 'block', width: '100%', height: '100%', objectFit: 'cover'}} />
          ) : (
            <Pendiente nombre={escena.nombre} />
          )}
        </div>
      </div>
    </AbsoluteFill>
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
