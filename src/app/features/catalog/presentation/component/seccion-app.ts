import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faGooglePlay } from '@fortawesome/free-brands-svg-icons';
import {
  faBell,
  faCartShopping,
  faHeart,
  faMobileScreenButton,
} from '@fortawesome/free-solid-svg-icons';
import { APP_CONFIG } from '@core/config/app-config';
import { TraduccionService } from '@core/i18n/traduccion.service';

/**
 * La app de Android en la portada: por qué tenerla, el enlace a Google Play y su QR.
 *
 * <p>El QR se esconde en el móvil porque nadie puede escanear su propia pantalla; allí queda el botón.
 * Es un SVG estático generado al construir ({@code npm run genera:qr}), así que la página no lleva
 * ninguna librería para pintarlo. Va sobre una caja blanca propia para que también se lea en el tema
 * oscuro.
 *
 * <p>Quien decide si el bloque existe es la portada, con {@code appAndroid.visible}: así, apagado, no
 * hay hueco, ni HTML prerenderizado, ni descarga de este fragmento.
 */
@Component({
  selector: 'nx-seccion-app',
  // Un componente propio nace inline e ignora los márgenes del contenedor con space-y.
  host: { class: 'block' },
  imports: [FaIconComponent],
  template: `
    <section class="card card-border bg-base-100">
      <div class="card-body p-5 md:p-10 md:flex-row md:items-center md:justify-between gap-6 md:gap-12">
        <div class="max-w-xl">
          <h2 class="flex items-center gap-3 text-xl md:text-2xl font-medium tracking-tight">
            <fa-icon [icon]="iconos.movil" class="text-primary" />
            {{ t('home.app.title') }}
          </h2>
          <p class="mt-2 text-[14px] leading-relaxed">{{ t('home.app.body') }}</p>

          <ul class="mt-4 space-y-2 text-[14px]">
            @for (ventaja of ventajas; track ventaja.clave) {
              <li class="flex items-start gap-3">
                <fa-icon [icon]="ventaja.icono" [fixedWidth]="true" class="mt-0.5 text-primary" />
                <span>{{ t(ventaja.clave) }}</span>
              </li>
            }
          </ul>

          <a
            class="btn btn-primary w-full md:w-auto mt-6"
            [href]="app.url"
            target="_blank"
            rel="noopener"
          >
            <fa-icon [icon]="iconos.play" />
            {{ t('home.app.cta') }}
          </a>
        </div>

        <figure class="hidden md:block shrink-0 text-center">
          <div class="rounded-box border border-base-300 bg-white p-2">
            <img
              class="w-40 h-40"
              width="160"
              height="160"
              loading="lazy"
              [src]="app.qr"
              [alt]="t('home.app.qr_alt')"
            />
          </div>
          <figcaption class="mt-2 text-[13px]">{{ t('home.app.qr_caption') }}</figcaption>
        </figure>
      </div>
    </section>
  `,
})
export class SeccionApp {
  protected readonly app = inject(APP_CONFIG).appAndroid;
  protected readonly t = inject(TraduccionService).t;

  protected readonly iconos = { movil: faMobileScreenButton, play: faGooglePlay };
  /* Solo lo que la app hace hoy: avisos push del pedido y de novedades, compra y cuenta compartida. */
  protected readonly ventajas = [
    { icono: faBell, clave: 'home.app.benefit_alerts' },
    { icono: faCartShopping, clave: 'home.app.benefit_buy' },
    { icono: faHeart, clave: 'home.app.benefit_favorites' },
  ];
}
