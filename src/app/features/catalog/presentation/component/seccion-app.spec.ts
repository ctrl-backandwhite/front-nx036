import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { beforeEach, describe, expect, it } from 'vitest';
import { APP_CONFIG } from '@core/config/app-config';
import { TraduccionService, buscaTexto } from '@core/i18n/traduccion.service';
import de from '@shared/i18n/dictionary/de';
import en from '@shared/i18n/dictionary/en';
import es from '@shared/i18n/dictionary/es';
import fr from '@shared/i18n/dictionary/fr';
import italiano from '@shared/i18n/dictionary/it';
import nl from '@shared/i18n/dictionary/nl';
import pt from '@shared/i18n/dictionary/pt';
import zh from '@shared/i18n/dictionary/zh';
import { SeccionApp } from './seccion-app';

const URL_DE_PRUEBA = 'https://play.google.com/apps/testing/com.nx036.app';

/** El bloque de la portada que presenta la app de Android. */
describe('SeccionApp', () => {
  beforeEach(() => {
    document.cookie = 'nx036-locale=es';
  });

  const monta = () =>
    render(SeccionApp, {
      providers: [
        {
          provide: APP_CONFIG,
          useValue: {
            appAndroid: { visible: true, url: URL_DE_PRUEBA, qr: '/app/qr-play-pruebas.svg' },
          },
        },
      ],
    });

  it('el botón abre Google Play en una pestaña nueva y sin ceder la ventana', async () => {
    await monta();
    const t = TestBed.inject(TraduccionService).t;

    const enlace = screen.getByRole('link', { name: t('home.app.cta') });
    expect(enlace).toHaveAttribute('href', URL_DE_PRUEBA);
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('rel', 'noopener');
  });

  /** En el móvil no se puede escanear la propia pantalla: allí queda solo el botón. */
  it('el QR se esconde en el móvil y dice a dónde lleva', async () => {
    await monta();
    const t = TestBed.inject(TraduccionService).t;

    const qr = screen.getByRole('img', { name: t('home.app.qr_alt') });
    expect(qr).toHaveAttribute('src', '/app/qr-play-pruebas.svg');
    expect(qr.closest('figure')).toHaveClass('hidden', 'md:block');
    expect(t('home.app.qr_alt')).toContain('Google Play');
  });

  it('no enseña ninguna clave sin traducir', async () => {
    const vista = await monta();

    expect(vista.container.textContent).not.toContain('home.app.');
  });

  it('los ocho idiomas tienen todos sus textos', () => {
    const claves = Object.keys(es).filter((clave) => clave.startsWith('home.app.'));
    expect(claves).toHaveLength(8);

    for (const diccionario of [es, en, pt, fr, italiano, de, nl, zh]) {
      for (const clave of claves) {
        expect(buscaTexto(diccionario, {}, clave)).not.toBe(clave);
      }
    }
  });
});
