import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-fondo">
      <div class="login-texto">
        <h1>Lee tus boletas y facturas con inteligencia artificial</h1>
        <p>
          Sube una foto o un PDF. La IA extrae RUC, proveedor, fecha, IGV y total.
          Revisa los datos, confírmalos y controla tus gastos del mes.
        </p>
        <ul>
          <li>Buscador por RUC, proveedor o rango de fechas</li>
          <li>Resumen de total e IGV al instante</li>
          <li>Top de proveedores y gráfico mensual</li>
          <li>Exportación a Excel</li>
        </ul>
      </div>

      <div class="login-caja">
        <h2>{{ modo() === 'login' ? 'Iniciar sesión' : 'Crear cuenta' }}</h2>
        @if (modoDemo()) {
          <div class="pista-demo">
            <strong>Pruébalo:</strong> entra con demo@demo.com y la contraseña 123456.
          </div>
        }

        <p class="pista">
          {{
            modo() === 'login'
              ? 'Ingresa con tu correo para ver tu panel.'
              : 'Regístrate y empieza a subir comprobantes.'
          }}
        </p>

        <form [formGroup]="form" (ngSubmit)="enviar()">
          @if (modo() === 'registro') {
            <mat-form-field appearance="outline">
              <mat-label>Nombre</mat-label>
              <input matInput formControlName="nombre" autocomplete="name" />
            </mat-form-field>
          }

          <mat-form-field appearance="outline">
            <mat-label>Correo</mat-label>
            <input matInput formControlName="email" type="email" autocomplete="email" />
            <mat-icon matSuffix>mail</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Contraseña</mat-label>
            <input
              matInput
              formControlName="password"
              [type]="verClave() ? 'text' : 'password'"
              autocomplete="current-password"
            />
            <button
              mat-icon-button
              matSuffix
              type="button"
              (click)="verClave.set(!verClave())"
              [attr.aria-label]="'Mostrar contraseña'"
            >
              <mat-icon>{{ verClave() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>

          @if (error()) {
            <div class="error">{{ error() }}</div>
          }

          <button
            mat-flat-button
            class="boton-principal"
            type="submit"
            [disabled]="cargando() || form.invalid"
          >
            @if (cargando()) {
              <mat-spinner diameter="20"></mat-spinner>
            } @else {
              {{ modo() === 'login' ? 'Entrar' : 'Crear cuenta' }}
            }
          </button>
        </form>

        <div class="cambiar">
          @if (modo() === 'login') {
            ¿No tienes cuenta?
            <a href="#" (click)="cambiarModo($event)">Regístrate</a>
          } @else {
            ¿Ya tienes cuenta?
            <a href="#" (click)="cambiarModo($event)">Inicia sesión</a>
          }
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly modo = signal<'login' | 'registro'>('login');
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly verClave = signal(false);
  readonly modoDemo = signal(false);

  constructor() {
    this.api.estado().subscribe({
      next: (estado) => this.modoDemo.set(estado.modoDemo),
      error: () => this.modoDemo.set(false),
    });
  }

  readonly form = this.fb.nonNullable.group({
    nombre: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  cambiarModo(evento: Event) {
    evento.preventDefault();
    this.error.set('');
    const nuevo = this.modo() === 'login' ? 'registro' : 'login';
    this.modo.set(nuevo);
    this.form.controls.nombre.setValidators(nuevo === 'registro' ? [Validators.required] : []);
    this.form.controls.nombre.updateValueAndValidity();
  }

  enviar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { nombre, email, password } = this.form.getRawValue();
    this.cargando.set(true);
    this.error.set('');

    const peticion =
      this.modo() === 'login'
        ? this.auth.login(email, password)
        : this.auth.register(nombre, email, password);

    peticion.subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/panel']);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(err));
      },
    });
  }

  private mensaje(err: any): string {
    const mensaje = err?.error?.message;
    if (Array.isArray(mensaje)) return mensaje.join('. ');
    if (typeof mensaje === 'string') return mensaje;
    if (err?.status === 0) return 'No se pudo conectar con la API. Revisa que el backend esté activo.';
    return 'Ocurrió un error. Inténtalo de nuevo.';
  }
}
