import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faChevronLeft, faChevronRight, faPlay, faTrash } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { ImagenDeProducto } from '../../domain/model/producto';
import { VisorGaleria } from './visor-galeria';

/**
 * La galería de la ficha: miniaturas, foto grande, vídeo y ampliación.
 *
 * <p>MOBILE FIRST: en el móvil la foto ocupa el ancho, se pasa DESLIZANDO y hay puntos debajo —el
 * gesto que ya se espera en una tienda—. A partir de `sm` aparece la columna de miniaturas y las
 * flechas, que en una pantalla táctil no hacen falta y estorban sobre la foto.
 *
 * <p>El componente no sabe NADA del producto: recibe fotos y avisa de lo que se toca. Es lo que
 * permite que el pase automático, que vive fuera, se corte con cualquier interacción sin que la
 * galería tenga que conocerlo.
 */
@Component({
  // Nace en BLOQUE: un elemento personalizado es `inline` por defecto y un inline ignora
  // los márgenes verticales, así que bajo un contenedor con `space-y` se pega al de al lado.
  host: { class: 'block' },
  selector: 'nx-galeria-ficha',
  imports: [FaIconComponent, NgOptimizedImage, VisorGaleria],
  template: `
    <div class="flex flex-col sm:flex-row gap-3">
      <!-- Miniaturas SOLO a partir de sm: en el móvil se navega deslizando y con los puntos. -->
      <!--
        La tira de miniaturas ocupa EL ALTO DE LA FOTO, no un alto fijo.
        Llevaba «max-h-136» —544 px escritos a mano— y la foto principal mide más en cuanto el
        producto es vertical, que es la mayoría: la columna se quedaba corta y sobraba un hueco
        blanco a su lado. Un alto escrito a mano solo acierta con las fotos que tenían el día que se
        escribió.

        El truco es la envoltura estirada más el desplazamiento en posición absoluta dentro. Si el
        contenedor que se desplaza fuera el propio hijo del flex, su contenido decidiría el alto de
        la fila —las miniaturas ESTIRARÍAN la galería en vez de desplazarse dentro de ella—. En
        absoluto no aporta alto, así que manda la foto.

        Solo a partir de «sm»: en el móvil no hay tira, se navega deslizando y con los puntos.
      -->
      <div class="hidden sm:block shrink-0 relative w-[5.5rem]">
        <!-- El identificador es para que las pruebas no cuelguen de clases de maqueta: cambiar el
             alto de la tira ya rompió sus selectores una vez. -->
        <div
          data-tira-miniaturas
          class="absolute inset-0 flex flex-col gap-2 overflow-y-auto pr-1 scrollbar-thin"
        >
          <!--
          Borrado en LOTE, solo para quien administra. Antes había que ir una por una, con su
          confirmación cada vez: limpiar una galería de ocho fotos del proveedor eran ocho gestos y ocho
          preguntas. Ahora se marcan y se quitan de una, con UNA sola pregunta que dice cuántas son.
        -->
          @if (puedeEditar() && cuantasMarcadas() > 0) {
            <div
              class="sticky top-0 z-10 flex flex-col gap-1 rounded-lg border border-primary/30 bg-primary/10 p-1.5"
            >
              <span class="text-xs font-medium">{{ textoDeMarcadas() }}</span>
              <button
                type="button"
                class="btn btn-error btn-xs text-xs"
                (click)="borraLasMarcadas()"
              >
                <fa-icon [icon]="iconos.papelera" /> {{ t('admin.catalog.images.delete_selected') }}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs text-xs"
                (click)="limpiaSeleccion()"
              >
                {{ t('admin.catalog.images.clear_sel') }}
              </button>
            </div>
          }
          @if (urlDelVideo(); as video) {
            <div class="relative w-20 shrink-0 group">
              <!-- El aviso de interacción va ANTES de abrir el vídeo: sin él, el pase automático seguía
                 corriendo y a los cinco segundos cambiaba la foto, lo que cerraba el vídeo a media
                 reproducción. El pase es solo para las FOTOS. -->
              <button
                type="button"
                (click)="interactua.emit(); enVideo.set(true)"
                class="aspect-square w-full border border-base-200 rounded-lg overflow-hidden relative hover:border-primary block"
                [attr.aria-label]="t('product.play_video')"
              >
                <video
                  [src]="video"
                  [muted]="true"
                  (loadedmetadata)="silencia($event)"
                  (volumechange)="silencia($event)"
                  playsinline
                  class="w-full h-full object-cover"
                ></video>
                <span
                  class="absolute inset-0 flex items-center justify-center bg-black/30 text-white"
                >
                  <fa-icon [icon]="iconos.play" />
                </span>
              </button>
              @if (puedeEditar()) {
                <!-- El vídeo se marca como una foto más: quien limpia una galería lo quiere quitar en el
                   mismo gesto, no con una segunda vuelta y una segunda pregunta. -->
                <label
                  class="absolute top-0.5 left-0.5 z-20 cursor-pointer"
                  [title]="t('admin.catalog.images.select')"
                >
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs checkbox-primary [&:not(:checked)]:bg-white/90"
                    [checked]="videoMarcado()"
                    (change)="alternaVideo()"
                    [attr.aria-label]="t('admin.catalog.video.select')"
                  />
                </label>
                <!--
                Visible SIEMPRE en el móvil y solo al pasar por encima a partir de sm. Estaba al
                revés —opacity-0 a secas— y en un teléfono no hay «encima»: el botón existía, se
                podía pulsar y no se veía nunca. Quien administra desde el móvil no tenía forma de
                borrar una foto.
              -->
                <button
                  type="button"
                  (click)="borraVideo.emit(); $event.stopPropagation()"
                  [title]="t('admin.catalog.video.delete')"
                  class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-error text-white text-xs flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity shadow z-10"
                >
                  <fa-icon [icon]="iconos.papelera" />
                </button>
              }
            </div>
          }
          @for (foto of fotos(); track foto.id; let i = $index) {
            <div
              class="relative w-20 shrink-0 group"
              [class.cursor-move]="puedeEditar()"
              [attr.draggable]="puedeEditar() ? true : null"
              (dragstart)="arrastrada.set(i)"
              (dragover)="permiteSoltar($event)"
              (drop)="suelta(i)"
            >
              <button
                type="button"
                (click)="elige(i)"
                [attr.aria-label]="t('product.image_n') + ' ' + (i + 1)"
                [attr.aria-current]="i === activa() && !enVideo() && !fotoDeVariante()"
                class="aspect-square w-full border rounded-lg overflow-hidden transition-colors block"
                [class]="
                  i === activa() && !enVideo() && !fotoDeVariante()
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-base-200 hover:border-base-content/30'
                "
              >
                <img
                  [src]="foto.direccion"
                  alt=""
                  loading="lazy"
                  class="w-full h-full object-contain bg-base-100"
                />
              </button>
              @if (puedeEditar()) {
                <!-- La casilla va SIEMPRE visible, no al pasar el ratón: es la que dice qué está marcado,
                   y algo que informa no puede esconderse. La papelera de una sola foto sí sigue
                   apareciendo al pasar por encima, que es un gesto puntual. -->
                <label
                  class="absolute top-0.5 left-0.5 z-20 cursor-pointer"
                  [title]="t('admin.catalog.images.select')"
                >
                  <!-- El fondo blanco SOLO cuando no está marcada. Puesto sin condición pisaba el
                     color con el que se pinta el estado marcado —la utilidad de Tailwind gana al
                     componente—, así que la casilla se quedaba blanca y la marca, blanca sobre
                     blanco: se seleccionaban tres fotos, la barra decía «3 seleccionadas» y no se
                     veía ni una marcada. El blanco hace falta para que la casilla se distinga sobre
                     la foto, pero solo mientras está vacía. -->
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs checkbox-primary [&:not(:checked)]:bg-white/90"
                    [checked]="marcadas().has(foto.id)"
                    (change)="alterna(foto.id)"
                    [attr.aria-label]="t('admin.catalog.images.select') + ' ' + (i + 1)"
                  />
                </label>
                <button
                  type="button"
                  (click)="borraImagen.emit(foto.id); $event.stopPropagation()"
                  [title]="t('admin.catalog.images.delete')"
                  class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-error text-white text-xs flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity shadow"
                >
                  <fa-icon [icon]="iconos.papelera" />
                </button>
              }
            </div>
          }
        </div>
      </div>

      <!-- En escritorio, con que el cursor entre en la foto el pase se detiene: quien la está mirando
           no quiere que se la cambien debajo. En el móvil lo hace el primer toque. -->
      <div
        class="relative flex-1 min-w-0"
        (mouseenter)="interactua.emit()"
        (touchstart)="empiezaGesto($event)"
        (touchend)="terminaGesto($event)"
      >
        <div
          class="relative aspect-square bg-base-100 border border-base-200 rounded-xl overflow-hidden flex items-center justify-center select-none"
        >
          @if (enVideo() && urlDelVideo()) {
            <!-- El vídeo va SIEMPRE mudo, y sin manera de dejar de estarlo.
                 Los clips del proveedor llegan con música o locución en chino y aquí solo sirven de
                 demostración visual. Antes bastaba con silenciarlo y volver a silenciarlo si alguien
                 subía el volumen, pero el control seguía a la vista: al pulsarlo sonaba un instante
                 —lo suficiente para que el navegador marcara la pestaña con el altavoz— y luego se
                 callaba solo. Quedaba como una avería.
                 Ahora se esconden los mandos de sonido (la clase «video-sin-sonido» de la hoja
                 central), se quitan descarga y reproducción remota, y se deja el re-silenciado como
                 última red por si algún navegador enseña el control de todos modos. -->
            <video
              [src]="urlDelVideo()!"
              controls
              controlsList="nodownload noremoteplayback"
              disableRemotePlayback
              autoplay
              [muted]="true"
              playsinline
              (loadedmetadata)="silencia($event)"
              (play)="silencia($event)"
              (volumechange)="silencia($event)"
              class="video-sin-sonido w-full h-full object-contain bg-black"
            ></video>
          } @else if (principal(); as foto) {
            <!--
              La foto principal es lo que decide cuándo se ve algo útil en una ficha, así que va con
              «priority»: se pide antes que nada y sin esperar a que el navegador la descubra bajando
              por el documento. «fill» porque el hueco ya lo fija el contenedor cuadrado de arriba.
            -->
            <button
              type="button"
              (click)="interactua.emit(); ampliada.set(true)"
              class="absolute inset-0 w-full h-full cursor-zoom-in"
              [attr.aria-label]="titulo()"
            >
              <!--
                FUNDIDO de dos capas al cambiar de foto.
                Antes había una animación de entrada, pero no se repetía: al cambiar solo el «src» el
                navegador reutiliza el mismo elemento y una animación CSS no vuelve a dispararse sola.
                Resultado: la primera foto entraba con fundido y todos los cambios posteriores —elegir
                un color, pasar la galería— eran un salto seco.

                Abajo se queda la foto ANTERIOR, quieta. Encima entra la nueva subiendo de opacidad en
                cuanto termina de cargar, y solo entonces la de abajo se pone al día. Sin la capa de
                abajo, bajar la opacidad de la única imagen enseñaría el fondo entre una y otra: un
                parpadeo blanco, que es peor que el salto que veníamos a quitar.

                Dos duraciones, y la diferencia importa: durante el pase automático el fundido es
                decorativo y puede ser largo; en cuanto lo pide quien mira —elegir un color, pasar la
                galería— tiene que ser corto, porque un fundido lento DESPUÉS de pulsar no se lee como
                elegante, se lee como que la web va lenta.
              -->
              @if (anterior(); as previa) {
                <img
                  [ngSrc]="previa"
                  fill
                  [alt]="''"
                  aria-hidden="true"
                  class="object-contain bg-base-100"
                />
              }
              <img
                id="nx-pdp-main-img"
                [ngSrc]="foto"
                fill
                priority
                [alt]="titulo()"
                (load)="fotoCargada(foto)"
                class="object-contain bg-base-100 transition-opacity ease-out"
                [class]="pasePasando() ? 'duration-700' : 'duration-300'"
                [class.opacity-0]="anterior() !== null && anterior() !== foto"
              />
            </button>
          } @else {
            <span class="opacity-40 text-sm">{{ t('product.no_image') }}</span>
          }
        </div>

        <!-- En el móvil las miniaturas están ocultas, así que el vídeo necesita su propio botón. -->
        @if (urlDelVideo() && !enVideo()) {
          <button
            type="button"
            (click)="interactua.emit(); enVideo.set(true)"
            [attr.aria-label]="t('product.play_video')"
            class="sm:hidden btn btn-sm btn-circle bg-base-100/85 backdrop-blur border-base-200 absolute top-2 left-2"
          >
            <fa-icon [icon]="iconos.play" class="text-primary" />
          </button>
        }

        @if (cuantas() > 1 && !enVideo()) {
          <button
            type="button"
            (click)="pasa(-1)"
            [attr.aria-label]="t('quickview.prev')"
            data-testid="flecha-anterior"
            class="flex btn btn-circle btn-ghost p-0 h-7 w-7 min-h-7 sm:h-8 sm:w-8 sm:min-h-8 bg-white/80 sm:bg-base-100/80 shadow-sm backdrop-blur absolute top-1/2 -translate-y-1/2 text-xs sm:text-sm left-1.5 sm:left-2"
          >
            <fa-icon [icon]="iconos.izquierda" />
          </button>
          <button
            type="button"
            (click)="pasa(1)"
            [attr.aria-label]="t('quickview.next')"
            data-testid="flecha-siguiente"
            class="flex btn btn-circle btn-ghost p-0 h-7 w-7 min-h-7 sm:h-8 sm:w-8 sm:min-h-8 bg-white/80 sm:bg-base-100/80 shadow-sm backdrop-blur absolute top-1/2 -translate-y-1/2 text-xs sm:text-sm right-1.5 sm:right-2"
          >
            <fa-icon [icon]="iconos.derecha" />
          </button>
          <span
            class="absolute bottom-2 right-3 text-xs px-2 py-0.5 rounded-full bg-base-100/80 border border-base-200"
          >
            {{ activa() + 1 }} / {{ cuantas() }}
          </span>
        }
      </div>

      <!--
        Puntos SOLO en el móvil: tocar salta a esa foto, como en cualquier aplicación.

        El hueco de 18 px y la clase punto-galeria van JUNTOS: el punto se ve de 6 px pero se pulsa
        como 24, que es el mínimo. Antes la zona sensible medía 6x6 y el dedo fallaba casi siempre.
        La separación no es cosmética: 6 de punto más 18 de hueco son los 24 de centro a centro que
        pide la norma, y es lo que permite extender el área sin que dos puntos contiguos se pisen.
      -->
      @if (cuantas() > 1 && !enVideo()) {
        <div class="sm:hidden order-3 flex flex-wrap justify-center gap-[18px] pt-0.5">
          @for (foto of fotos(); track foto.id; let i = $index) {
            <button
              type="button"
              (click)="elige(i)"
              [attr.aria-label]="t('product.image_n') + ' ' + (i + 1)"
              class="punto-galeria h-1.5 rounded-full transition-all"
              [class]="i === activa() ? 'w-5 bg-primary' : 'w-1.5 bg-base-300'"
            ></button>
          }
        </div>
      }
    </div>

    @if (ampliada() && principal()) {
      <nx-visor-galeria
        [src]="principal()!"
        [titulo]="titulo()"
        [indice]="activa()"
        [total]="cuantas()"
        (cierra)="ampliada.set(false)"
        (anterior)="pasa(-1)"
        (siguiente)="pasa(1)"
      />
    }
  `,
})
export class GaleriaFicha {
  readonly fotos = input.required<readonly ImagenDeProducto[]>();
  readonly urlDelVideo = input<string | undefined>(undefined);
  readonly titulo = input('');
  /** Foto que se enseña en grande cuando el color elegido no tiene miniatura propia. */
  readonly fotoDeVariante = input<string | undefined>(undefined);
  /** Mientras el pase corre el fundido es largo; en cuanto manda quien mira, inmediato. */
  readonly pasePasando = input(false);
  readonly puedeEditar = input(false);

