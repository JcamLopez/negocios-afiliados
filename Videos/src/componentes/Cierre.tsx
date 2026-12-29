import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {CREMA, FRAMES_TRANSICION, FUENTE, NEGRO, ROJO, URL_CATALOGO, ZONA_TARJETA} from '../diseno.ts';
import type {Escena} from '../tipos.ts';
import {Medio} from './Medio.tsx';
import {medidasTarjeta} from './Tarjeta.tsx';
import {TextoAjustado} from './TextoAjustado.tsx';

const FOTO = {x: 0, y: 0, ancho: ZONA_TARJETA.ancho, alto: 370};

/** Cierre comercial: marca, número, nombre y dirección del catálogo. No pide tocar nada. */
export const Cierre: React.FC<{escena: Escena}> = ({escena}) => {
  const frame = useCurrentFrame();
  const avance = interpolate(frame, [0, FRAMES_TRANSICION + 4], [0, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const {numero, nombre} = escena.cierre!;
  const conFoto = escena.archivo !== null;

  return (
    <AbsoluteFill style={{backgroundColor: NEGRO, fontFamily: FUENTE, fontWeight: 800}}>
      <div
        style={{
          position: 'absolute',
          left: ZONA_TARJETA.x,
          top: ZONA_TARJETA.y,
          width: ZONA_TARJETA.ancho,
          height: ZONA_TARJETA.alto,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: conFoto ? 22 : 48,
          color: CREMA,
          textAlign: 'center',
          lineHeight: 1,
        }}
      >
        <Marca />

        {conFoto ? (
          <div style={{height: FOTO.alto, display: 'flex', alignItems: 'center'}}>
            <div
              style={{
                ...medidasTarjeta(escena, FOTO),
                borderRadius: 24,
                overflow: 'hidden',
                backgroundColor: '#ffffff',
              }}
            >
              <Medio escena={escena} style={{display: 'block', width: '100%', height: '100%', objectFit: 'contain'}} />
            </div>
          </div>
        ) : null}

        <div
          style={{
            backgroundColor: ROJO,
            borderRadius: 24,
            padding: '18px 48px 22px',
            transform: `scale(${0.9 + 0.1 * avance})`,
          }}
        >
          <div style={{fontSize: 34, letterSpacing: 6}}>PRODUCTO</div>
          <div style={{fontSize: conFoto ? 150 : 230}}>#{numero}</div>
        </div>

        <TextoAjustado
          texto={nombre}
          color={CREMA}
          ancho={ZONA_TARJETA.ancho}
          alto={140}
          tamanoMaximo={conFoto ? 54 : 72}
          lineasMaximas={2}
        />

        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
          <div style={{fontSize: 28, letterSpacing: 5}}>CATÁLOGO</div>
          <div
            style={{
              backgroundColor: CREMA,
              color: NEGRO,
              borderRadius: 16,
              padding: '18px 34px',
              fontSize: 46,
              whiteSpace: 'nowrap',
            }}
          >
            {URL_CATALOGO}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Monograma TT (el mismo de Web/assets/logo-editorial.svg, en crema) y el nombre. */
const Marca: React.FC = () => (
  <div style={{display: 'flex', alignItems: 'center', gap: 22}}>
    <svg viewBox="200 280 624 510" width={94} height={77}>
      <g fill={CREMA}>
        <path d="M262 298H494V408H430V732H326V408H214V346Z" />
        <path d="M530 298H762L810 346V408H698V732H594V408H530Z" />
      </g>
      <path
        d="M556 440L446 614H508L468 774L580 582H516Z"
        fill={ROJO}
        stroke={NEGRO}
        strokeWidth={16}
        paintOrder="stroke"
      />
    </svg>
    <div style={{fontSize: 66}}>TecnoTop</div>
  </div>
);
