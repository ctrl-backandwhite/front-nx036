import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPencil } from '@fortawesome/free-solid-svg-icons';
import { EnfocaAlAparecer } from '@ds/directive/enfoca-al-aparecer.directive';
import { FormField, form, min, required } from '@angular/forms/signals';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { GuiaPuntos } from '@ds/component/guia-puntos/guia-puntos';
import { AvisosStore } from '@ds/component/avisos/avisos.store';
import { DesgloseDePrecio, FichaDeProducto } from '../../../domain/model/producto';
import { CampoDeImporte, ServicioDeAlmacen } from '../../../domain/port/edicion-de-ficha.port';
import { EditaLaFicha } from '../../../application/use-case/edita-la-ficha.use-case';

interface FilaEditable {
  readonly campo: CampoDeImporte;
  readonly clave: string;
  readonly claveDeAyuda: string;
  readonly mostrado: string;
  readonly crudo: number | null;
  /**
   * Lo que se pinta detrás del número mientras se edita. `%` en el margen interno.
   *
   * <p>Las demás filas son importes en yuanes y no llevan nada: el símbolo ya va dentro de lo que
   * formatea el backend. Aquí hace falta porque un `50` a secas, en una columna de euros, se lee
   * como cincuenta euros.
   */
  readonly sufijo?: string;
  /**
   * Solo los servicios de almacén: el producto puede heredar el valor global. `heredado` es que hoy
   * lo hereda (valor propio nulo) y `servicio` es el nombre con el que se vuelve a heredar.
   */
  readonly servicio?: ServicioDeAlmacen;
  readonly heredado?: boolean;
}

/**
 * La fila de un servicio de almacén. El valor propio nulo significa que el producto hereda el global:
 * el importe mostrado es igual el aplicado, y lo único que cambia es la etiqueta «(global)».
 */
function filaDeServicio(
  servicio: ServicioDeAlmacen,
  mostrado: string | undefined,
  propio: number | null | undefined,
): FilaEditable {
  const base = servicio === 'etiquetado' ? 'product.price.labeling' : 'product.price.repacking';
  return {
    campo: servicio === 'etiquetado' ? 'etiquetadoCny' : 'reempaquetadoCny',
    clave: base,
    claveDeAyuda: `${base}_dbl`,
    mostrado: mostrado ?? '',
    crudo: propio ?? null,
    servicio,
    heredado: propio === null || propio === undefined,
  };
}

/**
 * El desglose del precio, con los importes en yuanes editables por DOBLE CLIC.
 *
 * <p>SOLO para el administrador, y por eso se carga en diferido: el desglose enseña la base, el
 * impuesto, el envío y las bolsas de subvención, que son números internos. Quien compra ve el total y
 * nada más.
 *
 * <p>Cada bolsa cubre UNA sola cosa —la de envío se descuenta del porte del pedido y la de arancel del
 * derecho de aduana— y no entra en el total del producto: es cobertura, no cargo. Se guardan por
 * separado para que cambiar una no pise la otra.
 */
