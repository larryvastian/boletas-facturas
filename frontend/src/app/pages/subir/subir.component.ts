import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Extraccion } from '../../core/models';

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_MB = 15;

@Component({
  selector: 'app-subir',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule,
  ],
  template: `
    <h1 class="pagina-titulo">Subir comprobante</h1>
    <p class="pagina-sub">
      Sube una foto o un PDF. La IA completa los datos. Revísalos y confirma.
    </p>

    <div class="rejilla-doble">
      <section class="tarjeta">
        <h3 style="margin-top:0">1. Archivo</h3>

        <div class="zona-archivo">
          <mat-icon>cloud_upload</mat-icon>
          <p>JPG, PNG, WEBP o PDF. Máximo {{ maxMb }} MB.</p>
          <button mat-flat-button type="button" (click)="archivoInput.click()" [disabled]="cargando()">
            Elegir archivo
          </button>
          <input
            #archivoInput
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            hidden
            (change)="alSeleccionar($event)"
          />
          @if (nombreArchivo()) {
            <p style="margin-bottom:0"><strong>{{ nombreArchivo() }}</strong></p>
          }
        </div>

        @if (cargando()) {
          <div class="cargando">
            <mat-progress-bar mode="indeterminate" style="flex:1"></mat-progress-bar>
            <span>La IA está leyendo el comprobante…</span>
          </div>
        }

        @if (error()) {
          <div class="error">{{ error() }}</div>
        }

        @if (vistaPrevia()) {
          <img class="vista-previa" [src]="vistaPrevia()" alt="Vista previa del comprobante" />
        }

        @if (extraccion(); as ext) {
          <p style="margin:14px 0 0">
            <a mat-stroked-button [href]="ext.archivoUrl" target="_blank" rel="noopener">
              <mat-icon>open_in_new</mat-icon> Ver archivo guardado
            </a>
          </p>
        }

        @if (items().length) {
          <h4>Detalle leído</h4>
          <div class="tabla-scroll">
            <table class="tabla">
              <thead>
                <tr>
                  <th>Descripción</th>
                  <th class="cifra">Cant.</th>
                  <th class="cifra">P. unit.</th>
                  <th class="cifra">Total</th>
                </tr>
              </thead>
              <tbody>
                @for (item of items(); track $index) {
                  <tr>
                    <td>{{ item.descripcion }}</td>
                    <td class="cifra">{{ item.cantidad }}</td>
                    <td class="cifra">{{ item.precioUnitario | number: '1.2-2' }}</td>
                    <td class="cifra">{{ item.total | number: '1.2-2' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <section class="tarjeta">
        <h3 style="margin-top:0">2. Datos del comprobante</h3>

        <form [formGroup]="form" (ngSubmit)="confirmar()">
          <div class="formulario">
            <mat-form-field appearance="outline">
              <mat-label>Tipo</mat-label>
              <mat-select formControlName="tipo">
                <mat-option value="BOLETA">Boleta</mat-option>
                <mat-option value="FACTURA">Factura</mat-option>
                <mat-option value="OTRO">Otro</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Serie</mat-label>
              <input matInput formControlName="serie" placeholder="F001" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Número</mat-label>
              <input matInput formControlName="numero" placeholder="00001234" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>RUC del proveedor</mat-label>
              <input matInput formControlName="ruc" maxlength="11" placeholder="20123456789" />
            </mat-form-field>

            <mat-form-field appearance="outline" style="grid-column: 1 / -1">
              <mat-label>Proveedor</mat-label>
              <input matInput formControlName="proveedor" placeholder="Razón social" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Fecha</mat-label>
              <input matInput type="date" formControlName="fecha" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Moneda</mat-label>
              <mat-select formControlName="moneda">
                <mat-option value="PEN">Soles (PEN)</mat-option>
                <mat-option value="USD">Dólares (USD)</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Base imponible</mat-label>
              <input matInput type="number" step="0.01" formControlName="subtotal" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>IGV</mat-label>
              <input matInput type="number" step="0.01" formControlName="igv" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Total</mat-label>
              <input matInput type="number" step="0.01" formControlName="total" />
            </mat-form-field>

            <mat-form-field appearance="outline" style="grid-column: 1 / -1">
              <mat-label>Notas</mat-label>
              <input matInput formControlName="notas" placeholder="Opcional" />
            </mat-form-field>
          </div>

          @if (errorGuardar()) {
            <div class="error">{{ errorGuardar() }}</div>
          }

          <div class="fila" style="margin-top:8px">
            <button mat-stroked-button type="button" (click)="recalcular()" [disabled]="guardando()">
              <mat-icon>calculate</mat-icon> Recalcular IGV (18%)
            </button>
            <button
              mat-flat-button
              type="submit"
              [disabled]="guardando() || !extraccion() || form.invalid"
            >
              <mat-icon>check_circle</mat-icon> Confirmar y guardar
            </button>
          </div>
          @if (!extraccion()) {
            <p style="color:#75809a;font-size:12px;margin-top:10px">
              Primero sube un archivo para que la IA complete el formulario.
            </p>
          }
        </form>
      </section>
    </div>
  `,
})
export class SubirComponent {
  readonly maxMb = MAX_MB;

  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly snack = inject(MatSnackBar);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly errorGuardar = signal('');
  readonly extraccion = signal<Extraccion | null>(null);
  readonly vistaPrevia = signal<string | null>(null);
  readonly nombreArchivo = signal('');
  readonly items = signal<{ descripcion: string; cantidad: number; precioUnitario: number; total: number }[]>([]);

