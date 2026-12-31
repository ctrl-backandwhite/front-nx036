import { Paquete, escribeGramos, porcentajeLleno } from './paquete-del-carrito';

function paquete(parcial: Partial<Paquete>): Paquete {
  return {
    pesoGramos: 70,
    capacidadGramos: 2000,
    envioGratis: true,
    envio: '0,00 €',
    ...parcial,
  };
}

describe('el paquete de la cesta', () => {
  it.each([
    [0, 0],
    [500, 25],
    [1000, 50],
    [1999, 100],
    [2000, 100],
    [2117, 100],
    [6000, 100],
  ])('con %i g la barra va al %i %%: a partir de 2 kg se queda llena', (pesoGramos, lleno) => {
    expect(porcentajeLleno(paquete({ pesoGramos }))).toBe(lleno);
  });

  it('sin capacidad conocida la barra va llena, y no divide entre cero', () => {
    expect(porcentajeLleno(paquete({ capacidadGramos: 0 }))).toBe(100);
  });

  it('el peso se escribe en gramos exactos, con el separador de cada idioma', () => {
    expect(escribeGramos(1960, 'es')).toBe('1.960 g');
    expect(escribeGramos(1960, 'en')).toBe('1,960 g');
    expect(escribeGramos(70, 'es')).toBe('70 g');
  });
});
