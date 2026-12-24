import { render, screen } from '@testing-library/angular';
import { Cargando } from './cargando';
import { VeloDeCarga } from './velo-de-carga';

describe('indicador de carga', () => {
  it('se anuncia y lleva el texto a la vista', async () => {
    // El idioma se fija aquí: sin eso lo decidía la prueba que hubiera corrido antes en el mismo proceso.
    document.cookie = 'nx036-locale=es; Path=/';
    await render(Cargando);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
  });

  it('el velo conserva el contenido y solo avisa mientras está activo', async () => {
    const vista = await render('<nx-velo-de-carga [activo]="activo"><p>Lo de antes</p></nx-velo-de-carga>', {
      imports: [VeloDeCarga],
      componentProperties: { activo: true },
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Lo de antes').closest('[aria-busy="true"]')).not.toBeNull();

    await vista.rerender({ componentProperties: { activo: false } });
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('Lo de antes').closest('[aria-busy]')).toBeNull();
  });
});