  readonly activa = model(0);
  /**
   * Contador que la página incrementa en CADA elección de color con foto. Saca del vídeo aunque la
   * foto elegida ya fuera la de la galería (la señal de la foto no cambia) o esté entre las miniaturas
   * (entonces la foto de variante se olvida y tampoco cambia nada visible para la galería).
   */
  readonly peticionDeFoto = input(0);
  readonly interactua = output<void>();
  readonly borraImagen = output<string>();

  /**
   * Lo marcado en la galería, de una vez: las fotos y —si se marcó— el vídeo.
   *
   * <p>Va aparte de `borraImagen` porque quien lo monta pregunta UNA sola vez, y lleva el vídeo dentro
   * en vez de emitirse junto a `borraVideo` porque si no serían dos preguntas seguidas para un solo
   * gesto: quien marca cuatro cosas y pulsa «eliminar seleccionadas» espera que le pregunten una.
   */
  readonly borraSeleccion = output<{ imagenes: readonly string[]; video: boolean }>();
  readonly borraVideo = output<void>();
  readonly reordena = output<readonly string[]>();

  protected readonly t = inject(TraduccionService).t;
  private readonly tCon = inject(TraduccionService).tCon;
  protected readonly iconos = {
    play: faPlay,
    papelera: faTrash,
    izquierda: faChevronLeft,
    derecha: faChevronRight,
  };

