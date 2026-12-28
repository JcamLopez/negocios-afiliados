const $ = (id) => document.getElementById(id);
const carrusel = $("carrusel");
const escenario = $("escenario");
const controles = $("controles");
const busqueda = $("busqueda");
const estado = $("estado");

// Geometría: las tarjetas cuelgan de una rueda grande cuyo centro está debajo.
const GRADOS = 7.5; // giro entre una tarjeta y la siguiente
const SEPARACION = 26; // px libres entre tarjetas
const MIN_TARJETAS = 17; // con pocos productos se repiten hasta llenar el arco
const ESPERA = 3800; // ms que cada producto queda quieto al frente
const ESPERA_TRAS_TOCAR = 7000;

const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

let tarjetas = []; // { producto, elemento, enlaces }; las primeras son las originales
let total = 0; // productos reales
let activas = []; // las que participan ahora: todas, o las que coinciden al buscar
let buscando = false;
let caben = false; // al buscar: ¿entran todas a la vez, sin deslizar?

let posicion = 0;
let destino = 0;
let velocidad = 0;
let suave = false; // el avance automático es más lento que el manual
let paso = 1; // px entre tarjetas
let proximoAvance = 0;
let pausado = menosMovimiento.matches;
let encima = false;
let arrastre = null;
let cuadro = 0;
let anteriorMs = 0;

// Minúsculas y sin tildes, para que "camara" encuentre "Cámara".
const normalizar = (texto) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

const modulo = (a, n) => ((a % n) + n) % n;
const limitar = (v, min, max) => Math.min(Math.max(v, min), max);
const circular = () => !buscando && total > 1;

// Evita partir modelos como "SD-H2" en dos líneas (U+2060: unión invisible).
const sinCortes = (texto) => texto.replace(/-/g, "-\u2060");

function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Si la foto casi tiene la forma del marco, lo llena. Si no, se muestra entera y sus
// bordes se funden con el relleno desenfocado para que no se note la unión.
function ajustarFoto(imagen) {
  const { clientWidth: ancho, clientHeight: alto, naturalWidth, naturalHeight } = imagen;
  if (!naturalWidth || !alto) return;
  const relacion = naturalWidth / naturalHeight / (ancho / alto);
  const ocupa = Math.min(relacion, 1 / relacion);
  const llena = ocupa > 0.92;
  const borde = ((1 - ocupa) / 2) * 100;
  const mascara = llena ? "none"
    : `linear-gradient(${relacion < 1 ? "to right" : "to bottom"}, transparent ${borde}%, #000 ${borde + 7}%, #000 ${93 - borde}%, transparent ${100 - borde}%)`;
  imagen.style.objectFit = llena ? "cover" : "contain";
  imagen.style.webkitMaskImage = mascara;
  imagen.style.maskImage = mascara;
}

function crearTarjeta(producto) {
  const elemento = crear("article", "tarjeta fuera");

  const foto = crear("div", "foto");
  for (const clase of ["relleno", ""]) {
    const imagen = crear("img", clase);
    imagen.src = producto.imagen;
    imagen.alt = clase ? "" : producto.nombre;
    imagen.draggable = false;
    foto.append(imagen);
  }

  const ficha = crear("div", "ficha");
  ficha.append(crear("p", "numero", `#${producto.numero}`), crear("h2", "", sinCortes(producto.nombre)));

  const botones = crear("div", "botones");
  const enlaces = [];
  for (const link of producto.links) {
    // Sin una dirección web válida no hay botón: evita llevar a una página de error.
    if (!/^https?:\/\//.test(link.url)) {
      botones.append(crear("span", "boton pendiente", "Enlace disponible pronto"));
      continue;
    }
    const boton = crear("a", "boton", link.texto);
    boton.href = link.url;
    boton.target = "_blank";
    boton.rel = "sponsored nofollow noopener";
    boton.draggable = false;
    botones.append(boton);
    enlaces.push(boton);
  }

  elemento.append(foto, ficha, crear("p", "descripcion", producto.descripcion), botones);
  const nitida = foto.lastChild;
  nitida.addEventListener("load", () => ajustarFoto(nitida));
  return { producto, elemento, enlaces, nitida };
}

