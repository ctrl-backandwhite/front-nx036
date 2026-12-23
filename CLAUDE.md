# front-nx036 — normas del proyecto

El escaparate y el panel de NX036, en Angular 22. **Es el frontend vivo**: sirve desarrollo,
preproducción y producción.

Nació como porte de un frontend anterior en React —de ahí que varias decisiones se expliquen como
«se hereda el diseño tal cual»—, pero ese React **ya no existe**. Si encuentras una referencia a
`../frontend`, es de un documento viejo y no hay nada ahí. Lo que cambió al portar no fue solo la
tecnología, sino sobre todo la **arquitectura**: aquí el negocio no vive en las pantallas.

Estas normas mandan sobre cualquier costumbre general. Si algo choca, gana lo escrito aquí.

---

## 1. Arquitectura hexagonal — la regla de dependencia

El código se organiza por **contexto acotado**, y cada contexto tiene su hexágono:

```
src/app/
├── core/                    Transversal: HTTP, errores, almacenamiento, configuración, registro.
├── shared/                  Tipos y datos puros: traducciones, países, formato. Sin Angular.
├── design-system/           Piezas visuales reutilizables SIN negocio: botón, diálogo, aviso, tabla.
├── features/<contexto>/
│   ├── domain/              Modelos, reglas y PUERTOS (interfaces). No conoce Angular ni la red.
│   ├── application/         Casos de uso y estado con signals. Habla por los puertos.
│   ├── infrastructure/      ADAPTADORES: implementan los puertos contra el backend, Stripe, el navegador.
│   └── presentation/        Componentes y páginas. Solo conocen casos de uso y modelos.
└── composition/             Raíz de composición: el ÚNICO sitio que ata cada puerto con su adaptador.
```

Quién puede importar a quién:

| Desde | Puede importar |
|---|---|
| `domain` | `domain`, `shared` |
| `application` | `application`, `domain`, `shared`, `core` |
| `infrastructure` | `infrastructure`, `domain`, `shared`, `core` |
| `presentation` | `presentation`, `application`, `domain`, `design-system`, `shared`, `core` |
| `composition` | todo |

**`presentation` NO puede importar `infrastructure`.** Es la prohibición que sostiene el diseño: una
pantalla no llama al backend, pide un caso de uso. Si pudiera, el hexágono sería decorativo.

Esto **no es una convención, es lint**: `eslint-plugin-boundaries` lo verifica y `npm run lint` falla.
Antes de dar nada por terminado, `npm run lint` tiene que estar en verde.

### Puertos y adaptadores en Angular

El puerto es una **interfaz** en `domain/port/` más un `InjectionToken` para poder inyectarlo:

```ts
// features/catalog/domain/port/catalog.port.ts
export interface CatalogPort {
  buscar(criterio: CriterioBusqueda): Promise<Result<PaginaProductos, AppError>>;
}
export const CATALOG_PORT = new InjectionToken<CatalogPort>('CatalogPort');
```

El adaptador vive en `infrastructure/` y **no se declara `providedIn: 'root'`**: se registra en
`composition/`, que es donde se decide qué implementación entra. Así, cambiar de proveedor —o poner un
doble en una prueba— es una línea en un sitio, no una búsqueda por todo el código.

---

## 2. SOLID, aplicado a lo que de verdad se escribe aquí

- **Responsabilidad única.** Un componente pinta; un caso de uso decide; un adaptador traduce. Un
  componente que además calcula precios o llama al backend hace tres cosas. El lint avisa a las 400
  líneas: pasarse casi siempre significa que había dos componentes.
- **Abierto/cerrado.** Añadir una pasarela de pago o un idioma se hace añadiendo un adaptador o un
  fichero de datos, no editando un `switch` repartido por las pantallas.
- **Sustitución de Liskov.** Todo adaptador cumple el contrato del puerto ENTERO, incluido cómo falla:
  devuelve `Result` con su `AppError`, no lanza excepciones que el caso de uso no espera.
- **Segregación de interfaces.** Puertos pequeños y por capacidad (`CatalogPort`, `FavoritesPort`), no
  un `ApiPort` con cuarenta métodos del que cada pantalla usa dos.
