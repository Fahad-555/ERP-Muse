import { Module } from '@nestjs/common';
import { VendorPaymentsService } from './vendor-payments.service.js';
import { VendorPaymentsController } from './vendor-payments.controller.js';

@Module({
  providers: [VendorPaymentsService],
  controllers: [VendorPaymentsController],
  exports: [VendorPaymentsService],
})
export class VendorPaymentsModule {}
