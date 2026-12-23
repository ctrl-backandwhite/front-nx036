import { fotoPequena, fotosReducidas } from './foto-reducida';

const HASH = '659dae73c1f04b0d8a2f6e5c4b3a29180716253443526170f1e2d3c4b5a69788';

describe('fotoPequena', () => {
  it('da la de 320 si es nuestra y la misma si no lo es', () => {
    expect(fotoPequena(`https://img.nx036.com/product-images/media/65/${HASH}.jpg`)).toBe(
      `https://img.nx036.com/product-images/mini/320/media/65/${HASH}.jpg`,
    );
    expect(fotoPequena('https://cdn.nx036.test/gorro.webp')).toBe('https://cdn.nx036.test/gorro.webp');
  });
});

describe('fotosReducidas', () => {
  it('ofrece los tres anchos del servicio para una foto nuestra', () => {
    const foto = `https://img.nx036.com/product-images/media/65/${HASH}.jpg`;

    expect(fotosReducidas(foto)).toBe(
      `https://img.nx036.com/product-images/mini/320/media/65/${HASH}.jpg 320w, ` +
        `https://img.nx036.com/product-images/mini/480/media/65/${HASH}.jpg 480w, ` +
        `https://img.nx036.com/product-images/mini/640/media/65/${HASH}.jpg 640w`,
    );
  });

  it('también en PRE', () => {
    expect(
      fotosReducidas(`https://img-pre.nx036.com/product-images/media/65/${HASH}.webp`),
    ).toContain('https://img-pre.nx036.com/product-images/mini/320/');
  });

  it.each([
    ['la del proveedor', 'https://cbu01.alicdn.com/img/ibank/O1CN01.jpg'],
    ['la del almacén local', `http://localhost:9000/product-images/media/65/${HASH}.webp`],
    ['un GIF, que perdería la animación', `https://img.nx036.com/product-images/media/65/${HASH}.gif`],
    ['otro dominio que imita al nuestro', `https://img.nx036.com.malo.test/product-images/media/65/${HASH}.webp`],
    ['ninguna', null],
  ])('deja la original si es %s', (_, foto) => {
    expect(fotosReducidas(foto)).toBeNull();
  });
});
