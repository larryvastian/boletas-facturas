import { QueryFilter, Types } from 'mongoose';
import { ReceiptDocument } from './schemas/receipt.schema';

export interface FiltrosComprobante {
  q?: string;
  desde?: string;
  hasta?: string;
}

export function construirFiltro(
  userId: string,
  filtros: FiltrosComprobante,
): QueryFilter<ReceiptDocument> {
  const match: QueryFilter<ReceiptDocument> = {
    userId: new Types.ObjectId(userId),
  };

  if (filtros.q && filtros.q.trim()) {
    const texto = filtros.q.trim();
    const regex = new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    match.$or = [
      { ruc: regex },
      { proveedor: regex },
      { serie: regex },
      { numero: regex },
    ];
  }

  if (filtros.desde || filtros.hasta) {
    const fecha: Record<string, Date> = {};
    if (filtros.desde) fecha.$gte = new Date(`${filtros.desde}T00:00:00.000Z`);
    if (filtros.hasta) fecha.$lte = new Date(`${filtros.hasta}T23:59:59.999Z`);
    match.fecha = fecha as any;
  }

  return match;
}
