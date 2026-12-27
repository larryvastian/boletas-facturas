import { NestFactory, HttpAdapterHost } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { ArchivoGrandeFilter } from './common/filters/archivo-grande.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Necesario en Render para que req.protocol sea https detrás del proxy.
  app.set('trust proxy', 1);

  app.setGlobalPrefix('api');

  // Archivos guardados en disco cuando Cloudinary no está configurado.
  app.useStaticAssets(join(process.cwd(), process.env.UPLOAD_DIR || 'uploads'), {
    prefix: '/uploads/',
  });

  app.enableCors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
      : true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false }),
  );

  // Mensaje en español cuando multer corta un archivo de más de 15 MB.
  app.useGlobalFilters(new ArchivoGrandeFilter(app.get(HttpAdapterHost).httpAdapter));

  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '127.0.0.1';
  await app.listen(port, host);
  console.log(`API escuchando en http://${host}:${port}/api`);
}

bootstrap();
