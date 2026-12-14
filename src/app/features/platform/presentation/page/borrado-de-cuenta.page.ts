import { Component, computed, inject } from '@angular/core';
import { ACCOUNT_DELETION } from '@shared/content/legal-pages';
import { pick } from '@shared/content/site-pages';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { VistaDeDocumento } from '../component/vista-de-documento';

/**
 * Cómo borrar la cuenta y los datos: la página pública que Google Play exige en «Seguridad de los datos».
 *
 * <p>Sin sesión, prerenderizada y en los ocho idiomas. No lleva `privada` ni `noindex`: Google la tiene
 * que poder abrir un revisor sin cuenta. El texto sale compilado —no hay API ni editor—, porque tiene
 * que coincidir con la pantalla de baja y con la política de privacidad, y un texto editable podría
 * separarse de ellas. El título y la descripción los declara la ruta.
 */
@Component({
  selector: 'nx-borrado-de-cuenta',
  imports: [VistaDeDocumento],
  template: `<nx-vista-de-documento [documento]="contenido()" />`,
})
export class BorradoDeCuentaPage {
  private readonly traduccion = inject(TraduccionService);

  protected readonly contenido = computed(() => pick(ACCOUNT_DELETION, this.traduccion.idioma()));
}
