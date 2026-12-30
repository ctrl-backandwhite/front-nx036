# Registro de cambios

Todas las versiones siguen [SemVer](https://semver.org/lang/es/). Hasta que el titular lo diga, se publican
versiones **alfa** (`0.1.0-alpha.N`): cada repositorio sube su `N` solo cuando cambia, se apunta aquí y se etiqueta en
git (`v0.1.0-alpha.N`). La versión oficial será la `1.0.0`.

## [0.1.0-alpha.29] — 2026-12-30

- **El peso del pedido va encima de los productos**, en el carrito lateral y en la página del carrito. Mientras se calcula guarda su sitio,
  para que la lista no se mueva.
- Ya no se dice «Aún caben…» ni «Añade hasta… sin pagar más envío»: la división en paquetes es asunto nuestro.
- La barra se llena de 0 a 2 kg de peso y desde ahí se queda llena. Antes medía el paquete con más sitio y con 2,1 kg iba a menos de la mitad.
- «Cabe en tu pedido» sigue debajo de los productos.

## [0.1.0-alpha.28] — 2026-12-30

- **El comprador ve una sola compra, aunque el pedido salga en varios envíos.** El carrito y el pago ya no dicen en cuántos paquetes viaja,
  y «Mis pedidos» enseña un único seguimiento. Si llega una parte, dice «Ya ha llegado parte de tu pedido; el resto está en camino».
- La ayuda del arancel dice que en pedidos de más de 150 € puede cobrarse más de una vez. Los importes no cambian.
- **Panel, pedidos: una fila por envío** (`NX-…-1`, `NX-…-2`) con su contenido, peso, línea, guía y estado, desde que se paga. El total, la
  casilla y las acciones van solo en la primera y valen para la compra entera; las demás dicen «misma compra».
- La ficha del pedido enseña los envíos previstos, qué lleva cada uno y por qué son varios. Necesita el servidor 0.1.0-alpha.37.

## [0.1.0-alpha.27] — 2026-12-30

- **Los pedidos de más de 150 € a la UE se pueden pagar:** el resumen dice en cuántos paquetes viajan. Si un artículo él solo no cabe en
  ningún paquete, se dice que hay que quitarlo, en vez de pedir que se reduzca el pedido.
- La explicación del arancel cuenta que cada paquete paga el suyo.
- El arancel cubierto por el «descuento por tu compra» se ve a 0,00 €. Necesita el servidor 0.1.0-alpha.35.

## [0.1.0-alpha.26] — 2026-12-30

- **Tras añadir al carrito, la ficha vuelve a empezar como al abrirla**, tenga o no pedido mínimo: sin tallas, sin unidades y con la
  primera foto y el primer color. Si el carrito rechaza una línea, esa sigue marcada.
- **«Tu selección» cuenta solo lo que se está marcando ahora.** Antes sumaba lo del carrito y decía «3 de 2». Lo que ya hay en el carrito
  sigue valiendo para el mínimo y se dice aparte.
- El tope de existencias descuenta lo que ya está en el carrito.
- La ventana que pregunta al salir ordena sus botones en columna, de la acción principal a la menos usada, y deja el ámbar para cuando
  de verdad falta algo.

## [0.1.0-alpha.24] — 2026-12-29

- **Panel, cola de compras: juntar en un paquete los pedidos de un mismo comprador.** Cada propuesta enseña el peso, el valor declarado, lo que
  cuesta por separado y juntos, el ahorro y las horas que quedan. Se junta o se envía por separado, y se puede deshacer hasta que haya guía.
  Solo aparece si el servidor lo tiene encendido.
- La misma cola avisa del pedido que saldrá en más de un paquete, y dice por qué.
- El comprador ve en su pedido con qué otros viaja. Necesita el backend alpha.34.

## [0.1.0-alpha.23] — 2026-12-29

Solo cambia en productos con pedido mínimo mayor que 1:

- **En la ficha se marcan las variantes, tallas y cantidades que hacen falta**, iguales o distintas. Cambiar de color conserva lo
  marcado y cada color dice cuántas unidades lleva. El bloque «Tu selección» enseña cada línea, lo que falta, y permite cambiarla,
  quitarla, completar con una variante o deseleccionar todo. Sustituye al diálogo «Pedido mínimo» que salía al abrir.
- **No se añade nada hasta llegar al mínimo**, contando lo que ya haya en el carrito, y entonces entra todo junto. Cambia la regla del
  19-dic, que dejaba añadir por debajo del mínimo.
- **No se sale de la ficha con la selección a medias**: se sigue eligiendo o se deselecciona todo. Si está completa y sin añadir,
  pregunta. Al cerrar la pestaña sale el aviso del navegador.
- Desde una tarjeta, la vista rápida, el asistente o las sugerencias del carrito, esos productos abren la ficha.
- Lo marcado se conserva al cambiar de idioma o de moneda.
- Si una pantalla no deja salir, el botón «atrás» ya no estropea el historial.

## [0.1.0-alpha.22] — 2026-12-28

- **El precio ya lleva el IVA del país dentro** donde lo pagamos nosotros (Unión Europea, Canadá, México, Emiratos y Arabia Saudí):
  catálogo, ficha, cesta, pago y pedido. No hay línea de IVA: junto al total dice «IVA incluido».
- **Donde se paga al recibir (hoy, Colombia)** la ficha lo avisa con su porcentaje, y el pago y el pedido enseñan una estimación
  debajo del total, sin sumarla.
- En el pago, los productos se ven con el IVA del país de **entrega**, aunque el comprador sea de otro: las líneas suman el total.
- Los pedidos anteriores se siguen viendo como se cobraron, con su línea de IVA.
- La guía de bienvenida enseña solo lo que se paga de envío y arancel, sin las bolsas de subvención.
- El administrador ve en el desglose de la ficha y del pedido cuánto es el IVA.
- Condiciones de uso actualizadas (precios e impuestos), en los ocho idiomas. Necesita el backend alpha.31.

## [0.1.0-alpha.21] — 2026-12-24

- **Seguridad: la contraseña ya no puede acabar en la dirección.** Al pulsar «Entrar» antes de que la página terminara de cargar, el
  formulario lo enviaba el navegador y el correo y la contraseña quedaban en la dirección, el historial y el registro del
  servidor. Ahora el botón espera a que la página responda, igual en «Recuperar contraseña» y «Activar cuenta», y ningún
  formulario puede volcar sus datos en la dirección (lo vigila `formularios-sin-datos-en-la-url.spec.ts`).

## [0.1.0-alpha.20] — 2026-12-24

- **La báscula de peso se edita desde la ficha.** El administrador cambia una celda suelta o marca varias variantes (una a una, por
  color o talla, o todas) y les suma, resta, pone o cambia un valor por otro: peso, largo, ancho y alto. También las medidas del
  paquete, que son las que cotizan el envío. Lo cambiado enseña el valor anterior y no se guarda nada hasta pulsar «Guardar», que
  lo manda todo junto. Una resta que dejaría alguna sin peso no toca ninguna.
- **El pedido mínimo también se cambia ahí**, junto al precio, y avisa de que un mínimo mayor que 1 puede bajar el precio.
- Quien compra ve la misma tabla de siempre. Necesita el backend alpha.21.

## [0.1.0-alpha.19] — 2026-12-24

- **El carrito dice cuánto pesa el paquete y qué más cabe**, en su página y en el lateral: peso, sitio hasta 2 kg, envío que se
  paga (o «Envío gratis») y hasta tres productos que caben, cada uno con lo que haría con el envío y el arancel. Se añaden de un
  toque; los que tienen tallas o colores abren su ficha rápida. Necesita el backend alpha.20.
- Si el transporte cuenta más gramos de los que pesan los productos (por su volumen o por el mínimo de la línea), lo dice y explica
  por qué. En verde sale solo lo que no cuesta más, ni de envío ni de arancel.
- Solo con sesión. Si el servicio no responde, el bloque no aparece y el carrito sigue igual.
- El asistente no abre su globo en el carrito, donde repetiría lo mismo; al pulsarlo sigue respondiendo.

## [0.1.0-alpha.18] — 2026-12-23

- **La portada y el catálogo pesan mucho menos**: cada tarjeta pide la foto a su tamaño (320, 480 o 640 px, en WebP) en vez de la
  original, que llegaba a 1,1 MB. También en recomendados, promociones, carrito, pago y la tabla de productos del panel. La
  galería de la ficha sigue con la foto grande. Si el servicio de fotos falla, se enseña la original.
- **El mosaico de la cabecera ya no baja 43 fotos originales** solo para el fondo: usa la versión de 320.
- Las reducidas las da `imgproxy` (`nexadrop-deploy/platform/imagenes/reducidas.yaml`): tiene que estar antes que esta versión.

## [0.1.0-alpha.17] — 2026-12-23

- **Cambiar de pantalla es más rápido**: abrir una sección ya no descarga antes las rutas de todas las demás («Mi cuenta» eran
  15 peticiones en fila y 3,6 s), y las pantallas del menú de la cuenta se preparan con la página ya quieta.
- **Siempre se ve que algo está cargando**: aviso al cambiar de pantalla si pasa de 150 ms, y al filtrar el catálogo lo anterior
  queda atenuado con el aviso encima en vez de vaciarse. Los «Cargando…» sueltos usan el mismo aviso.
- **El catálogo no vuelve a pedir la cesta en cada filtro**, y dos filtros seguidos ya no apagan el aviso antes de tiempo.
- **Los trozos de la aplicación (`chunk-*.js`) se guardan un año**: 213 de 220 se volvían a preguntar en cada visita.

## [0.1.0-alpha.16] — 2026-12-22

- **Compras dice de quién es cada pedido** y junta los de una misma persona (nombre, correo, pedidos y compras), con buscador
  por comprador, correo o número de pedido. Si le quedan compras en otra página, lo avisa. Necesita el backend alpha.17.
- **El filtro por país del catálogo se puede apagar por entorno** (`filtroPorPais`) y **en producción está apagado**: se ven
  siempre todos los productos, también con un enlace que traiga `?pais=`. El panel conserva el suyo.
- **Los países del producto se editan desde la ficha** (lápiz en «Está en», solo administración): uno, varios, todos o ninguno.
  El selector pasa a casillas, con «Marcar todos» y «Quitar todos», y se puede usar en el móvil.

## [0.1.0-alpha.15] — 2026-12-22

- **`domutils` 4.1.2**: seis avisos de seguridad publicados hoy (consumo excesivo con documentos muy anidados). Solo se usa
  al construir las páginas, no viaja al navegador.

## [0.1.0-alpha.14] — 2026-12-22

- **La guía «Cómo comprar» cabe en el móvil**: los botones se salían y aparecía una barra horizontal. Como se ha
  reescrito, el asistente la vuelve a ofrecer a quien ya la había visto.
- El precio por unidad del pedido y del pago ya no dice «/ud» en los ocho idiomas.

## [0.1.0-alpha.13] — 2026-12-22

- **La ficha del pedido enseña cinco pasos** —realizado, pagado, en preparación, en camino y entregado— en vez de siete: la
  compra al proveedor y el almacén son cosa nuestra. «Mis pedidos» y su filtro dicen lo mismo; el panel conserva su detalle.
- «Tracking» pasa a «Número de seguimiento», traducido en los ocho idiomas.

## [0.1.0-alpha.12] — 2026-12-22

- **La bandeja de avisos se desplaza**: se llega a los antiguos en escritorio y en móvil, y la lectura usa el ancho libre.
  Las fechas salen en el idioma de la tienda, no en el del navegador.
- **Seguimiento con los pasos clave**: un paso por fase. Dos fases distintas ya no se juntan cuando llegan sin frase.
- **Guía «Cómo comprar» nueva** en los 8 idiomas: qué es NX036, qué incluye el precio, cómo viaja, cómo se sigue y dónde
  pedir ayuda. Corrige dos cosas que no eran ciertas: el origen («de todo el mundo») y que nunca se paga nada al recibir.
- **Activar la verificación en dos pasos pide la contraseña** si hace más de 15 minutos que se entró.
- Fuera los textos de los avisos que ya no se mandan (almacén, aduana, llegada al país).
- **Seguridad**: la política de contenido autoriza los scripts en línea por su huella, sin `unsafe-inline`;
  `Permissions-Policy` en todas las respuestas; la ficha para compartir se pide sin sesión y el backend no recibe las
  cabeceras de reenvío del visitante. Dependencias sin avisos conocidos.
- **CI**: pruebas y publicación separadas, acciones e imágenes fijadas por huella.
- Necesita el backend `0.1.0-alpha.14`.

## [0.1.0-alpha.11] — 2026-12-22

- **La web ya no guarda los testigos de acceso.** Estaban en `localStorage`, donde cualquier script colado en la página
  podía llevárselos. Ahora la sesión es una cookie que la web no puede leer y los testigos no salen del servidor.
  `SesionDelNavegador` solo sabe si hay sesión. Necesita el backend `0.1.0-alpha.13`. **Hay que volver a entrar una vez.**
- La renovación la hace el servidor: desaparece `RefrescoDeSesion`. Ante un 401 se pregunta a `/api/me` si la sesión
  sigue; un corte de red no echa a nadie, y si se acabó, la cabecera se entera sin recargar.
- Si en otra pestaña se entra con otra cuenta, esta se recarga al volver a ella.
- Salir sin conexión queda anotado y se completa en el siguiente arranque.
- Política de cookies al día en los 8 idiomas.

## [0.1.0-alpha.10] — 2026-12-22

- **El bloque de la app en la portada, centrado.** En escritorio el texto y el QR iban cada uno a un extremo de la
  tarjeta, con un hueco enorme en medio. Ahora van juntos en el centro, a 64 px. El móvil no cambia.

## [0.1.0-alpha.9] — 2026-12-22

- **La app de Android en la portada.** Tras las hileras de productos y antes del boletín, una tarjeta presenta
  la app con el botón «Disponible en Google Play»; en escritorio, además, un QR para escanearlo con el móvil.
  - Se gobierna por entorno (`appAndroid`: `visible`, `url`, `qr`). Local, DES y PRE van con DATOS DE PRUEBA
    (el enlace de la prueba cerrada); PRO la lleva apagada con la dirección definitiva ya escrita.
  - El QR es un SVG estático en `public/app/`, generado con `npm run genera:qr`.
  - 8 claves nuevas en los 8 idiomas (`home.app.*`).

## [0.1.0-alpha.8] — 2026-12-21

- **Los avisos de productos enseñan los productos, como el correo.** En la bandeja (`/notifications`), «Nuevos productos
  disponibles hoy» (`NEW_PRODUCTS`) y «Sigue donde lo dejaste» (`VIEWED_PRODUCTS`) pintan bajo el texto los productos de
  `datos.groups`: un bloque por categoría (el nombre enlaza a `/catalog?categoryId=…`) con tarjetas de foto, título a 2
  líneas y precio, que llevan a `/catalog/{slug}`; 2 columnas en móvil y 3 desde `sm`. Botón final «Ver todas las
  novedades» (`/catalog?sort=newest`) o «Ver tu historial» (`/history`) y una nota: el precio es el del día del aviso.
  - `productosDelAviso` depura el payload (slug con forma de slug, imagen solo http(s), título y precio de texto,
    categoría UUID, tope de 20 grupos × 12 productos). Los avisos antiguos, sin `groups`, siguen saliendo solo con texto.
  - 3 claves nuevas en los 8 idiomas (`notif.products.*`).
  - Requiere el servidor que mande `groups` en el aviso; sin él, nada cambia.

## [0.1.0-alpha.7] — 2026-12-20

- **Países donde está físicamente cada producto.** El país sirve SOLO para mostrar y filtrar: sin filtro el catálogo
  enseña todos los productos, igual que antes.
  - Catálogo: filtro «País» en la barra de filtros (opciones de `/catalog/stock-countries`, con bandera y nombre), que
    viaja en la dirección como `pais` y al servidor como `stockCountry`; convive con el resto de filtros y con la
    búsqueda por texto.
  - Ficha pública: línea «Está en: 🇪🇸 España · 🇨🇳 China» cuando el producto tiene países; sin países no se pinta. La
    tarjeta del listado no cambia.
  - Panel: selector múltiple de países (sistema de diseño, con buscador sin tildes) en la edición rápida; columna
    «Países» con banderas en el listado; filtro por país con la dirección espejada; `stockCountries` en el importador
    JSON y en su plantilla. Si no se tocan los países, no se envían; `[]` los quita todos.
  - Los nombres salen de `Intl.DisplayNames` en el idioma activo sobre la lista ISO 3166-1 completa (249 códigos):
    no se añaden nombres de país a los diccionarios. `nombreDePais` cae a esa misma fuente (faltaban CN, HK y JP).
  - Requiere el servidor 0.1.0-alpha.9 o posterior (`stockCountries`, `stockCountry`, `/catalog/stock-countries`).

## [0.1.0-alpha.6] — 2026-12-19

- **El pedido mínimo se cumple sumando variantes** (decisión del titular): 1 reloj dorado + 1 negro cumplen un mínimo
  de 2. La ficha propone lo que falta contando lo que ya hay en la cesta y deja añadir variantes sueltas, avisando de lo
  que falta; la cesta lo dice por producto y el pago queda bloqueado hasta completarlo.
- **Rótulo «Mercancía general + con batería (2 envíos)»** para la forma de envío que reparte un carrito mixto en dos
  bultos, cada uno por su línea. Requiere el servidor 0.1.0-alpha.7.

## [0.1.0-alpha.5] — 2026-12-19

- **«Descuento por tu compra» en el resumen del checkout y en el pedido.** Lo que sobra de la subvención del arancel (el
  comprador la paga dentro del precio de cada unidad y la aduana cobra 5 EUR por partida y bulto) vuelve al comprador
  como descuento antes del IVA. El servidor lo calcula y lo resta del total; la web solo lo pinta en su propia línea, en
  los 8 idiomas. Requiere el servidor 0.1.0-alpha.6.

## [0.1.0-alpha.4] — 2026-12-19

- **El aviso de cookies ya no vuelve a salir al recargar.** El servidor lo dejaba dentro del HTML prerenderizado (allí no hay
  decisión que leer) y esa copia seguía a la vista hasta que la página terminaba de cargar, aunque ya se hubiera aceptado.
  Ahora la decisión solo se lee en el navegador y el aviso solo aparece a quien no ha decidido.
- **Contacto: «Solemos responder lo antes posible»** en los 8 idiomas, también en «Sobre nosotros» y en la descripción para
  buscadores. Ya no se promete un plazo de 24–48 h.
- **La bandeja de notificaciones va al ancho de la página**, como «Mis pedidos» y «Mis favoritos».
- **El chat no se contradice cuando el asistente no puede contestar:** en vez de «Escríbenos y te atendemos» (a quien ya está
  escribiendo), remite al formulario de contacto con un enlace.

**Norma de versiones desde el 19-dic-2026:** cada repositorio sube su versión solo cuando cambia.

## [0.1.0-alpha.3] — 2026-12-19

- **En las direcciones solo se ofrecen los países a los que se envía.** El desplegable de país del checkout y el de «Mis
  direcciones» enseñaban todos los países del mundo; ahora solo los habilitados (`/api/shipping/countries`). Una
  dirección guardada en un país sin envío se queda sin país para que se elija otro. Si la lista no llega, se ofrecen
  todos para no bloquear la compra. El país de «Datos personales» (residencia) no cambia.

## [0.1.0-alpha.2] — 2026-12-18

- **Elegir un color pulsando su foto de la galería lo elige de verdad.** Antes solo cambiaba la foto: el selector seguía
  en el color anterior y «Añadir» metía ese otro en la cesta (dos camisetas blancas en vez de una blanca y una negra). Una
  foto del producto, o compartida por varios colores, no toca la elección, y el pase automático tampoco.
- **El aviso de «Añadido» dice la variante**: «Añadido 1× Camiseta (Negro / M) al carrito».

## [0.1.0-alpha.1] — 2026-12-18

Primera versión alfa.

- **Un intento de compra, un pedido.** Volver de PayPal o Stripe, o recargar la página de pago, reutiliza el mismo pedido; un
  comprador tiene como mucho un pedido sin pagar (el nuevo sustituye al anterior).
- **Los pedidos sin pagar caducan a las 24 h**: se cancelan, se anulan sus pagos en curso y se devuelve el cupón. Un pedido
  cancelado nunca se cobra (409 `ORDER_NOT_PAYABLE`); si llega un cobro tardío, se reembolsa solo.
- **«Mis pedidos» solo enseña lo cobrado**, a todo el ancho de la página, con los filtros en una fila.
- **Sin «Descargar mis datos» en el perfil**: la copia de los datos se pide por correo a support@nx036.com.
- **Los correos llevan solo «NX036»** en la cabecera (sin «Moda y complementos»).
- **México cobra el 33,5 %** de impuestos (IVA + IGI), lo que adelanta el transportista en DDP.
- **Ficha de producto:** elegir una variante con el vídeo abierto cambia a la foto de esa variante; en móvil hay flechas pequeñas
  para pasar las imágenes.
- **Versión visible:** el pie enseña `v0.1.0-alpha.1` con la insignia «Alfa».
