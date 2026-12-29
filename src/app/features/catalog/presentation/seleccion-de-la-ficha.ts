import { Injectable, computed, inject, signal } from '@angular/core';
import { PreferenciasService } from '@core/preferences/preferencias';
import {
  ConsultaElPrecioPorCantidad,
  SeleccionACotizar,
} from '../application/use-case/consulta-el-precio-por-cantidad.use-case';
import { claveDeImagen } from '../domain/model/galeria';
import { FichaDeProducto, VarianteDeProducto } from '../domain/model/producto';
import {
  ImpedimentoParaAnadir,
  PrecioDestacado,
  ejeDeTalla,
  ejePrincipal,
  etiquetaDeValor,
  existenciasDe,
  impedimentoParaAnadir,
  minimoDelSelector,
  precioDestacado,
  reajustaAlCambiarDeColor,
  tramoAplicable,
  unidadesQueFaltan,
  varianteQueCasa,
} from '../domain/model/seleccion-de-variante';
import {
  NADA_MARCADO,
  UnidadesPorVariante,
  ajustaALasExistencias,
  completaCon,
  desmarca,
  estadoDeLaSeleccion,
  marca,
  marcadasPorValor,
  totalMarcado,
} from '../domain/model/seleccion-por-variante';

/** Por qué no se puede añadir. Los dos últimos solo existen con pedido mínimo mayor que 1. */
export type ImpedimentoDeLaFicha = ImpedimentoParaAnadir | 'falta-elegir-cantidad' | 'falta-para-el-minimo';

/** Una variante ya marcada, con sus unidades. */
export interface LineaMarcada {
  readonly variante: VarianteDeProducto;
  readonly cantidad: number;
}

/** Una línea lista para meter en la cesta: qué variante y cuántas unidades. */
export interface LineaSeleccionada {
  readonly variante: VarianteDeProducto | undefined;
  readonly cantidad: number;
}

/**
 * Lo que quien mira ha ELEGIDO en la ficha: color, tallas y cantidad, con el precio y los impedimentos
 * ya resueltos.
 *
 * <p>Vive aparte de la pantalla porque la ficha se partió en dos —la pública y el editor del
 * administrador— y las dos miran la misma selección. Las REGLAS no están aquí: están en el dominio,
 * probadas sin Angular. Esto solo guarda lo elegido y las encadena.
 *
 * <p>Se provee EN LA PANTALLA, no en la raíz: cada ficha empieza con su selección en blanco, y una
 * instancia global arrastraría la talla elegida de un producto al siguiente.
 */
@Injectable()
export class SeleccionDeLaFicha {
  private readonly preferencias = inject(PreferenciasService);

  private readonly _ficha = signal<FichaDeProducto | null>(null);
  private readonly _color = signal<string | null>(null);
  private readonly _unidadesPorTalla = signal<Readonly<Record<string, number>>>({});
  private readonly _cantidad = signal(1);
  private readonly _fotoDelColor = signal<string | null>(null);
  /** Lo que ya lleva de este producto en la cesta: el mínimo se cumple sumando, no por tanda. */
  private readonly _yaEnLaCesta = signal(0);
  /** Y de cada variante: esas unidades ya no se pueden volver a pedir. */
  private readonly _enLaCestaPorVariante = signal<UnidadesPorVariante>(NADA_MARCADO);

  /** Solo con pedido mínimo: las unidades de CADA variante, de todos los colores a la vez. */
  private readonly _marcadas = signal<UnidadesPorVariante>(NADA_MARCADO);
  /** El color por su identificador: el rótulo cambia con el idioma y el identificador no. */
  private readonly _idDelColor = signal<string | null>(null);
  /** La última talla tocada: con ella se ofrece «Completar con…». */
  private readonly _tallaTocada = signal<string | null>(null);

  readonly color = this._color.asReadonly();

  /**
   * Si esta ficha se compra MARCANDO variantes hasta llegar al mínimo (29-dic-2026). Con mínimo 1 todo
   * sigue como siempre; sin variantes no hay nada que marcar y basta con la cantidad.
   */
  readonly conMinimo = computed(() => (this._ficha()?.moq ?? 1) > 1 && this.variantes().length > 0);

  /** Las unidades de cada talla DEL COLOR que se está mirando. */
  readonly unidadesPorTalla = computed<Readonly<Record<string, number>>>(() => {
    if (!this.conMinimo()) {
      return this._unidadesPorTalla();
    }
    const marcadas = this._marcadas();
    return Object.fromEntries(
      (this.ejeDeTalla()?.valores ?? []).map((valor) => {
        const talla = this.etiquetaDe(valor);
        const variante = varianteQueCasa(this.variantes(), this._color(), talla);
        return [talla, variante ? (marcadas[variante.id] ?? 0) : 0];
      }),
    );
  });

