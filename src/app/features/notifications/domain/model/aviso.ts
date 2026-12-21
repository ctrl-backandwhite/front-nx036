/**
 * Un aviso del buzón: lo que la plataforma le cuenta a quien tiene cuenta —un pedido que sale, una
 * comisión aprobada, un mensaje del personal— y lo que los clientes le cuentan a la casa por el
 * formulario de contacto.
 *
 * <p>Es un modelo de NEGOCIO, no la respuesta del backend: el adaptador traduce. Cuando el modelo tiene
 * la forma del JSON, la dependencia está invertida y el buzón queda atado al transporte.
 */
export type Carpeta = 'inbox' | 'archived' | 'trash';

/** El flujo de gestión de un aviso accionable. `NEW` es el estado de partida y no se elige a mano. */
export const ESTADOS_DE_GESTION = ['NEW', 'RECEIVED', 'IN_PROGRESS', 'WAITING', 'RESOLVED'] as const;
export type EstadoDeGestion = (typeof ESTADOS_DE_GESTION)[number];

/** De dónde viene el aviso. Sirve para la etiqueta de color y para el filtro por tipo. */
export type Categoria =
  | 'support'
  | 'affiliate'
  | 'order'
  | 'billing'
  | 'newsletter'
  | 'system'
  | 'general';

export interface Aviso {
  readonly id: string;
  /** Código del suceso que lo originó, tal cual lo nombra el backend (`ORDER_SHIPPED`, `CONTACT`…). */
  readonly tipoDeSuceso: string;
  readonly titulo: string;
  readonly cuerpo?: string;
  readonly canal: string;
  /** Datos del suceso. De aquí sale el correo al que responder cuando es una petición de contacto. */
  readonly datos?: Readonly<Record<string, unknown>>;
  readonly leidoEl?: string | null;
  readonly estado?: EstadoDeGestion | string;
  readonly creadoEl: string;
}

/**
 * ¿Está sin leer?
 *
 * <p>Lo decide `leidoEl` y SOLO `leidoEl`, que es el mismo criterio que usa el servidor para su
 * contador (`read_at IS NULL`). La campana, el desplegable y el buzón usan esta función para que no
 * puedan contradecirse entre ellos — y ahora tampoco con el backend.
 *
 * <p>ANTES también contaba como sin leer un aviso con `estado === 'NEW'`, y eso era un error de
 * concepto: `estado` no habla de lectura, habla del asunto del que avisa —NEW, IN_PROGRESS, WAITING,
 * RESOLVED son estados de un ticket de soporte—. Un ticket puede quedarse en NEW indefinidamente
 * mientras su aviso se ha leído diez veces, así que esos avisos se contaban como no leídos PARA
 * SIEMPRE. Medido en local: nueve avisos con la fecha de lectura puesta y el ticket todavía en NEW,
 * que son exactamente los nueve que la insignia seguía enseñando después de vaciar el buzón.
 *
 * <p>El aviso anterior seguía valiendo y se conserva en otra forma: el backend NO manda un booleano
 * `leido`. Si alguien vuelve a declararlo en la interfaz, llegará siempre indefinido y todo se contará
 * como no leído.
 */
export function sinLeer(aviso: Aviso): boolean {
  return !aviso.leidoEl;
}

/**
 * De qué va el aviso, deducido del código del suceso.
 *
 * <p>Se deduce en vez de venir dado porque el backend añade sucesos nuevos sin avisar al front: con una
 * tabla de códigos, cada suceso nuevo aparecería sin etiqueta. Aquí, uno que hable de pedidos cae en
 * «pedido» aunque nadie lo haya dado de alta.
 */
export function categoriaDe(tipoDeSuceso: string): Categoria {
  const codigo = (tipoDeSuceso || '').toUpperCase();
  if (/CONTACT|SUPPORT|TICKET/.test(codigo)) {
    return 'support';
  }
  if (/AFFILIATE|REFERRAL|LOYAL|FIDEL/.test(codigo)) {
    return 'affiliate';
  }
  if (/ORDER|SHIP|DELIVER|FORWARD/.test(codigo)) {
    return 'order';
  }
  if (/SUBSCRIPTION|BILLING|PAYMENT|PLAN|INVOICE|WALLET|RECHARGE/.test(codigo)) {
    return 'billing';
  }
  if (/NEWSLETTER/.test(codigo)) {
    return 'newsletter';
  }
  if (/ADMIN|BROADCAST|SYSTEM|MESSAGE/.test(codigo)) {
    return 'system';
  }
  return 'general';
}

/**
 * El pedido al que apunta el aviso, si lo lleva. El backend pone `orderId` en el `payload` (aquí `datos`) de todo aviso
 * de envío; solo se acepta un identificador de aspecto normal para no construir una ruta con basura.
 */
export function pedidoDelAviso(aviso: Aviso): string | null {
  const id = aviso.datos?.['orderId'];
  const texto = typeof id === 'number' ? String(id) : typeof id === 'string' ? id.trim() : '';
  return /^[\w-]{1,64}$/.test(texto) ? texto : null;
}

/**
 * Adónde lleva pulsar el aviso, o `null` si solo se abre en el buzón.
 *
 * <p>Quien compra va a SU pedido. El personal de la casa recibe además el aviso de incidencia de envío,
 * que no es de su compra sino de una venta ajena: ese va a la ficha del panel, la única que puede
 * abrir.
 */
