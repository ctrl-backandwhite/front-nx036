# Arquitectura de front-nx036

Este documento explica **por qué** el proyecto está montado como está. Las reglas de obligado
cumplimiento están en `CLAUDE.md`; aquí está el razonamiento detrás de ellas.

---

## 1. El problema que resuelve

El frontend React que este proyecto replica tiene 213 ficheros y 62.000 líneas, y llegó a un punto
reconocible: la lógica de negocio vive dentro de las pantallas. Una página de ficha de producto tiene
2.137 líneas y es, en realidad, dos pantallas distintas metidas en una. El cálculo de qué se puede
cancelar, cuándo se aplica una promoción o qué margen corresponde está repartido entre componentes,
almacenes y llamadas sueltas al backend.

Eso no es un defecto de React: es lo que pasa cuando no hay una frontera que impida que crezca hacia
ahí. Este proyecto pone esa frontera, y la pone donde se puede verificar sola.

## 2. El hexágono

```
                        ┌───────────────────────────────────┐
                        │          presentation             │
                        │   componentes, páginas, rutas     │
                        └────────────────┬──────────────────┘
                                         │ usa casos de uso
                        ┌────────────────▼──────────────────┐
                        │          application              │
                        │  casos de uso + estado (signals)  │
                        └────────────────┬──────────────────┘
                                         │ habla por PUERTOS
                        ┌────────────────▼──────────────────┐
                        │            domain                 │
                        │  modelos · reglas · PUERTOS       │
                        │  (no conoce Angular, ni HTTP,     │
                        │   ni el navegador)                │
                        └────────────────▲──────────────────┘
                                         │ implementa los puertos
                        ┌────────────────┴──────────────────┐
                        │        infrastructure             │
                        │   adaptadores: backend, Stripe,   │
                        │   almacenamiento del navegador    │
                        └───────────────────────────────────┘

                  composition  ──►  ata cada puerto con su adaptador
```

Las flechas apuntan **siempre hacia dentro**. La de `infrastructure` apunta hacia arriba porque
implementa un contrato que define el dominio: es la inversión de dependencias, y es lo que permite
cambiar de proveedor —o poner un doble en una prueba— sin tocar nada más.

### La prohibición que sostiene todo

**`presentation` no puede importar `infrastructure`.** Si pudiera, el hexágono sería decorado: una
pantalla llamaría al backend por su cuenta, la lógica se escaparía a las plantillas, y cambiar de
proveedor obligaría a tocar la interfaz. Todo lo demás se deriva de mantener esa prohibición.

### Contextos acotados

El código se parte primero por **contexto de negocio** y solo dentro de cada uno por capa técnica. Son
doce: `auth`, `catalog`, `cart`, `checkout`, `orders`, `wallet`, `account`, `affiliate`,
`notifications`, `platform`, `support`, `admin`.

Un contexto ve el **dominio** de otro —los modelos y los puertos son su contrato público— pero no sus
casos de uso, ni sus adaptadores, ni sus pantallas. Cuando un contexto necesita algo de otro, declara
un puerto propio con lo que de verdad usa. `auth` lo hace con los almacenes: no quiere el catálogo de
almacenes, quiere dos números para una frase, así que define un puerto de un solo método. Poca
duplicación, cero acoplamiento.

Ejemplo vivo: **qué métodos de pago se ofrecen** lo decide el backend (`GET /payments/methods` →
`{card, paypal, wallet}`). `checkout` lo lee por `MetodosDePagoPort.activos()` y `wallet` por
`RecargaPort.paypalActivo()`, cada uno con su puerto. PayPal solo se ve con `paypal: true`; si la petición
falla (backend sin el endpoint, red caída) queda oculto, y un PayPal guardado tampoco se lista ni se
preselecciona. Es lo seguro: ofrecerlo donde no hay credenciales termina en un pago fallido.

## 3. Cómo se verifica, en vez de confiar

Una arquitectura que solo vive en un documento se erosiona en la primera semana con prisa. Aquí hay
tres barreras automáticas:

| Barrera | Qué impide | Dónde |
|---|---|---|
| TypeScript estricto | El `any` implícito, el nulo sin comprobar, el campo que no existe | `tsconfig.json` |
| Regla de dependencia | Que una capa importe de otra que tiene prohibida | `eslint.config.js` (`boundaries`) |
| Aislamiento de contextos | Que un contexto entre en las tripas de otro | `eslint.config.js` (importaciones restringidas) |