- **Inversión de dependencias.** El dominio define el puerto; la infraestructura se adapta a él. Nunca
  al revés: si un modelo de dominio tiene la forma de la respuesta del backend, está invertido.

---

## 3. Mobile first — OBLIGATORIO

**Toda pantalla se escribe primero para el móvil y se amplía hacia arriba.** No es una preferencia de
estilo: es requisito del proyecto.

- Las clases **sin prefijo son las del móvil**; el escritorio se añade con `sm:`, `md:`, `lg:`, `xl:`.
  ✅ `class="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-6"`
  ❌ `class="grid grid-cols-3 max-md:grid-cols-1"` — eso es escritorio primero.
- En CSS, las consultas de medio se escriben con `min-width`, nunca con `max-width`.
- Se diseña para la pantalla estrecha: una columna, objetivos táctiles de 44 px como mínimo, nada que
  dependa de pasar el ratón por encima, y el contenido importante sin desplazamiento horizontal.
- Si encuentras una pantalla heredada escrita al revés (`max-width`), **se invierte
  al portarla**, cuidando que el resultado se vea igual en las dos anchuras.

La única excepción son unos bloques de `styles.css` heredados del diseño anterior, que se conservan
porque el encargo fue que no cambiara ni un pixel. Están marcados en el propio fichero; todo lo que
escribas de nuevo va mobile first.

---

## 4. El CSS está centralizado

Todo el estilo vive en **`src/styles.css`**. Ningún componente declara `styles`, `styleUrl` ni
`styleUrls`: el lint lo impide y el generador de la CLI ni siquiera crea el fichero.

El motivo: el diseño sale de un sistema de utilidades (Tailwind 4 + daisyUI 5) sobre el tema NX036. En
cuanto una pantalla escribe su propio CSS, esa regla deja de pasar por el tema: no cambia con el tema
oscuro, no aparece al buscar de dónde sale un color, y la siguiente pantalla la copia. Lo que se repite
se convierte en una utilidad de `styles.css`, que es donde se corrige **una** vez.

`styles.css` nació como copia del diseño anterior y arrastra correcciones de contraste ganadas a base
de incidencias reales: no las quites porque parezcan arbitrarias, cada una cerró un fallo. Ya no hay
otro front con el que sincronizarlo: este es el único.

Ojo con el escaneo: los ficheros de datos (`shared/i18n`, `shared/data`, `shared/content`) están
excluidos con `@source not`. Son prosa en ocho idiomas y Tailwind confundía palabras sueltas con
utilidades: la hoja pasaba de 58 kB a 105 kB de reglas muertas.

---

## 5. Angular 22: lo que se usa y lo que no

Nada de API retirada ni de estilo de versiones anteriores. En concreto:

- **Signals para todo el estado.** `signal()`, `computed()`, `linkedSignal()`, `resource()` y
  `httpResource()`. Nada de `BehaviorSubject` para estado de pantalla.
- **Sin zone.js.** El proyecto es `zoneless`. Nada de `NgZone`, `zone.run()` ni `ChangeDetectorRef.detectChanges()`.
- **Componentes independientes.** Sin `NgModule`. No se escribe `standalone: true` (ya es lo normal).
- **Sin `ChangeDetectionStrategy.OnPush` explícito**: es el comportamiento por defecto en la v22.
- `input()`, `output()`, `model()`, `viewChild()`, `contentChild()` — **nunca** los decoradores
  `@Input`, `@Output`, `@ViewChild`, `@HostBinding` ni `@HostListener` (las asociaciones del anfitrión
  van en `host: {...}`).
