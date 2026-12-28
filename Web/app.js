const $ = (id) => document.getElementById(id);
const carrusel = $("carrusel");
const escenario = $("escenario");
const controles = $("controles");
const busqueda = $("busqueda");
const estado = $("estado");
const detalle = $("detalle");

// Redes de TecnoTop. Mientras "url" esté vacía se muestra como "Pronto", sin enlace.
const REDES = [
  { nombre: "TikTok", url: "https://www.tiktok.com/@tecnotop.tv?lang=es", icono: "M14 3v12.2a4.4 4.4 0 1 1-4.4-4.4M14 3c.3 3 2.3 5 5.2 5.2" },
  { nombre: "Instagram", url: "https://www.instagram.com/tecnotop.tv/", icono: "M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5zM12 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4zM16.8 7.2h.01" },
  { nombre: "YouTube", url: "https://www.youtube.com/@tecnotop_tv", icono: "M6 5.5h12A3.5 3.5 0 0 1 21.5 9v6a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 15V9A3.5 3.5 0 0 1 6 5.5zM10.3 9.3v5.4l4.5-2.7z" },
];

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

const esWeb = (url) => /^https?:\/\//.test(url ?? "");

function crearBotones(producto) {
  const botones = crear("div", "botones");
  const enlaces = [];
  for (const link of producto.links) {
    // Sin una dirección web válida no hay botón: evita llevar a una página de error.
    if (!esWeb(link.url)) {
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
  return { botones, enlaces };
}

function crearFoto(producto) {
  const foto = crear("div", "foto");
  for (const clase of ["relleno", ""]) {
    const imagen = crear("img", clase);
    imagen.src = producto.imagen;
    imagen.alt = clase ? "" : producto.nombre;
    imagen.draggable = false;
    foto.append(imagen);
  }
  const nitida = foto.lastChild;
  nitida.addEventListener("load", () => ajustarFoto(nitida));
  return { foto, nitida };
}

function crearTarjeta(producto) {
  const elemento = crear("article", "tarjeta fuera");

  const { foto, nitida } = crearFoto(producto);
  // Toda la tarjeta abre la ficha; este botón lo hace evidente y accesible con teclado.
  const verFicha = crear("button", "ver-ficha", "Ver ficha");
  verFicha.type = "button";
  verFicha.setAttribute("aria-label", `Ver ficha de ${producto.nombre}`);
  foto.append(verFicha);

  const ficha = crear("div", "ficha");
  ficha.append(crear("p", "numero", `#${producto.numero}`), crear("h2", "", sinCortes(producto.nombre)));

  const { botones, enlaces } = crearBotones(producto);
  enlaces.unshift(verFicha);

  elemento.append(foto, ficha, crear("p", "descripcion", producto.descripcion), botones);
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
    pausado || encima || detalle.open || arrastre || !circular() || carrusel.querySelector(":focus-visible");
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
  // detail es 0 cuando el clic viene del teclado: ese nunca es un arrastre.
  if (huboArrastre && e.detail) {
    huboArrastre = false;
    e.preventDefault();
    return;
  }
  const elemento = e.target.closest(".tarjeta");
  const i = activas.findIndex((t) => t.elemento === elemento);
  if (i < 0) return;
  // Una tarjeta que se ve completa responde de una vez: su botón lleva a la tienda y el
  // resto abre la ficha. Si solo asoma, el primer toque la trae al frente.
  const enlace = e.target.closest("a");
  const { left, right } = (enlace ?? elemento).getBoundingClientRect();
  const completa = activas[i].frente || (left >= 0 && right <= innerWidth);
  if (enlace && completa) return;
  if (enlace) e.preventDefault();
  if (!activas[i].frente) irA(posicion + distancia(i));
  if (completa) abrirDetalle(activas[i].producto);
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

/* ---------- Ficha del producto ---------- */

// Convierte el enlace público del video en su versión para insertar.
function direccionEmbed(url) {
  const { hostname, pathname, searchParams } = new URL(url);
  const sitio = hostname.replace(/^(www|m)\./, "");
  if (sitio === "youtu.be" || sitio === "youtube.com") {
    const id = searchParams.get("v") ?? pathname.match(/^\/(?:shorts\/|embed\/|live\/)?([\w-]{11})\/?$/)?.[1];
    return id && `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?playsinline=1&rel=0`;
  }
  if (sitio === "tiktok.com") {
    const id = pathname.match(/\/video\/(\d+)/)?.[1];
    return id && `https://www.tiktok.com/player/v1/${id}`;
  }
  if (sitio === "instagram.com") {
    const id = pathname.match(/\/(?:reel|reels|p)\/([\w-]+)/)?.[1];
    return id && `https://www.instagram.com/reel/${id}/embed/`;
  }
}

// videoUrl admite YouTube, TikTok, Instagram o un archivo .mp4/.webm, con dirección completa
// o ruta dentro de Web/ ("videos/01-ticnote.mp4"). Si no hay video que mostrar devuelve null,
// la ficha usa la foto y la consola dice por qué.
function crearVideo({ videoUrl, numero, nombre, imagen }, alFallar) {
  if (!videoUrl) {
    console.info(`[TecnoTop] #${numero}: sin videoUrl en productos.json; se muestra la foto.`);
    return null;
  }
  if (/\.(mp4|webm)([?#]|$)/i.test(videoUrl)) {
    const video = crear("video");
    video.src = videoUrl;
    video.poster = imagen;
    video.controls = video.playsInline = true;
    video.preload = "metadata";
    video.setAttribute("aria-label", `Video de ${nombre}`);
    video.addEventListener("error", () => {
      if (!video.isConnected) return; // la ficha ya se cerró o cambió de producto
      console.warn(`[TecnoTop] #${numero}: no se pudo reproducir "${videoUrl}" (${video.error?.message || "archivo no encontrado o formato no compatible"}); se muestra la foto.`);
      alFallar();
    });
    return video;
  }
  const direccion = esWeb(videoUrl) && URL.canParse(videoUrl) && direccionEmbed(videoUrl);
  if (!direccion) {
    console.warn(`[TecnoTop] #${numero}: "${videoUrl}" no se puede insertar. Usa el enlace completo de YouTube, TikTok o Instagram, o un .mp4; se muestra la foto.`);
    return null;
  }
  const marco = crear("iframe");
  marco.src = direccion;
  marco.title = `Video de ${nombre}`;
  marco.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  marco.referrerPolicy = "strict-origin-when-cross-origin"; // YouTube lo exige
  return marco;
}

function crearResena({ resena, descripcion, videoUrl }, hayVideo) {
  const partes = [crear("p", "", resena?.resumen || descripcion)];
  if (resena?.puntosClave?.length) {
    const lista = crear("ul");
    lista.append(...resena.puntosClave.map((punto) => crear("li", "", punto)));
    partes.push(crear("h3", "", "Puntos clave"), lista);
  }
  if (resena?.paraQuien) {
    partes.push(crear("h3", "", "¿Para quién conviene?"), crear("p", "", resena.paraQuien));
  }
  // Enlaces que no se pueden insertar, como los cortos vm.tiktok.com.
  if (!hayVideo && esWeb(videoUrl)) {
    const enlace = crear("a", "", "Ver el video");
    enlace.href = videoUrl;
    enlace.target = "_blank";
    enlace.rel = "noopener";
    const parrafo = crear("p");
    parrafo.append(enlace);
    partes.push(parrafo);
  }
  return partes;
}

function mostrarMedio(producto, video) {
  $("medio").classList.toggle("con-video", Boolean(video));
  $("medio").replaceChildren(video ?? crearFoto(producto).foto);
}

function abrirDetalle(producto) {
  const video = crearVideo(producto, () => mostrarMedio(producto, null));
  $("detalle-numero").textContent = `#${producto.numero}`;
  $("detalle-nombre").textContent = sinCortes(producto.nombre);
  mostrarMedio(producto, video);
  $("resena").replaceChildren(...crearResena(producto, Boolean(video)));
  $("compra").replaceChildren(crearBotones(producto).botones);
  detalle.showModal();
  $("cuerpo").scrollTop = $("texto").scrollTop = 0;
}

$("cerrar").addEventListener("click", () => detalle.close());
detalle.addEventListener("click", (e) => { if (e.target === detalle) detalle.close(); });
detalle.addEventListener("close", () => {
  if (detalle.open) return; // este evento llega tarde: la ficha pudo reabrirse
  $("medio").replaceChildren(); // detiene el video
  proximoAvance = performance.now() + ESPERA_TRAS_TOCAR;
});
// Al girar el celular cambia la forma del marco.
addEventListener("resize", () => {
  const imagen = $("medio").querySelector("img:last-of-type");
  if (imagen) ajustarFoto(imagen);
});

/* ---------- Redes ---------- */

function mostrarRedes(contenedor) {
  const alguna = REDES.some((red) => esWeb(red.url));
  contenedor.append(crear("span", "redes-titulo", alguna ? "Síguenos en" : "Pronto en"));
  for (const { nombre, url, icono } of REDES) {
    const lista = esWeb(url);
    const red = crear(lista ? "a" : "span", lista ? "red" : "red pendiente");
    red.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icono}"/></svg>`;
    red.append(crear("span", "red-nombre", nombre));
    red.title = lista ? nombre : `${nombre}: pronto`;
    if (lista) {
      red.href = url;
      red.target = "_blank";
      red.rel = "noopener";
    }
    contenedor.append(red);
  }
}
document.querySelectorAll("[data-redes]").forEach(mostrarRedes);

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
