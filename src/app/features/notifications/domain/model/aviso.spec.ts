import { describe, expect, it } from 'vitest';
import {
  Aviso,
  asuntoDeRespuesta,
  categoriaDe,
  categoriasPresentes,
  correoDeRespuesta,
  destinoDeProductos,
  esAccionable,
  filtraPorCategoria,
  pedidoDelAviso,
  productosDelAviso,
  rutaDelAviso,
  sinLeer,
} from './aviso';

function aviso(parcial: Partial<Aviso> = {}): Aviso {
  return {
    id: 'n-1',
    tipoDeSuceso: 'ORDER_SHIPPED',
    titulo: 'Pedido enviado',
    canal: 'INAPP',
    creadoEl: '2026-09-01T10:00:00Z',
    ...parcial,
  };
}

describe('sinLeer', () => {
  /**
   * El criterio importa: el backend NO manda un booleano. Cuando la interfaz esperaba uno que nunca
   * llegaba, «no leído» era siempre cierto y la campana contaba todo para siempre.
   */
  it('está sin leer mientras no haya fecha de lectura', () => {
    expect(sinLeer(aviso())).toBe(true);
    expect(sinLeer(aviso({ leidoEl: null }))).toBe(true);
  });

  /**
   * CAMBIO DE CRITERIO (11-sep-2026). Antes un aviso con el estado en NEW seguía contando como no
   * leído aunque tuviera fecha de lectura, a propósito: la idea era que lo pendiente no se perdiera de
   * vista. En la práctica hacía lo contrario de lo que promete una insignia: `estado` no habla de
   * lectura, habla del asunto —NEW, IN_PROGRESS, WAITING, RESOLVED son estados de un ticket—, y un
   * ticket puede quedarse en NEW indefinidamente mientras su aviso se ha leído diez veces. El titular
   * lo reportó así: «he leído todas las notificaciones y aún me aparece que tengo más de 9».
   *
   * <p>Si hace falta que lo pendiente destaque, eso pide su propio distintivo, no el contador de
   * no leídos: una insignia que no baja al leer deja de significar nada.
   */
  it('el estado del asunto NO decide la lectura: con fecha, está leído', () => {
    expect(sinLeer(aviso({ leidoEl: '2026-09-01T11:00:00Z', estado: 'NEW' }))).toBe(false);
    expect(sinLeer(aviso({ leidoEl: '2026-09-01T11:00:00Z', estado: 'RECEIVED' }))).toBe(false);
  });
});

describe('categoriaDe', () => {
  it('reconoce cada familia por el código del suceso', () => {
    expect(categoriaDe('CONTACT_RECEIVED')).toBe('support');
    expect(categoriaDe('AFFILIATE_COMMISSION')).toBe('affiliate');
    expect(categoriaDe('ORDER_DELIVERED')).toBe('order');
    expect(categoriaDe('WALLET_RECHARGE')).toBe('billing');
    expect(categoriaDe('NEWSLETTER_SENT')).toBe('newsletter');
    expect(categoriaDe('ADMIN_BROADCAST')).toBe('system');
  });

  it('cae en «general» ante un suceso que no conoce, en vez de romperse', () => {
    // El backend añade sucesos nuevos sin avisar al front: con una tabla cerrada se quedarían mudos.
    expect(categoriaDe('ALGO_QUE_NO_EXISTIA')).toBe('general');
    expect(categoriaDe('')).toBe('general');
  });
});

describe('correoDeRespuesta y esAccionable', () => {
  it('saca el correo de quien escribió, si viene', () => {
    expect(correoDeRespuesta(aviso({ datos: { email: 'quien@ejemplo.com' } }))).toBe(
      'quien@ejemplo.com',
    );
  });

  it('descarta lo que no parece un correo', () => {
    expect(correoDeRespuesta(aviso({ datos: { email: 'sin-arroba' } }))).toBeNull();
    expect(correoDeRespuesta(aviso({ datos: { email: 42 } }))).toBeNull();
    expect(correoDeRespuesta(aviso())).toBeNull();
  });

  it('solo es accionable lo de soporte o lo que trae un correo al que contestar', () => {
    expect(esAccionable(aviso({ tipoDeSuceso: 'SUPPORT_TICKET' }))).toBe(true);
    expect(esAccionable(aviso({ datos: { email: 'quien@ejemplo.com' } }))).toBe(true);
    // Un «pedido enviado» no se resuelve: ofrecerle un selector de estado sería una acción sin sentido.
    expect(esAccionable(aviso())).toBe(false);
  });
});

describe('asuntoDeRespuesta', () => {
  it('usa el asunto original cuando lo hay', () => {
    expect(asuntoDeRespuesta(aviso({ datos: { subject: 'No me llega' } }))).toBe('Re: No me llega');
  });

  it('se conforma con el título cuando no lo hay', () => {
    expect(asuntoDeRespuesta(aviso())).toBe('Re: Pedido enviado');
  });
});

describe('filtraPorCategoria y categoriasPresentes', () => {
  const bandeja = [
    aviso({ id: 'a', tipoDeSuceso: 'ORDER_SHIPPED' }),
    aviso({ id: 'b', tipoDeSuceso: 'CONTACT_RECEIVED' }),
    aviso({ id: 'c', tipoDeSuceso: 'ORDER_DELIVERED' }),
  ];

  it('sin filtro devuelve la bandeja entera, tal cual', () => {
    expect(filtraPorCategoria(bandeja, '')).toBe(bandeja);
  });

  it('con filtro deja solo los de esa familia', () => {
    expect(filtraPorCategoria(bandeja, 'order').map((a) => a.id)).toEqual(['a', 'c']);
  });

  it('solo ofrece los tipos que hay de verdad, sin repetir', () => {
    expect(categoriasPresentes(bandeja)).toEqual(['order', 'support']);
  });
});

