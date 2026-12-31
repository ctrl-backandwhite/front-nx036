import { Component, computed, inject, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBoxOpen } from '@fortawesome/free-solid-svg-icons';
import { PreferenciasService } from '@core/preferences/preferencias';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { Paquete, escribeGramos, porcentajeLleno } from '../../domain/model/paquete-del-carrito';

/**
 * Cuánto pesa el pedido y qué se paga de envío, encima de los productos.
 *
 * <p>Ni cuánto falta para llenar un paquete ni en cuántos sale: la división la hace la tienda y para quien compra es
 * una sola compra (decisión del titular, 30-dic-2026).
 *
 * <p>Mientras se pesa ocupa ya su sitio, porque va encima de la lista y aparecer de golpe la movería bajo el dedo. Sin
 * paquete que enseñar —sin sesión, si el servicio falla o si no se puede cotizar— no pinta nada.
 */
@Component({
  host: { class: 'block' },
  selector: 'nx-peso-del-paquete',
  imports: [FaIconComponent],
  template: `
    @if (paquete() || pesando()) {
      <section
        [attr.data-testid]="paquete() ? 'peso-del-paquete' : 'peso-en-espera'"
        class="rounded-lg border border-base-300 bg-base-100"
        [class]="compacto() ? 'p-3' : 'p-4 sm:p-5'"
        [attr.aria-label]="t('cart.parcel.title')"
        [attr.aria-busy]="paquete() ? null : true"
      >
        @if (paquete(); as p) {
          <p role="status" class="flex items-start gap-2 text-[13px]">
            <fa-icon [icon]="icono" class="mt-0.5 text-primary" />
            <span>
              @if (p.envioGratis) {
                <strong class="text-success">{{ t('cart.parcel.free') }}</strong>
              }
              {{ peso() }}
              @if (!p.envioGratis) {
                · <strong>{{ tCon('cart.parcel.paid', { x: p.envio }) }}</strong>
              }
            </span>
          </p>
        } @else {
          <p class="flex items-center text-[13px]" aria-hidden="true">
            <span class="skeleton inline-block h-3 w-3/5"></span>&nbsp;
          </p>
        }

        <progress
          class="progress progress-primary mt-2 h-2 w-full"
          max="100"
          [value]="lleno()"
          [attr.aria-label]="peso() || t('cart.parcel.title')"
        ></progress>
        @if (cuentaPorMas()) {
          <p class="mt-1 text-xs opacity-70">{{ t('cart.parcel.counts_why') }}</p>
        }
        <p class="mt-1 text-xs opacity-70">{{ t('cart.parcel.estimate') }}</p>
      </section>
    }
  `,
})
export class PesoDelPaquete {
  readonly paquete = input.required<Paquete | null>();
  /** Se está pesando por primera vez: aún no hay nada que enseñar, pero lo habrá. */
  readonly pesando = input(false);
  /** En el cajón lateral: menos aire. */
  readonly compacto = input(false);
  /** Lo que pesan los productos, el número que la cesta enseña arriba. Nulo si no se sabe el de todos. */
  readonly gramosDeLosProductos = input<number | null>(null);

  private readonly preferencias = inject(PreferenciasService);
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;
  protected readonly icono = faBoxOpen;

  protected readonly lleno = computed(() => {
    const paquete = this.paquete();
    return paquete ? porcentajeLleno(paquete) : 0;
  });

  /** El transportista cobra más gramos de los que pesan los productos: sin decirlo, los dos números se contradicen. */
  protected readonly cuentaPorMas = computed(() => {
    const real = this.gramosDeLosProductos();
    return real !== null && (this.paquete()?.pesoGramos ?? 0) > real;
  });

  protected readonly peso = computed(() => {
    const paquete = this.paquete();
    if (!paquete) {
      return '';
    }
    return this.tCon(this.cuentaPorMas() ? 'cart.parcel.counts' : 'cart.parcel.weight', {
      w: escribeGramos(paquete.pesoGramos, String(this.preferencias.idioma())),
    });
  });
}
