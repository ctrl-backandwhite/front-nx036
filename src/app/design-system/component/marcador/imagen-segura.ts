import { Component, DestroyRef, computed, inject, input, linkedSignal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconDefinition, faImage } from '@fortawesome/free-solid-svg-icons';
import { fotosReducidas } from '@shared/media/foto-reducida';

/**
 * Reintentos ante fallos TRANSITORIOS de carga (por ejemplo latencia o pérdida de paquetes en el borde):
 * antes se saltaba al marcador al primer error y ya no se recuperaba.
 */
const MAX_REINTENTOS = 2;

/** De aquí en adelante es una tarjeta, no una miniatura de tamaño fijo. */
const ANCHO_DE_TARJETA = 200;

/**
 * Servicios de imagen de relleno que devuelven una foto con el texto «800 × 800» escrito encima. Se
 * tratan como rotas a propósito: queda más limpio el icono neutro que una imagen con medidas pintadas.
 */
const SERVICIOS_DE_RELLENO =
  /via\.placeholder|placehold\.co|placeimg|dummyimage|placekitten|loremflickr|fakeimg|picsum/i;

/**
 * La imagen de un producto, con red debajo.
 *
 * <p>Pinta la foto cuando se puede y, si falta o se rompe, un icono neutro de la marca en vez del hueco
 * gris del navegador con el nombre del fichero. Toda superficie con imagen de la aplicación pasa por
 * aquí: es lo que impide que un enlace roto se vea distinto en cada pantalla.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-imagen-segura',
  imports: [FaIconComponent],
  template: `
    @if (rota()) {
      <div [class]="clasesDelMarcador()" role="img" [attr.aria-label]="alt()">
        <fa-icon [icon]="icono()" class="text-2xl" />
      </div>
    } @else {
      <!-- «src» va el ÚLTIMO y como atributo: con él delante, el navegador empieza a bajar la foto original antes de
           saber que hay una reducida. Como propiedad, Angular lo escribe antes que los atributos, esté donde esté. -->
      <img
        [attr.loading]="prioritaria() ? 'eager' : 'lazy'"
        [attr.fetchpriority]="prioritaria() ? 'high' : null"
        [attr.sizes]="reducidas() ? medida() : null"
        [attr.srcset]="reducidas()"
        [attr.src]="direccionFinal()"
        [alt]="alt()"
        referrerpolicy="no-referrer"
        [class]="clase()"
        (error)="alFallar()"
      />
    }
  `,
})
export class ImagenSegura {
  readonly src = input<string | null | undefined>(undefined);
  readonly alt = input.required<string>();
  readonly clase = input('');
  readonly claseMarcador = input('');
  readonly icono = input<IconDefinition>(faImage);
  /**
   * Ancho aproximado en píxeles al que se ve. Con él se pide una versión reducida; sin él, la original, que es lo que
   * necesita una foto que se amplía.
   */
  readonly ancho = input<number>();
  /** Para las pocas fotos que deciden cuándo se ve algo útil: se piden de inmediato y por delante. */
  readonly prioritaria = input(false);

  private readonly destruccion = inject(DestroyRef);

  /**
   * `linkedSignal` y no un `effect`: al cambiar la dirección el estado de fallo se REINICIA solo. Las
   * listas reciclan el componente al desplazarse, y sin ese reinicio la foto siguiente heredaría el
   * fallo de la anterior y nacería ya rota.
   */
  private readonly fallida = linkedSignal<string | null | undefined, boolean>({
    source: () => this.src(),
    computation: () => false,
  });
  private readonly intento = linkedSignal<string | null | undefined, number>({
    source: () => this.src(),
    computation: () => 0,
  });

  /** Si la reducida falla —el servicio está caído— se enseña la original sin esperar ni gastar un reintento. */
  private readonly sinReducida = linkedSignal<string | null | undefined, boolean>({
    source: () => this.src(),
    computation: () => false,
  });

  protected readonly reducidas = computed(() =>
    this.ancho() && !this.sinReducida() ? fotosReducidas(this.src()) : null,
  );

  /**
   * Las tarjetas ocupan media pantalla en el móvil. No se usa `sizes="auto"`: en una foto recién creada el navegador aún
   * no sabe su ancho y pedía la de 640 después de haber bajado la de 320.
   */
  protected readonly medida = computed(() => {
    const ancho = this.ancho() ?? 0;
    return ancho >= ANCHO_DE_TARJETA ? `(max-width: 639px) 46vw, ${ancho}px` : `${ancho}px`;
  });

  private temporizador: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destruccion.onDestroy(() => clearTimeout(this.temporizador));
  }

  /** El marcador cae a la clase de la imagen cuando no se le da una propia. */
  protected readonly clasesDelMarcador = computed(
    () =>
      `flex items-center justify-center bg-ink-50 text-ink-300 ${this.claseMarcador() || this.clase()}`,
  );

  protected readonly rota = computed(() => {
    const direccion = this.src();
    return !direccion || this.fallida() || SERVICIOS_DE_RELLENO.test(direccion);
  });

  /**
   * En los reintentos se añade un parámetro que rompe la caché: sin él el navegador reutilizaría la
   * respuesta fallida y el segundo intento sería idéntico al primero.
   */
  protected readonly direccionFinal = computed(() => {
    const direccion = this.src() ?? '';
    const intento = this.intento();
    if (intento === 0) {
      return direccion;
    }
    return `${direccion}${direccion.includes('?') ? '&' : '?'}nxr=${intento}`;
  });

  protected alFallar(): void {
    if (this.reducidas()) {
      this.sinReducida.set(true);
      return;
    }
    const intento = this.intento();
    if (intento >= MAX_REINTENTOS) {
      this.fallida.set(true);
      return;
    }
    const siguiente = intento + 1;
    // Espera creciente: si el borde está saturado, insistir de inmediato solo añade otra petición al montón.
    this.temporizador = setTimeout(() => this.intento.set(siguiente), 500 * siguiente);
  }
}