- `inject()` en lugar de inyección por constructor.
- Flujo de control nativo en plantillas: `@if`, `@for`, `@switch`, `@defer`. Nunca `*ngIf`/`*ngFor`.
- Nada de `ngClass` ni `ngStyle`: asociaciones `[class.x]` y `[style.x]`.
- **Formularios: Signal Forms, SIEMPRE.** `form()` de `@angular/forms/signals` con la directiva
  `FormField`. No es una preferencia entre tres opciones: es la única.

  Y no basta con evitar `ngModel`. **Cablear un campo a mano —`[value]="x()"` más
  `(input)="x.set(...)"`— tampoco vale**, aunque use signals por dentro. Con eso se pierde justo lo que
  hace falta cuando un formulario crece: si un campo se ha tocado, si está sucio, la validación
  declarativa, la validación cruzada entre campos, y un único sitio donde preguntar si se puede enviar.
  Cada pantalla acaba resolviendo eso por su cuenta, y con doscientos campos son doscientas formas
  distintas de resolverlo.

  El patrón, tal como está en `src/app/features/auth/presentation/page/acceso.page.ts`:

  ```ts
  protected readonly modelo = signal({ email: '', contrasena: '' });
  protected readonly formulario = form(this.modelo, (ruta) => {
    required(ruta.email);
    email(ruta.email);
    required(ruta.contrasena);
  });
  ```
  ```html
  <input [formField]="formulario.email" />
  @if (formulario.email().errors().length) { … }
  <button [disabled]="formulario().invalid()">Enviar</button>
  ```
- Imágenes estáticas con `NgOptimizedImage`.
- `@Service` para los servicios de raíz nuevos, en vez de `@Injectable({providedIn:'root'})`.

**Ninguna librería ni método obsoleto.** Antes de meter una dependencia, comprobar que declara Angular
22 en sus `peerDependencies`; si no, se escribe un adaptador propio en `infrastructure/` (es lo que se
hizo con Stripe y con las animaciones).

---

## 6. Renderizado: prerenderizado, sin servidor

El front anterior apagó el renderizado en servidor el 6-sep-2026 porque el escaparate iba lento: el HTML salía
con `no-store`, no se cacheaba en el borde y cada navegación viajaba hasta Alemania.

Aquí **no hay servidor Node**. `outputMode: static`: el HTML de las páginas públicas se genera en el
build y lo sirve nginx como fichero estático, que Cloudflare cachea en el nodo más cercano. Encima, el
navegador **hidrata** ese HTML (`provideClientHydration` con hidratación incremental), así que se
recuperan las etiquetas de compartir que se perdieron al apagar el SSR, sin pagar coste por petición.

Regla práctica: lo público se prerenderiza (`RenderMode.Prerender`); lo que exige sesión —cuenta, cesta,
panel— se marca `RenderMode.Client`, porque su HTML depende de quién mira.

Esas rutas de cliente se sirven con el shell vacío `index.csr.html`, así que mientras el navegador
descarga y arranca Angular se veían **en blanco 2,5-6 s**. Por eso `index.html` lleva una **pantalla de
arranque dentro de `<nx-root>`** (un spinner con estilos EN LÍNEA y colores por `prefers-color-scheme`,
porque la cookie de tema aún no se ha aplicado). Angular la sustituye al pintar; en las páginas
prerenderizadas no aparece, porque el build rellena `<nx-root>` con su HTML. **No la quites**: sin ella
vuelve el blanco. Es la única excepción a «nada de CSS fuera de `styles.css`», y a propósito: no puede
depender de la hoja para poder pintarse antes.

**Al construir hace falta `NEXADROP_API_INTERNA`**, apuntando a un backend accesible desde donde se
compila. Sin ella, el prerenderizado corre en Node con rutas relativas que no apuntan a ningún host,
las peticiones fallan **en silencio** y las páginas se escriben con sus marcadores de carga. No falla el
build: sale una web que parece prerenderizada y no lo está. Medido en la portada: con la variable,
3.995 caracteres de texto y 24 precios; sin ella, 1.035 y ninguno. Es el mismo fallo que tuvo el front
anterior con su renderizado en servidor.

**Y hace falta `NEXADROP_PRERENDER_TOKEN`** para que quepan más de quince fichas. El backend limita el
escaparate público a 100 peticiones por minuto y por IP —su defensa contra el volcado del catálogo— y
prerenderizar es, visto desde ahí, exactamente un volcado: sin testigo caben unas quince y el resto se
escriben con una página de error dentro, sin que nada falle. Con él, esas peticiones caen en la regla
`build.prerender` del backend (1.200/min).