  /** La cantidad del selector simple: con mínimo, la de la variante que se está mirando. */
  readonly cantidad = computed(() =>
    this.conMinimo() ? (this._marcadas()[this.varianteElegida()?.id ?? ''] ?? 0) : this._cantidad(),
  );

  /** Lo marcado, en el orden en que se fue marcando. */
  readonly lineasMarcadas = computed<readonly LineaMarcada[]>(() =>
    Object.entries(this._marcadas()).flatMap(([id, cantidad]) => {
      const variante = this.variantes().find((v) => v.id === id);
      return variante ? [{ variante, cantidad }] : [];
    }),
  );

  /** Unidades marcadas de cada color, para el número de su muestra. */
  readonly unidadesPorColor = computed(() =>
    marcadasPorValor(
      this._marcadas(),
      this.variantes(),
      (this.ejeDeColor()?.valores ?? []).map((valor) => this.etiquetaDe(valor)),
    ),
  );

  readonly yaEnLaCesta = this._yaEnLaCesta.asReadonly();
  readonly fotoDelColor = this._fotoDelColor.asReadonly();

  /**
   * El eje de color, SIN los valores que no tienen ninguna variante detrás.
   *
   * <p>Los ejes vienen del proveedor y declaran más valores de los que llegaron a existir como SKU. Un
   * caso real: una ficha ofrecía «Negro» y «Blanco» y solo había variante blanca; al abrirla arrancaba
   * en negro, no encontraba variante, y un producto con casi cien mil unidades se anunciaba «sin
   * stock». Ofrecer un color que no se puede comprar no es informar de nada: es perder la venta y
   * hacer creer que el catálogo está vacío.
   *
   * <p>Se compara contra las variantes ACTIVAS: una variante retirada tampoco se puede comprar.
   */
  readonly ejeDeColor = computed(() => {
    const eje = ejePrincipal(this._ficha()?.ejesDeVariante ?? []);
    if (!eje) {
      return eje;
    }
    const conVariante = new Set(
      this.variantes()
        .filter((variante) => variante.activa)
        .flatMap((variante) => Object.values(variante.opciones ?? {})),
    );
    const valores = eje.valores.filter((valor) => conVariante.has(valor.valorZh));
    if (valores.length > 0) {
      return { ...eje, valores };
    }
    // Si NINGUNO casa habiendo variantes, se devuelve el eje entero: es señal de que las claves no
    // cuadran entre ejes y variantes, y quedarse sin selector sería peor que enseñar uno de más.
    //
    // Pero sin NINGUNA variante esa salida de emergencia hacía daño: ofrecía cuatro colores de un
    // producto que no tiene ni un SKU detrás, y quien elegía uno se llevaba al carrito algo que no
    // existe. Sin variantes no hay nada que ofrecer, y el aviso correcto es el de «sin stock».
    return this.variantes().length > 0 ? eje : undefined;
  });
  readonly ejeDeTalla = computed(() => ejeDeTalla(this._ficha()?.ejesDeVariante ?? []));

  /**
   * Las variantes con las existencias que QUEDAN, descontado lo que ya está en la cesta. Con 4 en el almacén y 3 en
   * la cesta se podían marcar otras 4, y el pago rechazaba la línea.
   */
  private readonly variantes = computed<readonly VarianteDeProducto[]>(() => {
    const enLaCesta = this._enLaCestaPorVariante();
    return (this._ficha()?.variantes ?? []).map((variante) => {
      const lleva = enLaCesta[variante.id] ?? 0;
      return lleva > 0
        ? { ...variante, existencias: Math.max(0, variante.existencias - lleva) }
        : variante;
    });
  });

  /** Unidades pedidas en total: la suma de las tallas, o la cantidad del selector simple. */
  readonly unidadesElegidas = computed(() => {
    if (this.conMinimo()) {
      return totalMarcado(this._marcadas());
    }
    return this.ejeDeTalla()
      ? Object.values(this._unidadesPorTalla()).reduce((suma, n) => suma + n, 0)
      : this._cantidad();
  });

  readonly varianteElegida = computed(() => {
    const variantes = this.variantes();
    // Con una sola variante no hay nada que elegir: es esa, y así el precio y el stock son los suyos
    // desde el primer momento.
    if (!this._color() && variantes.length === 1) {
      return variantes[0];
    }
    return varianteQueCasa(variantes, this._color());
  });

