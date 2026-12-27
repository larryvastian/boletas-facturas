import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApiService } from './core/api.service';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  template: `
    <mat-toolbar class="barra">
      <mat-icon>receipt_long</mat-icon>
      <span class="marca">Boletas &amp; Facturas</span>
      <span class="espacio"></span>

      @if (auth.isLoggedIn()) {
        <a mat-button routerLink="/panel" routerLinkActive="enlace-activo">Panel</a>
        <a mat-button routerLink="/subir" routerLinkActive="enlace-activo">Subir comprobante</a>
        <span class="usuario">{{ auth.user()?.nombre }}</span>
        <button mat-icon-button (click)="auth.logout()" aria-label="Cerrar sesión" matTooltip="Cerrar sesión">
          <mat-icon>logout</mat-icon>
        </button>
      }
    </mat-toolbar>

    @if (modoDemo()) {
      <div class="aviso-demo" role="status">
        <mat-icon>info</mat-icon>
        <span>
          <strong>Modo demostración:</strong> la API usa una base de datos temporal.
          Los usuarios y los comprobantes se borran cuando el servicio se reinicia.
        </span>
      </div>
    }

    <main class="contenido">
      <router-outlet />
    </main>
  `,
})
export class AppComponent {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  readonly modoDemo = signal(false);

  constructor() {
    this.api.estado().subscribe({
      next: (estado) => this.modoDemo.set(estado.modoDemo),
      // Si la API no responde, no se muestra el aviso.
      error: () => this.modoDemo.set(false),
    });
  }
}
