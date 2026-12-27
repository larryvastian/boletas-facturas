import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uri = config.get<string>('MONGODB_URI');
        if (!uri) {
          throw new Error(
            'Falta MONGODB_URI en backend/.env. Copia la cadena de conexión de MongoDB Atlas.',
          );
        }
        return { uri };
      },
    }),
    UsersModule,
    AuthModule,
    ReceiptsModule,
    DashboardModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
