const catalogo = document.getElementById("catalogo");
const estado = document.getElementById("estado");
const busqueda = document.getElementById("busqueda");
const resultado = document.getElementById("resultado");
let tarjetas = [];

// Minúsculas y sin tildes, para que "camara" encuentre "Cámara".
const normalizar = (texto) =>
  texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

function crearTarjeta(producto) {
  const tarjeta = crear("article", "producto");

  const foto = crear("div", "foto");
  const imagen = crear("img");
  imagen.src = producto.imagen;
  imagen.alt = producto.nombre;
  imagen.loading = "lazy";
  foto.append(imagen);

  const botones = crear("div", "botones");
  let hayEnlace = false;
  for (const link of producto.links) {
    // Sin una dirección web válida no hay botón: evita llevar a una página de error.
    if (!/^https?:\/\//.test(link.url)) {
      botones.append(crear("span", "boton pendiente", "Enlace disponible pronto"));
      continue;
    }
    const boton = crear("a", `boton ${link.tipo}`, link.texto);
    boton.href = link.url;
    boton.target = "_blank";
    boton.rel = "sponsored nofollow noopener";
    botones.append(boton);
    hayEnlace = true;
  }

  tarjeta.append(
    foto,
    crear("p", "numero", `#${producto.numero}`), crear("h2", "", producto.nombre), crear("p", "descripcion", producto.descripcion),
    botones,
  );
  if (hayEnlace) tarjeta.append(crear("p", "nota", "Enlace de afiliado"));
  return tarjeta;
}

function filtrar() {
  const consulta = normalizar(busqueda.value);
  const numero = consulta.match(/^#?(\d+)$/)?.[1];
  let visibles = 0;

  for (const { producto, elemento } of tarjetas) {
    const coincide =
      (numero && Number(producto.numero) === Number(numero)) ||
      normalizar(producto.nombre).includes(consulta) ||
      `#${producto.numero}`.includes(consulta);
    elemento.hidden = !coincide;
    if (coincide) visibles++;
  }

  estado.textContent = "No encontramos ese producto. Prueba con otro número o nombre.";
  estado.hidden = visibles > 0;

  // El catálogo queda debajo de la banda: junto al buscador se avisa si hubo resultados.
  resultado.hidden = !consulta;
  resultado.textContent = 
    visibles === 0 ? "Sin resultados. Prueba con otro número o nombre."
    : visibles === 1 ? "Ver 1 producto encontrado"
    : `Ver ${visibles} productos encontrados`;
}

async function cargar() {
  try {
    const respuesta = await fetch("productos.json", { cache: "no-cache" });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const productos = await respuesta.json();

    tarjetas = productos.map((producto) => ({ producto, elemento: crearTarjeta(producto) }));
    catalogo.append(...tarjetas.map((t) => t.elemento));
    busqueda.addEventListener("input", filtrar);
    // Al pulsar "buscar" en el teclado se baja a los resultados sin recargar la página.
    busqueda.form.addEventListener("submit", (evento) => {
      evento.preventDefault();
      busqueda.blur();
      document.getElementById("catalogo").scrollIntoView();
    });
    filtrar();
  } catch (error) {
    console.error("No se pudo cargar productos.json:", error);
    estado.textContent =
      location.protocol === "file:"
        ? "El navegador no permite leer productos.json al abrir el archivo directamente. Usa un servidor local: python -m http.server"
        : "No pudimos cargar el catálogo. Intenta recargar la página.";
  }
}

cargar();
