import {useEffect, useState} from 'react';
import {useDelayRender} from 'remotion';
import {FUENTE} from '../diseno.ts';
import {fuenteLista} from '../fuente.ts';

/**
 * Contexto de canvas para medir texto a 100 px. Para medir hay que esperar a la
 * fuente real, así que el fotograma no se captura hasta entonces.
 */
export const useMedidor = (motivo: string) => {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [espera] = useState(() => delayRender(motivo));
  const [medidor, setMedidor] = useState<CanvasRenderingContext2D | null>(null);
  useEffect(() => {
    fuenteLista.then(() => {
      const contexto = document.createElement('canvas').getContext('2d')!;
      contexto.font = `800 100px ${FUENTE}`;
      setMedidor(contexto);
      continueRender(espera);
    }, cancelRender);
    // Si la escena termina antes de medir, no se deja el render esperando.
    return () => continueRender(espera);
  }, [espera, continueRender, cancelRender]);
  return medidor;
};
