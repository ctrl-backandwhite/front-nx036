import { Component, Injector, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCartShopping } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { CarritoStore } from '../../application/state/carrito.store';
import { productosPorDebajoDelMinimo } from '../../domain/model/pedido-minimo';
import { alVolverVisible } from '@core/platform/al-volver-visible';
import { CotizaElCarrito } from '../../application/use-case/cotiza-el-carrito.use-case';
import { PesaElPaquete } from '../../application/use-case/pesa-el-paquete.use-case';
import { AccionesDeLinea } from '../acciones-de-linea';
import { AvisoDeMinimoComponent } from '../component/aviso-de-minimo';
import { TablaDelCarrito } from '../component/tabla-del-carrito';
import { PesoDelPaquete } from '../component/peso-del-paquete';
import { SugerenciasDelCarrito } from '../component/sugerencias-del-carrito';
import { ResumenDelCarrito } from '../component/resumen-del-carrito';
import { ListaGuardada } from '../component/lista-guardada';

/**
 * La cesta.
 *
 * <p>Se cotizan DOS listas por separado, la cesta y lo guardado: son dos conjuntos de líneas distintos y
 * el servidor cotiza por conjunto. Pedir una sola cotización con todo mezclado daría un subtotal que
 * incluye lo apartado, que es precisamente lo que no se va a cobrar.
 *
 * <p>El peso total va a la derecha del título, el mismo sitio que en el cajón. Cuando alguna línea no
 * declara peso se antepone «desde»: sin esa palabra, quien compra tomaría por exacto un número al que le
 * falta parte.
 */
@Component({
  selector: 'nx-carrito-page',
  imports: [
    RouterLink,
    FaIconComponent,
    AvisoDeMinimoComponent,
    TablaDelCarrito,
    PesoDelPaquete,
    SugerenciasDelCarrito,
    ResumenDelCarrito,
    ListaGuardada,
  ],
  providers: [AccionesDeLinea],
  template: `
    @if (estado.lineas().length === 0 && estado.guardadas().length === 0) {
      <div class="hero max-w-2xl mx-auto py-10">
        <div class="hero-content text-center flex-col">
          <fa-icon [icon]="iconoCesta" class="text-4xl opacity-30 mb-2" />
          <h1 class="display-title text-xl sm:text-2xl">{{ t('cart.empty') }}</h1>
          <p class="text-sm opacity-70">{{ t('cart.empty.desc') }}</p>
          <a routerLink="/catalog" class="btn btn-primary mt-2">{{ t('cart.see_catalog') }}</a>
        </div>
      </div>
    } @else {
      <div class="max-w-4xl mx-auto space-y-4">
        <div class="flex items-baseline justify-between gap-3">
          <h1 class="display-title text-2xl sm:text-3xl">{{ t('cart.title') }}</h1>
          @if (cotizacion.pesoTotal(); as peso) {
            <span class="text-[13px] text-ink-500 whitespace-nowrap">
              {{ cotizacion.pesoIncompleto() ? tCon('cart.weight_from', { w: peso }) : peso }}
            </span>
          }
        </div>

        @if (estado.lineas().length === 0) {
          <div class="card bg-base-100 p-6 text-center">
            <p class="text-sm opacity-70">{{ t('cart.empty.desc') }}</p>
            <div class="mt-2">
              <a routerLink="/catalog" class="btn btn-outline btn-sm">{{ t('cart.see_catalog') }}</a>
            </div>
          </div>
        } @else {
          @if (acciones.aviso(); as aviso) {
            <nx-aviso-de-minimo
              [aviso]="aviso"
              (sacaElProducto)="acciones.sacaElProductoEntero()"
              (descarta)="acciones.descartaElAviso()"
            />
          }

          @for (producto of porDebajoDelMinimo(); track producto.productId) {
            <!-- El pedido mínimo se completa sumando variantes: la cesta puede estar a medias mientras se
                 compone, y se dice cuánto falta. El pago no se deja hacer hasta completarlo. -->
            <p role="status" data-testid="cesta-minimo"
               class="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
              <strong>{{ producto.titulo }}:</strong>
              {{ tCon('product.moq_remaining', { moq: '' + producto.minimo, left: '' + producto.faltan }) }}
            </p>
          }

          <nx-peso-del-paquete
            [paquete]="pesada.datos()?.paquete ?? null"
            [pesando]="pesada.pesando()"
            [gramosDeLosProductos]="cotizacion.gramosTotales()"
          />
          <nx-tabla-del-carrito [lineas]="estado.lineas()" [cotizacion]="cotizacion" />
          @defer (on idle) {
            <nx-sugerencias-del-carrito [productos]="pesada.datos()?.caben ?? []" />
          }
          <nx-resumen-del-carrito [subtotal]="cotizacion.subtotal()" />
        }

        @if (estado.guardadas().length > 0) {
          <!-- «Guardado para más tarde» vive por debajo del pliegue y casi nunca es lo que se viene a
               mirar: su código solo se descarga cuando de verdad aparece en pantalla. -->
          @defer (on viewport) {
            <nx-lista-guardada
              [lineas]="estado.guardadas()"
              [cotizacion]="cotizacionGuardadas"
              [enLaCuenta]="estado.cestaDeLaCuenta()"
            />
          } @placeholder {
            <div class="card bg-base-100 p-4 text-sm opacity-70">
              {{ t('cart.saved_title') }} ({{ estado.guardadas().length }})
            </div>
          }
        }
      </div>
    }
  `,
})
export class CarritoPage {
  protected readonly estado = inject(CarritoStore);
  protected readonly acciones = inject(AccionesDeLinea);
  /** Productos que aún no llegan a su pedido mínimo (sumando variantes): se avisa de cuánto falta. */
  protected readonly porDebajoDelMinimo = computed(() => productosPorDebajoDelMinimo(this.estado.lineas()));

  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  protected readonly tCon = this.traduccion.tCon;

  private readonly cotizador = inject(CotizaElCarrito);
  // Con el inyector de la página: los recursos mueren al salir de /cart en vez de acumularse.
  private readonly inyector = inject(Injector);
  protected readonly cotizacion = this.cotizador.para(this.estado.lineas, this.inyector);
  protected readonly cotizacionGuardadas = this.cotizador.para(this.estado.guardadas, this.inyector);
  /** Una sola consulta para lo de arriba (el peso) y lo de abajo (las sugerencias). */
  protected readonly pesada = inject(PesaElPaquete).para(this.estado.lineas, this.inyector);

  constructor() {
    // Con la pestaña abandonada un rato, el precio del catálogo pudo cambiar: al volver se pide de nuevo.
    alVolverVisible(() => {
      this.cotizacion.recarga();
      this.cotizacionGuardadas.recarga();
    });
  }

  protected readonly iconoCesta = faCartShopping;
}
