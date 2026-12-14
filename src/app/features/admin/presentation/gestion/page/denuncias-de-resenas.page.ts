import { Component, inject, signal } from '@angular/core';
import { FormatoDeFecha } from '@core/i18n/formato-de-fecha';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faEyeSlash, faFlag } from '@fortawesome/free-solid-svg-icons';
import { TraduccionService } from '@core/i18n/traduccion.service';
import { DialogoStore } from '@ds/component/dialogo/dialogo.store';
import {
  AccionSobreDenuncia, DenunciaDeResena, ESTADOS_DE_DENUNCIA, MOTIVOS_DE_DENUNCIA, admiteResolucion,
} from '../../../domain/gestion/model/denuncias';
import { paginaVacia } from '../../../domain/gestion/model/pagina';
import {
  BuscaDenuncias, ResuelveDenuncia,
} from '../../../application/gestion/use-case/denuncias.use-case';
import { Paginacion } from '../component/paginacion';

const TAMANO = 20;
const SILUETAS = [0, 1, 2];

/**
 * La bandeja de denuncias de reseñas: quien modera ve lo que los compradores han marcado y decide.
 *
 * <p>Paginada y filtrada por estado EN EL SERVIDOR: el filtro por estado vuelve a la primera página,
 * porque quedarse en la tercera de otro estado enseñaría una lista vacía sin motivo. Por defecto
 * se ven las ABIERTAS, que es lo que hay que atender.
 *
 * <p>Ocultar una reseña pide confirmación: dejarla fuera de la ficha es visible para quien la escribió.
 * Descartar la denuncia no la pide, porque no cambia nada de lo publicado.
 *
 * <p>MOBILE FIRST: una columna de tarjetas; los dos botones apilados en pantalla estrecha y en fila desde
 * `sm`.
 */
@Component({
  selector: 'nx-denuncias-de-resenas',
  imports: [FaIconComponent, Paginacion],
  template: `
    <div class="space-y-5">
      <header class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="flex items-center gap-2">
            <fa-icon [icon]="iconos.bandera" class="text-brand-600" /> {{ t('admin.review_reports.title') }}
          </h1>
          <p class="text-sm text-ink-500 mt-1">{{ t('admin.review_reports.subtitle') }}</p>
        </div>
        <select class="input h-9 text-[13px]" (change)="filtra($event)"
                [attr.aria-label]="t('filters.status')">
          @for (candidato of estados; track candidato) {
            <option [value]="candidato" [selected]="candidato === estado()">
              {{ t('admin.review_reports.status.' + candidato) }}
            </option>
          }
        </select>
      </header>

      @if (cargando()) {
        <div class="space-y-2">
          @for (silueta of siluetas; track silueta) {
            <div class="skeleton h-28 w-full rounded-box"></div>
          }
        </div>
      } @else if (denuncias().length === 0) {
        <div class="card p-10 text-center text-ink-500">
          <fa-icon [icon]="iconos.bandera" class="text-3xl text-ink-300 mb-2" />
          <p>{{ t('admin.review_reports.empty') }}</p>
        </div>
      } @else {
        <div class="space-y-3">
          @for (denuncia of denuncias(); track denuncia.id) {
            <article class="card p-4 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="badge bg-amber-100 text-amber-700">{{ motivo(denuncia) }}</span>
                @if (denuncia.numeroDeDenuncias > 1) {
                  <span class="badge bg-brand-50 text-brand-700">
                    {{ cuenta(denuncia) }}
                  </span>
                }
                <span class="text-[11px] text-ink-400 ml-auto">{{ fecha(denuncia) }}</span>
              </div>
              <div class="text-[13px] text-ink-500">{{ denuncia.producto }}</div>
              <blockquote class="text-[14px] text-ink-700 border-l-2 border-ink-200 pl-3">
                {{ denuncia.textoDeLaResena }}
                <footer class="text-[12px] text-ink-500 mt-1">{{ autor(denuncia) }}</footer>
              </blockquote>
              @if (denuncia.comentario) {
                <p class="text-[13px] text-ink-600">
                  <strong>{{ t('admin.review_reports.comment') }}:</strong> {{ denuncia.comentario }}
                </p>
              }
              @if (admiteResolucion(denuncia)) {
                <div class="flex flex-col gap-2 pt-2 sm:flex-row">
                  <button type="button" class="btn btn-error btn-sm min-h-11 sm:min-h-0"
                          [disabled]="resolviendo()" (click)="resuelve(denuncia, 'HIDE_REVIEW')">
                    <fa-icon [icon]="iconos.ocultar" /> {{ t('admin.review_reports.hide') }}
                  </button>
                  <button type="button" class="btn btn-outline btn-sm min-h-11 sm:min-h-0"
                          [disabled]="resolviendo()" (click)="resuelve(denuncia, 'DISMISS')">
                    <fa-icon [icon]="iconos.descartar" /> {{ t('admin.review_reports.dismiss') }}
                  </button>
                </div>
              }
            </article>
          }
        </div>
        <nx-paginacion [pagina]="pagina()" [paginas]="paginas()" (cambia)="vasALaPagina($event)" />
      }
    </div>
  `,
})
export class DenunciasDeResenasPage {
  private readonly fechas = inject(FormatoDeFecha);
  private readonly traduccion = inject(TraduccionService);
  protected readonly t = this.traduccion.t;
  private readonly dialogo = inject(DialogoStore);
  private readonly busca = inject(BuscaDenuncias);
  private readonly resolucion = inject(ResuelveDenuncia);