El valor tiene que ser **el mismo** que `RATELIMIT_BUILD_TOKEN` en el backend contra el que se compila.
En local los dos viven en `infra/docker/.env`, y `npm run verifica:build` lee de ahí la clave (no
interpreta el fichero: es formato Compose y lleva valores con espacios sin comillas). Para la imagen se
pasa como argumento de construcción; está documentado en el `Dockerfile` y en el README de
`nexadrop-deploy`.

### Cada página pública declara su título y su descripción en la RUTA

Una pantalla pública no está terminada sin `data: { seo: { titulo, descripcion } }` en su ruta. Son
**claves de traducción**, no textos: la misma página se describe en los ocho idiomas.

```ts
{
  path: 'about',
  data: { seo: { titulo: 'seo.about.title', descripcion: 'seo.about.desc' } },
  loadComponent: () => import('./page/sobre-nosotros.page').then((m) => m.SobreNosotrosPage),
}
```

Lo aplica `EtiquetasDeRuta`, que el armazón arranca una vez. Es **opcional y no pisa a nadie**: las
pantallas cuyo título depende de datos del servidor —la portada, la ficha de producto, los documentos
legales— no lo declaran y siguen escribiéndolo ellas con `EtiquetasService`.

Por qué es norma y no una buena práctica: hasta el 25-sep-2026 solo esas tres escribían etiquetas.
Todas las demás se servían con el título de relleno del `index.html`, `.:: NX036 ::.`, y sin una línea
de descripción. Eso era lo que enseñaban Google y WhatsApp de «Sobre nosotros», de «Contacto» y del
resto del sitio, y **no había ningún error que lo delatara**: la página se pinta perfectamente.

### Y lo que está cerrado se declara `privada: true`

Una ruta con guardián —`exigeSesion` o `exigeRol`— añade `data: { privada: true }`. Con eso sale con
`<meta name="robots" content="noindex, follow">`, y la marca **se hereda hacia las hijas**, así que
en un grupo entero basta declararla en el padre (es lo que hace `/admin` en `app.routes.ts`, y con
él los trece atajos de la raíz que redirigen allí).

```ts
{ path: 'cart', canActivate: [exigeSesion], data: { privada: true }, loadComponent: … }
```

Por qué es norma: hasta el 28-sep-2026 esas pantallas respondían 200 a cualquiera y, como su HTML lo
monta el navegador, lo que un buscador leía en **todas** era el `index.html` de relleno — una
veintena de direcciones distintas compitiendo entre sí con el título y la descripción de la portada,
y ninguna abrible sin cuenta. Los atajos del panel eran peor: se prerenderizan como páginas
«Redirecting» vacías, así que lo único indexable en ellas era el **mapa del back-office**.

Son **tres capas y tienen que decir lo mismo**: `public/robots.txt` impide el rastreo, el `map
$request_uri $etiqueta_robots` de `nginx.conf` manda la cabecera `X-Robots-Tag` —la única que llega
a quien no ejecuta JavaScript— y la etiqueta la pone Angular. Lo verifica
`src/app/core/seo/lo-cerrado-no-se-indexa.spec.ts`, que además comprueba que la lista es la MISMA para
Google, para Bing y para el resto: estaba partida en dos bloques y ya había divergido.

Dos excepciones, las dos a propósito: la **ficha de producto**, cuyo `<head>` se prerenderiza y lo
completa `seo-ficha.js` justamente para que el enlace se pueda compartir, y el **alta**, que es
adonde se quiere llegar desde un buscador.

Y ojo con la trampa de nginx que costó la primera versión de esto: un `location` propio **no vale**,
porque casi ninguna de esas direcciones tiene fichero y `try_files` acaba en `/index.csr.html`, que
es una redirección interna — vuelve a buscar `location`, cae en `location /` y se queda con SUS
cabeceras. De quince rutas probadas solo salía marcada `/academy`, la única con carpeta en el disco.
Por eso va en un `map`, y sobre `$request_uri`: en esa redirección `$uri` ya vale `/index.csr.html`.

