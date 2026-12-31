import { Component, inject, input, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCartPlus, faSliders, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { PreferenciasService } from '@core/preferences/preferencias';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { ImagenSegura } from '@ds/component/marcador/imagen-segura';
import { CarritoStore } from '../../application/state/carrito.store';
import { AnadeAlCarrito } from '../../application/use-case/anade-al-carrito.use-case';
import { EfectoEnElEnvio, ProductoQueCabe, escribeGramos } from '../../domain/model/paquete-del-carrito';

const TEXTO_DEL_EFECTO: Readonly<Record<EfectoEnElEnvio, string>> = {
  SIGUE_GRATIS: 'cart.parcel.still_free',
  QUEDA_GRATIS: 'cart.parcel.becomes_free',
  IGUAL: 'cart.parcel.same',
  SUBE: 'cart.parcel.up',
  BAJA: 'cart.parcel.down',
};

/**
 * Qué se puede añadir al pedido, debajo de lo que ya se ha elegido.
 *
 * <p>Cada producto dice lo que pasaría DE VERDAD con el envío: el servidor lo ha comprobado con el mismo cálculo del
 * pago. Aquí no se suma ni se convierte nada. Sin nada que sugerir, no pinta nada.
 */
@Component({
  host: { class: 'block' },
  selector: 'nx-sugerencias-del-carrito',
  imports: [FaIconComponent, ImagenSegura],
  template: `
    @if (productos().length > 0) {
      <section
        data-testid="sugerencias-del-carrito"
        class="rounded-lg border border-base-300 bg-base-100"
        [class]="compacto() ? 'p-3' : 'p-4 sm:p-5'"
      >
        <h2 class="text-[13px]! font-medium">{{ t('cart.parcel.fits') }}</h2>
        <ul class="mt-2 grid gap-2" [class.sm:grid-cols-3]="!compacto()">
          @for (producto of productos(); track producto.id) {
            <li
              data-testid="producto-que-cabe"
              class="flex min-w-0 items-center gap-2 rounded-lg border border-base-300 p-2"
            >
              <a
                [href]="'/catalog/' + producto.slug"
                class="flex min-w-0 flex-1 items-center gap-2"
                (click)="abreLaFicha($event, producto.slug)"
              >
                <nx-imagen-segura
                  [src]="producto.imagen"
                  [ancho]="64"
                  alt=""
                  clase="h-12 w-12 shrink-0 rounded object-cover"
                  claseMarcador="h-12 w-12 rounded"
                />
                <span class="min-w-0 flex-1">
                  <span class="line-clamp-2 block text-[12px]">{{ producto.titulo }}</span>
                  <span class="block text-xs opacity-70">{{ enGramos(producto.pesoGramos) }}</span>
                  <span class="block text-xs" [class.text-success]="noEncarece(producto)">{{
                    efecto(producto)
                  }}</span>
                </span>
              </a>
              <button
                type="button"
                class="btn btn-ghost btn-sm btn-square shrink-0 text-primary"
                [attr.aria-label]="etiquetaDelBoton(producto) + ': ' + producto.titulo"
                [title]="etiquetaDelBoton(producto)"
                [disabled]="anadiendo() !== null"
                (click)="anade(producto)"
              >
                <fa-icon
                  [icon]="
                    anadiendo() === producto.id
                      ? iconos.esperando
                      : producto.conVariantes
                        ? iconos.elegir
                        : iconos.anadir
                  "
                  [class.animate-spin]="anadiendo() === producto.id"
                />
              </button>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class SugerenciasDelCarrito {
  readonly productos = input.required<readonly ProductoQueCabe[]>();
  /** En el cajón lateral: una columna y menos aire. */
  readonly compacto = input(false);

  private readonly estado = inject(CarritoStore);
  private readonly anadeAlCarrito = inject(AnadeAlCarrito);
  private readonly preferencias = inject(PreferenciasService);
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;

  protected readonly anadiendo = signal<string | null>(null);
  protected readonly iconos = { anadir: faCartPlus, elegir: faSliders, esperando: faSpinner };

  protected enGramos(gramos: number): string {
    return escribeGramos(gramos, String(this.preferencias.idioma()));
  }

  protected efecto(producto: ProductoQueCabe): string {
    const envio = this.tCon(TEXTO_DEL_EFECTO[producto.efecto], { x: producto.diferencia ?? '' });
    if (producto.arancelExtra) {
      return `${envio} · ${this.tCon('cart.parcel.duty_up', { x: producto.arancelExtra })}`;
    }
    return producto.sinArancelExtra ? `${envio} · ${this.t('avatar.no_duty')}` : envio;
  }

  /** El verde promete que no cuesta más: ni de envío ni de arancel. */
  protected noEncarece(producto: ProductoQueCabe): boolean {
    return producto.efecto !== 'SUBE' && !producto.arancelExtra;
  }

  protected etiquetaDelBoton(producto: ProductoQueCabe): string {
    return this.t(producto.conVariantes ? 'cart.parcel.choose' : 'avatar.add_to_cart');
  }

  protected abreLaFicha(evento: MouseEvent, slug: string): void {
    // Con Ctrl, Cmd o Mayús se pide otra pestaña: eso lo resuelve el enlace.
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey) {
      return;
    }
    evento.preventDefault();
    this.estado.pideLaFicha(slug);
  }

  protected async anade(producto: ProductoQueCabe): Promise<void> {
    if (producto.conVariantes) {
      this.estado.pideLaFicha(producto.slug);
      return;
    }
    this.anadiendo.set(producto.id);
    try {
      const resultado = await this.anadeAlCarrito.ejecuta({
        id: producto.id,
        slug: producto.slug,
        titulo: producto.titulo,
        imagen: producto.imagen,
      });
      if (resultado.estado !== 'anadido') {
        this.estado.pideLaFicha(producto.slug);
      }
    } finally {
      this.anadiendo.set(null);
    }
  }
}
