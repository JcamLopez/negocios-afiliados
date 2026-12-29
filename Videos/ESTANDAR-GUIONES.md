# Estándar de guiones de TecnoTop

Documento oficial para redactar los guiones de los videos. Se consulta **antes** de
escribir un guion y se repasa la lista de verificación **antes** de generar la voz.

**Todos los videos nuevos se generan siguiendo este estándar** (vigente desde el
2026-12-29). Los videos ya publicados no se cambian por este documento.

Catálogo oficial de TecnoTop: <https://tecnotop.vercel.app/>

## El modelo en una frase

El video despierta el interés y el **número del producto** lleva a la persona desde el
video hasta su ficha en el catálogo de TecnoTop. Un video sin número dicho en voz alta
rompe ese camino.

## Estructura narrativa

Cinco etapas, en este orden. Los tiempos son orientativos para un video de 30 segundos.

| Etapa | Tiempo | Qué hace | Qué no hace |
|---|---|---|---|
| 1. Gancho | 0 a 3 s | Plantea un problema, una situación o un dato que interese desde la primera palabra | Saludar, presentar el canal, anunciar el tema |
| 2. Presentación | 3 a 8 s | Dice qué producto es y su beneficio principal | Listar especificaciones |
| 3. Beneficios y demostración | 8 a 20 s | Dos o tres características verificadas, cada una con su utilidad | Acumular cifras sin explicar para qué sirven |
| 4. Recomendación | 20 a 26 s | Para quién es útil y las limitaciones que cambien la decisión | Recomendarlo para todo el mundo |
| 5. CTA | 26 a 30 s | Manda al catálogo de TecnoTop y dice el número del producto | Prometer un enlace que se pueda pulsar |

La regla de la etapa 3 es **característica + para qué sirve**:
"Tiene un soporte plegable, para ver videos sin sostener el celular".

## Reglas obligatorias

Un guion que incumpla cualquiera de estas reglas no pasa a ElevenLabs.

### Formato y lenguaje

1. Duración objetivo de 25 a 35 segundos. Salirse se permite si el producto lo pide,
   nunca para rellenar.
2. Como referencia, entre 70 y 95 palabras habladas. Los dos videos publicados van a
   unas 3 palabras por segundo.
3. El gancho es corto (unas 12 palabras como máximo) y, de preferencia, comunica ya el
   beneficio principal. En todo caso, se entiende antes del segundo 8.
4. Español natural para Colombia y Latinoamérica: "celular", "enlace", "audífonos",
   "computador". Se trata de "tú".
5. Sin introducciones ("Hola a todos", "En el video de hoy").
6. Un término técnico solo entra si cambia una decisión de compra, y se explica.

### Veracidad

7. Solo se dice lo que está verificado (ver "Fuentes y verificación").
8. No se inventan especificaciones, precios, certificaciones, experiencias ni funciones.
9. Si no probamos el producto, no se dice ni se sugiere: nada de "lo probamos", "a mí
   me funcionó", "me encantó" o "lo uso a diario".
10. Las cifras que dependen de condiciones se dicen con "hasta" y con su origen:
    "según el fabricante" o "según la etiqueta".
11. Sin superlativos ni promesas absolutas: "el mejor", "nunca más", "para siempre",
    "carga todo", "sin límites".
12. El precio no se dice en la voz: cambia y el video no.
13. La palabra "gratis" solo se usa con su condición completa y vigente.

### Recomendación y CTA

14. Se mencionan las limitaciones que puedan cambiar la decisión de compra. No se
    inventa una para cumplir, y nunca se oculta información importante.
15. El CTA nombra la marca **TecnoTop**, su **catálogo** y el **número correcto** del
    producto. La redacción de referencia está en "CTA".
16. El número sale del campo `numero` de `Web/productos.json`. Se asigna antes de
    escribir el guion, coincide con el prefijo del slug (`01-ticnote` → "número uno")
    y no se reutiliza, aunque el producto se retire.
17. El CTA se entiende sin enlace pulsable: la persona debe saber a dónde ir y qué
    número buscar aunque la red social no permita tocar nada.
18. El producto está publicado en el catálogo antes de publicar el video.

### Coherencia e identidad

19. Voz, subtítulos, imágenes, `README-publicacion.txt` y catálogo dicen lo mismo:
    mismo nombre, mismo número y mismas cifras.
20. Lo que la voz menciona se ve en pantalla en ese momento, si hay material. No se
    muestra como incluido un accesorio que no viene en la oferta enlazada.
