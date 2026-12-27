import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  MatPaginatorIntl,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../../core/api.service';
import { paginadorEspanol } from '../../core/paginator-es';
import { Comprobante, Filtros, Resumen } from '../../core/models';

Chart.register(...registerables);

@Component({
  selector: 'app-panel',
  standalone: true,
  providers: [{ provide: MatPaginatorIntl, useFactory: paginadorEspanol }],
  imports: [
    CommonModule,
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatTooltipModule,
  ],
  template: `
    <h1 class="pagina-titulo">Panel de gastos</h1>
    <p class="pagina-sub">Busca por RUC, proveedor o fecha. Revisa tus totales y descarga el Excel.</p>

    <div class="tarjeta" style="margin-bottom:20px">
      <form [formGroup]="filtros" (ngSubmit)="buscar()" class="fila">
        <mat-form-field appearance="outline" class="campo" style="flex:2 1 260px">
          <mat-label>Buscar comprobantes</mat-label>
          <input matInput formControlName="q" placeholder="RUC, proveedor o número" />
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" class="campo">
          <mat-label>Desde</mat-label>
          <input matInput type="date" formControlName="desde" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="campo">
          <mat-label>Hasta</mat-label>
          <input matInput type="date" formControlName="hasta" />
        </mat-form-field>

        <div class="fila" style="align-items:center;padding-bottom:18px">
          <button mat-flat-button type="submit">
            <mat-icon>search</mat-icon> Buscar
          </button>
          <button mat-stroked-button type="button" (click)="limpiar()">Limpiar</button>
          <button
            mat-stroked-button
            type="button"
            (click)="exportar()"
            [disabled]="exportando() || total() === 0"
          >
            <mat-icon>download</mat-icon> Excel
          </button>
        </div>
      </form>
    </div>

    @if (cargando()) {
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
    }

    <div class="cuadricula-kpi">
      <div class="tarjeta kpi">
        <div class="etiqueta">Total gastado</div>
        <div class="valor">S/ {{ resumen()?.totales?.total | number: '1.2-2' }}</div>
        <div class="nota">{{ total() }} comprobantes</div>
      </div>
      <div class="tarjeta kpi">
        <div class="etiqueta">IGV</div>
        <div class="valor">S/ {{ resumen()?.totales?.igv | number: '1.2-2' }}</div>
        <div class="nota">18% de la base imponible</div>
      </div>
      <div class="tarjeta kpi">
        <div class="etiqueta">Base imponible</div>
        <div class="valor">S/ {{ resumen()?.totales?.subtotal | number: '1.2-2' }}</div>
        <div class="nota">Sin IGV</div>
      </div>
      <div class="tarjeta kpi">
        <div class="etiqueta">Proveedor principal</div>
        <div class="valor" style="font-size:18px">
          {{ resumen()?.topProveedores?.[0]?.proveedor || '—' }}
        </div>
        <div class="nota">
          {{ resumen()?.topProveedores?.[0]?.ruc || 'Sin datos' }}
        </div>
      </div>
    </div>

    <div class="rejilla-doble" style="margin-bottom:20px">
      <div class="tarjeta">
        <h3 style="margin-top:0">Gastos por mes</h3>
        <div class="grafico-caja">
          <canvas #grafico></canvas>
        </div>
      </div>

      <div class="tarjeta">
        <h3 style="margin-top:0">Top proveedores</h3>
        @if (resumen()?.topProveedores?.length) {
          <div class="tabla-scroll">
            <table class="tabla">
              <thead>
                <tr>
                  <th>Proveedor</th>
                  <th class="cifra">Total</th>
                </tr>
              </thead>
              <tbody>
                @for (p of resumen()!.topProveedores; track p.ruc + p.proveedor) {
                  <tr>
                    <td>
                      <div>{{ p.proveedor || 'Sin nombre' }}</div>
                      <div style="color:#75809a;font-size:11px">{{ p.ruc }}</div>
                    </td>
                    <td class="cifra">
                      S/ {{ p.total | number: '1.2-2' }}
                      <div style="color:#75809a;font-size:11px">{{ p.lineas }} doc.</div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <div class="vacio">Todavía no hay gastos para mostrar.</div>
        }
      </div>
    </div>

    <div class="tarjeta">
      <h3 style="margin-top:0">Comprobantes</h3>

      <div class="tabla-scroll">
        <table class="tabla">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Serie / Número</th>
              <th>RUC</th>
              <th>Proveedor</th>
              <th class="cifra">IGV</th>
              <th class="cifra">Total</th>
              <th>Archivo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (c of lista(); track c._id) {
              <tr>
                <td>{{ c.fecha | date: 'dd/MM/yyyy' }}</td>
                <td>{{ c.tipo }}</td>
                <td>{{ c.serie }}-{{ c.numero }}</td>
                <td>{{ c.ruc }}</td>
                <td>{{ c.proveedor }}</td>
                <td class="cifra">{{ c.igv | number: '1.2-2' }}</td>
                <td class="cifra">{{ c.total | number: '1.2-2' }}</td>
                <td>
                  @if (c.archivoUrl) {
                    <a mat-icon-button [href]="c.archivoUrl" target="_blank" rel="noopener" matTooltip="Ver archivo">
                      <mat-icon>description</mat-icon>
                    </a>
                  } @else {
                    —
                  }
                </td>
                <td>
                  <button mat-icon-button (click)="eliminar(c)" matTooltip="Eliminar">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="9" class="vacio">
                  No hay comprobantes. Sube uno en "Subir comprobante".
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <mat-paginator
        [length]="total()"
        [pageIndex]="pageIndex"
        [pageSize]="pageSize"
        [pageSizeOptions]="[5, 10, 25, 50]"
        (page)="cambiarPagina($event)"
      ></mat-paginator>
    </div>
  `,
})
export class PanelComponent implements AfterViewInit, OnDestroy {
  @ViewChild('grafico') grafico!: ElementRef<HTMLCanvasElement>;

  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);

  readonly cargando = signal(true);
  readonly exportando = signal(false);
  readonly lista = signal<Comprobante[]>([]);
  readonly resumen = signal<Resumen | null>(null);
  readonly total = signal(0);

  pageSize = 10;
  pageIndex = 0;

  private chart?: Chart;

  readonly filtros = this.fb.nonNullable.group({
    q: [''],
    desde: [''],
    hasta: [''],
  });

  ngAfterViewInit() {
    this.cargar();
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }

  buscar() {
    this.pageIndex = 0;
    this.cargar();
  }

  limpiar() {
    this.filtros.reset({ q: '', desde: '', hasta: '' });
    this.buscar();
  }

  cambiarPagina(evento: PageEvent) {
    this.pageIndex = evento.pageIndex;
    this.pageSize = evento.pageSize;
    this.cargar();
  }

  private filtrosActuales(): Filtros {
    const { q, desde, hasta } = this.filtros.getRawValue();
    return {
      q: q?.trim() || undefined,
      desde: desde || undefined,
      hasta: hasta || undefined,
    };
  }

  cargar() {
    this.cargando.set(true);
    const filtros = this.filtrosActuales();

    this.api
      .listar({ ...filtros, page: this.pageIndex + 1, limit: this.pageSize })
      .subscribe({
        next: (res) => {
          this.lista.set(res.items);
          this.total.set(res.total);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.snack.open(this.mensaje(err), 'Cerrar', { duration: 5000 });
        },
      });

    this.api.resumen(filtros).subscribe({
      next: (res) => {
        this.resumen.set(res);
        this.pintarGrafico(res);
      },
      error: () => this.pintarGrafico(null),
    });
  }

  exportar() {
    this.exportando.set(true);
    this.api.exportar(this.filtrosActuales()).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `comprobantes-${new Date().toISOString().slice(0, 10)}.xlsx`;
        enlace.click();
        URL.revokeObjectURL(url);
        this.exportando.set(false);
        this.snack.open('Excel descargado', 'OK', { duration: 3000 });
      },
      error: (err) => {
        this.exportando.set(false);
        this.snack.open(this.mensaje(err), 'Cerrar', { duration: 5000 });
      },
    });
  }

  eliminar(comprobante: Comprobante) {
    const ok = window.confirm(
      `¿Eliminar el comprobante ${comprobante.serie}-${comprobante.numero} de ${comprobante.proveedor}?`,
    );
    if (!ok) return;

    this.api.eliminar(comprobante._id).subscribe({
      next: () => {
        this.snack.open('Comprobante eliminado', 'OK', { duration: 2500 });
        this.cargar();
      },
      error: (err) =>
        this.snack.open(this.mensaje(err), 'Cerrar', { duration: 5000 }),
    });
  }

  private pintarGrafico(res: Resumen | null) {
    const canvas = this.grafico?.nativeElement;
    if (!canvas) return;

    this.chart?.destroy();
    const meses = res?.porMes ?? [];

    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: meses.map((m) => m.etiqueta),
        datasets: [
          {
            label: 'Total (S/)',
            data: meses.map((m) => m.total),
            backgroundColor: '#2c5299',
            borderRadius: 6,
            maxBarThickness: 46,
          },
          {
            label: 'IGV (S/)',
            data: meses.map((m) => m.igv),
            type: 'line' as any,
            borderColor: '#e07b39',
            backgroundColor: '#e07b39',
            borderWidth: 2,
            tension: 0.35,
            pointRadius: 3,
          } as any,
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: S/ ${Number(ctx.raw).toFixed(2)}`,
            },
          },
        },
        scales: {
          y: { beginAtZero: true, ticks: { callback: (v) => `S/ ${v}` } },
        },
      },
    });
  }

  private mensaje(err: any): string {
    const mensaje = err?.error?.message;
    if (Array.isArray(mensaje)) return mensaje.join('. ');
    if (typeof mensaje === 'string') return mensaje;
    if (err?.status === 0) return 'No se pudo conectar con la API.';
    return 'Ocurrió un error al cargar los datos.';
  }
}