export function rutaDelAviso(aviso: Aviso, deLaCasa = false): string | null {
  const pedido = pedidoDelAviso(aviso);
  if (!pedido) {
    return null;
  }
  return deLaCasa && aviso.tipoDeSuceso === 'ORDER_SHIPMENT_INCIDENT'
    ? `/admin/orders/${pedido}`
    : `/orders/${pedido}`;
}

/** El correo de quien escribió, si el aviso lo lleva. Es a quien se responde. */
export function correoDeRespuesta(aviso: Aviso): string | null {
  const correo = aviso.datos?.['email'];
  return typeof correo === 'string' && correo.includes('@') ? correo : null;
}

/**
 * ¿Hay algo que gestionar, o es solo informativo?
 *
 * <p>Solo lo de soporte y lo que trae un correo al que contestar tiene flujo de estados. Un aviso de
 * «pedido enviado» no se «resuelve»: enseñarle un selector de estado sería ofrecer una acción sin
 * sentido.
 */
export function esAccionable(aviso: Aviso): boolean {
  return categoriaDe(aviso.tipoDeSuceso) === 'support' || correoDeRespuesta(aviso) !== null;
}

/** El asunto con el que se contesta, con el prefijo de respuesta ya puesto. */
export function asuntoDeRespuesta(aviso: Aviso): string {
  const asunto = aviso.datos?.['subject'];
  return `Re: ${typeof asunto === 'string' && asunto ? asunto : aviso.titulo}`;
}

/** Los que quedan tras aplicar el filtro por tipo. Sin filtro, todos. */
export function filtraPorCategoria(
  avisos: readonly Aviso[],
  categoria: Categoria | '',
): readonly Aviso[] {
  return categoria ? avisos.filter((a) => categoriaDe(a.tipoDeSuceso) === categoria) : avisos;
}

/** Las categorías presentes en una bandeja, para no ofrecer filtros que no filtran nada. */
export function categoriasPresentes(avisos: readonly Aviso[]): readonly Categoria[] {
  return Array.from(new Set(avisos.map((a) => categoriaDe(a.tipoDeSuceso))));
}

/** Un producto de los que enseña un aviso de novedades o de «sigue donde lo dejaste». */
export interface ProductoDelAviso {
  readonly slug: string;
  readonly title: string;
  readonly image: string;
  /** Ya formateado por el servidor en la divisa de quien lo recibe; el precio del DÍA del aviso. */
  readonly price: string;
}

export interface GrupoDeProductos {
  /** Nombre de la categoría (solo novedades). */
  readonly name?: string;
  /** Identificador de la categoría (UUID), para enlazar al catálogo filtrado. */
  readonly categoryId?: string;
  readonly products: readonly ProductoDelAviso[];
}

const MAX_GRUPOS = 20;
const MAX_PRODUCTOS_POR_GRUPO = 12;
const SLUG = /^[\w-]{1,200}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function texto(valor: unknown, maximo: number): string {
  return typeof valor === 'string' ? valor.trim().slice(0, maximo) : '';
}

function productoValido(crudo: unknown): ProductoDelAviso | null {
  if (!crudo || typeof crudo !== 'object') {
    return null;
  }
  const dato = crudo as Record<string, unknown>;
  const slug = texto(dato['slug'], 201);
  const title = texto(dato['title'], 300);
  const price = texto(dato['price'], 40);
  const image = texto(dato['image'], 2000);
  return SLUG.test(slug) && title && price && /^https?:\/\//i.test(image)
    ? { slug, title, image, price }
    : null;
}

/**
 * Los productos que trae el aviso en `datos.groups`, depurados.
 *
 * <p>El payload viene del servidor pero acaba en rutas, imágenes y texto de la página: se descarta todo lo
 * que no cuadre (slug sin forma de slug, imagen que no sea http(s), título o precio que no sean texto) y
 * los grupos que se quedan sin productos. Un aviso antiguo, sin `groups`, devuelve `[]`.
 */
export function productosDelAviso(aviso: Aviso): readonly GrupoDeProductos[] {
  const grupos = aviso.datos?.['groups'];
  if (!Array.isArray(grupos)) {
    return [];
  }
  const salida: GrupoDeProductos[] = [];
  for (const crudo of grupos.slice(0, MAX_GRUPOS)) {
    if (!crudo || typeof crudo !== 'object') {
      continue;
    }
    const grupo = crudo as Record<string, unknown>;
    const lista = Array.isArray(grupo['products']) ? grupo['products'] : [];
    const products = lista
      .slice(0, MAX_PRODUCTOS_POR_GRUPO)
      .map(productoValido)
      .filter((p): p is ProductoDelAviso => p !== null);
    if (products.length === 0) {
      continue;
    }
    const name = texto(grupo['name'], 200);
    const categoryId = texto(grupo['categoryId'], 40);
    salida.push({
      ...(name ? { name } : {}),
      ...(UUID.test(categoryId) ? { categoryId } : {}),
      products,
    });
  }
  return salida;
}

/** Qué botón final lleva el aviso de productos, o `null` si no es de ese tipo. */
export function destinoDeProductos(aviso: Aviso): 'novedades' | 'historial' | null {
  if (aviso.tipoDeSuceso === 'NEW_PRODUCTS') return 'novedades';
  if (aviso.tipoDeSuceso === 'VIEWED_PRODUCTS') return 'historial';
  return null;
}