@Component({
  selector: 'nx-desglose-editable',
  imports: [FormField, GuiaPuntos, EnfocaAlAparecer, FaIconComponent],
  template: `
    <div class="mt-2 rounded-lg border border-dashed border-base-300 bg-base-200/40 px-3 py-2 text-[12px]">
      <div class="opacity-70 mb-1">{{ t('product.price.breakdown_admin') }}</div>
      <div class="flex flex-col gap-0.5">
        @for (fila of filasFijas(); track fila.clave) {
          <div class="flex items-baseline">
            <span>{{ t(fila.clave) }}</span>
            <nx-guia-puntos />
            <span class="font-mono">{{ fila.mostrado }}</span>
          </div>
        }
        @for (fila of filasEditables(); track fila.campo) {
          <div
            class="flex items-baseline cursor-pointer"
            (dblclick)="empiezaEdicion(fila)"
            [title]="t(fila.claveDeAyuda)"
          >
            <span>{{ t(fila.clave) }}</span>
            <nx-guia-puntos />
            @if (editando() === fila.campo) {
              <!-- El mínimo ya no va como atributo: lo declara el esquema, que además es quien decide
                   si se guarda. El atributo solo frenaba las flechas del navegador.

                   Y el campo se ENFOCA al aparecer, como en el front anterior. Sin eso, quien daba el
                   doble clic y se ponía a teclear no veía aparecer nada: el foco seguía en el cuerpo
                   del documento y las teclas se perdían. Parecía que el campo estaba roto. -->
              <input
                type="number"
                step="0.01"
                nxEnfocaAlAparecer
                [formField]="formulario.importe"
                (keydown.enter)="guarda(fila.campo)"
                (keydown.escape)="editando.set(null)"
                (blur)="editando.set(null)"
                class="input input-xs w-24 text-right font-mono"
                [attr.aria-label]="t(fila.clave)"
              />
              @if (fila.sufijo) {
                <span class="ml-1 font-mono opacity-70">{{ fila.sufijo }}</span>
              }
            } @else {
              <span class="font-mono">{{ fila.mostrado }}</span>
              @if (fila.heredado) {
                <span class="ml-1 opacity-70" data-testid="servicio-heredado">{{ t('product.price.inherited') }}</span>
              }
              @if (fila.sufijo && fila.crudo !== null) {
                <span class="ml-1 font-mono opacity-70">· {{ fila.crudo }}{{ fila.sufijo }}</span>
              }
              <!--
                El lápiz es el equivalente TÁCTIL del doble clic, y de paso lo hace alcanzable con el
                teclado. En una pantalla táctil el doble toque lo interpreta el navegador como
                ampliar, así que desde el móvil estos tres importes —los que deciden el precio— no se
                podían tocar. Se deja el doble clic: quien ya lo tiene aprendido no pierde nada.
              -->
              <button
                type="button"
                class="ml-1.5 opacity-70 hover:opacity-100"
                [title]="t(fila.claveDeAyuda)"
                [attr.aria-label]="t('actions.edit') + ': ' + t(fila.clave)"
                (click)="empiezaEdicion(fila)"
              >
                <fa-icon [icon]="iconoDeLapiz" class="text-[10px]" />
              </button>
              @if (fila.servicio && !fila.heredado) {
                <button
                  type="button"
                  class="ml-1.5 text-[10px] underline opacity-70 hover:opacity-100"
                  data-testid="servicio-hereda"
                  [title]="t('product.price.inherit_dbl')"
                  (click)="heredaElGlobal(fila.servicio)"
                >
                  {{ t('product.price.inherit') }}
                </button>
              }
            }
          </div>
        }
        @if (desglose().ivaFormateado; as iva) {
          <div class="flex items-baseline" data-testid="desglose-admin-iva">
            <span>{{ t('order.detail.tax') }}</span>
            <nx-guia-puntos />
            <span class="font-mono">{{ iva }}</span>
          </div>
        }
        <div class="flex items-baseline border-t border-base-300 mt-1 pt-1 font-medium">
          <span>{{ t('product.price.total') }}</span>
          <nx-guia-puntos />
          <span class="font-mono">{{ total() }}</span>
        </div>
        <!--
          EL PRECIO BASE y EL MARGEN DE GANANCIA, entre las líneas y el total.

          El precio base es la suma de las cuatro de arriba y es el SUELO de cualquier rebaja: una
          campaña puede comerse el margen de ganancia entero, pero de aquí no baja. Verlos juntos
          dice de un vistazo cuánto recorrido tiene una campaña en esta ficha.
        -->
        @if (precioBase(); as pb) {
          <div class="flex items-baseline border-t border-base-300 mt-1 pt-1">
            <span class="opacity-70">{{ t('product.price.base_price') }}</span>
            <nx-guia-puntos />
            <span class="font-mono opacity-70">{{ pb }}</span>
          </div>
        }
        @if (margenDeGanancia(); as mg) {
          <div class="flex items-baseline">
            <span>{{ t('product.price.profit_margin') }}</span>
            <nx-guia-puntos />
            <span class="font-mono">{{ mg }}</span>
          </div>
        }
        <!--
          LA GANANCIA, separada del desglose por una línea propia: no es un componente del precio,
          es lo que queda después de pagarlo todo. Va en verde cuando es positiva y en rojo cuando
          no, porque una venta a pérdida tiene que verse de un vistazo y no leyendo el signo.
        -->
        @if (ganancia(); as g) {
          <div class="flex items-baseline border-t border-base-300 mt-1 pt-1 font-semibold">
            <span>{{ t('product.price.profit') }}</span>
            <nx-guia-puntos />
            <span class="font-mono" [class.text-success]="!enPerdida()" [class.text-error]="enPerdida()">
              {{ g }}
            </span>
          </div>
        }
      </div>
    </div>
  `,
})
export class DesgloseEditable {
  readonly idDelProducto = input.required<string>();
  readonly desglose = input.required<DesgloseDePrecio>();
  readonly total = input('');
  /**
   * Sale la ficha YA RECALCULADA, no un simple aviso de que algo cambió.
   *
   * <p>Antes esto era `output<void>()` y quien lo montaba respondía volviendo a pedir la ficha entera:
   * se repintaban la galería, las variantes y las reseñas para enterarse de un número. El backend
   * devuelve el producto recalculado en la misma respuesta —el total cambia al tocar el recargo o una
   * subvención—, así que basta con pasarlo hacia arriba.
   */
  readonly cambiado = output<FichaDeProducto>();

