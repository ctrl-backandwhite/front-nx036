import { PLATFORM_ID, Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SesionActual } from '../auth/sesion-actual';
import { ApiService } from '../http/api.service';
import { PreferenciasService } from './preferencias';
import { VistaDeRegion, decideVista } from '@shared/i18n/vista-de-region';

interface GeoDto {
  country?: string | null;
  currency?: string | null;
}

/**
 * Qué región le toca a quien mira, y su aplicación a las preferencias.
 *
 * <p>La REGLA (ADMIN ve la lista; el resto, su país; el invitado, el de la red) es `decideVista`, pura.
 * Esto la alimenta con la sesión y con `/api/geo`, y APLICA moneda e idioma de la región fija para que
 * una cookie vieja no sobreviva. Vive en `core` y no en un contexto porque el selector es del sistema de
 * diseño y solo ve el núcleo; la sesión que lee ya es del núcleo.
 *
 * <p>`/api/geo` solo se pide en el NAVEGADOR y solo para quien no tiene sesión: el HTML del prerender
 * no puede salir con un país concreto. Si falla, se queda lo que hubiera, sin lista.
 */
@Service()
export class RegionDelComprador {
  private readonly sesion = inject(SesionActual);
  private readonly preferencias = inject(PreferenciasService);
  private readonly api = inject(ApiService);
  private readonly enNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly _geo = signal<{ pais: string | null; moneda: string | null }>({ pais: null, moneda: null });
  private geoPedido = false;

  readonly vista = computed<VistaDeRegion>(() => {
    const datos = this.sesion.datos();
    return decideVista({
      resuelta: this.sesion.resuelta(),
      sesion: datos ? { rol: datos.rol, pais: datos.pais, moneda: datos.moneda ?? null } : null,
      geo: this._geo(),
    });
  });

  constructor() {
    // Pedir el país a la red: solo en el navegador, solo sin sesión, una vez.
    effect(() => {
      if (this.enNavegador && this.sesion.resuelta() && !this.sesion.haySesion() && !this.geoPedido) {
        this.geoPedido = true;
        void this.pideGeo();
      }
    });

    // Aplicar la región fija. Idempotente: solo escribe si difiere, para no reescribir cookies ni
    // despertar lecturas sin motivo.
    effect(() => {
      const vista = this.vista();
      if (vista.tipo !== 'fija') {
        return;
      }
      untracked(() => {
        if (this.preferencias.idioma() !== vista.idioma) {
          this.preferencias.cambiaIdioma(vista.idioma);
        }
        if (vista.moneda && this.preferencias.moneda() !== vista.moneda) {
          this.preferencias.cambiaMoneda(vista.moneda);
        }
      });
    });
  }

  private async pideGeo(): Promise<void> {
    const respuesta = await this.api.get<GeoDto>('/geo');
    if (!respuesta.ok) {
      return;
    }
    const pais = (respuesta.valor?.country ?? '').toUpperCase();
    const moneda = (respuesta.valor?.currency ?? '').toUpperCase();
    this._geo.set({ pais: pais.length === 2 ? pais : null, moneda: /^[A-Z]{3}$/.test(moneda) ? moneda : null });
  }
}