  readonly tramoAplicable = computed(() =>
    tramoAplicable(this._ficha()?.tramosDePrecio ?? [], this.unidadesElegidas()),
  );

  /**
   * Lo que hay que cotizar, o nada cuando no hay escalón que aplicar.
   *
   * <p>Solo se pregunta al servidor cuando la cantidad ALCANZA un tramo distinto del primero: por
   * debajo de eso el precio de la variante ya es el bueno y una petición por cada clic en «+» sería
   * ruido. Es nulo también sin ficha y sin unidades.
   */
  private readonly seleccionACotizar = computed<SeleccionACotizar | null>(() => {
    const ficha = this._ficha();
    const unidades = this.unidadesElegidas();
    const tramo = this.tramoAplicable();
    const primero = [...(ficha?.tramosDePrecio ?? [])].sort(
      (a, b) => a.cantidadMinima - b.cantidadMinima,
    )[0];
    if (!ficha || unidades <= 0 || !tramo || !primero || tramo.cantidadMinima === primero.cantidadMinima) {
      return null;
    }
    return {
      idDeProducto: ficha.id,
      idDeVariante: this.varianteElegida()?.id,
      cantidad: unidades,
    };
  });

  /** El importe que de verdad se va a cobrar por esa selección, escrito por el servidor. */
  private readonly precioCotizado = inject(ConsultaElPrecioPorCantidad).para(this.seleccionACotizar);

  /**
   * El precio grande de la ficha.
   *
   * <p>Manda el que DICE EL SERVIDOR para lo que hay elegido, porque el tramo por cantidad se aplica
   * como una proporción sobre el precio de la variante y eso no se puede componer aquí. Hasta el
   * 23-sep-2026 ganaba siempre el precio de la variante y la cantidad no se miraba: con mil unidades
   * en la cesta la ficha seguía anunciando el precio de una.
   *
   * <p>Mientras la cotización viaja —o si falla— se cae al precio de siempre: un importe de más
   * mientras carga se corrige solo, y uno inventado no.
   */
  readonly precioDestacado = computed<PrecioDestacado>(() => {
    const ficha = this._ficha();
    if (!ficha) {
      return { importe: null, divisa: 'USD' };
    }
    const base = precioDestacado(ficha, this.varianteElegida(), this.tramoAplicable());
    const cotizado = this.precioCotizado()?.unitarioFormateado;
    // Que haya cotización significa que la cantidad alcanza un escalón de MAYOREO —es la única razón
    // por la que se pregunta al servidor—, y el mayoreo no se rebaja (regla del titular, 25-sep-2026).
    // Con el importe hay que quitar también el tachado y el porcentaje: si solo se cambiara la cifra, la
    // ficha enseñaría el precio de mayoreo con la etiqueta de una promoción que el pedido no aplica, que
    // es exactamente la contradicción entre lo anunciado y lo cobrado que esta regla viene a cerrar.
    return cotizado
      ? { ...base, formateado: cotizado, anteriorFormateado: undefined, descuentoPorcentaje: undefined }
      : base;
  });

  readonly unidadesQueFaltan = computed(() =>
    unidadesQueFaltan(this._ficha()?.moq ?? 1, this._yaEnLaCesta(), this.unidadesElegidas()),
  );

  readonly minimoDelSelector = computed(() =>
    minimoDelSelector(this._ficha()?.moq ?? 1, this._yaEnLaCesta()),
  );

  /** Si se puede salir de la ficha sin preguntar. Sin pedido mínimo siempre está vacía. */
  readonly estado = computed(() =>
    this.conMinimo()
      ? estadoDeLaSeleccion(this.unidadesElegidas(), this.unidadesQueFaltan())
      : ('vacia' as const),
  );

  /** Con qué variante se ofrece completar: la que se mira, y con tallas la última tocada (o la única). */
  readonly varianteParaCompletar = computed<VarianteDeProducto | undefined>(() => {
    if (!this.conMinimo()) {
      return undefined;
    }
    const conExistencias = (variante: VarianteDeProducto | undefined) =>
      variante && variante.existencias > (this._marcadas()[variante.id] ?? 0) ? variante : undefined;
    if (!this.ejeDeTalla()) {
      return conExistencias(this.varianteElegida());
    }
    const tocada = this._tallaTocada();
    if (tocada) {
      return conExistencias(varianteQueCasa(this.variantes(), this._color(), tocada));
    }
    const servibles = (this.ejeDeTalla()?.valores ?? [])
      .map((valor) => conExistencias(varianteQueCasa(this.variantes(), this._color(), this.etiquetaDe(valor))))
      .filter((variante) => !!variante);
    return servibles.length === 1 ? servibles[0] : undefined;
  });