  private readonly editor = inject(EditaLaFicha);
  private readonly avisos = inject(AvisosStore);
  protected readonly t = inject(TraduccionService).t;

  protected readonly iconoDeLapiz = faPencil;

  protected readonly editando = signal<CampoDeImporte | null>(null);

  /** Lo que se está tecleando. En yuanes y como NÚMERO: es un campo numérico, no un texto. */
  private readonly borrador = signal<{ importe: number | null }>({ importe: 0 });

  /**
   * Las dos reglas del importe, que antes vivían repartidas entre un atributo `min="0"` del marcado y
   * una comprobación al guardar. Un importe vacío o negativo no se manda: el subsidio se RESTA, y en
   * negativo acabaría cobrando de más a quien compra.
   */
  protected readonly formulario = form(this.borrador, (ruta) => {
    required(ruta.importe, { message: () => this.t('dialog.field.required') });
    min(ruta.importe, 0, { message: () => this.t('dialog.field.min') });
  });

  /** Lo que queda para la casa. Lo compone el backend: aquí solo se pinta. */
  protected readonly ganancia = computed(() => this.desglose().gananciaFormateada);

  /**
   * El margen de ganancia y el precio base, los dos compuestos en el backend.
   *
   * <p>El precio base NO se suma aquí a partir de las cuatro líneas de arriba, aunque salga la misma
   * cifra: sumar importes ya redondeados en el cliente es como se acaba enseñando un total que no es
   * el que se cobra, y ese fallo ya costó un 1,45 % de más en el carrito.
   */
  protected readonly margenDeGanancia = computed(() => this.desglose().margenDeGananciaFormateado);
  protected readonly precioBase = computed(() => this.desglose().precioBaseFormateado);

  /**
   * Si la venta va a pérdida.
   *
   * <p>Se mira el importe FORMATEADO porque es lo único que llega —el precio se compone y se formatea
   * entero en el backend, por convención—. Basta el signo: cualquier formato de los ocho idiomas lo
   * antepone.
   */
  protected readonly enPerdida = computed(() => (this.ganancia() ?? '').trim().startsWith('-'));

