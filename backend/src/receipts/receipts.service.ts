import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GeminiService } from '../ai/gemini.service';
import { StorageService } from '../storage/storage.service';
import {
  CreateReceiptDto,
  QueryReceiptDto,
  UpdateReceiptDto,
} from './dto/receipt.dto';
import { construirFiltro } from './receipt-filter';
import { Receipt, ReceiptDocument } from './schemas/receipt.schema';

@Injectable()
export class ReceiptsService {
  constructor(
    @InjectModel(Receipt.name)
    private readonly receiptModel: Model<ReceiptDocument>,
    private readonly gemini: GeminiService,
    private readonly storage: StorageService,
  ) {}

  async extraer(file: Express.Multer.File, baseUrl: string) {
    const datos = await this.gemini.extraer(file.buffer, file.mimetype);
    const subido = await this.storage.subir(
      file.buffer,
      file.mimetype,
      file.originalname || 'comprobante',
      baseUrl,
    );

    return {
      datos,
      archivoUrl: subido.url,
      publicId: subido.publicId,
      resourceType: subido.resourceType,
      nombreArchivo: file.originalname,
      mimeType: file.mimetype,
      almacenamiento: this.storage.modo,
    };
  }

  /** Guarda la fecha a mediodía UTC para que no cambie de día por la zona horaria. */
  private aFecha(fecha?: string): Date | undefined {
    if (!fecha) return undefined;
    const soloDia = fecha.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(soloDia)
      ? new Date(`${soloDia}T12:00:00.000Z`)
      : new Date(fecha);
  }

  create(userId: string, dto: CreateReceiptDto) {
    const tieneProveedor = Boolean(dto.proveedor && dto.proveedor.trim());
    const tieneTotal = Number(dto.total) > 0;
    if (!tieneProveedor && !tieneTotal) {
      throw new BadRequestException(
        'Completa al menos el proveedor o el total del comprobante',
      );
    }

    return this.receiptModel.create({
      ...dto,
      userId: new Types.ObjectId(userId),
      fecha: this.aFecha(dto.fecha),
    });
  }

  async findAll(userId: string, query: QueryReceiptDto) {
    const match = construirFiltro(userId, query);
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

    const [items, total] = await Promise.all([
      this.receiptModel
        .find(match)
        .sort({ fecha: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.receiptModel.countDocuments(match),
    ]);

    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async update(userId: string, id: string, dto: UpdateReceiptDto) {
    const actualizado = await this.receiptModel
      .findOneAndUpdate(
        { _id: id, userId: new Types.ObjectId(userId) },
        {
          ...dto,
          ...(dto.fecha ? { fecha: this.aFecha(dto.fecha) } : {}),
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!actualizado) {
      throw new NotFoundException('Comprobante no encontrado');
    }
    return actualizado;
  }

  async remove(userId: string, id: string) {
    const borrado = await this.receiptModel
      .findOneAndDelete({ _id: id, userId: new Types.ObjectId(userId) })
      .lean()
      .exec();

    if (!borrado) {
      throw new NotFoundException('Comprobante no encontrado');
    }

    await this.storage.eliminar(borrado.publicId, borrado.resourceType || 'auto');
    return { ok: true };
  }
}