  protected readonly iconos = { bandera: faFlag, ocultar: faEyeSlash, descartar: faBan };
  protected readonly estados = ESTADOS_DE_DENUNCIA;
  protected readonly siluetas = SILUETAS;
  protected readonly admiteResolucion = admiteResolucion;

  protected readonly denuncias = signal<readonly DenunciaDeResena[]>([]);
  protected readonly cargando = signal(true);
  protected readonly resolviendo = signal(false);
  protected readonly estado = signal<string>('OPEN');
  protected readonly pagina = signal(0);
  protected readonly paginas = signal(1);

  constructor() {
    void this.carga();
  }

  /** Un motivo que el panel no conoce se enseña tal cual en vez de como una clave cruda. */
  protected motivo(denuncia: DenunciaDeResena): string {
    return (MOTIVOS_DE_DENUNCIA as readonly string[]).includes(denuncia.motivo)
      ? this.t('admin.review_reports.reason.' + denuncia.motivo)
      : denuncia.motivo;
  }

  protected cuenta(denuncia: DenunciaDeResena): string {
    return this.traduccion.tCon('admin.review_reports.count', { n: denuncia.numeroDeDenuncias });
  }

  protected autor(denuncia: DenunciaDeResena): string {
    return this.traduccion.tCon('admin.review_reports.review_by', { a: denuncia.autorDeLaResena });
  }

  protected fecha(denuncia: DenunciaDeResena): string {
    return this.fechas.fechaYHora(denuncia.creadaEl);
  }

  protected filtra(evento: Event): void {
    this.estado.set((evento.target as HTMLSelectElement).value);
    this.pagina.set(0);
    void this.carga();
  }

  protected vasALaPagina(destino: number): void {
    this.pagina.set(destino);
    void this.carga();
  }

  protected async resuelve(denuncia: DenunciaDeResena, accion: AccionSobreDenuncia): Promise<void> {
    if (accion === 'HIDE_REVIEW' && !(await this.dialogo.confirma(this.t('admin.review_reports.hide_confirm')))) {
      return;
    }
    this.resolviendo.set(true);
    const resultado = await this.resolucion.ejecuta(denuncia.id, accion);
    this.resolviendo.set(false);
    if (!resultado.ok) {
      await this.dialogo.alerta(resultado.error.mensaje || this.t('admin.review_reports.error'), undefined, 'error');
      return;
    }
    await this.carga();
  }

  private async carga(): Promise<void> {
    this.cargando.set(true);
    const resultado = await this.busca.ejecuta(this.estado() || undefined, this.pagina(), TAMANO);
    this.cargando.set(false);
    const pagina = resultado.ok ? resultado.valor : paginaVacia<DenunciaDeResena>();
    this.denuncias.set(pagina.elementos);
    this.paginas.set(pagina.paginas);
    // Si tras resolver la última de una página desaparece esa página, se retrocede una.
    if (resultado.ok && pagina.elementos.length === 0 && this.pagina() > 0) {
      this.pagina.set(this.pagina() - 1);
      void this.carga();
    }
  }
}
