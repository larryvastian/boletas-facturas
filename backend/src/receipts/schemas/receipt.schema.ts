import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ReceiptDocument = HydratedDocument<Receipt>;

export type TipoComprobante = 'BOLETA' | 'FACTURA' | 'OTRO';

@Schema({ timestamps: true })
export class Receipt {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User', index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, enum: ['BOLETA', 'FACTURA', 'OTRO'], default: 'BOLETA' })
  tipo: TipoComprobante;

  @Prop({ default: '' })
  serie: string;

  @Prop({ default: '' })
  numero: string;

  @Prop({ default: '', index: true })
  ruc: string;

  @Prop({ default: '', index: true })
  proveedor: string;

  @Prop({ type: Date, index: true })
  fecha: Date;

  @Prop({ default: 'PEN' })
  moneda: string;

  @Prop({ type: Number, default: 0 })
  subtotal: number;

  @Prop({ type: Number, default: 0 })
  igv: number;

  @Prop({ type: Number, default: 0 })
  total: number;

  @Prop({ type: [Object], default: [] })
  items: any[];

  @Prop({ default: '' })
  notas: string;

  @Prop({ default: '' })
  archivoUrl: string;

  @Prop({ default: '' })
  publicId: string;

  @Prop({ default: 'auto' })
  resourceType: string;

  @Prop({ default: '' })
  nombreArchivo: string;

  @Prop({ default: '' })
  mimeType: string;
}

export const ReceiptSchema = SchemaFactory.createForClass(Receipt);
ReceiptSchema.index({ userId: 1, fecha: -1 });