  /**
   * Vuelve a falso cuando alguien pide otra foto desde fuera: una petición nueva, otra miniatura activa
   * o otra foto de variante. Al salir, el `@if` del reproductor lo desmonta.
   */
  protected readonly enVideo = linkedSignal<readonly [number, number, string | undefined], boolean>({
    source: () => [this.peticionDeFoto(), this.activa(), this.fotoDeVariante()] as const,
    computation: () => false,
  });

  /**
   * Las fotos marcadas para quitar.
   *
   * <p>Se vacía cuando cambian las fotos —`linkedSignal` sobre la entrada—: si no, tras borrar tres
   * quedarían marcados tres identificadores que ya no existen, y la barra seguiría ofreciendo borrar
   * algo que no está.
   */
  protected readonly marcadas = linkedSignal<readonly ImagenDeProducto[], ReadonlySet<string>>({
    source: () => this.fotos(),
    computation: () => new Set<string>(),
  });

  /**
   * ¿Está marcado el vídeo para quitarlo?
   *
   * <p>Va aparte de las fotos porque el vídeo no es una de ellas: no está en la lista de imágenes, se
   * borra con otra llamada y no se puede reordenar. Se desmarca solo cuando el vídeo cambia o
   * desaparece, por lo mismo que la selección de fotos se vacía al cambiar la galería.
   */
  protected readonly videoMarcado = linkedSignal<string | undefined, boolean>({
    source: () => this.urlDelVideo(),
    computation: () => false,
  });