Y una regla de contenido que va con esto: **la web no anuncia lo que no se presta**. El 25-sep-2026,
«Sobre nosotros» describía NX036 como un servicio de integración con Shopify y WooCommerce —en
los ocho idiomas— y el `sitemap.xml` pedía indexar `/developers` y `/connect` con prioridad 0.8, por
encima de la propia «Sobre nosotros». Lo fija `site-pages.spec.ts`, porque un texto no falla solo.

### `/legal/account-deletion` es pública a propósito, y la política vive también en la base

La página de borrado de cuenta la exige Google Play («Seguridad de los datos») y la abre un revisor sin
cuenta: **no lleva `privada` ni `noindex`**, se prerenderiza y está en el pie, en `sitemap.xml` y en la
política de privacidad. Su texto está compilado (`ACCOUNT_DELETION` en `shared/content/legal-pages.ts`) y
tiene que decir lo mismo que la pantalla de baja del perfil y que la política (plazo fiscal, correo de
contacto). Ojo: los cinco documentos de `/legal/:doc` se publican desde el panel y **lo publicado manda
sobre el texto compilado**; al cambiar `PRIVACY` hay que republicar la política en PRE/PRO o no se verá.
El nginx no necesitó cambio: `legal` ya está en el `map` de rutas conocidas.

**La política de cookies** (`COOKIES` y `COOKIE_TABLE`) está compilada en los ocho idiomas, y
`politica-de-cookies.spec.ts` exige las mismas cookies, con los mismos nombres y en el mismo orden, y las
mismas secciones que en español. La TABLA sale siempre de lo compilado: no pasa por lo publicado, así que
no hay que republicar nada para verla. El TEXTO sí: el backend devuelve el español cuando falta el idioma
pedido. Desde el 18-dic-2026 la fila `cookies` está publicada en los ocho idiomas en PRE y en PRO (versión
2026-12-18); `notice`, `withdrawal` y `terms` están en los ocho idiomas, COMPILADOS y PUBLICADOS en PRE y PRO (18-dic-2026, versión 2026-12-18), con el mismo texto: lo publicado se generó desde `legal-pages.ts`. Al cambiar uno, se cambia aquí y se republica con ese mismo cuerpo, o los dos vuelven a separarse (el aviso legal publicado decía «empresario individual» y «ley española» mientras el compilado ya decía LLC de Wyoming). El 61-2397623 es un EIN: los tres documentos lo llaman así en los ocho idiomas (`documentos-legales-ocho-idiomas.spec.ts`).
Un idioma nuevo se da de alta desde el panel (guardar crea la fila sin publicar) y sale al pulsar Publicar.

**Alcance UE, idioma y trato (18-dic-2026).** Los seis documentos valen para TODA la UE, no solo España:
garantía legal mínima de 2 años (Directiva 2019/771; España, 3, solo como ejemplo), ley aplicable de Wyoming
con Roma I art. 6 y Bruselas I bis (el consumidor demanda en su domicilio), autoridad de datos = la del país
del usuario (art. 77 RGPD; sin AEPD), sin LSSI-CE, sin edad nacional (14 años) y sin afirmar operador
económico UE. Trato: es/de/nl/it con tú (du/je/tu), fr con «vous», pt de Portugal con «usted» (tercera
persona, «o seu», sin brasileñismos), zh con 您 y puntuación de ancho completo; apóstrofos tipográficos en
fr/it, «e-mail» en pt. Push: Firebase Cloud Messaging directo, sin Expo. `documentos-legales-alcance-ue.spec.ts`
fija todo esto. Tras cambiar el texto hay que republicar los cinco documentos del panel.

### Una pestaña de la versión anterior se recarga sola

Cada build parte el código en fragmentos con el contenido en el nombre (`chunk-XXXX.js`), y un despliegue
retira los anteriores. Una pestaña abierta antes —o una página nueva que pide un fragmento a un pod viejo en
los segundos en que conviven— recibe un 404 al cargar una pantalla o un `@defer`, y se queda a medias sin
ningún aviso: el 17-dic-2026 en PRO, la portada sin productos y el botón de Google sin responder.