  readonly impedimento = computed<ImpedimentoDeLaFicha>(() => {
    const eje = this.ejeDeColor();
    if (this.conMinimo()) {
      if (this.estado() === 'vacia') {
        if (eje && eje.valores.length > 0 && !this._color()) {
          return 'falta-elegir-variante';
        }
        return this.ejeDeTalla() ? 'falta-elegir-talla' : 'falta-elegir-cantidad';
      }
      return this.estado() === 'incompleta' ? 'falta-para-el-minimo' : null;
    }
    return impedimentoParaAnadir({
      exigeColor: !!eje && eje.valores.length > 0,
      colorElegido: this._color(),
      tieneEjeDeTalla: !!this.ejeDeTalla(),
      unidadesPorTalla: Object.values(this._unidadesPorTalla()).reduce((s, n) => s + n, 0),
      varianteElegida: this.varianteElegida(),
      unidadesQueFaltan: this.unidadesQueFaltan(),
    });
  });

  /** Las líneas que hay que meter en la cesta con lo elegido ahora mismo. */
  readonly lineasAAnadir = computed<readonly LineaSeleccionada[]>(() => {
    if (this.conMinimo()) {
      return this.lineasMarcadas();
    }
    if (!this.ejeDeTalla()) {
      return [{ variante: this.varianteElegida(), cantidad: this._cantidad() }];
    }
    return Object.entries(this._unidadesPorTalla())
      .filter(([, cantidad]) => cantidad > 0)
      .map(([talla, cantidad]) => ({
        variante: varianteQueCasa(this.variantes(), this._color(), talla),
        cantidad,
      }));
  });

  /** Se pasa como función a la tabla de tallas: el stock es por color Y talla. */
  readonly existenciasDeTalla = (talla: string): number =>
    existenciasDe(this.variantes(), this._color(), talla);

  /**
   * Y su precio, que también depende del color Y la talla: en calzado y ropa la talla grande suele
   * costar más, y el proveedor lo publica fila a fila. Se devuelve la CADENA que compuso el backend,
   * nunca un número formateado aquí: al cambiar de divisa, una ficha ya abierta seguiría enseñando
   * los importes de la anterior.
   */
  readonly precioDeTalla = (talla: string): string | undefined =>
    varianteQueCasa(this.variantes(), this._color(), talla)?.precioFormateado;

  /** Empieza de cero con la ficha recién cargada. */
  /**
   * Cambia los DATOS de la ficha sin tocar lo que haya elegido quien mira.
   *
   * <p>Para los retoques en el sitio: borrar una foto o cambiar un importe reemplaza el objeto de la
   * ficha, y pasar eso por {@link #empieza} borraba el color, las tallas y la cantidad. Quien estaba
   * comprando perdía la selección entera porque un administrador quitó una miniatura.
   */
  actualizaLaFicha(ficha: FichaDeProducto): void {
    this._ficha.set(ficha);
    if (!this.conMinimo()) {
      return;
    }
    this._marcadas.update((marcadas) => ajustaALasExistencias(marcadas, this.variantes()));
    // Con otro idioma los rótulos son otros: el color se busca por su identificador. La talla tocada solo
    // sirve para ofrecer «Completar», así que se olvida y ya se volverá a tocar.
    const valor = this.ejeDeColor()?.valores.find((v) => v.id === this._idDelColor());
    const etiqueta = valor ? this.etiquetaDe(valor) : null;
    if (etiqueta !== this._color()) {
      this._color.set(etiqueta);
      this._tallaTocada.set(null);
    }
  }

  empieza(ficha: FichaDeProducto | null): void {
    this._ficha.set(ficha);
    this.vaciaLaEleccion();
    this.fijaLoQueYaLleva(0);
    // Con mínimo y variantes se empieza SIN nada marcado: mirar una ficha y salir es libre. Esta cantidad solo
    // cuenta en lo demás, y ahí propone el mínimo.
    this._cantidad.set(Math.max(1, ficha?.moq ?? 1));
  }

  eligeColor(etiqueta: string): void {
    this._color.set(etiqueta);
    this._idDelColor.set(
      this.ejeDeColor()?.valores.find((valor) => this.etiquetaDe(valor) === etiqueta)?.id ?? null,
    );
    this._unidadesPorTalla.update((unidades) =>
      reajustaAlCambiarDeColor(unidades, this.variantes(), etiqueta),
    );
  }