  /** Lo marcado en total: es lo que decide si aparece la barra y lo que dice el recuento. */
  protected readonly cuantasMarcadas = computed(
    () => this.marcadas().size + (this.videoMarcado() ? 1 : 0),
  );

  protected readonly textoDeMarcadas = computed(() =>
    this.tCon('admin.catalog.images.selected', { n: this.cuantasMarcadas() }),
  );

  protected alterna(id: string): void {
    this.marcadas.update((actual) => {
      const copia = new Set(actual);
      if (!copia.delete(id)) {
        copia.add(id);
      }
      return copia;
    });
  }

  protected alternaVideo(): void {
    this.videoMarcado.update((marcado) => !marcado);
  }

  protected limpiaSeleccion(): void {
    this.marcadas.set(new Set<string>());
    this.videoMarcado.set(false);
  }

  protected borraLasMarcadas(): void {
    this.borraSeleccion.emit({ imagenes: [...this.marcadas()], video: this.videoMarcado() });
  }
  /**
   * La foto que se está enseñando DEBAJO mientras la nueva carga.
   *
   * <p>Arranca en nulo para que la primera no tenga nada que fundir: si empezara con un valor, la foto
   * de apertura entraría en transparente y la ficha se abriría en blanco durante medio segundo, que es
   * justo el momento en el que hay que ver el producto.
   */
  protected readonly anterior = signal<string | null>(null);