Más las que impiden que el diseño se disperse: ningún componente puede declarar estilos, ningún fichero
pasa de 400 líneas sin avisar, y la cobertura tiene umbral en `angular.json`.

### Una lección que costó encontrar

La regla de dependencia **se probó con violaciones deliberadas**, y menos mal: el lint daba
`All files pass linting` mientras una pantalla importaba un adaptador delante de sus narices. Faltaba
el resolvedor de TypeScript, así que toda importación de un `.ts` se clasificaba como «destino
desconocido» y la política ni se evaluaba. Y había un segundo fallo: el selector de capturas del plugin
no restringe el contexto, de modo que el aislamiento entre contextos tampoco se aplicaba.

Los dos se arreglaron. La lección se queda escrita aquí: **una regla que nunca se ha visto fallar no
está verificada, está sin estrenar.**

## 4. Renderizado: prerenderizado, sin servidor

El React apagó el renderizado en servidor el 6-sep-2026: el HTML salía con `no-store`, no se cacheaba
en el borde y cada navegación viajaba hasta el origen en Alemania. El renderizado en el pod había
pasado de 0,13 s a 0,36-0,58 s.

Aquí no hay servidor. `outputMode: static`: el HTML de las páginas públicas se escribe **al construir**,
lo sirve nginx como fichero estático y Cloudflare lo guarda en el nodo más cercano. Encima, el navegador
lo **hidrata** de forma incremental, así que se recuperan las etiquetas de compartir sin volver a pagar
la lentitud.

La regla es quién puede ver la página: lo público se prerenderiza; lo que depende de quién mira lleva
`RenderMode.Client`, porque su esqueleto no puede acabar cacheado en el borde. **Cada contexto declara
el modo de sus propias rutas**, en un fichero pegado a ellas: quien crea la pantalla es quien sabe si su
contenido es el mismo para todo el mundo, y en un fichero central esa decisión se olvida.

**Lo vivo no se congela en el HTML.** El cartel de rebajas de la portada (`nx-cartel-promociones`) no
pide nada al prerenderizar —el HTML sale sin cartel— y su petición (`/catalog/promotions/live`) está
excluida de la caché de transferencia (`RUTAS_SIEMPRE_VIVAS` en `core/http/cache-de-transferencia.ts`).
Causa del fallo de dic-2026: la respuesta guardada al compilar se reaprovechaba para quien entra con los
valores por defecto (es/USD) si el cartel se hidrataba antes de que la aplicación fuera estable (cartel
ya a la vista al cargar), y una rebaja creada después del build no aparecía. Si hay otra petición cuya
respuesta cambia sin desplegar, se añade a esa lista.

## 5. Estado y datos

Signals en todo. `httpResource` para leer, `signal`/`computed`/`linkedSignal` para el estado, Signal
Forms para los formularios. Sin zone.js.

Los puertos no devuelven observables ni promesas crudas: devuelven `Result<T, AppError>`. Que una
operación pueda fallar queda **escrito en el tipo**, y quien la llama no puede seguir sin decidir qué
hace con el fallo. Una excepción es un salto invisible que cualquier `catch` de más arriba se traga.

Para lo que se lee y se repinta solo, los puertos devuelven un `Recurso<T>` —tres signals y un método
para recargar—, de modo que la capa de aplicación obtiene datos reactivos **sin saber que detrás hay
HTTP**.

**El precio vivo de la cesta (17-dic-2026).** La cesta guarda el precio del día en que se añadió; el que
se muestra sale de `CotizaElCarrito.para(lineas, inyector)`, un `resource` cuya clave es
`divisa|firma del contenido`. Con lo mismo dentro esa clave no cambia, así que un precio que el catálogo
subiera después no llegaba nunca al cajón (montado una vez para toda la app) hasta recargar. Por eso la
vista expone `recarga()` y se pide de nuevo: **cada vez que se abre el cajón** (cesta y guardados), **al
volver a ser visible la pestaña** (cajón abierto, página de la cesta y favoritos; helper
`core/platform/al-volver-visible.ts`) y, en el pago, al cambiar la divisa (`ValoraLaCompra` la lleva en
la clave) y al volver a ser visible la pestaña, que repite la valoración de las líneas y la cotización del
envío (`VistaDeValoracion.recarga` y `VistaDeEnvio.recarga`). Sin esto, quien dejaba el pago abierto
veía el importe de cuando lo abrió aunque el pedido se cobrara con el de ahora. El recurso se crea con el inyector del componente que pinta —no el raíz del caso de uso—, de
modo que muere con él. Solo se enseña el precio nuevo; no hay aviso de «el precio ha cambiado».

