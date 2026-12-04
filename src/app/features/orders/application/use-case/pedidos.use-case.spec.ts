import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exito, fallo } from '@shared/result/result';
import { creaError } from '@shared/error/app-error';
import { TraduccionService } from '@core/i18n/traduccion.service';
import {
  CANCELACION_DE_PEDIDO_PORT,
  FACTURA_DE_PEDIDO_PORT,
  PEDIDOS_PORT,
  SEGUIMIENTO_DE_PEDIDO_PORT,
} from '../../domain/port/pedidos.port';
import { ListaPedidos } from './lista-pedidos.use-case';
import { CRITERIO_VACIO } from '../../domain/model/criterio-de-pedidos';
import { ConsultaPedido } from './consulta-pedido.use-case';
import { SiguePedido } from './sigue-pedido.use-case';
import { CancelaPedido } from './cancela-pedido.use-case';
import { DescargaFactura } from './descarga-factura.use-case';
import { APLICACION_DE_PEDIDOS } from '../../orders.providers';

/** Un doble del servicio de traducción: los casos de uso solo le piden el idioma activo. */
const traduccionEn = (idioma: string) => ({
  provide: TraduccionService,
  useValue: { idioma: () => idioma },
});

describe('casos de uso de pedidos', () => {
  const pedidos = { pagina: vi.fn(), consulta: vi.fn() };
  const cancelacion = { cancela: vi.fn() };
  const seguimiento = { consulta: vi.fn() };
  const factura = { descarga: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        ...APLICACION_DE_PEDIDOS,
        { provide: PEDIDOS_PORT, useValue: pedidos },
        { provide: CANCELACION_DE_PEDIDO_PORT, useValue: cancelacion },
        { provide: SEGUIMIENTO_DE_PEDIDO_PORT, useValue: seguimiento },
        { provide: FACTURA_DE_PEDIDO_PORT, useValue: factura },
        traduccionEn('pt'),
      ],
    });
  });

  it('ListaPedidos pide de 50 en 50, con el criterio y la zona horaria de quien mira', async () => {
    pedidos.pagina.mockResolvedValue(exito({ items: [], pagina: 2, total: 0, totalDePaginas: 0, anos: [] }));
    const criterio = { ...CRITERIO_VACIO, estado: 'PAID' };

    expect((await TestBed.inject(ListaPedidos).ejecuta(criterio, 2)).ok).toBe(true);
    expect(pedidos.pagina).toHaveBeenCalledWith(
      criterio,
      2,
      50,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
  });

  it('ListaPedidos deja pasar el fallo sin disfrazarlo', async () => {
    pedidos.pagina.mockResolvedValue(fallo(creaError('sin-conexion')));
    const resultado = await TestBed.inject(ListaPedidos).ejecuta(CRITERIO_VACIO, 0);
    expect(resultado.ok).toBe(false);
  });

  /** El idioma lo pone el caso de uso: dejarlo a cada pantalla acababa en títulos en chino. */
  it('ConsultaPedido manda el idioma activo', async () => {
    pedidos.consulta.mockResolvedValue(exito({ id: 'o1' }));
    await TestBed.inject(ConsultaPedido).ejecuta('o1');
    expect(pedidos.consulta).toHaveBeenCalledWith('o1', 'pt');
  });

  it('SiguePedido limpia los avisos repetidos del pedido y de cada bulto', async () => {
    seguimiento.consulta.mockResolvedValue(
      exito({
        hitos: [
          { estado: 'SHIPPED', descripcion: 'Recogido' },
          { estado: 'SHIPPED', descripcion: 'Paquete recogido' },
        ],
        bultos: [
          {
            secuencia: 1,
            pesoGramos: 100,
            contenido: [],
            hitos: [
              { estado: 'SHIPPED', descripcion: 'En tránsito' },
              { estado: 'SHIPPED', descripcion: 'En tránsito' },
            ],
          },
        ],
      }),
    );

    const resultado = await TestBed.inject(SiguePedido).ejecuta('o1');
    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.valor.hitos).toHaveLength(1);
      expect(resultado.valor.bultos[0].hitos).toHaveLength(1);
    }
  });

  it('SiguePedido no intenta limpiar nada si la consulta falló', async () => {
    seguimiento.consulta.mockResolvedValue(fallo(creaError('error-del-servidor')));
    expect((await TestBed.inject(SiguePedido).ejecuta('o1')).ok).toBe(false);
  });

  it('CancelaPedido cancela con el idioma activo y sin destino de reembolso', async () => {
    cancelacion.cancela.mockResolvedValue(exito(undefined));
    await TestBed.inject(CancelaPedido).ejecuta('o1');
    expect(cancelacion.cancela).toHaveBeenCalledWith('o1', 'pt');
  });

  it('DescargaFactura pide el archivo con el número del pedido y el idioma', async () => {
    factura.descarga.mockResolvedValue(exito({ contenido: new Blob(), nombre: 'NX-1.pdf' }));
    await TestBed.inject(DescargaFactura).ejecuta('o1', 'NX-1');
    expect(factura.descarga).toHaveBeenCalledWith('o1', 'NX-1', 'pt');
  });
});
