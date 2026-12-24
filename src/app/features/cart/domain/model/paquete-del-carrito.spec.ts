import { Paquete, escribeGramos, porcentajeOcupado } from './paquete-del-carrito';

function paquete(parcial: Partial<Paquete>): Paquete {
  return {
    pesoGramos: 70,
    paquetes: 1,
    gramosLibres: 1930,
    capacidadGramos: 2000,
    envioGratis: true,
    envio: '0,00 €',
    gramosSinPagarMas: null,
    ...parcial,
  };
}

describe('el paquete de la cesta', () => {
  it('la barra mide el sitio ocupado, que puede ser volumen y no peso', () => {
    expect(porcentajeOcupado(paquete({}))).toBe(4);
    expect(porcentajeOcupado(paquete({ pesoGramos: 500, gramosLibres: 600 }))).toBe(70);
    expect(porcentajeOcupado(paquete({ gramosLibres: 0 }))).toBe(100);
    expect(porcentajeOcupado(paquete({ capacidadGramos: 0 }))).toBe(100);
  });

  it('el hueco se escribe en gramos exactos: «2 kg» libres con 1.960 abriría otro paquete', () => {
    expect(escribeGramos(1960, 'es')).toBe('1.960 g');
    expect(escribeGramos(1960, 'en')).toBe('1,960 g');
    expect(escribeGramos(70, 'es')).toBe('70 g');
  });
});
