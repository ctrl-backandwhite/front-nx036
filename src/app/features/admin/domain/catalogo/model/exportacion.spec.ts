import { CriterioDeCatalogo } from './producto-admin';
import {
  filtroDesdeLaLista,
  nombreDeArchivo,
  nombreDeArchivoCompleto,
  nombreDeArchivoDeCategorias,
  segmentos,
  tamanoDelSegmento,
} from './exportacion';

describe('exportacion', () => {
  describe('segmentos', () => {
    it('parte el total en tramos de base uno', () => {
      expect(segmentos(2500, 1000)).toEqual([
        { desde: 1, hasta: 1000 },
        { desde: 1001, hasta: 2000 },
        { desde: 2001, hasta: 2500 },
      ]);
    });

    it('sin productos no se ofrece ningún tramo', () => {
      expect(segmentos(0, 1000)).toEqual([]);
    });

    /** Un tamaño absurdo no puede dejar el bucle sin avanzar. */
    it('un tamaño inválido cae a uno', () => {
      expect(segmentos(2, 0)).toEqual([
        { desde: 1, hasta: 1 },
        { desde: 2, hasta: 2 },
      ]);
    });
  });

  it('el tramo dice cuántos productos trae', () => {
    expect(tamanoDelSegmento({ desde: 1001, hasta: 2000 })).toBe(1000);
  });

  it('los nombres de archivo llevan el tramo y la fecha, para que dos descargas no se pisen', () => {
    const hoy = new Date('2026-09-06T10:00:00Z');
    expect(nombreDeArchivo({ desde: 1, hasta: 1000 }, hoy)).toBe('productos_1-1000_2026-09-06.json');
    expect(nombreDeArchivoCompleto(hoy)).toBe('productos_todos_2026-09-06.ndjson');
    expect(nombreDeArchivoDeCategorias(hoy)).toBe('categorias-2026-09-06.json');
  });
});

describe('la exportación recoge todos los filtros de la lista', () => {
  /**
   * `Required` obliga a rellenar CADA clave de `CriterioDeCatalogo`: añadir un filtro nuevo sin
   * tocar esta lista no compila, y si no llega al filtro de exportación la prueba falla.
   * Antes se descargaba el catálogo entero aunque la lista estuviera filtrada.
   */
  it('cada filtro del criterio llega al filtro de exportación y a los parámetros', () => {
    const completo: Required<CriterioDeCatalogo> = {
      estado: 'ACTIVE',
      categoriaId: 'c1',
      texto: 'gorro',
      verificado: true,
      paisConStock: 'ES',
      orden: 'price_asc',
      pagina: 3,
      tamano: 30,
      idioma: 'es',
      costeMinimo: 1,
      costeMaximo: 2,
      ventasMinimas: 3,
      tendenciaMinima: 0.5,
    };
    // No son filtros: la exportación recorre todo lo filtrado, sin página ni orden ni idioma.
    const noSonFiltros = ['orden', 'pagina', 'tamano', 'idioma'];
    const filtro = filtroDesdeLaLista(completo) as Record<string, unknown>;
    for (const clave of Object.keys(completo).filter((k) => !noSonFiltros.includes(k))) {
      expect(filtro[clave], `el filtro «${clave}» no llega a la exportación`).toBeDefined();
    }
  });
});