  /** Al terminar de cargar la nueva, la de abajo se pone al día y el fundido queda hecho. */
  protected fotoCargada(foto: string): void {
    this.anterior.set(foto);
  }

  protected readonly ampliada = signal(false);
  protected readonly arrastrada = signal<number | null>(null);
  private readonly inicioDelGesto = signal<number | null>(null);

  protected readonly cuantas = computed(() => this.fotos().length);

  /** Si hay foto de color sin miniatura propia, esa manda; si no, la activa de la galería. */
  protected readonly principal = computed(
    () => this.fotoDeVariante() ?? this.fotos()[this.activa()]?.direccion,
  );

  protected elige(indice: number): void {
    this.enVideo.set(false);
    this.interactua.emit();
    this.activa.set(indice);
  }

  /** Da la vuelta en los extremos: llegar a la última y no poder seguir es un callejón sin salida. */
  protected pasa(paso: number): void {
    const total = this.cuantas();
    if (total < 2) {
      return;
    }
    this.elige((this.activa() + paso + total) % total);
  }

  /**
   * Deja el vídeo mudo, de verdad.
   *
   * <p>Escribir `muted` en la plantilla NO BASTA, y es la trampa que dejó sonando los vídeos aunque
   * pareciera resuelto: Angular lo pone como ATRIBUTO, y el navegador solo mira ese atributo al crear
   * el elemento. Como la dirección del vídeo llega por enlace, para cuando existe ya es tarde: medido,
   * el atributo estaba puesto y la propiedad valía `false`, con el volumen al máximo.
   *
   * <p>Por eso el silencio se declara por PROPIEDAD —`[muted]="true"`— y además se vuelve a imponer en
   * cuanto el vídeo tiene metadatos, al empezar a reproducir y si alguien toca el volumen. Se pone el
   * volumen a cero de paso: hay navegadores donde quitar el mudo recupera el volumen anterior, y
   * entonces el primer sonido se cuela antes de que este código llegue a reaccionar.
   */
  protected silencia(evento: Event): void {
    const video = evento.target as HTMLVideoElement;
    video.muted = true;
    video.volume = 0;
  }

