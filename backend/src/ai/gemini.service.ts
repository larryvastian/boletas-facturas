import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI, Type } from '@google/genai';

export interface DatosComprobante {
  tipo: 'BOLETA' | 'FACTURA' | 'OTRO';
  serie: string;
  numero: string;
  ruc: string;
  proveedor: string;
  fecha: string;
  moneda: string;
  subtotal: number;
  igv: number;
  total: number;
  items: { descripcion: string; cantidad: number; precioUnitario: number; total: number }[];
  notas: string;
}

// Modelo vigente de Gemini. Si Google lo retira, cambia GEMINI_MODEL en .env.
const MODELO_POR_DEFECTO = 'gemini-3.5-flash-lite';

const PROMPT = `Eres un asistente experto en comprobantes de pago del Perú (boletas y facturas electrónicas).
Analiza la imagen o el PDF y extrae los datos del comprobante.

Reglas:
- tipo: "FACTURA" si la serie empieza con F (por ejemplo F001, FFF1) o si el documento dice FACTURA ELECTRÓNICA. "BOLETA" si la serie empieza con B (por ejemplo B001, BBB1) o si dice BOLETA. Si no puedes saberlo, "OTRO".
- ruc: 11 dígitos del emisor (proveedor). Sin guiones ni espacios.
- proveedor: razón social del emisor.
- fecha: formato YYYY-MM-DD. Si no hay fecha, usa la fecha de emisión que aparezca.
- moneda: "PEN" para soles, "USD" para dólares.
- subtotal: base imponible sin IGV. igv: monto del IGV (18%). total: importe total a pagar.
- Si el comprobante muestra solo el total, calcula: subtotal = total / 1.18 e igv = total - subtotal, redondeado a 2 decimales.
- items: detalle de líneas si aparece. Si no, deja una sola línea con el total.
- notas: observaciones breves (por ejemplo "Pago en efectivo"). Cadena vacía si no hay.
- Usa 0 y "" cuando un dato no exista. No inventes números.`;

const ESQUEMA = {
  type: Type.OBJECT,
  properties: {
    tipo: { type: Type.STRING, enum: ['BOLETA', 'FACTURA', 'OTRO'] },
    serie: { type: Type.STRING },
    numero: { type: Type.STRING },
    ruc: { type: Type.STRING },
    proveedor: { type: Type.STRING },
    fecha: { type: Type.STRING },
    moneda: { type: Type.STRING },
    subtotal: { type: Type.NUMBER },
    igv: { type: Type.NUMBER },
    total: { type: Type.NUMBER },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          descripcion: { type: Type.STRING },
          cantidad: { type: Type.NUMBER },
          precioUnitario: { type: Type.NUMBER },
          total: { type: Type.NUMBER },
        },
        required: ['descripcion', 'cantidad', 'precioUnitario', 'total'],
      },
    },
    notas: { type: Type.STRING },
  },
  required: [
    'tipo',
    'serie',
    'numero',
    'ruc',
    'proveedor',
    'fecha',
    'moneda',
    'subtotal',
    'igv',
    'total',
    'items',
  ],
};

@Injectable()
export class GeminiService {
  private readonly cliente: GoogleGenAI | null;
  private readonly modelo: string;

  constructor(private readonly config: ConfigService) {
    const apiKey = (this.config.get<string>('GEMINI_API_KEY') || '').trim();
    this.modelo =
      (this.config.get<string>('GEMINI_MODEL') || '').trim() || MODELO_POR_DEFECTO;
    this.cliente = apiKey ? new GoogleGenAI({ apiKey }) : null;
  }

  async extraer(buffer: Buffer, mimeType: string): Promise<DatosComprobante> {
    if (!this.cliente) {
      throw new ServiceUnavailableException(
        'Falta GEMINI_API_KEY en el archivo .env del backend',
      );
    }

    const mime =
      mimeType === 'application/pdf' ? 'application/pdf' : mimeType || 'image/jpeg';

    try {
      const respuesta = await this.cliente.models.generateContent({
        model: this.modelo,
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: mime, data: buffer.toString('base64') } },
              { text: PROMPT },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: ESQUEMA as any,
          temperature: 0.1,
        },
      });

      return this.normalizar(this.parsear(respuesta.text || ''));
    } catch (error: any) {
      const detalle = error?.message || 'Error desconocido';
      throw new ServiceUnavailableException(
        `Gemini no pudo leer el comprobante: ${detalle}`,
      );
    }
  }

  private parsear(texto: string): any {
    const limpio = texto
      .trim()
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/, '')
      .trim();
    try {
      return JSON.parse(limpio);
    } catch {
      throw new ServiceUnavailableException(
        'Gemini respondió un formato inesperado. Intenta con una foto más clara.',
      );
    }
  }

  /** Acepta 15/12/2026, 15-12-2026 o 2026-12-15 y devuelve YYYY-MM-DD. */
  private aFechaIso(valor: unknown): string {
    const texto = String(valor ?? '').trim();
    if (!texto) return '';

    const pad = (n: string) => n.padStart(2, '0');

    const iso = texto.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (iso) return `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`;

    const latino = texto.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (latino) return `${latino[3]}-${pad(latino[2])}-${pad(latino[1])}`;

    const fecha = new Date(texto);
    return Number.isNaN(fecha.getTime()) ? '' : fecha.toISOString().slice(0, 10);
  }

  private num(valor: unknown): number {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  }

  private normalizar(d: any): DatosComprobante {
    const total = this.num(d?.total);
    let subtotal = this.num(d?.subtotal);
    let igv = this.num(d?.igv);

    if (!subtotal && total) {
      subtotal = Math.round((total / 1.18) * 100) / 100;
      igv = Math.round((total - subtotal) * 100) / 100;
    }
    if (!total && subtotal) {
      igv = igv || Math.round(subtotal * 0.18 * 100) / 100;
    }

    const tipo = ['BOLETA', 'FACTURA'].includes(String(d?.tipo).toUpperCase())
      ? (String(d.tipo).toUpperCase() as 'BOLETA' | 'FACTURA')
      : 'OTRO';

    return {
      tipo,
      serie: String(d?.serie ?? '').toUpperCase().trim(),
      numero: String(d?.numero ?? '').trim(),
      ruc: String(d?.ruc ?? '').replace(/\D/g, '').slice(0, 11),
      proveedor: String(d?.proveedor ?? '').trim(),
      fecha: this.aFechaIso(d?.fecha),
      moneda: String(d?.moneda ?? 'PEN').toUpperCase().slice(0, 3) || 'PEN',
      subtotal,
      igv,
      total: total || Math.round((subtotal + igv) * 100) / 100,
      items: Array.isArray(d?.items)
        ? d.items.map((i: any) => ({
            descripcion: String(i?.descripcion ?? '').trim(),
            cantidad: this.num(i?.cantidad),
            precioUnitario: this.num(i?.precioUnitario),
            total: this.num(i?.total),
          }))
        : [],
      notas: String(d?.notas ?? '').trim(),
    };
  }
}
