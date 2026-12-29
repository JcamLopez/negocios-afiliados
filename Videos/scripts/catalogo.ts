// Datos del producto para la escena de cierre, leídos de Web/productos.json.
import path from 'node:path';
import {ErrorUsuario, RAIZ, leerJson} from './comun.ts';

export const CATALOGO = path.join(RAIZ, '..', 'Web', 'productos.json');

/** El producto cuyo "numero" es el prefijo del slug: "02-powerbank" → el número 02. */
export const buscarProducto = (slug: string, catalogo = CATALOGO) => {
  const falla = (mensaje: string): never => {
    throw new ErrorUsuario(`Escena "cierre" de ${slug}: ${mensaje}`);
  };
  const prefijo = /^(\d+)-/.exec(slug)?.[1];
  if (!prefijo) return falla('el slug debe empezar por el número del producto, como "02-powerbank".');

  const datos = leerJson(catalogo);
  if (!Array.isArray(datos)) return falla('productos.json debe ser una lista.');
  const coincidencias = (datos as {numero?: unknown; nombre?: unknown}[]).filter(
    (p) => /^\d+$/.test(String(p?.numero)) && Number(p.numero) === Number(prefijo),
  );
  if (coincidencias.length !== 1) {
    return falla(
      coincidencias.length
        ? `hay ${coincidencias.length} productos con el número ${prefijo} en productos.json.`
        : `no hay ningún producto con el número ${prefijo} en productos.json.`,
    );
  }
  const {nombre} = coincidencias[0]!;
  if (typeof nombre !== 'string' || !nombre.trim()) {
    return falla(`el producto número ${prefijo} no tiene "nombre" en productos.json.`);
  }
  return {numero: String(Number(prefijo)).padStart(2, '0'), nombre: nombre.trim()};
};