  protected empiezaGesto(evento: TouchEvent): void {
    this.interactua.emit();
    this.inicioDelGesto.set(evento.touches[0]?.clientX ?? null);
  }

  /** Cuarenta píxeles de umbral: por debajo suele ser un desplazamiento vertical, no un deslizamiento. */
  protected terminaGesto(evento: TouchEvent): void {
    const inicio = this.inicioDelGesto();
    if (inicio === null || this.cuantas() < 2) {
      return;
    }
    const recorrido = (evento.changedTouches[0]?.clientX ?? inicio) - inicio;
    if (Math.abs(recorrido) > 40) {
      this.pasa(recorrido < 0 ? 1 : -1);
    }
    this.inicioDelGesto.set(null);
  }

  protected permiteSoltar(evento: DragEvent): void {
    if (this.puedeEditar()) {
      evento.preventDefault();
    }
  }

  /** Reordenar es de administrador: la primera foto pasa a ser la principal del producto. */
  protected suelta(hasta: number): void {
    const desde = this.arrastrada();
    this.arrastrada.set(null);
    if (desde === null || desde === hasta || !this.puedeEditar()) {
      return;
    }
    const ids = this.fotos().map((foto) => foto.id);
    const [movida] = ids.splice(desde, 1);
    ids.splice(hasta, 0, movida);
    this.reordena.emit(ids);
  }
}