`core/error/fragmentos-caducados.ts` sustituye al `ErrorHandler` de Angular (hereda de él: el resto de fallos
siguen yendo a la consola) y, cuando el fallo es «Failed to fetch dynamically imported module» o sus
equivalentes de Safari y Firefox, **recarga una vez**. Ojo con los `@defer`: en producción su fallo de carga llega
como un `NG0750` SIN mensaje ni causa, y también se reconoce; sin eso, la portada se quedaba sin sus secciones. Apunta la hora en `sessionStorage` y no repite antes de
un minuto, para no entrar en bucle si el fallo no era de un despliegue. No quites esa guarda.

### El HTML prerenderizado está en español: con otro idioma NO se hidrata

Todas las páginas públicas se prerenderizan en español (al compilar no hay cookie). Quien las carga directamente
con otro idioma (cookie `nx036-locale=de`, o el idioma de su navegador) recibe ese HTML y, si se hidrata, lo que
Angular no revisa al arrancar se queda en español: los bloques `@defer (… hydrate on viewport)` conservan el HTML
del servidor hasta que se disparan (medido en local el 18-dic-2026: «Países a los que enviamos» seguía en español
hasta bajar a él; los que están en `hidden md:…` no se disparan nunca en móvil), y las peticiones de la caché de
transferencia se pidieron con `lang=es`. Navegando por dentro de la web no pasa, porque no hay HTML que hidratar.

`core/preferences/hidratacion-por-idioma.ts` (`proveeHidratacion()` en `app.config.ts`) calcula el idioma con el
que arrancará el cliente —cookie válida, o idioma del navegador con diccionario, la misma regla que
`PreferenciasService`— y **solo provee `provideClientHydration` si es español** (y siempre en el servidor, que es
quien emite la información de hidratación). Con otro idioma la página se pinta entera en el cliente, sin caché de
transferencia: se ve el HTML en español un instante hasta que arranca Angular y luego todo en su idioma. Con
español no cambia nada (rendimiento, SEO y sin parpadeo intactos). El idioma que llega DESPUÉS de arrancar
(`/api/geo`, el selector del admin) no necesita esto: los componentes ya hidratados recalculan por signal y los
bloques diferidos traducen al hidratarse. Probado con `hidratacion-por-idioma.spec.ts`. Si añades un cliente que
no arranque por `proveeHidratacion`, la regla se pierde.

### El CSS crítico en línea va APAGADO, y no es un descuido

`optimization.styles.inlineCritical` está a `false` en las cuatro configuraciones que compilan de
verdad (`production`, `des`, `pre`, `pro`). `angular.json` es JSON y no admite comentarios, así que el
motivo se escribe aquí: es la clase de ajuste que alguien vuelve a encender por parecer una mejora.

Lo que hace esa optimización es extraer las reglas del primer pliegue, incrustarlas en el `<head>` y
cargar el resto **de forma diferida** con el truco de `media="print"` más un `<noscript>`. En una
aplicación cuyo diseño entero sale de utilidades —Tailwind más daisyUI sobre el tema NX036— el
«primer pliegue» no es un subconjunto pequeño ni estable: el extractor se dejaba fuera reglas que sí
se ven, y entre que se pintaba el HTML prerenderizado y llegaba la hoja completa había un parpadeo
con la maqueta rota. Se ve sobre todo en la portada, que es justo la primera impresión.

Con la hoja como un `<link rel="stylesheet">` normal, el navegador la trata como recurso bloqueante,
Cloudflare la sirve desde el borde ya cacheada y con hash en el nombre, y no hay ningún estado
intermedio que enseñar. Se paga en teoría un poco de primer pintado; en la práctica se cambia un
parpadeo visible por una espera que no se nota.

Es el mismo fallo, con otra cara, que el de los iconos que se pintaban gigantes en el primer render:
CSS que llega después del HTML que lo necesita.

### Ningún script en línea nuevo