## 6. Lo que se hereda del proyecto original y no se toca

- **El diseño**, entero. `styles.css` es copia fiel del `index.css` del React, con sus correcciones de
  contraste ganadas a base de incidencias reales. Se comprobó midiendo: 58,36 kB frente a 58,34 kB.
- **Los textos**: los ocho idiomas con sus 2.884 claves cada uno.
- **Las reglas de negocio duras**: el precio lo calcula el backend y el front solo lo pinta; el margen
  depende del país de registro y nunca del de envío; los mensajes de error los localiza el servidor.
- **Los comentarios** del código original que explican por qué algo está como está. Casi todos
  documentan una incidencia que ya ocurrió una vez.

## 7. Panel de promociones (rebajas y cupones)

Cada promoción se dirige a la **web**, a la **app** o a **ambas** (`canal`: `WEB` | `APP` | `BOTH`, que
viaja como `audience`; si el backend no lo manda, `BOTH`). Un cupón «solo app» no vale al pagar en la
web, y al revés. La regla de combinación no cambia y la resuelve el backend: entre varias aplicables gana
la que más descuenta, nunca se suman y ninguna baja del precio base.

La clase (`kind`) ya no se arrastra a ciegas: la deduce `claseDePromocion` al guardar. Con código es
`COUPON`; sin él, `SEASONAL`, salvo `FLASH`/`CLEARANCE` sin código, que se conservan.

**Ámbito por categoría.** El selector ofrece TODO el árbol (`/catalog/categories/tree`, aplanado con su
ruta «Moda y Ropa › Calzado › Chanclas») con un buscador sin mayúsculas ni tildes que conserva siempre
lo ya elegido. El backend alcanza con la promoción a la categoría y a todas sus descendientes
(`PromotionService.reaches`/`ancestorsOf`), así que elegir una subcategoría rebaja solo esa rama.

**Reglas de margen por categoría (17-dic-2026).** El editor de reglas ofrece el mismo árbol, con una
sola elección (`scopeId` único). El aplanado (`aplanaCategorias`, `infrastructure/gestion/arbol-de-categorias.ts`)
y el buscador + desplegable (`nx-selector-de-categorias`, simple o múltiple) los comparten promociones
y márgenes. OJO: a diferencia de las promociones, el backend casa una regla CATEGORY con la categoría
EXACTA del producto (`MarginService.targetsFor`, `case CATEGORY`), sin descendientes: una regla sobre
«Calzado» no alcanza a «Calzado › Chanclas». El editor lo avisa (`admin.pricing.cats_hint`).

## 8. Alta y activación de la cuenta (17-dic-2026)

La cuenta se activa **solo con un código de 6 cifras** que llega por correo; no hay enlace de
activación (decisión del titular, igual en la web y en la app).

- `alta.page.ts` crea la cuenta y lleva a `/activate?email=<correo>`; con el correo en la dirección la página
  NO lo pide (solo el código) y dice «código enviado a <b>correo</b>»; sin él (marcador) pide correo + código,
  porque el backend guarda un hash de correo+código y el código solo no identifica la cuenta. Antes el correo
  salía como campo editable (decisión del titular 17-dic: ya lo sabemos).
- `activacion.page.ts` (Signal Forms): correo + código (`inputmode="numeric"`,
  `autocomplete="one-time-code"`, pegar «123 456» lo limpia a cifras) → `ActivaCuenta.ejecuta(email,
  codigo)` → `POST /api/auth/activate {email, code}` (204). Cualquier fallo vuelve como UN 422 (`ACTIVATION_CODE_INVALID`) con un
  único mensaje traducido por el backend y la UI no distingue casos (anti-enumeración). El código caduca
  a las 24 h y se anula tras 5 fallos: hay que pedir otro con «Reenviar código»
  (`POST /api/auth/activate/resend {email}`, 204 siempre, captcha por interceptor, cuenta atrás de 30 s).
- **Sin enlaces viejos** (17-dic-2026): la transición que aceptaba los enlaces del correo antiguo
  (`/activate?code=<testigo>`) se retiró al caducar todos. Un `?code=` en la dirección ya no hace nada y el
  backend responde `400` a una activación sin correo.
