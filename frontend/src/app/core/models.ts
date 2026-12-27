export interface Usuario {
  id: string;
  nombre: string;
  email: string;
}

export interface Sesion {
  token: string;
  user: Usuario;
}

export interface ItemDetalle {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
}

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
  items: ItemDetalle[];
  notas: string;
}

export interface Extraccion {
  datos: DatosComprobante;
  archivoUrl: string;
  publicId: string;
  resourceType: string;
  nombreArchivo: string;
  mimeType: string;
}

export interface Comprobante extends DatosComprobante {
  _id: string;
  archivoUrl: string;
  publicId: string;
  nombreArchivo: string;
  mimeType: string;
  createdAt?: string;
}

export interface ListaComprobantes {
  items: Comprobante[];
  total: number;
  page: number;
  pages: number;
}

export interface ProveedorResumen {
  ruc: string;
  proveedor: string;
  total: number;
  igv: number;
  lineas: number;
}

export interface MesResumen {
  periodo: string;
  etiqueta: string;
  total: number;
  igv: number;
  lineas: number;
}

export interface Resumen {
  totales: { lineas: number; total: number; igv: number; subtotal: number };
  topProveedores: ProveedorResumen[];
  porMes: MesResumen[];
}

export interface Filtros {
  q?: string;
  desde?: string;
  hasta?: string;
  page?: number;
  limit?: number;
}
