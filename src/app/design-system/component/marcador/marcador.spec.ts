import { render, screen } from '@testing-library/angular';
import { fireEvent } from '@testing-library/dom';
import { ImagenSegura } from './imagen-segura';
import { Esqueleto } from './esqueleto';
import { EsqueletoTarjetaProducto } from './esqueleto-tarjeta-producto';
import { EsqueletoDeFila } from './esqueleto-de-fila';

describe('ImagenSegura', () => {
  it('pinta la foto cuando hay dirección', async () => {
    await render(ImagenSegura, {
      inputs: { src: 'https://cdn.nx036.test/gorro.webp', alt: 'Gorro de lana' },
    });

    expect(screen.getByRole('img', { name: 'Gorro de lana' })).toHaveAttribute(
      'src',
      'https://cdn.nx036.test/gorro.webp',
    );
  });

  it('sin dirección enseña el marcador neutro, no un hueco anónimo', async () => {
    await render(ImagenSegura, { inputs: { src: null, alt: 'Gorro de lana' } });

    // Sigue siendo una imagen para quien escucha la página: el nombre accesible no se pierde.
    expect(screen.getByRole('img', { name: 'Gorro de lana' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Gorro de lana' }).tagName).not.toBe('IMG');
  });

  /**
   * Los servicios de relleno devuelven una foto con «800 × 800» escrito encima. Enseñar eso es peor que
   * no enseñar nada: parece el producto.
   */
  it('trata como rota la dirección de un servicio de relleno', async () => {
    await render(ImagenSegura, {
      inputs: { src: 'https://placehold.co/800', alt: 'Gorro de lana' },
    });

    expect(screen.getByRole('img', { name: 'Gorro de lana' }).tagName).not.toBe('IMG');
  });

  describe('con ancho conocido', () => {
    const foto = `https://img.nx036.com/product-images/media/65/${'a1'.repeat(32)}.webp`;

    it('ofrece la versión reducida y la pide antes que la original', async () => {
      await render(ImagenSegura, { inputs: { src: foto, alt: 'Gorro', ancho: 260 } });

      const imagen = screen.getByRole('img', { name: 'Gorro' });
      expect(imagen.getAttribute('srcset')).toContain('/mini/320/');
      expect(imagen).toHaveAttribute('sizes', '(max-width: 639px) 46vw, 260px');
      const orden = imagen.getAttributeNames();
      // Al revés, el navegador empezaría a bajar la original: es justo el peso que se quiere ahorrar.
      expect(orden.indexOf('srcset')).toBeLessThan(orden.indexOf('src'));
      expect(orden.indexOf('loading')).toBeLessThan(orden.indexOf('src'));
    });

    it('si la reducida falla, enseña la original sin esperar', async () => {
      const { fixture } = await render(ImagenSegura, {
        inputs: { src: foto, alt: 'Gorro', ancho: 260 },
      });

      fireEvent.error(screen.getByRole('img', { name: 'Gorro' }));
      fixture.detectChanges();

      const imagen = screen.getByRole('img', { name: 'Gorro' });
      expect(imagen).not.toHaveAttribute('srcset');
      expect(imagen).toHaveAttribute('src', foto);
    });

    it('la prioritaria se pide ya, sin carga diferida', async () => {
      await render(ImagenSegura, {
        inputs: { src: foto, alt: 'Gorro', ancho: 260, prioritaria: true },
      });

      const imagen = screen.getByRole('img', { name: 'Gorro' });
      expect(imagen).toHaveAttribute('loading', 'eager');
      expect(imagen).toHaveAttribute('fetchpriority', 'high');
      expect(imagen).toHaveAttribute('sizes', '(max-width: 639px) 46vw, 260px');
    });

    it('una miniatura de tamaño fijo dice su medida y no media pantalla', async () => {
      await render(ImagenSegura, { inputs: { src: foto, alt: 'Gorro', ancho: 48 } });

      expect(screen.getByRole('img', { name: 'Gorro' })).toHaveAttribute('sizes', '48px');
    });

    it('sin ancho se queda con la original', async () => {
      await render(ImagenSegura, { inputs: { src: foto, alt: 'Gorro' } });

      expect(screen.getByRole('img', { name: 'Gorro' })).not.toHaveAttribute('srcset');
    });
  });

  it('aguanta dos fallos antes de rendirse al marcador', async () => {
    vi.useFakeTimers();
    try {
      const { fixture } = await render(ImagenSegura, {
        inputs: { src: 'https://cdn.nx036.test/gorro.webp', alt: 'Gorro de lana' },
      });

      for (let intento = 1; intento <= 2; intento++) {
        fireEvent.error(screen.getByRole('img', { name: 'Gorro de lana' }));
        vi.advanceTimersByTime(500 * intento);
        fixture.detectChanges();
        const imagen = screen.getByRole('img', { name: 'Gorro de lana' });
        expect(imagen.tagName).toBe('IMG');
        // El parámetro que rompe la caché: sin él el navegador devolvería la misma respuesta fallida.
        expect(imagen.getAttribute('src')).toContain(`nxr=${intento}`);
      }

      fireEvent.error(screen.getByRole('img', { name: 'Gorro de lana' }));
      fixture.detectChanges();
      expect(screen.getByRole('img', { name: 'Gorro de lana' }).tagName).not.toBe('IMG');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Esqueletos', () => {
  it('el bloque queda fuera del árbol accesible y lleva la utilidad de brillo', async () => {
    const { container } = await render('<nx-esqueleto clase="h-4 w-20" />', {
      imports: [Esqueleto],
    });

    const bloque = container.querySelector('nx-esqueleto');
    expect(bloque).toHaveAttribute('aria-hidden', 'true');
    expect(bloque).toHaveClass('skeleton', 'h-4', 'w-20');
  });

  it('la tarjeta de producto reserva el hueco de la foto y de las dos líneas de texto', async () => {
    const { container } = await render(EsqueletoTarjetaProducto);

    expect(container.querySelectorAll('nx-esqueleto')).toHaveLength(5);
  });

  it('la fila de tabla pinta tantas celdas como columnas se le pidan', async () => {
    const { container } = await render(EsqueletoDeFila, { inputs: { columnas: 4 } });

    expect(container.querySelectorAll('td')).toHaveLength(4);
  });

  /**
   * La fila es DECORACIÓN, y se anuncia como tal: quien escucha la página no tiene por qué oír diez
   * celdas vacías mientras llega la tabla.
   */
  it('la fila de tabla no se lee en voz alta', async () => {
    const { fixture } = await render(EsqueletoDeFila, { inputs: { columnas: 3 } });

    const anfitrion = fixture.nativeElement as HTMLElement;
    expect(anfitrion.getAttribute('aria-hidden')).toBe('true');
    // Se maqueta como fila aunque no sea un `tr`: sin esto, la tabla se descuadra al cargar.
    expect(anfitrion.classList.contains('table-row')).toBe(true);
  });
});