- **Volver a activar desde el acceso**: si el login recibe 403 `ACCOUNT_NOT_ACTIVATED` (contraseña correcta,
  cuenta que solo espera su código), `acceso.page.ts` lleva a `/activate?email=<correo>&aviso=sin-activar`
  y la activación enseña «Tu cuenta aún no está activada…» con «Reenviar código» a mano. Con contraseña
  mala sigue el 401 genérico y no se salta a ninguna parte. El código llega en `AppError.codigo`.

## 9. Selector de país y moneda: cada quien ve el suyo (17-dic-2026)

Decisión del titular: el desplegable de países y monedas ya NO lo ve cualquiera.

- **ADMIN**: lista completa (todos los países de envío) y puede elegir. Elegir fija idioma, moneda y
  país; el país se guarda en la cookie `nx036-country-view` (`PreferenciasService.paisVista`) y el
  interceptor (`preferencias.interceptor.ts`) lo manda como `X-Country` SOLO si la sesión es ADMIN, para ver
  los precios reales de ese mercado. Con cualquier otro rol la cookie no cuenta (manda el país de registro).
  Si el país elegido no cambia ni moneda ni idioma (DE → AT), el selector recarga la página: las lecturas
  solo observan `moneda()`/`idioma()` y no se enterarían.
- **Con sesión y otro rol** (USER, PARTNER, OPERATOR, REVIEWER): UNA región fija = país de registro
  (`/me`.`country`), moneda (`/me`.`currency`, que el servidor calcula) e idioma `idiomaDelPais(pais)`.
- **Sin sesión**: UNA región fija con el `{country, currency}` de `GET /api/geo`, pedido SOLO en el
  navegador (nunca en el prerender: el HTML del build no lleva país). Si `/api/geo` falla, queda la
  moneda por defecto y sin lista.
- **Fija** = mismo rótulo (bandera, moneda, idioma) sin flecha, sin lista, sin buscador y sin
  `aria-expanded`: es un `role="img"` con `aria-label`, no un botón.
- La REGLA es pura (`shared/i18n/vista-de-region.ts`, `decideVista`) y la tabla de idiomas también
  (`shared/i18n/idioma-del-pais.ts`). `core/preferences/region-del-comprador.ts` (`RegionDelComprador`) la
  alimenta con `SesionActual` y `/geo`, y aplica moneda e idioma de la región fija (para que una cookie vieja
  no sobreviva); `App` lo instancia. Vive en `core` y no en un contexto porque el selector es del
  `design-system`, que solo ve `core` y `shared`.
- Las filas se construyen del código ISO-2: nombre con `Intl.DisplayNames` en el idioma activo y
  bandera con indicadores regionales. `REGIONS` se amplió con los 20 países de envío que faltaban (la
  moneda de la tabla es la del servidor; ojo si el servidor la cambia) y lo siguen usando los formularios
  de logística del panel.
- Pruebas de navegador: el cambio de región se certifica con la cuenta ADMIN; con la de cliente se
  comprueba que NO hay lista (`elSelectorEsFijo`).

## 10. Panel «Versión de la app» (17-dic-2026)

`/admin/app-version`, solo ADMIN (`exigeRol('ADMIN')`, hereda `privada` del grupo `/admin`), en la sección
**Sistema** del menú. Edita la versión de la app móvil que guarda el backend:

- **Última versión**: solo AVISA. Quien tenga una anterior ve que hay una nueva y sigue usando la app.
- **Versión mínima**: OBLIGA. Por debajo de ella la app deja de funcionar hasta actualizar. Nunca > última.
- **Enlace a Play**: https obligatorio.

La validación (enteros ≥ 0, mínima ≤ última, https) está en el dominio (`fallosDeVersion`) y es la del
backend; la pantalla la pinta junto a cada campo con Signal Forms. «Avisar a quien tenga una versión
anterior» pide confirmación con `DialogoStore` y enseña «Avisados: N».

Contrato: `GET /api/app/version?platform=android` (público), `PUT /api/admin/app/version`,
`POST /api/admin/app/version/announce?platform=android` → `{notified}`. Capas: puerto
`version-de-la-app.port.ts`, adaptador `version-de-la-app-http.adapter.ts`, casos de uso
`version-de-la-app.use-case.ts`, registrados en `gestion.providers.ts`.