  fijaFotoDelColor(direccion: string): void {
    this._fotoDelColor.set(direccion);
  }

  olvidaLaFotoDelColor(): void {
    this._fotoDelColor.set(null);
  }

  /**
   * El color al que pertenece una foto de la galería, si es la de UNO solo.
   *
   * <p>La galería mezcla fotos del producto con la de cada color, y quien ve la camiseta negra y la
   * pulsa da por hecho que ha elegido la negra. Sin esto se quedaba el color anterior y «Añadir»
   * metía en la cesta otro (18-dic-2026: dos blancas en vez de una blanca y una negra).
   *
   * <p>Se compara con la misma clave que usa la galería para casar fotos (`claveDeImagen`): el
   * proveedor sirve la misma foto con otro tamaño para la muestra. Una foto que comparten dos colores,
   * o que es del producto, no dice nada: entonces se respeta lo que hubiera elegido.
   */
  colorDeLaFoto(direccion: string | undefined): string | undefined {
    if (!direccion) {
      return undefined;
    }
    const clave = claveDeImagen(direccion);
    const suyos = (this.ejeDeColor()?.valores ?? []).filter(
      (valor) => !!valor.imagen && claveDeImagen(valor.imagen) === clave,
    );
    return suyos.length === 1 ? this.etiquetaDe(suyos[0]) : undefined;
  }

  fijaUnidadesDeTalla(talla: string, cantidad: number): void {
    if (this.conMinimo()) {
      this._tallaTocada.set(talla);
      this.fijaVariante(varianteQueCasa(this.variantes(), this._color(), talla), cantidad);
      return;
    }
    const permitido = Math.max(0, Math.min(this.existenciasDeTalla(talla), cantidad));
    this._unidadesPorTalla.update((unidades) => ({ ...unidades, [talla]: permitido }));
  }

  /** Con mínimo, las unidades de la variante que se mira (cero la quita). Sin él, nunca menos de 1. */
  fijaCantidad(cantidad: number): void {
    if (this.conMinimo()) {
      this.fijaVariante(this.varianteElegida(), cantidad);
      return;
    }
    this._cantidad.set(Math.max(1, cantidad));
  }

  /** Cambia las unidades de una variante ya marcada, sea o no del color que se está mirando. */
  fijaVariante(variante: VarianteDeProducto | undefined, cantidad: number): void {
    if (variante) {
      this._marcadas.update((marcadas) => marca(marcadas, variante, cantidad));
    }
  }

  completa(): void {
    const variante = this.varianteParaCompletar();
    if (variante) {
      this._marcadas.update((marcadas) => completaCon(marcadas, variante, this.unidadesQueFaltan()));
    }
  }

  deseleccionaTodo(): void {
    this._marcadas.set(NADA_MARCADO);
  }

  /** Quita de lo elegido lo que la cesta ya ha aceptado; lo rechazado se queda a la vista. */
  retira(variantes: readonly string[]): void {
    this._marcadas.update((marcadas) => desmarca(marcadas, variantes));
    this._unidadesPorTalla.update((unidades) =>
      Object.fromEntries(
        Object.entries(unidades).filter(
          ([talla]) =>
            !variantes.includes(varianteQueCasa(this.variantes(), this._color(), talla)?.id ?? ''),
        ),
      ),
    );
  }

  /** Lo que ya lleva de este producto en la cesta: en total, para el mínimo, y por variante, para el tope. */
  fijaLoQueYaLleva(unidades: number, porVariante: UnidadesPorVariante = NADA_MARCADO): void {
    this._yaEnLaCesta.set(unidades);
    this._enLaCestaPorVariante.set(porVariante);
  }

  /**
   * Tras añadir se vuelve a empezar, como al abrir la ficha: sin tallas, sin unidades y sin el color que se había
   * elegido (30-dic-2026, petición del titular). El selector vuelve entonces a proponer el primero, como al abrir.
   */
  restablece(): void {
    this.vaciaLaEleccion();
    this._cantidad.set(this.minimoDelSelector());
  }

  private vaciaLaEleccion(): void {
    this._color.set(null);
    this._idDelColor.set(null);
    this._tallaTocada.set(null);
    this._marcadas.set(NADA_MARCADO);
    this._unidadesPorTalla.set({});
    this._fotoDelColor.set(null);
  }

  /** El rótulo de un valor de eje en el idioma activo. La pantalla no debe resolverlo por su cuenta. */
  etiquetaDe(valor: Parameters<typeof etiquetaDeValor>[0]): string {
    return etiquetaDeValor(valor, this.preferencias.idioma());
  }
}
