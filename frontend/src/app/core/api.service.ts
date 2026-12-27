import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Comprobante,
  Extraccion,
  Filtros,
  ListaComprobantes,
  Resumen,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private params(filtros: Filtros): HttpParams {
    let params = new HttpParams();
    if (filtros.q) params = params.set('q', filtros.q);
    if (filtros.desde) params = params.set('desde', filtros.desde);
    if (filtros.hasta) params = params.set('hasta', filtros.hasta);
    if (filtros.page) params = params.set('page', String(filtros.page));
    if (filtros.limit) params = params.set('limit', String(filtros.limit));
    return params;
  }

  estado(): Observable<{ ok: boolean; modoDemo: boolean }> {
    return this.http.get<{ ok: boolean; modoDemo: boolean }>(`${this.base}/health`);
  }

  extraer(archivo: File): Observable<Extraccion> {
    const form = new FormData();
    form.append('archivo', archivo);
    return this.http.post<Extraccion>(`${this.base}/receipts/extract`, form);
  }

  crear(datos: Partial<Comprobante>): Observable<Comprobante> {
    return this.http.post<Comprobante>(`${this.base}/receipts`, datos);
  }

  actualizar(id: string, datos: Partial<Comprobante>): Observable<Comprobante> {
    return this.http.put<Comprobante>(`${this.base}/receipts/${id}`, datos);
  }

  listar(filtros: Filtros): Observable<ListaComprobantes> {
    return this.http.get<ListaComprobantes>(`${this.base}/receipts`, {
      params: this.params(filtros),
    });
  }

  eliminar(id: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${this.base}/receipts/${id}`);
  }

  resumen(filtros: Filtros): Observable<Resumen> {
    return this.http.get<Resumen>(`${this.base}/dashboard/resumen`, {
      params: this.params(filtros),
    });
  }

  exportar(filtros: Filtros): Observable<Blob> {
    return this.http.get(`${this.base}/dashboard/exportar`, {
      params: this.params(filtros),
      responseType: 'blob',
    });
  }
}
