import { Component, Injector, computed, inject, input, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBoxOpen, faCartPlus, faSliders, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { PreferenciasService } from '@core/preferences/preferencias';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { ImagenSegura } from '@ds/component/marcador/imagen-segura';
import { CarritoStore } from '../../application/state/carrito.store';
import { AnadeAlCarrito } from '../../application/use-case/anade-al-carrito.use-case';
import { PesaElPaquete } from '../../application/use-case/pesa-el-paquete.use-case';
import {
  EfectoEnElEnvio,
  ProductoQueCabe,
  escribeGramos,
  porcentajeOcupado,
} from '../../domain/model/paquete-del-carrito';

const TEXTO_DEL_EFECTO: Readonly<Record<EfectoEnElEnvio, string>> = {
  SIGUE_GRATIS: 'cart.parcel.still_free',
  QUEDA_GRATIS: 'cart.parcel.becomes_free',
  IGUAL: 'cart.parcel.same',
  SUBE: 'cart.parcel.up',
  BAJA: 'cart.parcel.down',
};

/**
 * Cuánto pesa el paquete, cuánto cabe todavía y qué se puede añadir.
 *
 * <p>Cada producto dice lo que pasaría DE VERDAD con el envío: el servidor lo ha comprobado con el mismo cálculo del
 * pago. Aquí no se suma ni se convierte nada.
 *
 * <p>Es un extra: sin sesión, si el servicio falla o si no se puede cotizar, no pinta nada y la cesta queda como estaba.
 */
@Component({
  host: { class: 'block' },
  selector: 'nx-peso-del-paquete',
  imports: [FaIconComponent, ImagenSegura],
  template: `
    @if (datos(); as d) {
      <section
        data-testid="peso-del-paquete"
        class="rounded-lg border border-base-300 bg-base-100"
        [class]="compacto() ? 'p-3' : 'p-4 sm:p-5'"
        [attr.aria-label]="t('cart.parcel.title')"
      >
        <p role="status" class="flex items-start gap-2 text-[13px]">
          <fa-icon [icon]="iconos.paquete" class="mt-0.5 text-primary" />
          <span>
            @if (d.paquete.envioGratis) {
              <strong class="text-success">{{ t('cart.parcel.free') }}</strong>
            }
            {{ peso() }}
            @if (!d.paquete.envioGratis) {
              · <strong>{{ tCon('cart.parcel.paid', { x: d.paquete.envio }) }}</strong>
            }
          </span>
        </p>

        <progress
          class="progress progress-primary mt-2 h-2 w-full"
          max="100"
          [value]="ocupado()"
          [attr.aria-label]="hueco()"
        ></progress>
        <p class="mt-1 text-xs opacity-70">{{ hueco() }}</p>
        @if (cuentaPorMas()) {
          <p class="mt-1 text-xs opacity-70">{{ t('cart.parcel.counts_why') }}</p>
        }
        @if (d.paquete.gramosSinPagarMas; as gramos) {
          <p class="mt-1 text-xs font-medium text-success">
            {{ tCon('cart.parcel.same_cost', { w: enGramos(gramos) }) }}
          </p>
        }

        @if (d.caben.length > 0) {
          <h2 class="mt-3 text-[13px]! font-medium">{{ t('cart.parcel.fits') }}</h2>
          <ul class="mt-2 grid gap-2" [class.sm:grid-cols-3]="!compacto()">
            @for (producto of d.caben; track producto.id) {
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
        }
        <p class="mt-2 text-xs opacity-70">{{ t('cart.parcel.estimate') }}</p>
      </section>
    }
  `,
})
export class PesoDelPaquete {
  /** En el cajón lateral: una columna y menos aire. */
  readonly compacto = input(false);
  /** Lo que pesan los productos, el número que la cesta enseña arriba. Nulo si no se sabe el de todos. */
  readonly gramosDeLosProductos = input<number | null>(null);

  private readonly estado = inject(CarritoStore);
  private readonly anadeAlCarrito = inject(AnadeAlCarrito);
  private readonly preferencias = inject(PreferenciasService);
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;

  protected readonly datos = inject(PesaElPaquete).para(this.estado.lineas, inject(Injector));

  protected readonly anadiendo = signal<string | null>(null);
  protected readonly iconos = {
    paquete: faBoxOpen,
    anadir: faCartPlus,
    elegir: faSliders,
    esperando: faSpinner,
  };

  protected readonly ocupado = computed(() => {
    const d = this.datos();
    return d ? porcentajeOcupado(d.paquete) : 0;
  });

  /** El transportista cobra más gramos de los que pesan los productos: sin decirlo, los dos números se contradicen. */
  protected readonly cuentaPorMas = computed(() => {
    const real = this.gramosDeLosProductos();
    return real !== null && (this.datos()?.paquete.pesoGramos ?? 0) > real;
  });

  protected readonly peso = computed(() => {
    const paquete = this.datos()?.paquete;
    if (!paquete) {
      return '';
    }
    const texto = this.cuentaPorMas() ? 'cart.parcel.counts' : 'cart.parcel.weight';
    return this.tCon(paquete.paquetes > 1 ? `${texto}_many` : texto, {
      w: this.enGramos(paquete.pesoGramos),
      n: paquete.paquetes,
    });
  });

  protected readonly hueco = computed(() => {
    const paquete = this.datos()?.paquete;
    if (!paquete) {
      return '';
    }
    return this.tCon(paquete.paquetes > 1 ? 'cart.parcel.room_many' : 'cart.parcel.room', {
      w: this.enGramos(paquete.gramosLibres),
    });
  });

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
      if (resultado.estado === 'sin-existencias') {
        this.estado.pideLaFicha(producto.slug);
      }
    } finally {
      this.anadiendo.set(null);
    }
  }
}
