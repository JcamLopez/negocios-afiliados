import type {Palabra} from '../src/tipos.ts';

const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();

/** true si los textos son iguales o difieren en una sola letra. */
const casiIguales = (a: string, b: string) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restoA = a.slice(i);
  const restoB = b.slice(i);
  return (
    restoA.slice(1) === restoB.slice(1) || restoA.slice(1) === restoB || restoA === restoB.slice(1)
  );
};

const PALABRAS_MAXIMAS = 4;
/** En nombres cortos, una letra distinta ya suele ser otra palabra. */
const LETRAS_PARA_APROXIMAR = 6;

/** Une "tic no te" en "TicNote" cuando coincide con un nombre de config.json. */
export const corregirMarcas = (palabras: Palabra[], nombres: string[]): Palabra[] => {
  const marcas = nombres
    .map((nombre) => ({nombre, clave: normalizar(nombre)}))
    .filter(({clave}) => clave.length > 1);
  const resultado: Palabra[] = [];

  for (let i = 0; i < palabras.length; ) {
    let encontrada: {nombre: string; cantidad: number} | null = null;
    // Primero coincidencias exactas; luego, con una letra de diferencia.
    for (const exacta of [true, false]) {
      for (let cantidad = 1; cantidad <= PALABRAS_MAXIMAS && !encontrada; cantidad++) {
        const grupo = palabras.slice(i, i + cantidad);
        if (grupo.length < cantidad) break;
        const clave = normalizar(grupo.map((p) => p.texto).join(''));
        const marca = marcas.find((m) =>
          exacta
            ? m.clave === clave
            : m.clave.length >= LETRAS_PARA_APROXIMAR && casiIguales(m.clave, clave),
        );
        if (marca) encontrada = {nombre: marca.nombre, cantidad};
      }
    }
    const primera = palabras[i]!;
    if (!encontrada) {
      resultado.push(primera);
      i++;
      continue;
    }
    const ultima = palabras[i + encontrada.cantidad - 1]!;
    const antes = primera.texto.match(/^[^\p{L}\p{N}]*/u)![0];
    const despues = ultima.texto.match(/[^\p{L}\p{N}]*$/u)![0];
    resultado.push({
      texto: antes + encontrada.nombre + despues,
      inicio: primera.inicio,
      fin: ultima.fin,
    });
    i += encontrada.cantidad;
  }
  return resultado;
};