La imagen sirve una política de contenido sin `'unsafe-inline'` en los scripts (ver
`docs/DESPLIEGUE.md`). En `index.html` y en las plantillas no se escriben `<script>`, atributos
`on…` ni direcciones `javascript:`: la construcción de la imagen falla. Y un origen externo nuevo se
añade al `map` de la política en `nginx.conf`.

---

## 7. Rendimiento: no se replica lo lento

Este porte **no es una copia literal**. El diseño y el comportamiento se heredan tal cual, pero donde
el original va lento y Angular 22 trae una forma de ir más rápido, se usa. Las siguientes no son
sugerencias:

- **Diferir lo que no se ve.** Todo bloque por debajo del pliegue —pie de página, chat, asistente,
  carruseles del final, secciones secundarias de la portada— va en `@defer` con su disparador:
  `@defer (on viewport)` para lo que aparece al bajar, `(on interaction)` para lo que espera un gesto,
  `(on idle)` para lo accesorio.
- **En las páginas prerenderizadas hay que declarar SIEMPRE LOS DOS disparadores**, el normal y el de
  hidratación: `@defer (on viewport; hydrate on viewport)`. Escribir solo `hydrate on viewport` deja el
  contenido INVISIBLE para quien llega navegando desde otra pantalla, porque entonces no hay HTML del
  servidor que hidratar y el bloque se queda sin nada que lo dispare. No es un defecto de pruebas: es
  contenido que no aparece en producción, y sin ruido de ningún tipo. Se detectó con seis bloques ya
  escritos así.
- **Carga en diferido por contexto**, que ya está montada: nadie que entre a mirar el catálogo se
  descarga el panel de administración.
  Las secciones cuelgan del mismo camino vacío, así que cada `loadChildren` lleva
  `canMatch: [coincideSiEmpiezaPor(…)]`; sin él, el enrutador descarga las rutas de todas las anteriores para ver si
  la dirección es suya. **Una ruta nueva se añade también a esa lista** (`app.routes.spec.ts` lo comprueba).
- **Precarga selectiva**: `data: { precarga: true | 'sesion' | 'panel' }` —cualquiera, quien ha entrado, quien está en el
  panel—. Su código se adelanta de fondo **dos segundos después** de cada navegación, de una en una y nunca con ahorro
  de datos. Precargarlo todo compite con lo que la persona está mirando ahora.
- **Toda espera se ve.** `nx-cargando` es el indicador único (`compacto` para huecos pequeños) y `nx-velo-de-carga` atenúa
  lo que se está sustituyendo. Entre pantallas lo ponen los dos marcos; un «Cargando…» suelto no se escribe.
- **Imágenes con `NgOptimizedImage`**, y la principal de cada pantalla con `priority`. Es lo que decide
  el tiempo hasta que se ve algo útil en una ficha de producto.
- **Nada de repetir peticiones tras hidratar**: las que se hicieron al generar el HTML viajan dentro del
  documento y el navegador las reaprovecha.
- **Una sola petición por pantalla siempre que se pueda.** Si una vista necesita tres llamadas, mira si
  el backend ya ofrece una que las cubra; si no, dilo, pero no encadenes tres esperas.
- **`httpResource` con parámetros reactivos** en vez de suscribirse y volver a pedir a mano: la
  petición se repite sola cuando cambia el filtro, y se cancela sola cuando deja de hacer falta.
- **Sin `zone.js`**: no se repinta la aplicación entera porque haya terminado un temporizador. Repinta
  lo que depende del signal que ha cambiado, y nada más.
- **Listas con `track`** por identificador estable en todo `@for`. Un `track` por índice reconstruye la
  lista entera al reordenar.

Al abrir un cambio, la pregunta no es solo «¿hace lo que tiene que hacer?», sino **«¿lo hace en menos
tiempo o en menos bytes?»**. Si la respuesta es que va peor, hay que decirlo, no callarlo.

Referencias medidas hasta ahora: el arranque bajó de 1,72 MB a 447 kB al partir el diccionario de los
ocho idiomas, y la hoja de estilos de 105 kB a 58 kB al dejar los ficheros de datos fuera del escaneo.

