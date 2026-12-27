import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Receipt, ReceiptDocument } from '../receipts/schemas/receipt.schema';

/**
 * En modo demostración la base está en memoria y se borra al reiniciar.
 * Este servicio vuelve a crear el usuario demo y sus comprobantes de ejemplo
 * para que la app publicada siempre se pueda probar.
 */
@Injectable()
export class DemoSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Demo');

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Receipt.name) private readonly receiptModel: Model<ReceiptDocument>,
  ) {}

  async onApplicationBootstrap() {
    if ((process.env.MONGODB_URI || '').trim()) return;

    try {
      const existe = await this.userModel.findOne({ email: 'demo@demo.com' }).exec();
      if (existe) return;

      const password = await bcrypt.hash('123456', 10);
      const user = await this.userModel.create({
        nombre: 'Usuario Demo',
        email: 'demo@demo.com',
        password,
      });

      const hoy = new Date();
      const hace = (dias: number) => new Date(hoy.getTime() - dias * 86400000);
      const fila = (
        tipo: 'BOLETA' | 'FACTURA',
        serie: string,
        numero: string,
        ruc: string,
        proveedor: string,
        diasAtras: number,
        total: number,
      ) => {
        const subtotal = Number((total / 1.18).toFixed(2));
        const igv = Number((total - subtotal).toFixed(2));
        return {
          userId: user._id,
          tipo,
          serie,
          numero,
          ruc,
          proveedor,
          fecha: hace(diasAtras),
          moneda: 'PEN',
          subtotal,
          igv,
          total,
          items: [],
          notas: 'Comprobante de ejemplo del modo demostración.',
          archivoUrl: '',
          publicId: '',
          resourceType: 'auto',
          nombreArchivo: '',
          mimeType: '',
        };
      };

      await this.receiptModel.insertMany([
        fila('BOLETA', 'B001', '0001245', '20512345678', 'BODEGA SAN JOSE', 6, 51.75),
        fila('FACTURA', 'F001', '0000321', '20601234567', 'FERRETERIA EL TORNILLO', 21, 236.0),
        fila('BOLETA', 'B002', '0000877', '20481234567', 'GRIFO LOS OLIVOS', 34, 120.4),
        fila('FACTURA', 'F002', '0000456', '20123456789', 'DISTRIBUIDORA ANDINA', 62, 590.0),
      ]);

      this.logger.log('Datos de demostración listos (demo@demo.com / 123456).');
    } catch (error: any) {
      this.logger.error(`No se pudieron crear los datos de demostración: ${error?.message ?? error}`);
    }
  }
}
