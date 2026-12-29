import {FUENTE} from '../diseno.ts';
import {ajustarEquilibrado} from './ajuste.ts';
import {useMedidor} from './useMedidor.ts';

const SEPARACION = 0.26;

type Props = {
  texto: string;
  ancho: number;
  alto: number;
  tamanoMaximo: number;
  lineasMaximas: number;
  color: string;
};

/** Texto en mayúsculas, con el mayor tamaño que cabe en la caja sin partir palabras. */
export const TextoAjustado: React.FC<Props> = ({texto, ancho, alto, tamanoMaximo, lineasMaximas, color}) => {
  const medidor = useMedidor('Fuente de los titulares');
  if (!medidor) return null;

  const palabras = texto.toLocaleUpperCase('es').split(/\s+/).filter(Boolean);
  const interlineado = 1.14;
  const {tamano, lineas} = ajustarEquilibrado(
    palabras.map((p) => medidor.measureText(p).width),
    {
      ancho,
      alto,
      tamanoMaximo,
      lineasMaximas,
      interlineado,
      separacion: SEPARACION,
      borde: 0,
      escalaPico: 1,
      holgura: 2,
    },
  );

  return (
    <div style={{color, fontFamily: FUENTE, fontWeight: 800, fontSize: tamano, lineHeight: interlineado}}>
      {lineas.map((linea, n) => (
        <div
          key={n}
          style={{display: 'flex', justifyContent: 'center', columnGap: tamano * SEPARACION, whiteSpace: 'nowrap'}}
        >
          {linea.map((i) => (
            <span key={i}>{palabras[i]}</span>
          ))}
        </div>
      ))}
    </div>
  );
};