---

### Certificar rendimiento: con optimización, o no vale

La configuración `local` trae `optimization: false` y mapas de origen, porque es la de trabajar.
**Medir el tamaño con esa configuración no significa nada**: se llegó a comparar 26 MB contra 7,1 MB
creyendo que se comparaban dos aplicaciones, cuando lo único que se comparaba eran dos formas de
compilar. Para certificar rendimiento hay que construir comprimido:

```
NEXADROP_API_INTERNA=http://localhost:18082 ng build --configuration local \
  --optimization --source-map=false --output-hashing=all
```

Mismo entorno y mismo backend que `local`, pero comprimido como saldría a producción. El atajo es
`npm run verifica:build`, que además pone `NEXADROP_FICHAS_PRERENDERIZADAS=0` y saca el testigo del
límite de peticiones de `../infra/docker/.env`.

La referencia contra la que medir ya no es otro front —no hay— sino **la medición anterior de este
mismo**: arranque de 447 kB y hoja de 58 kB. Si un cambio los empeora, hay que decirlo.

---

## 8. Pruebas

Norma del proyecto: **90 % de cobertura en el front**. Cada desarrollo llega con sus pruebas.

- Vitest (el que trae la CLI) con `@testing-library/angular`.
- El dominio y los casos de uso se prueban **sin Angular**: son funciones y clases puras, con un doble
  del puerto. Si para probar una regla de negocio hace falta montar un componente, la regla está en el
  sitio equivocado.
- Los componentes se prueban por lo que ve quien usa la aplicación (texto, papel accesible), no por sus
  detalles internos.

### Dos trampas del montaje de pruebas

- **El diccionario resuelve en INGLÉS**, no en español, salvo que la spec llame a `enEspanol()` —lo
  hace, por ejemplo, `afiliados.page.spec.ts`—. Buscar un botón por su rótulo español falla entonces
  con «no encuentro el botón» y ninguna pista más. Lo robusto es una expresión que acepte los dos
  idiomas: atarse a uno rompe la prueba el día que cambie el montaje, sin que el componente cambie.
- **Meter un componente nuevo dentro de una página rompe la spec de la página.** Las specs de página
  montan el árbol entero, así que un `inject()` nuevo sin su proveedor las tumba todas de golpe con
  `NG0201`. Al añadir un componente a una pantalla, hay que darle su proveedor a la spec de esa
  pantalla.

`npm test` en verde y `npm run lint` en verde antes de dar nada por terminado.

---

## NORMA OBLIGATORIA: todo cambio actualiza la documentación y la memoria

Un cambio **no está terminado** hasta que la documentación que lo describe dice la verdad. Va en el
**mismo commit**, no en uno posterior «de documentación»: si van separados, el segundo no llega.

- ¿Necesitas que la API cambie? → eso no se hace aquí: el contrato lo publica y lo documenta el
  backend. Este repositorio lo consume, y adaptarse a un cambio de contrato es trabajo de aquí
- ¿El despliegue, las ramas o los entornos? → `docs/DESPLIEGUE.md`
- ¿Colores, tipografía o un componente visual? → `docs/design-tokens.md`
- ¿Una norma, una versión o una cifra de este repositorio? → este mismo fichero
- ¿Cómo se arranca o se prueba? → el `README.md`
- ¿Una decisión, o algo que te hizo perder tiempo y volverá a pasar? → una **memoria** del proyecto

**Si una frase deja de ser cierta, se corrige o se borra**; no se añade otra debajo dejando la vieja,
porque entonces hay dos versiones y ninguna fiable. Y **las cifras se cuentan antes de escribirlas**.

Lo que cuesta no hacerlo, medido el 25-sep-2026: el contrato de la API documentaba un campo de pago
que no existe en el código, y cualquiera que integrara siguiéndolo no encontraba nada.

## 9. Idioma

Código y comentarios **en español**, como el resto del repositorio: los comentarios explican **por qué**,
no repiten lo que el código ya dice. Los identificadores del dominio conservan el vocabulario del negocio.