  readonly form = this.fb.nonNullable.group({
    tipo: ['BOLETA'],
    serie: [''],
    numero: [''],
    ruc: [''],
    proveedor: [''],
    fecha: [''],
    moneda: ['PEN'],
    subtotal: [0, [Validators.min(0)]],
    igv: [0, [Validators.min(0)]],
    total: [0, [Validators.min(0)]],
    notas: [''],
  });

  alSeleccionar(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;

    this.error.set('');
    this.extraccion.set(null);
    this.items.set([]);

    if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
      this.error.set('Solo se aceptan JPG, PNG, WEBP o PDF.');
      return;
    }
    if (archivo.size > MAX_MB * 1024 * 1024) {
      this.error.set(`El archivo supera los ${MAX_MB} MB.`);
      return;
    }

    this.nombreArchivo.set(archivo.name);
    this.mostrarVistaPrevia(
      archivo.type.startsWith('image/') ? URL.createObjectURL(archivo) : null,
    );
    this.cargando.set(true);

    this.api.extraer(archivo).subscribe({
      next: (res) => {
        this.cargando.set(false);
        this.extraccion.set(res);
        this.items.set(res.datos.items || []);
        this.form.patchValue({
          tipo: res.datos.tipo,
          serie: res.datos.serie,
          numero: res.datos.numero,
          ruc: res.datos.ruc,
          proveedor: res.datos.proveedor,
          fecha: res.datos.fecha,
          moneda: res.datos.moneda,
          subtotal: res.datos.subtotal,
          igv: res.datos.igv,
          total: res.datos.total,
          notas: res.datos.notas,
        });
        this.snack.open('Datos leídos. Revísalos antes de guardar.', 'OK', {
          duration: 4000,
        });
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(err));
      },
    });
  }

  private vistaPreviaAnterior: string | null = null;

  private mostrarVistaPrevia(url: string | null) {
    if (this.vistaPreviaAnterior) {
      URL.revokeObjectURL(this.vistaPreviaAnterior);
    }
    this.vistaPreviaAnterior = url;
    this.vistaPrevia.set(url);
  }

  recalcular() {
    const total = Number(this.form.controls.total.value) || 0;
    const subtotal = Math.round((total / 1.18) * 100) / 100;
    this.form.patchValue({ subtotal, igv: Math.round((total - subtotal) * 100) / 100 });
  }

  confirmar() {
    const ext = this.extraccion();
    if (!ext || this.form.invalid) return;

    this.guardando.set(true);
    this.errorGuardar.set('');

    const valores = this.form.getRawValue();
    this.api
      .crear({
        ...valores,
        tipo: valores.tipo as any,
        fecha: valores.fecha || undefined,
        subtotal: Number(valores.subtotal) || 0,
        igv: Number(valores.igv) || 0,
        total: Number(valores.total) || 0,
        items: this.items(),
        archivoUrl: ext.archivoUrl,
        publicId: ext.publicId,
        resourceType: ext.resourceType,
        nombreArchivo: ext.nombreArchivo,
        mimeType: ext.mimeType,
      } as any)
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.snack.open('Comprobante guardado', 'OK', { duration: 3000 });
          this.router.navigate(['/panel']);
        },
        error: (err) => {
          this.guardando.set(false);
          this.errorGuardar.set(this.mensaje(err));
        },
      });
  }

  private mensaje(err: any): string {
    const mensaje = err?.error?.message;
    if (Array.isArray(mensaje)) return mensaje.join('. ');
    if (typeof mensaje === 'string') return mensaje;
    if (err?.status === 0) return 'No se pudo conectar con la API.';
    return 'Ocurrió un error. Inténtalo de nuevo.';
  }
}
