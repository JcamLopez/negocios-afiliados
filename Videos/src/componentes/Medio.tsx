import {Freeze, Img, Loop, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Escena} from '../tipos.ts';
import {planClip} from './clip.ts';

type Props = {
  escena: Escena;
  style: React.CSSProperties;
  /** Solo clips: recibe cada fotograma ya decodificado. */
  alPintar?: (fotograma: CanvasImageSource) => void;
};

/** La foto o el clip de una escena. Los clips van siempre sin audio. */
export const Medio: React.FC<Props> = ({escena, style, alPintar}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  if (!escena.archivo) return null;
  const src = staticFile(escena.archivo);
  if (escena.tipo === 'imagen') return <Img src={src} style={style} />;

  const {inicio, largo} = planClip(escena.duracionClip ?? 1, escena.inicioClip, escena.duracionFrames, fps);
  const video = (
    <OffthreadVideo muted src={src} trimBefore={inicio || undefined} style={style} onVideoFrame={alPintar} />
  );
  if (escena.clipCorto === 'congelar') {
    return (
      <Freeze frame={largo - 1} active={frame >= largo}>
        {video}
      </Freeze>
    );
  }
  return (
    <Loop durationInFrames={largo} layout="none">
      {video}
    </Loop>
  );
};
