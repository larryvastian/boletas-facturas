import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { extname, join, resolve } from 'node:path';

export interface ArchivoSubido {
  url: string;
  publicId: string;
  resourceType: string;
}

const MIME_A_EXTENSION: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly usaCloudinary: boolean;
  private readonly carpetaLocal: string;

  constructor(private readonly config: ConfigService) {
    const url = (this.config.get<string>('CLOUDINARY_URL') || '').trim();
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');

    // Se puede configurar con CLOUDINARY_URL o con las 3 variables sueltas.
    this.usaCloudinary = Boolean(url || (cloudName && apiKey && apiSecret));
    this.carpetaLocal = resolve(
      this.config.get<string>('UPLOAD_DIR') || join(process.cwd(), 'uploads'),
    );

    if (url) {
      const partes = this.partesDeUrl(url);
      this.usaCloudinary = Boolean(
        partes.cloud_name && partes.api_key && partes.api_secret,
      );
      cloudinary.config({ ...partes, secure: true });
    } else if (this.usaCloudinary) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
    }

    if (!this.usaCloudinary) {
      this.logger.warn(
        `Cloudinary no está configurado. Los archivos se guardan en ${this.carpetaLocal}`,
      );
    }
  }

  /** Lee cloudinary://API_KEY:API_SECRET@CLOUD_NAME */
  private partesDeUrl(url: string) {
    try {
      const limpia = url.replace(/^cloudinary:\/\//, 'https://');
      const partes = new URL(limpia);
      return {
        api_key: decodeURIComponent(partes.username),
        api_secret: decodeURIComponent(partes.password),
        cloud_name: partes.hostname,
      };
    } catch {
      this.logger.error('CLOUDINARY_URL no tiene el formato cloudinary://clave:secreto@nube');
      return { api_key: '', api_secret: '', cloud_name: '' };
    }
  }

  get modo(): 'cloudinary' | 'local' {
    return this.usaCloudinary ? 'cloudinary' : 'local';
  }

  async subir(
    buffer: Buffer,
    mimetype: string,
    nombre: string,
    baseUrl: string,
  ): Promise<ArchivoSubido> {
    return this.usaCloudinary
      ? this.subirACloudinary(buffer, mimetype, nombre)
      : this.subirALocal(buffer, mimetype, nombre, baseUrl);
  }

  async eliminar(publicId: string, resourceType = 'auto') {
    if (!publicId) return;

    if (resourceType === 'local') {
      await this.eliminarLocal(publicId);
      return;
    }

    if (!this.usaCloudinary) return;

    const tipos = resourceType === 'auto' ? ['image', 'raw'] : [resourceType];
    for (const tipo of tipos) {
      try {
        await cloudinary.uploader.destroy(publicId, {
          resource_type: tipo,
          invalidate: true,
        });
      } catch {
        // Si no existe en ese tipo, seguimos con el siguiente.
      }
    }
  }

  private subirACloudinary(
    buffer: Buffer,
    mimetype: string,
    nombre: string,
  ): Promise<ArchivoSubido> {
    const resourceType = mimetype === 'application/pdf' ? 'image' : 'auto';
    const baseName = nombre
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60);

    return new Promise<ArchivoSubido>((resolvePromise, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'comprobantes',
          resource_type: resourceType,
          public_id: baseName ? `${baseName}_${Date.now()}` : undefined,
          overwrite: false,
        },
        (error, result?: UploadApiResponse) => {
          if (error || !result) {
            reject(
              new Error(
                `Cloudinary no pudo subir el archivo: ${error?.message || 'sin respuesta'}`,
              ),
            );
            return;
          }
          resolvePromise({
            url: result.secure_url,
            publicId: result.public_id,
            resourceType: result.resource_type,
          });
        },
      );
      stream.end(buffer);
    });
  }

  private async subirALocal(
    buffer: Buffer,
    mimetype: string,
    nombre: string,
    baseUrl: string,
  ): Promise<ArchivoSubido> {
    const carpeta = join(this.carpetaLocal, 'comprobantes');
    await fs.mkdir(carpeta, { recursive: true });

    const extension =
      MIME_A_EXTENSION[mimetype] || extname(nombre).toLowerCase() || '.bin';
    const archivo = `${Date.now()}_${randomUUID().slice(0, 8)}${extension}`;
    const ruta = join(carpeta, archivo);

    await fs.writeFile(ruta, buffer);

    const publicId = `comprobantes/${archivo}`;
    const host = (baseUrl || 'http://127.0.0.1:3000').replace(/\/+$/, '');

    return {
      url: `${host}/uploads/${publicId}`,
      publicId,
      resourceType: 'local',
    };
  }

  private async eliminarLocal(publicId: string) {
    const ruta = resolve(this.carpetaLocal, publicId);
    if (!ruta.startsWith(this.carpetaLocal)) return;

    try {
      await fs.unlink(ruta);
    } catch {
      // El archivo ya no existe.
    }
  }
}
