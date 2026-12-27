import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreateReceiptDto,
  QueryReceiptDto,
  UpdateReceiptDto,
} from './dto/receipt.dto';
import { ReceiptsService } from './receipts.service';

export const MAX_MB = 15;

@UseGuards(JwtAuthGuard)
@Controller('receipts')
export class ReceiptsController {
  constructor(private readonly receipts: ReceiptsService) {}

  @Post('extract')
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: { fileSize: MAX_MB * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        const permitidos = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
        if (!permitidos.includes(file.mimetype)) {
          cb(new BadRequestException('Solo se aceptan JPG, PNG, WEBP o PDF'), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  extraer(@Req() req: Request, @UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException(`Adjunta un archivo (máximo ${MAX_MB} MB)`);
    }
    return this.receipts.extraer(file, this.baseUrl(req));
  }

  @Get()
  listar(@Req() req: any, @Query() query: QueryReceiptDto) {
    return this.receipts.findAll(req.user.id, query);
  }

  @Post()
  crear(@Req() req: any, @Body() dto: CreateReceiptDto) {
    return this.receipts.create(req.user.id, dto);
  }

  @Put(':id')
  actualizar(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateReceiptDto,
  ) {
    return this.receipts.update(req.user.id, id, dto);
  }

  @Delete(':id')
  eliminar(@Req() req: any, @Param('id') id: string) {
    return this.receipts.remove(req.user.id, id);
  }

  private baseUrl(req: Request): string {
    const configurada = process.env.PUBLIC_URL;
    if (configurada) return configurada;
    return `${req.protocol}://${req.get('host')}`;
  }
}
