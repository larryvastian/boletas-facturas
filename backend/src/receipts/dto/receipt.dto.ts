import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateReceiptDto {
  @IsOptional()
  @IsIn(['BOLETA', 'FACTURA', 'OTRO'])
  tipo?: 'BOLETA' | 'FACTURA' | 'OTRO';

  @IsOptional()
  @IsString()
  serie?: string;

  @IsOptional()
  @IsString()
  numero?: string;

  @IsOptional()
  @IsString()
  ruc?: string;

  @IsOptional()
  @IsString()
  proveedor?: string;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha no es válida' })
  fecha?: string;

  @IsOptional()
  @IsString()
  moneda?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  igv?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  total?: number;

  @IsOptional()
  @IsArray()
  items?: any[];

  @IsOptional()
  @IsString()
  notas?: string;

  @IsOptional()
  @IsString()
  archivoUrl?: string;

  @IsOptional()
  @IsString()
  publicId?: string;

  @IsOptional()
  @IsString()
  resourceType?: string;

  @IsOptional()
  @IsString()
  nombreArchivo?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;
}

export class UpdateReceiptDto extends CreateReceiptDto {}

export class QueryReceiptDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsDateString()
  desde?: string;

  @IsOptional()
  @IsDateString()
  hasta?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}
