import { Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueryReceiptDto } from '../receipts/dto/receipt.dto';
import { DashboardService } from './dashboard.service';

@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('resumen')
  resumen(@Req() req: any, @Query() query: QueryReceiptDto) {
    return this.dashboard.resumen(req.user.id, query);
  }

  @Get('exportar')
  async exportar(
    @Req() req: any,
    @Res() res: Response,
    @Query() query: QueryReceiptDto,
  ) {
    const buffer = await this.dashboard.exportarExcel(req.user.id, query);
    const fecha = new Date().toISOString().slice(0, 10);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="comprobantes-${fecha}.xlsx"`,
    );
    res.end(buffer);
  }
}
