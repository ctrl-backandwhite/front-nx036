/**
 * La FORMA que tiene la configuración de un entorno.
 *
 * <p>Está escrita como tipo, y no solo como cuatro objetos parecidos, para que añadir una clave obligue
 * a rellenarla en los cuatro. Es el fallo clásico de este patrón: se añade una bandera, se rellena en
 * local y en producción, y se descubre meses después que en preproducción valía `undefined` — que en
 * JavaScript no es un error, es «falso», así que la funcionalidad simplemente no estaba.
 */
export interface Entorno {
  /** Cómo se llama este entorno. Se enseña en diagnósticos y viaja en los avisos de error. */
  readonly nombre: 'local' | 'des' | 'pre' | 'pro';

  /** Si es un entorno real de cara al público. Apaga diagnósticos y ayudas de desarrollo. */
  readonly produccion: boolean;

  /**
   * Raíz del backend, SIN barra final ni el sufijo `/api`.
   *
   * <p>Vacía en todos los entornos desplegados, y no es un descuido: la interfaz y la API se sirven
   * desde el mismo origen —nginx recibe `/api` y lo reenvía—, así que las rutas relativas bastan y
   * además evitan por completo el asunto de las peticiones entre orígenes. Solo habría que rellenarla
   * si algún día se separan en dominios distintos.
   */
  readonly apiBase: string;

  /**
   * La dirección pública de este entorno, absoluta.
   *
   * <p>Hace falta porque las páginas se PRERENDERIZAN: las etiquetas que leen WhatsApp, LinkedIn o un
   * buscador al compartir un enlace —`og:url`, `og:image`, la canónica— tienen que ser absolutas, y al
   * generarlas durante la compilación no hay ningún navegador del que deducir el dominio. Poner aquí el
   * de otro entorno hace que se compartan enlaces a producción desde preproducción, o al revés.
   */
  readonly urlPublica: string;

  /** Dominio desde el que se sirven las fotos de producto. Cambia por entorno. */
  readonly origenDeImagenes: string;

  /**
   * Enseñar el panel de cuentas de ejemplo en la pantalla de acceso.
   *
   * <p>NUNCA en preproducción ni en producción: es una lista de correos de acceso con su papel al lado.
   * En el front anterior estaba protegido por una comprobación doble —modo distinto de producción Y la
   * bandera activada—, y esa cautela se mantiene.
   */
  readonly muestraCuentasDeEjemplo: boolean;

  /** Permitir crear pedidos de ejemplo desde el panel. Solo donde los datos son desechables. */
  readonly permitePedidosDeEjemplo: boolean;

  /**
   * Ofrecer en el catálogo el filtro por el país donde está el producto.
   *
   * <p>Con `false` no se pinta, no se piden sus países y se ignora `?pais=` en la dirección: el catálogo enseña
   * siempre todos los productos. El panel de administración conserva su filtro.
   */
  readonly filtroPorPais: boolean;

  /**
   * La app de Android que se presenta en la portada.
   *
   * <p>Es configuración y no código para que pasar a la ficha definitiva de Google Play sea cambiar un
   * dato. Si cambia una `url`, hay que regenerar su QR con `npm run genera:qr`.
   */
  readonly appAndroid: {
    /** Con `false` el bloque no se pinta, tampoco en el prerenderizado. */
    readonly visible: boolean;
    /** La ficha de Google Play que abre el botón y que codifica el QR. */
    readonly url: string;
    /** Ruta del SVG del QR, dentro de `public/`. */
    readonly qr: string;
  };
}
