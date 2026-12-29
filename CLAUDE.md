# Negocio de afiliados: canal faceless de tecnología

Videos verticales de productos para TikTok, Instagram Reels y YouTube Shorts,
hechos con Remotion. Todo el contenido y la comunicación van en español.

## Estructura

```
Videos/
  ESTANDAR-GUIONES.md        cómo redactar los guiones (lectura obligatoria)
  proyectos/<slug>/
    config.json              escenas, música, subtítulos y audio
    config.<variante>.json   opcional: versión alternativa para un experimento
    README-publicacion.txt   título, descripción, hashtags y aviso de afiliado
    subtitulos.json          generado; se puede corregir a mano
    assets/                  voz.mp3 + imágenes (.jpg .png .webp) y clips (.mp4)
  musica/                    pistas compartidas
  out/                       <slug>.mp4 y <slug>-<variante>.mp4 (fuera de Git)
  pruebas/                   pruebas unitarias y de regresión (npm test)
  experimentos.csv           métricas de cada publicación
  scripts/                   comandos de npm
  src/                       plantilla de Remotion, común a todos los videos
    diseno.ts                medidas, zonas seguras y colores
  .cache/                    whisper.cpp, modelo y temporales (fuera de Git)
```

## Comandos

Se ejecutan dentro de `Videos/`. Requieren Node 24 o superior.

```
npm install                      instalar dependencias
npm run subtitulos -- <slug>     transcribir voz.mp3 → subtitulos.json
npm run dev -- <slug>            vista previa; se actualiza al cambiar archivos
npm run dev -- <slug> --guias    igual, pintando en rojo las zonas prohibidas
npm run render -- <slug>         exportar a out/<slug>.mp4
npm run typecheck                obligatorio tras cambiar src/ o scripts/
npm test                         obligatorio tras cambiar src/, scripts/ o un proyecto

npm run dev -- <slug> --variante=b      vista previa con config.b.json
npm run render -- <slug> --variante=b   exportar a out/<slug>-b.mp4
```

La primera ejecución de `subtitulos` en un equipo descarga 1,6 GB. Después
funciona sin internet y sin costo.

## Guiones