21. El gancho y la primera frase de la recomendación no repiten los de los tres videos
    anteriores. El CTA admite variaciones naturales, pero conserva TecnoTop, catálogo y
    número.
22. Tono de TecnoTop: directo, útil y honesto. Informa como quien ayuda a decidir, no
    como un comercial.

### Afiliación y plataformas

23. La descripción empieza con el aviso, visible sin tocar "más":
    "Publicidad. Enlace de afiliado: si compras con él recibo una comisión, sin costo
    extra para ti."
24. Se activa la opción de contenido comercial o promocional de cada plataforma y se
    revisa si pide etiquetar la voz generada con IA.
25. Las políticas de TikTok, Instagram, YouTube y del programa de afiliados cambian: se
    revisan en su fuente oficial al publicar. Este documento no las reemplaza.

### Escena visual de cierre

Durante el CTA la escena muestra, dentro de la zona segura definida en
`src/diseno.ts`:

- la marca **TecnoTop**;
- el número del producto con formato `#01`, `#02`, etc.;
- el nombre del producto;
- la dirección del catálogo: `tecnotop.vercel.app`.

Ya está disponible. En `config.json`, la última escena usa la composición `cierre` y
entra con la primera frase del CTA:

```json
{ "composicion": "cierre", "archivo": "02-producto", "desde": "Te interesa" }
```

`archivo` es opcional. El número y el nombre salen de `Web/productos.json` según el
prefijo del slug; los campos y límites están en `CLAUDE.md` ("Cierre comercial"). El
cierre no reemplaza a la voz: el número se sigue diciendo, y va en la descripción junto
con `https://tecnotop.vercel.app/`.

## Fuentes y verificación

Cada afirmación del guion necesita una fuente. De mayor a menor peso:

1. Etiqueta, empaque o manual del producto (foto propia o del fabricante).
2. Página oficial del fabricante.
3. Publicación de la tienda enlazada: solo para lo que incluye la oferta.

Se distinguen dos cosas, que se verifican por separado:

- **Especificación del fabricante:** cómo es el modelo. La respaldan la etiqueta, el
  manual o las páginas oficiales.
- **Condición de la oferta:** qué se vende en la publicación enlazada (modelo exacto,
  accesorios, estado, garantía). Solo la respalda esa publicación. Una ficha oficial no
  demuestra lo que incluye la oferta.

El catálogo de la web y los guiones anteriores **no son fuentes**: repiten lo que se
verificó antes, o lo que no se verificó.

| Estado | Significado | ¿Puede ir en la voz? |
|---|---|---|
| Verificado | Consultado en una fuente de la lista, con fecha | Sí |
| Por verificar | Está en nuestros datos, pero sin fuente comprobada | No, hasta verificarlo |
| Descartado | No hay fuente, o las fuentes se contradicen | No |

## Ganchos

Se priorizan los cortos que dicen el beneficio principal.

| Tipo | Ejemplo |
|---|---|
| Beneficio directo (preferido) | "Esta grabadora toma notas por ti." |
| Beneficio directo (preferido) | "Carga tu celular sin cables mientras lo mantienes de pie." (verificar antes) |
| Pregunta sobre un problema | "¿Olvidas lo que se dijo en la reunión?" |
| Situación concreta | "Celular en rojo y ningún enchufe cerca." |
| Dos cosas a la vez | "O pones atención o tomas apuntes." |

Un gancho también es una afirmación: se verifica igual que el resto del guion.

No sirven: "Hola, hoy les traigo un gadget increíble", "No vas a creer lo que hace",
"Este es el producto que necesitas".

## CTA

Redacción de referencia:

> "¿Te interesa? Visita el catálogo de TecnoTop y busca el producto número [número en
> palabras]."

Se admiten variaciones naturales si conservan **TecnoTop**, **catálogo** y el
**número correcto**:

- "Búscalo en el catálogo de TecnoTop. Es el producto número uno."
- "En el catálogo de TecnoTop está como el producto número dos."
- "¿Te sirve? Catálogo de TecnoTop, producto número tres."

No sirven:

- "Revisa los detalles en el enlace del perfil." (no dice TecnoTop, catálogo ni número)
- "Toca el enlace de abajo." (en muchas publicaciones no hay nada que tocar)
- "Link en la bio." (no identifica el producto)

## Escribir para ElevenLabs

El texto que se pega en ElevenLabs no siempre es igual al que se lee en pantalla.

| Se quiere decir | Escribir en ElevenLabs |
|---|---|
| 10.000 mAh | diez mil miliamperios hora |
| 15 W | quince vatios |
| 2,5 W | dos vatios y medio |
| 25 h | veinticinco horas |
| 3 mm | tres milímetros |
| 600 min | seiscientos minutos |
| USB-C | u ese be tipo ce |
| IA | inteligencia artificial |
| #01 | número uno |