/* ---------- Dibujo ---------- */

// Distancia de la tarjeta i al centro, en tarjetas. En bucle, por el camino más corto.
function distancia(i) {
  const n = activas.length;
  return circular() ? modulo(i - posicion + n / 2, n) - n / 2 : i - posicion;
}

function dibujar() {
  const mitad = escenario.clientWidth / 2;
  const giro = (GRADOS * Math.PI) / 180;
  const radio = paso / Math.sin(giro);

  activas.forEach((tarjeta, i) => {
    const d = distancia(i);
    const cerca = Math.min(Math.abs(d), 1);
    // Al buscar no hay arco: las coincidencias quedan rectas y fáciles de pulsar.
    const angulo = buscando ? 0 : limitar(d * giro, -1.4, 1.4);
    const x = buscando ? d * paso : radio * Math.sin(angulo);
    const y = buscando ? 0 : radio * (1 - Math.cos(angulo));
    const escala = caben ? 1 : 1 - 0.07 * cerca;
    const frente = caben || Math.abs(d) < 0.5;
    const estilo = tarjeta.elemento.style;

    estilo.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angulo.toFixed(4)}rad) scale(${escala.toFixed(4)})`;
    estilo.zIndex = 100 - Math.round(Math.abs(d) * 4);
    tarjeta.elemento.classList.toggle("fuera", Math.abs(x) > mitad + paso);
    marcarFrente(tarjeta, frente);
  });
}

// Solo lo que está al frente existe para el teclado y los lectores de pantalla:
// así las copias que llenan el arco no se anuncian dos veces.
function marcarFrente(tarjeta, frente) {
  if (tarjeta.frente === frente) return;
  tarjeta.frente = frente;
  tarjeta.elemento.classList.toggle("frente", frente);
  tarjeta.elemento.setAttribute("aria-hidden", String(!frente));
  for (const enlace of tarjeta.enlaces) enlace.tabIndex = frente ? 0 : -1;
}

function medir() {
  escenario.style.setProperty("--alto-escenario", `${escenario.clientHeight}px`);
  escenario.style.setProperty("--ancho-escenario", `${escenario.clientWidth}px`);
  if (!activas.length) return;
  paso = activas[0].elemento.offsetWidth + SEPARACION;
  caben = buscando && activas.length * paso <= escenario.clientWidth;
  if (buscando) {
    destino = caben ? (activas.length - 1) / 2 : limitar(Math.round(destino), 0, activas.length - 1);
    posicion = destino;
    velocidad = 0;
  }
  for (const { nitida } of tarjetas) ajustarFoto(nitida);
  actualizarControles();
  dibujar();
}

/* ---------- Movimiento ---------- */

function animar(ahora) {
  const dt = Math.min((ahora - anteriorMs) / 1000, 1 / 30);
  anteriorMs = ahora;

  const detenido =
    pausado || encima || arrastre || !circular() || carrusel.querySelector(":focus-visible");
  if (detenido) {
    proximoAvance = Math.max(proximoAvance, ahora + 1200);
  } else if (ahora >= proximoAvance) {
    destino = Math.round(destino) + 1;
    suave = true;
    proximoAvance = ahora + ESPERA;
  }

  if (!arrastre && (posicion !== destino || velocidad)) {
    // Resorte con amortiguación crítica: arranca y frena suave, sin rebote.
    const rigidez = suave ? 26 : 90;
    velocidad += (rigidez * (destino - posicion) - 2 * Math.sqrt(rigidez) * velocidad) * dt;
    posicion += velocidad * dt;
    if (Math.abs(destino - posicion) < 0.0005 && Math.abs(velocidad) < 0.005) {
      posicion = destino;
      velocidad = 0;
    }
    dibujar();
  }
  cuadro = requestAnimationFrame(animar);
}

function irA(nuevo) {
  destino = circular() ? Math.round(nuevo) : limitar(Math.round(nuevo), 0, activas.length - 1);
  suave = false;
  proximoAvance = performance.now() + ESPERA_TRAS_TOCAR;
  if (menosMovimiento.matches) {
    posicion = destino;
    velocidad = 0;
    dibujar();
  }
  actualizarControles();
}

function mover(direccion) {
  irA(Math.round(destino) + direccion);
  const { producto } = activas[modulo(destino, activas.length)];
  estado.textContent = `#${producto.numero}, ${producto.nombre}`;
}