  protected readonly filasFijas = computed(() =>
    [
      { clave: 'product.price.base', mostrado: this.desglose().baseFormateado },
      { clave: 'product.price.shipping', mostrado: this.desglose().envioFormateado },
    ].filter((fila): fila is { clave: string; mostrado: string } => !!fila.mostrado),
  );

  protected readonly filasEditables = computed<readonly FilaEditable[]>(() => {
    const desglose = this.desglose();
    const posibles: FilaEditable[] = [
      {
        // MARGEN INTERNO, en porcentaje (25-sep-2026). Antes esta fila decía «IVA» y guardaba un
        // importe en yuanes; no era el IVA de China, era el 50 % exacto de la base. Al ser ahora un
        // porcentaje, sigue al coste del proveedor sin que nadie lo recalcule a mano.
        campo: 'margenInternoPct',
        clave: 'product.price.internal_margin',
        claveDeAyuda: 'product.price.internal_margin_dbl',
        sufijo: '%',
        mostrado: desglose.margenInternoFormateado ?? '',
        crudo: desglose.margenInternoPct ?? null,
      },
      {
        // RECARGO, en porcentaje (25-sep-2026). Igual que el margen interno y por el mismo motivo:
        // como importe fijo no seguía al coste del proveedor y había que rehacerlo a mano.
        campo: 'surchargePct',
        clave: 'product.price.surcharge',
        claveDeAyuda: 'product.price.surcharge_dbl',
        sufijo: '%',
        mostrado: desglose.recargoFormateado ?? '',
        crudo: desglose.recargoPct ?? null,
      },
      {
        campo: 'shippingUserCny',
        clave: 'product.price.shipping_user',
        claveDeAyuda: 'product.price.shipping_user_dbl',
        mostrado: desglose.subsidioDeEnvioFormateado ?? '',
        crudo: desglose.subsidioDeEnvioCny ?? null,
      },
      {
        // SUBSIDIO DE ARANCEL, en EUROS fijos (13-dic-2026): cubre el cargo de 5 € por partida de la UE.
        campo: 'dutyUserEur',
        clave: 'product.price.duty_user',
        claveDeAyuda: 'product.price.duty_user_dbl',
        sufijo: '€',
        mostrado: desglose.subsidioDeArancelFormateado ?? '',
        crudo: desglose.subsidioDeArancelEur ?? null,
      },
      filaDeServicio('etiquetado', desglose.etiquetadoFormateado, desglose.etiquetadoCny),
      filaDeServicio('reempaquetado', desglose.reempaquetadoFormateado, desglose.reempaquetadoCny),
    ];
    return posibles.filter((fila) => fila.mostrado !== '');
  });

  protected empiezaEdicion(fila: FilaEditable): void {
    this.borrador.set({ importe: fila.crudo ?? 0 });
    this.editando.set(fila.campo);
  }

  protected async heredaElGlobal(servicio: ServicioDeAlmacen): Promise<void> {
    const resultado = await this.editor.heredaServicioDeAlmacen(this.idDelProducto(), servicio);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('admin.catalog.edit.error'));
      return;
    }
    this.avisos.exito(this.t('admin.catalog.edit.ok'));
    this.cambiado.emit(resultado.valor);
  }

  protected async guarda(campo: CampoDeImporte): Promise<void> {
    const valor = this.borrador().importe;
    this.editando.set(null);
    // Un único sitio al que preguntar si el importe vale, en vez de repetir aquí la regla.
    if (this.formulario().invalid() || valor === null) {
      return;
    }
    const resultado = await this.editor.guardaImporte(this.idDelProducto(), campo, valor);
    if (!resultado.ok) {
      this.avisos.error(resultado.error.mensaje || this.t('admin.catalog.edit.error'));
      return;
    }
    this.avisos.exito(this.t('admin.catalog.edit.ok'));
    this.cambiado.emit(resultado.valor);
  }
}