- Frases cortas, de 15 palabras como máximo. Los puntos y las comas marcan las pausas.
- Sin símbolos, abreviaturas ni códigos de modelo. El modelo exacto (por ejemplo,
  SD-H2) va en la descripción y en el catálogo.
- Las marcas difíciles se escriben como suenan **solo en ElevenLabs** ("Móbvoi",
  "Tíc Nout") y se comprueban en una muestra corta antes de generar el guion completo.
- Después de `npm run subtitulos`, corregir en `subtitulos.json` las marcas, cifras y
  siglas para que se lean bien ("USB-C", "10.000 mAh").

## Errores que deben evitarse

- Cerrar sin número, o con un número distinto al del catálogo.
- Gastar los primeros segundos en saludos o en el nombre del canal.
- Recitar la ficha técnica sin decir para qué sirve cada dato.
- Decir "gratis" sin aclarar el límite.
- Convertir un "hasta" en una promesa ("dura 25 horas").
- Calcular cargas completas a partir de los mAh ("carga tu celular tres veces").
- Presentar los sellos impresos en una etiqueta como certificaciones comprobadas.
- Atribuir compatibilidades que la fuente no menciona (MagSafe, imán, carga rápida).
- Mostrar accesorios que la oferta enlazada no incluye.
- Narrar en primera persona una experiencia que no existió.
- Copiar el gancho o la recomendación del video anterior.

## Lista de verificación antes de generar la voz

**Datos**

- [ ] El producto tiene número asignado y coincide con el slug.
- [ ] Cada afirmación del guion está en estado "Verificado", con fuente y fecha.
- [ ] Ninguna cifra, función o accesorio quedó "Por verificar".
- [ ] La oferta enlazada corresponde a este modelo e incluye lo que se dice y se muestra.

**Narrativa**

- [ ] Están las cinco etapas y en orden.
- [ ] El gancho arranca desde la primera palabra, sin saludo.
- [ ] El beneficio principal llega antes del segundo 8.
- [ ] Cada característica explica su utilidad.
- [ ] Hay un "para quién" y están las limitaciones que cambian la decisión.
- [ ] El CTA dice TecnoTop, catálogo y el número correcto, y se entiende sin enlace.

**Lenguaje**

- [ ] Leído en voz alta dura entre 25 y 35 segundos.
- [ ] Sin superlativos, precios ni experiencias inventadas.
- [ ] Cifras y siglas escritas como se pronuncian.
- [ ] No repite el gancho ni la recomendación de los tres videos anteriores.

**Coherencia**

- [ ] Hay imagen o clip para lo que se menciona.
- [ ] La ficha del catálogo no contradice el guion.

## Registro de fuentes

### Mobvoi TicNote (modelo original, "TicNote Standard")

Consulta: **29 de diciembre de 2026**.

| Clave | Fuente | Lectura |
|---|---|---|
| F1 | <https://userguide.ticnote.com/introduction> | Leída |
| F2 | <https://userguide.ticnote.com/subscription-plans> | Leída |
| F3 | <https://ticnote.com/en/products/ticnote-ai-voice-recorder> | Leída |
| F4 | <https://ticnote.com/es/membership> | Consultada con ChatGPT; la relectura automática solo mostró "Cargando…" |
| F5 | <https://ticnote.com/en/membership> | Consultada con ChatGPT; la relectura automática solo mostró "Loading…" |

Ningún dato de las tablas depende únicamente de F4 o F5.

**Especificaciones del fabricante**

| Dato | Estado | Fuente y matices |
|---|---|---|
| 600 minutos de transcripción al mes para compradores del equipo | Verificado | F2, F1, F3. Se activan al comprar y registrar el equipo. F2 lo llama plan Standard y F3, plan Plus |
| 3 mm de grosor | Verificado | F1. Solo el modelo original: el Lite mide 5,8 mm |
| Hasta 25 horas de batería | Verificado como cifra comercial | F3. F1 dice "más de 20 horas" de grabación continua |
| Transcripción, resúmenes y mapas mentales | Verificado | F2, F3 |
| Grabación de llamadas en modo auricular (*Earphone Mode*) | Verificado | F3. El equipo va pegado al celular y se elige el modo con su palanca |
| Compatible con MagSafe | Verificado | F1 |
| 64 GB de almacenamiento | Verificado | F1, F3 |
| Transcripción en español | Por verificar | F1 y F3 dicen "más de 120 idiomas", sin lista |
| Aro magnético para celulares sin MagSafe | Por verificar | Las páginas leídas no dicen si viene en la caja |