function actualizarControles() {
  controles.hidden = activas.length < 2 || caben;
  $("pausa").hidden = buscando;
  $("anterior").disabled = !circular() && destino <= 0;
  $("siguiente").disabled = !circular() && destino >= activas.length - 1;
  escenario.classList.toggle("arrastrable", !controles.hidden);
}

function mostrarPausa() {
  controles.classList.toggle("pausado", pausado);
  $("pausa").setAttribute("aria-label", pausado ? "Reanudar el movimiento" : "Pausar el movimiento");
}

/* ---------- Arrastre y toques ---------- */

let huboArrastre = false;

escenario.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  huboArrastre = false;
  proximoAvance = performance.now() + ESPERA_TRAS_TOCAR;
  if (controles.hidden) return;
  arrastre = { id: e.pointerId, x0: e.clientX, desde: posicion, x: e.clientX, t: e.timeStamp, v: 0, activo: false };
});

// En window: el dedo puede salir del escenario antes de que el gesto cuente como arrastre.
addEventListener("pointermove", (e) => {
  if (e.pointerId !== arrastre?.id) return;
  if (!arrastre.activo) {
    if (Math.abs(e.clientX - arrastre.x0) < 7) return;
    // Capturar desde el inicio le robaría el clic al botón de compra.
    arrastre.activo = huboArrastre = true;
    arrastre.x0 = e.clientX;
    escenario.setPointerCapture(e.pointerId);
    escenario.classList.add("arrastrando");
  }
  const dt = Math.max(e.timeStamp - arrastre.t, 1);
  arrastre.v = 0.7 * ((e.clientX - arrastre.x) / dt) + 0.3 * arrastre.v;
  arrastre.x = e.clientX;
  arrastre.t = e.timeStamp;

  posicion = arrastre.desde - (e.clientX - arrastre.x0) / paso;
  if (!circular()) posicion = limitar(posicion, -0.3, activas.length - 0.7);
  velocidad = 0;
  dibujar();
});

function soltar(e) {
  if (e.pointerId !== arrastre?.id) return;
  const { activo, desde, v, t } = arrastre;
  arrastre = null;
  escenario.classList.remove("arrastrando");
  if (!activo) return;
  // Un gesto corto pero rápido también pasa de tarjeta; uno muy fuerte, máximo tres.
  const impulso = e.timeStamp - t < 80 ? (-v * 220) / paso : 0;
  irA(limitar(posicion + impulso, Math.round(desde) - 3, Math.round(desde) + 3));
}
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);

escenario.addEventListener("click", (e) => {
  if (huboArrastre) {
    huboArrastre = false;
    e.preventDefault();
    return;
  }
  const elemento = e.target.closest(".tarjeta");
  const i = activas.findIndex((t) => t.elemento === elemento);
  if (i < 0 || activas[i].frente) return;
  // Un botón lateral que se ve completo lleva a la tienda; si solo asoma, trae la tarjeta al frente.
  const enlace = e.target.closest("a");
  if (enlace) {
    const { left, right } = enlace.getBoundingClientRect();
    if (left >= 0 && right <= innerWidth) return;
    e.preventDefault();
  }
  irA(posicion + distancia(i));
});

// Solo ratón: en táctil "hover" se queda pegado después de tocar.
escenario.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") encima = true; });
escenario.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") encima = false; });

