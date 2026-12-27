import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as ExcelJS from 'exceljs';
import { construirFiltro } from '../receipts/receipt-filter';
import { Receipt, ReceiptDocument } from '../receipts/schemas/receipt.schema';
import { QueryReceiptDto } from '../receipts/dto/receipt.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Receipt.name)
    private readonly receiptModel: Model<ReceiptDocument>,
  ) {}

  async resumen(userId: string, filtros: QueryReceiptDto) {
    const match = construirFiltro(userId, filtros);

    const [totales, topProveedores, porMes] = await Promise.all([
      this.receiptModel.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            lineas: { $sum: 1 },
            total: { $sum: '$total' },
            igv: { $sum: '$igv' },
            subtotal: { $sum: '$subtotal' },
          },
        },
      ]),
      this.receiptModel.aggregate([
        { $match: match },
        {
          $group: {
            _id: { ruc: '$ruc', proveedor: '$proveedor' },
            total: { $sum: '$total' },
            igv: { $sum: '$igv' },
            lineas: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            ruc: '$_id.ruc',
            proveedor: '$_id.proveedor',
            total: 1,
            igv: 1,
            lineas: 1,
          },
        },
      ]),
      this.receiptModel.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              anio: { $year: '$fecha' },
              mes: { $month: '$fecha' },
            },
            total: { $sum: '$total' },
            igv: { $sum: '$igv' },
            lineas: { $sum: 1 },
          },
        },
        { $sort: { '_id.anio': 1, '_id.mes': 1 } },
        {
          $project: {
            _id: 0,
            anio: '$_id.anio',
            mes: '$_id.mes',
            total: 1,
            igv: 1,
            lineas: 1,
          },
        },
      ]),
    ]);

    const t = totales[0] || { lineas: 0, total: 0, igv: 0, subtotal: 0 };

    return {
      totales: {
        lineas: t.lineas,
        total: this.redondear(t.total),
        igv: this.redondear(t.igv),
        subtotal: this.redondear(t.subtotal),
      },
      topProveedores: topProveedores.map((p) => ({
        ...p,
        total: this.redondear(p.total),
        igv: this.redondear(p.igv),
      })),
      porMes: porMes
        .filter((m) => m.anio && m.mes)
        .map((m) => ({
          periodo: `${m.anio}-${String(m.mes).padStart(2, '0')}`,
          etiqueta: this.nombreMes(m.mes) + ' ' + String(m.anio).slice(2),
          total: this.redondear(m.total),
          igv: this.redondear(m.igv),
          lineas: m.lineas,
        }))
        .slice(-12),
    };
  }

  async exportarExcel(userId: string, filtros: QueryReceiptDto): Promise<Buffer> {
    const match = construirFiltro(userId, filtros);
    const filas = await this.receiptModel
      .find(match)
      .sort({ fecha: 1 })
      .lean()
      .exec();

    const book = new ExcelJS.Workbook();
    book.creator = 'Lector de boletas y facturas';
    book.created = new Date();

    const hoja = book.addWorksheet('Comprobantes', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    hoja.columns = [
      { header: 'Fecha', key: 'fecha', width: 12 },
      { header: 'Tipo', key: 'tipo', width: 11 },
      { header: 'Serie', key: 'serie', width: 10 },
      { header: 'Número', key: 'numero', width: 14 },
      { header: 'RUC', key: 'ruc', width: 15 },
      { header: 'Proveedor', key: 'proveedor', width: 38 },
      { header: 'Moneda', key: 'moneda', width: 9 },
      { header: 'Base imponible', key: 'subtotal', width: 16, style: { numFmt: '#,##0.00' } },
      { header: 'IGV', key: 'igv', width: 12, style: { numFmt: '#,##0.00' } },
      { header: 'Total', key: 'total', width: 14, style: { numFmt: '#,##0.00' } },
      { header: 'Archivo', key: 'archivoUrl', width: 40 },
    ];

    const cabecera = hoja.getRow(1);
    cabecera.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cabecera.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1F3B73' },
    };
    cabecera.alignment = { vertical: 'middle', horizontal: 'center' };

    let sumaTotal = 0;
    let sumaIgv = 0;
    let sumaBase = 0;

    for (const fila of filas) {
      sumaTotal += fila.total || 0;
      sumaIgv += fila.igv || 0;
      sumaBase += fila.subtotal || 0;

      const row = hoja.addRow({
        fecha: fila.fecha ? new Date(fila.fecha) : null,
        tipo: fila.tipo,
        serie: fila.serie,
        numero: fila.numero,
        ruc: fila.ruc,
        proveedor: fila.proveedor,
        moneda: fila.moneda,
        subtotal: fila.subtotal || 0,
        igv: fila.igv || 0,
        total: fila.total || 0,
        archivoUrl: fila.archivoUrl,
      });
      row.getCell('fecha').numFmt = 'dd/mm/yyyy';
      if (fila.archivoUrl) {
        row.getCell('archivoUrl').value = {
          text: 'Ver archivo',
          hyperlink: fila.archivoUrl,
        };
        row.getCell('archivoUrl').font = { color: { argb: 'FF0563C1' }, underline: true };
      }
    }

    hoja.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: 11 },
    };

    const filaTotal = hoja.addRow({
      proveedor: 'TOTALES',
      subtotal: sumaBase,
      igv: sumaIgv,
      total: sumaTotal,
    });
    filaTotal.font = { bold: true };
    filaTotal.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE8EEF9' },
    };
    filaTotal.getCell('subtotal').numFmt = '#,##0.00';
    filaTotal.getCell('igv').numFmt = '#,##0.00';
    filaTotal.getCell('total').numFmt = '#,##0.00';

    const resumen = book.addWorksheet('Resumen');
    resumen.columns = [
      { header: 'Concepto', key: 'concepto', width: 28 },
      { header: 'Monto', key: 'monto', width: 16, style: { numFmt: '#,##0.00' } },
    ];
    resumen.getRow(1).font = { bold: true };
    resumen.addRow({ concepto: 'Comprobantes', monto: filas.length });
    resumen.addRow({ concepto: 'Base imponible', monto: sumaBase });
    resumen.addRow({ concepto: 'IGV', monto: sumaIgv });
    resumen.addRow({ concepto: 'Total gastado', monto: sumaTotal });
    resumen.addRow({
      concepto: 'Filtro de búsqueda',
      monto: filtros.q || '(sin texto)',
    });
    resumen.addRow({ concepto: 'Desde', monto: filtros.desde || '-' });
    resumen.addRow({ concepto: 'Hasta', monto: filtros.hasta || '-' });

    const buffer = await book.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private redondear(n: number) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  private nombreMes(mes: number) {
    return [
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
      'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
    ][mes - 1] || '';
  }
}