describe('el pedido al que apunta un aviso', () => {
  const base: Aviso = {
    id: 'a1',
    tipoDeSuceso: 'ORDER_OUT_FOR_DELIVERY',
    titulo: 'En reparto',
    canal: 'INBOX',
    creadoEl: '2026-11-24T10:00:00Z',
  };

  it('lee orderId de los datos, sea texto o número', () => {
    expect(pedidoDelAviso({ ...base, datos: { orderId: 'o1' } })).toBe('o1');
    expect(pedidoDelAviso({ ...base, datos: { orderId: 42 } })).toBe('42');
  });

  it('sin orderId, o con uno raro, no hay pedido', () => {
    expect(pedidoDelAviso(base)).toBeNull();
    expect(pedidoDelAviso({ ...base, datos: { orderId: '' } })).toBeNull();
    expect(pedidoDelAviso({ ...base, datos: { orderId: '../admin' } })).toBeNull();
    expect(pedidoDelAviso({ ...base, datos: { orderId: { x: 1 } } })).toBeNull();
  });

  it('quien compra va a su pedido', () => {
    expect(rutaDelAviso({ ...base, datos: { orderId: 'o1' } })).toBe('/orders/o1');
  });

  it('un aviso sin pedido solo se abre en el buzón', () => {
    expect(rutaDelAviso(base)).toBeNull();
  });

  it('la incidencia de envío del personal va a la ficha del panel, y la de quien compra a su pedido', () => {
    const incidencia = {
      ...base,
      tipoDeSuceso: 'ORDER_SHIPMENT_INCIDENT',
      datos: { orderId: 'o1' },
    };
    expect(rutaDelAviso(incidencia, true)).toBe('/admin/orders/o1');
    expect(rutaDelAviso(incidencia, false)).toBe('/orders/o1');
  });

  it('un aviso de pedido del personal que no es incidencia sigue yendo al pedido propio', () => {
    expect(rutaDelAviso({ ...base, datos: { orderId: 'o1' } }, true)).toBe('/orders/o1');
  });
});

describe('productosDelAviso', () => {
  const producto = { slug: 'reloj-dorado', title: 'Reloj dorado', image: 'https://cdn.nx036.com/a.jpg', price: '12,34 €' };
  const uuid = '3f2b8c1e-5a4d-4e2f-9c1a-0b7d6e5f4a3b';
  const con = (groups: unknown) => aviso({ tipoDeSuceso: 'NEW_PRODUCTS', datos: { groups } });

  it('un aviso viejo sin groups no trae productos', () => {
    expect(productosDelAviso(aviso())).toEqual([]);
    expect(productosDelAviso(aviso({ datos: {} }))).toEqual([]);
    expect(productosDelAviso(con('no es una lista'))).toEqual([]);
    expect(productosDelAviso(con(null))).toEqual([]);
  });

  it('conserva lo válido, con nombre y categoría', () => {
    expect(productosDelAviso(con([{ name: ' Relojes ', categoryId: uuid, products: [producto] }]))).toEqual([
      { name: 'Relojes', categoryId: uuid, products: [producto] },
    ]);
  });

  it('los de «sigue donde lo dejaste» no llevan nombre ni categoría', () => {
    expect(productosDelAviso(con([{ products: [producto] }]))).toEqual([{ products: [producto] }]);
  });

  it('descarta el producto raro y el grupo que se queda vacío', () => {
    const malos = [
      null,
      'texto',
      { ...producto, slug: '../admin' },
      { ...producto, slug: 'a b' },
      { ...producto, slug: '' },
      { ...producto, image: 'javascript:alert(1)' },
      { ...producto, image: '//cdn/a.jpg' },
      { ...producto, title: 5 },
      { ...producto, title: '  ' },
      { ...producto, price: undefined },
    ];
    expect(productosDelAviso(con([{ name: 'X', products: malos }, 7, { products: 'x' }, null]))).toEqual([]);
    expect(productosDelAviso(con([{ products: [...malos, producto] }]))).toEqual([{ products: [producto] }]);
  });

  it('una categoría que no es UUID se descarta pero el grupo se queda', () => {
    expect(productosDelAviso(con([{ name: 'A', categoryId: '../x?y', products: [producto] }]))).toEqual([
      { name: 'A', products: [producto] },
    ]);
  });

  it('pone tope a grupos y a productos por grupo', () => {
    const grupos = Array.from({ length: 50 }, () => ({
      products: Array.from({ length: 50 }, () => producto),
    }));
    const salida = productosDelAviso(con(grupos));
    expect(salida.length).toBe(20);
    expect(salida[0].products.length).toBe(12);
  });
});

describe('destinoDeProductos', () => {
  it('distingue novedades, historial y el resto', () => {
    expect(destinoDeProductos(aviso({ tipoDeSuceso: 'NEW_PRODUCTS' }))).toBe('novedades');
    expect(destinoDeProductos(aviso({ tipoDeSuceso: 'VIEWED_PRODUCTS' }))).toBe('historial');
    expect(destinoDeProductos(aviso())).toBeNull();
  });
});
