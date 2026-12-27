import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Sesion, Usuario } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly token = signal<string | null>(localStorage.getItem('token'));
  readonly user = signal<Usuario | null>(this.leerUsuario());
  readonly isLoggedIn = computed(() => Boolean(this.token()));

  private leerUsuario(): Usuario | null {
    try {
      const guardado = localStorage.getItem('user');
      return guardado ? (JSON.parse(guardado) as Usuario) : null;
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap((sesion) => this.guardar(sesion)));
  }

  register(nombre: string, email: string, password: string): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${environment.apiUrl}/auth/register`, { nombre, email, password })
      .pipe(tap((sesion) => this.guardar(sesion)));
  }

  private guardar(sesion: Sesion) {
    localStorage.setItem('token', sesion.token);
    localStorage.setItem('user', JSON.stringify(sesion.user));
    this.token.set(sesion.token);
    this.user.set(sesion.user);
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.token.set(null);
    this.user.set(null);
    this.router.navigate(['/login']);
  }
}