**Antes de redactar o proponer un guion es obligatorio leer
`Videos/ESTANDAR-GUIONES.md`** y cumplirlo. Su lista de verificación se repasa antes de
generar la voz en ElevenLabs. Todos los videos nuevos se generan según ese estándar. Todo
guion cierra con TecnoTop, su catálogo (https://tecnotop.vercel.app/) y el número del
producto.

## Agregar un producto

Primero, el guion según `ESTANDAR-GUIONES.md`.

1. Crear `proyectos/<NN-producto>/assets/`. Slug en minúsculas, con número y guiones.
2. Copiar de `01-ticnote` solo `config.json` y `README-publicacion.txt`
   (no `assets/` ni `subtitulos.json`), y cambiar `producto` y `escenas`.
3. Poner en `assets/` la `voz.mp3` de ElevenLabs y un archivo por escena.
4. `npm run subtitulos -- <slug>` y corregir los `texto` mal escritos, sobre todo marcas.
5. `npm run dev -- <slug>` para revisar.
6. `npm run render -- <slug>`.
7. Completar `README-publicacion.txt`.

Si cambia `voz.mp3`, hay que repetir el paso 4: el render se detiene si los
subtítulos son de otro audio. La versión previa queda en `subtitulos.anterior.json`.

## config.json

- `producto`: nombre exacto de la marca; ayuda a la transcripción a escribirlo bien.
- `escenas[].archivo`: nombre en `assets/`. Sin extensión acepta cualquier formato admitido.
- `escenas[].duracion`: segundos, o `null` para repartir el tiempo restante por igual.
  La duración total sale de `voz.mp3`.
- `escenas[].desde`: opcional; frase de la voz con la que entra la escena (ver abajo).
- `musica.archivo`: `null`, `"musica/<pista>.mp3"` o `"assets/musica.mp3"`.
- `musica.volumen`: entre 0.10 y 0.12. El fade-out final es automático.
- `subtitulos.palabrasPorBloque`: 2 o 3. `subtitulos.mayusculas`: `true` o `false`.
- `subtitulos.vocabulario`: otras marcas o términos que aparecen en el audio.
- `audio`: opcional (ver "Normalización del audio"). `audio.normalizar`: `true` o `false`
  (por defecto). `audio.lufs`: de -24 a -10 (-14 por defecto). `audio.picoMaximo`: de
  -8 a -1.5 dBTP (-1.5 por defecto).

Un campo desconocido no detiene nada, pero se avisa con su ruta (`escenas[2].durcion`).

## Anclas por frase (`desde`)

```json
{ "archivo": "03-soporte", "desde": "soporte plegable" }
```

- La escena entra 4 frames antes de la primera palabra de la frase, según `subtitulos.json`.
- No importan mayúsculas, acentos (la ñ sí), puntuación ni cómo estén separadas las
  palabras. La frase debe empezar y terminar en palabras completas.
- Las anclas siguen el orden de la voz. Si una frase se repite después del ancla
  anterior, es ambigua: hay que alargarla. La primera escena no lleva `desde`.
- El inicio, las anclas y el final del video son puntos fijos. Entre dos puntos, las
  escenas con `duracion` la respetan y las `null` se reparten el resto. Si todas son
  fijas deben sumar el tramo (± 1 frame), salvo en el último, donde la última se estira.
- Cada escena dura al menos 0.5 s.
- `render` se detiene ante un ancla inválida; `dev` avisa y muestra el video sin anclas.
- Sin ningún `desde`, los tiempos son los de siempre.

## Normalización del audio

- Actúa solo al renderizar, sobre la mezcla de voz y música: `loudnorm` de FFmpeg en
  dos pasadas. El video no se recodifica; `voz.mp3` y `subtitulos.json` no se tocan.
- `render` mide el archivo resultante, muestra antes y después, y no exporta si el
  pico supera `picoMaximo`. La sonoridad es orientativa: avisa si queda a más de 1 LU.
  Con picos altos o audios de pocos segundos puede quedar 1 o 2 LU por debajo.
- La vista previa y el botón "Render" de Remotion Studio no normalizan.

## Variantes y experimentos

- Una variante es `config.<nombre>.json` junto a `config.json`: se copia completo
  (no hereda nada) y se cambia solo lo que se quiere probar.
- El nombre lleva minúsculas, números y guiones; `original` está reservado.
- Comparte `assets/` y `subtitulos.json` con el original. Si cambia la voz o el
  guion, no es una variante: se crea un proyecto con slug nuevo.
- El `--` de `npm run ... --` es obligatorio; si falta antes de `--variante`, el
  comando se detiene.
- No editar `config.json` de un video ya publicado para probar cambios: usar una variante.

`experimentos.csv` tiene una fila por video, plataforma y fecha de medición.
`variante` es `original` para `config.json`. Solo se anotan cifras leídas en la
plataforma: lo que no se sabe queda vacío. Los decimales van con punto.

## Línea base y pruebas

- La etiqueta `linea-base-v1` marca la versión publicada de `01-ticnote` y
  `02-powerbank`. No se mueve ni se borra.
- `pruebas/tiempos.test.ts` fija los tiempos de esos dos videos. Si falla, no se
  cambian los valores esperados sin que se haya pedido cambiar esos videos.

## Reglas de audio

- La voz es siempre `assets/voz.mp3`, descargada de ElevenLabs con un plan que
  incluya licencia comercial.
- **Nunca usar `edge-tts`** ni otra voz sin licencia comercial, tampoco como
  relleno temporal. Si falta `voz.mp3`, pedirla.
- La música necesita licencia para uso comercial en redes.

## Reglas de diseño

- 1080x1920, 30 fps.
- Zonas prohibidas para texto y producto: 12% superior, 22% inferior y 15% derecho.
  Solo el fondo desenfocado puede ocuparlas. El margen izquierdo iguala al derecho
  para mantener todo centrado.
- Toda posición sale de `src/diseno.ts`; no escribir medidas sueltas en componentes.
- Fondo: el mismo medio a pantalla completa, `blur(25px)` y oscurecido al 50%. Sin bordes negros.
- Tarjeta: radio 28px, sombra suave, zoom de 1 a 1.08. El producto nunca se recorta,
  y la tarjeta sigue dentro de la zona segura con el zoom al máximo.
- Subtítulos: Montserrat ExtraBold, 2 o 3 palabras, borde negro grueso, palabra
  activa en `#FFD700` con `spring`. Máximo 2 líneas; si no caben, se reduce la letra.
  El ajuste (`src/componentes/ajuste.ts`) mide el texto real y cuenta borde y rebote.
- Transiciones de 8 frames. Barra de progreso delgada en el borde superior de la zona segura.
- Los clips van siempre sin su audio original.

## Reglas de contenido

- No inventar precios, funciones, opiniones ni resultados: verificarlos en la fuente oficial.
- Toda publicación lleva el aviso de afiliado visible.
- No subir a Git `.env`, `node_modules/` ni los `.mp4` de `out/`.
