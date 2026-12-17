import { aplanaCategorias } from './arbol-de-categorias';

describe('aplanaCategorias', () => {
  it('recorre en profundidad y pone la ruta de la raíz a la hoja', () => {
    const lista = aplanaCategorias([
      {
        id: 'c1',
        name: 'Moda y Ropa',
        children: [{ id: 'c2', name: 'Calzado', children: [{ id: 'c3', name: 'Chanclas' }] }],
      },
      { id: 'c4', name: 'Hogar' },
    ]);

    expect(lista).toEqual([
      { id: 'c1', nombre: 'Moda y Ropa' },
      { id: 'c2', nombre: 'Moda y Ropa › Calzado' },
      { id: 'c3', nombre: 'Moda y Ropa › Calzado › Chanclas' },
      { id: 'c4', nombre: 'Hogar' },
    ]);
  });

  it('sin nombre usa el slug y, sin slug, el identificador', () => {
    expect(aplanaCategorias([{ id: 'a', slug: 'moda' }, { id: 'b' }])).toEqual([
      { id: 'a', nombre: 'moda' },
      { id: 'b', nombre: 'b' },
    ]);
  });

  it('un árbol ausente es una lista vacía', () => {
    expect(aplanaCategorias(undefined)).toEqual([]);
  });
});
