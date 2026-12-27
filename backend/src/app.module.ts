import { Logger, Module } from '@nestjs/common';
import { join } from 'node:path';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthController } from './health.controller';
import { DemoSeedService } from './common/demo-seed.service';
import { User, UserSchema } from './users/schemas/user.schema';
import { Receipt, ReceiptSchema } from './receipts/schemas/receipt.schema';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => {
        const uri = (config.get<string>('MONGODB_URI') || '').trim();
        if (uri) return { uri };

        // Modo demostración: base de datos en memoria. Los datos se pierden
        // cuando el servicio se reinicia.
        // El binario de MongoDB se guarda dentro de node_modules para que el
        // servicio lo reutilice mientras viva la instancia.
        process.env.MONGOMS_DOWNLOAD_DIR ||= join(
          process.cwd(),
          'node_modules',
          '.cache',
          'mongodb-memory-server',
        );
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const enMemoria = await MongoMemoryServer.create();
        new Logger('MongoDB').warn(
          'MONGODB_URI no está definido: usando una base de datos en memoria (los datos se pierden al reiniciar).',
        );
        return { uri: enMemoria.getUri(), dbName: 'boletas' };
      },
    }),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Receipt.name, schema: ReceiptSchema },
    ]),
    UsersModule,
    AuthModule,
    ReceiptsModule,
    DashboardModule,
  ],
  controllers: [HealthController],
  providers: [DemoSeedService],
})
export class AppModule {}