**Condiciones de la oferta de Mercado Libre (<https://meli.la/1MiFbPh>)**

Todas están **por verificar**: la publicación no se ha revisado para este registro.

- Que sea el modelo original y no el Lite u otro.
- Que sea un equipo nuevo, que se pueda registrar y active los 600 minutos.
- Qué trae la caja (aro, funda, cable).
- Garantía.

### Power Bank Sisdata SD-H2

| Dato | Estado | Fuente y matices |
|---|---|---|
| 10.000 mAh (38,5 Wh), inalámbrica hasta 15 W, reloj 2,5 W, USB-C | En la foto de la etiqueta | `ref-specs-etiqueta`. Falta confirmar que sea la unidad que vende la tienda |
| Soporte plegable | Visible en las fotos | `03-soporte`, `ref-specs-soporte` |
| Sostiene el celular de pie mientras carga sin cable | Por verificar | La etiqueta no menciona imán, y sin él el celular podría resbalar |
| Relojes compatibles | Por verificar | |
| Uso con computador portátil | Por verificar | La etiqueta marca salida de hasta 18 W |
| Estuche y cable incluidos en la oferta (<https://meli.la/2MXLfcj>) | Por verificar | La foto `04-estuche` no demuestra qué se vende |

No se menciona MagSafe ni imán en la Power Bank: la etiqueta no lo dice.

## Ejemplos completos

**Son ejemplos de redacción, todavía no listos para generar la voz.** Cada etiqueta
`[P1]`, `[P2]`… marca un dato por verificar. Las etiquetas no se copian a ElevenLabs.
La duración es una estimación por número de palabras.

### 01 · Mobvoi TicNote

| Etapa | Narración |
|---|---|
| Gancho | Esta grabadora toma notas por ti. |
| Presentación | Es la Mobvoi TicNote: graba y su inteligencia artificial pasa el audio a texto. `[P1]` |
| Beneficios | Mide tres milímetros y se sujeta con imán a celulares compatibles. Tiene un modo para grabar llamadas. Según el fabricante, graba hasta veinticinco horas. Además, arma resúmenes y mapas mentales. |
| Recomendación | Sirve para clases, entrevistas o reuniones. Al activarla, incluye seiscientos minutos de transcripción al mes. `[P2]` Avisa siempre antes de grabar. |
| CTA | ¿Te interesa? Visita el catálogo de TecnoTop y busca el producto número uno. |

Escenas sugeridas con el material actual: `01-gancho` (gancho), `02-producto`
(presentación), `03-detalle` (imán), `04-uso` (aplicación), `05-cierre` (CTA).

| Marca | Falta verificar |
|---|---|
| P1 | Que transcriba en español |
| P2 | Que la unidad de la oferta sea el modelo original y active los 600 minutos |

Las cifras de 3 mm y 25 horas valen para el modelo original: dependen también de
confirmar en `[P2]` que ese es el que se vende.

### 02 · Power Bank Sisdata

| Etapa | Narración |
|---|---|
| Gancho | Carga tu celular sin cables mientras lo mantienes de pie. `[P2]` |
| Presentación | Es la batería portátil Sisdata, de diez mil miliamperios hora. `[P1]` |
| Beneficios | Sin cable llega hasta quince vatios, según la etiqueta, si tu celular es compatible. `[P1]` Por detrás trae un soporte plegable para apoyarla de pie. También trae zona para relojes compatibles y puerto u ese be tipo ce. `[P3]` |
| Recomendación | Sirve como respaldo en viajes o en el escritorio. No es la indicada para un computador portátil. `[P4]` |
| CTA | ¿Te interesa? Visita el catálogo de TecnoTop y busca el producto número dos. |

Si `[P2]` no se confirma, el gancho se cambia por: "Carga tu celular sin cables y lejos
del enchufe."

Escenas sugeridas con el material actual: `01-gancho`, `02-frente` (presentación),
`ref-specs-soporte` o `03-soporte` (soporte), `05-puertos` (reloj y USB-C),
`04-estuche` solo si se confirma el accesorio.

| Marca | Falta verificar |
|---|---|
| P1 | Que la etiqueta de la foto corresponda a la unidad que vende la tienda |
| P2 | Que el celular se sostenga de pie mientras carga sin cable |
| P3 | Con qué relojes es compatible |
| P4 | La limitación con portátiles: algunos aceptan 18 W, pero cargan muy lento |
