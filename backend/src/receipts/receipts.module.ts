import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GeminiService } from '../ai/gemini.service';
import { StorageService } from '../storage/storage.service';
import { ReceiptsController } from './receipts.controller';
import { ReceiptsService } from './receipts.service';
import { Receipt, ReceiptSchema } from './schemas/receipt.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Receipt.name, schema: ReceiptSchema }])],
  controllers: [ReceiptsController],
  providers: [ReceiptsService, GeminiService, StorageService],
  exports: [ReceiptsService, MongooseModule],
})
export class ReceiptsModule {}