$("anterior").addEventListener("click", () => mover(-1));
$("siguiente").addEventListener("click", () => mover(1));
$("pausa").addEventListener("click", () => {
  pausado = !pausado;
  proximoAvance = performance.now() + 600;
  mostrarPausa();
});

/* ---------- Búsqueda ---------- */

function coincidencias(consulta) {
  const originales = tarjetas.slice(0, total);
  const numero = consulta.match(/^#?\s*(\d+)$/)?.[1];
  if (numero) {
    const exacta = originales.filter((t) => Number(t.producto.numero) === Number(numero));
    if (exacta.length) return exacta;
  }
  const palabras = consulta.split(/\s+/);
  return originales.filter(({ producto }) => {
    const texto = normalizar(`#${producto.numero} ${producto.nombre} ${producto.descripcion}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });
}

let finReorden = 0;

function filtrar() {
  const consulta = normalizar(busqueda.value);
  const antes = activas;
  const frente = activas[modulo(Math.round(posicion), activas.length || 1)];
  const buscabaAntes = buscando;

  buscando = consulta !== "";
  if (!buscando && !buscabaAntes && antes.length) return;
  activas = buscando ? coincidencias(consulta) : tarjetas;

  arrastre = null;
  escenario.classList.remove("arrastrando");
  velocidad = 0;
  // Al borrar la búsqueda, el arco se retoma desde el producto que se estaba viendo.
  posicion = destino = buscando ? 0 : Math.max(activas.indexOf(frente), 0);
  proximoAvance = performance.now() + ESPERA;

  for (const tarjeta of tarjetas) {
    if (activas.includes(tarjeta)) continue;
    tarjeta.elemento.classList.add("fuera");
    marcarFrente(tarjeta, false);
  }

  if (antes.length) {
    escenario.classList.add("reordenando");
    clearTimeout(finReorden);
    finReorden = setTimeout(() => escenario.classList.remove("reordenando"), 420);
  }

  const n = activas.length;
  $("mensaje").hidden = n > 0;
  $("ver-todos").hidden = n > 0;
  $("mensaje-texto").textContent = "No encontramos ese producto. Prueba con otro número o nombre.";
  estado.textContent = !buscando ? ""
    : n === 0 ? $("mensaje-texto").textContent
    : n === 1 ? `1 producto encontrado: ${activas[0].producto.nombre}`
    : `${n} productos encontrados`;

  if (n) medir();
  else {
    caben = false;
    actualizarControles();
  }
}

busqueda.addEventListener("input", () => { if (total) filtrar(); });
busqueda.form.addEventListener("submit", (e) => {
  e.preventDefault();
  busqueda.blur(); // cierra el teclado del celular y deja ver la tarjeta
});
$("ver-todos").addEventListener("click", () => {
  busqueda.value = "";
  filtrar();
  busqueda.focus({ preventScroll: true });
});

/* ---------- Carga ---------- */

async function cargar() {
  try {
    const respuesta = await fetch("productos.json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const productos = await respuesta.json();

    if (!productos.length) {
      $("mensaje-texto").textContent = "Aún no hay productos publicados.";
      return;
    }
    // Vueltas completas del catálogo, para que el bucle conserve el orden.
    const vueltas = productos.length > 1 ? Math.ceil(MIN_TARJETAS / productos.length) : 1;
    tarjetas = Array.from({ length: vueltas }, () => productos.map(crearTarjeta)).flat();
    total = productos.length;
    escenario.append(...tarjetas.map((t) => t.elemento));

    mostrarPausa();
    filtrar();
    new ResizeObserver(medir).observe(escenario);
    cancelAnimationFrame(cuadro);
    anteriorMs = performance.now();
    cuadro = requestAnimationFrame(animar);
  } catch (error) {
    console.error("No se pudo cargar productos.json:", error);
    $("mensaje-texto").textContent =
      location.protocol === "file:"
        ? "El navegador no permite leer productos.json al abrir el archivo directamente. Usa un servidor local: python -m http.server"
        : "No pudimos cargar los productos. Intenta recargar la página.";
  }
}

cargar();
