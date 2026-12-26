import {useCurrentFrame, useVideoConfig} from 'remotion';
import {AMARILLO, BARRA_ALTO, SEGURA} from '../diseno.ts';

export const BarraProgreso: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  return (
    <div
      style={{
        position: 'absolute',
        left: SEGURA.x,
        top: SEGURA.y,
        width: SEGURA.ancho,
        height: BARRA_ALTO,
        borderRadius: BARRA_ALTO,
        backgroundColor: 'rgba(255,255,255,0.28)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${((frame + 1) / durationInFrames) * 100}%`,
          height: '100%',
          borderRadius: BARRA_ALTO,
          backgroundColor: AMARILLO,
        }}
      />
    </div>
  );
};
