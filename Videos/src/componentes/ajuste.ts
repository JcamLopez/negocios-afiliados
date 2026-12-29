// Tamaño de letra y reparto en líneas de un bloque de subtítulos, a partir del
// ancho real de cada palabra. No usa el navegador: se prueba desde pruebas/.

export type Limites = {
  ancho: number;
  alto: number;
  tamanoMaximo: number;
  lineasMaximas: number;
  interlineado: number;
  /** Separación entre palabras, en proporción al tamaño. */
  separacion: number;
  /** Grosor del borde del texto: sobresale la mitad por cada lado. */
  borde: number;
  /** Escala máxima de la palabra activa, incluido el rebote del spring. */
  escalaPico: number;
  /** Margen por lado para las puntas que forma el borde. */
  holgura: number;
};

/**
 * Devuelve el mayor tamaño con el que el bloque cabe, y los índices de las
 * palabras de cada línea. Cuenta que cualquier palabra puede estar activa, así
 * que el reparto no cambia mientras se lee. Ninguna palabra se parte.
 */
export const ajustarBloque = (anchos: number[], limites: Limites) => {
  const {ancho, alto, tamanoMaximo, lineasMaximas, interlineado, separacion, borde, escalaPico, holgura} =
    limites;
  const crece = escalaPico - 1;

  for (let tamano = tamanoMaximo; ; tamano--) {
    // `anchos` están medidos a 100 px y crecen en proporción al tamaño.
    const reales = anchos.map((a) => (a * tamano) / 100);
    const ocupa = (linea: number[]) => {
      const palabras = linea.map((i) => reales[i]!);
      return (
        palabras.reduce((s, a) => s + a, 0) +
        separacion * tamano * (linea.length - 1) +
        borde +
        crece * (Math.max(...palabras) + borde) +
        2 * holgura
      );
    };

    const lineas: number[][] = [];
    reales.forEach((_, i) => {
      const actual = lineas.at(-1);
      if (actual && ocupa([...actual, i]) <= ancho) actual.push(i);
      else lineas.push([i]);
    });

    const altura = (lineas.length + crece) * interlineado * tamano + borde + 2 * holgura;
    const cabe = lineas.length <= lineasMaximas && altura <= alto && lineas.every((l) => ocupa(l) <= ancho);
    if (cabe || tamano <= 1) return {tamano, lineas};
  }
};

/**
 * Como ajustarBloque, pero reparte las líneas parejas (para titulares y nombres):
 * estrecha la caja mientras no cambien el tamaño ni la cantidad de líneas.
 */
export const ajustarEquilibrado = (anchos: number[], limites: Limites) => {
  let mejor = ajustarBloque(anchos, limites);
  for (let ancho = limites.ancho - 10; ancho > 0; ancho -= 10) {
    const otro = ajustarBloque(anchos, {...limites, ancho});
    if (otro.tamano !== mejor.tamano || otro.lineas.length !== mejor.lineas.length) break;
    mejor = otro;
  }
  return mejor;
};
