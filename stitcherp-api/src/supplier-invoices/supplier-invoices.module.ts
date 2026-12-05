import { Module } from '@nestjs/common';
import { SupplierInvoicesService } from './supplier-invoices.service.js';
import { SupplierInvoicesController } from './supplier-invoices.controller.js';

@Module({
  providers: [SupplierInvoicesService],
  controllers: [SupplierInvoicesController],
  exports: [SupplierInvoicesService],
})
export class SupplierInvoicesModule {}
