import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Response } from 'express';
import { MAX_MB } from '../../receipts/receipts.controller';

/**
 * Multer corta la subida cuando el archivo pasa de MAX_MB y Nest responde
 * "File too large" en inglés. Aquí se devuelve el mensaje en español.
 */
@Catch()
export class ArchivoGrandeFilter extends BaseExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const esMuyGrande =
      exception instanceof HttpException &&
      exception.getStatus() === HttpStatus.PAYLOAD_TOO_LARGE;

    if (esMuyGrande) {
      const res = host.switchToHttp().getResponse<Response>();
      res.status(HttpStatus.PAYLOAD_TOO_LARGE).json({
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
        message: `El archivo supera el máximo de ${MAX_MB} MB. Sube uno más liviano.`,
        error: 'Payload Too Large',
      });
      return;
    }

    super.catch(exception, host);
  }
}
