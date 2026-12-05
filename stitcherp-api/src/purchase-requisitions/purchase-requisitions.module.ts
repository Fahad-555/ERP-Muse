import { Module } from '@nestjs/common';
import { PurchaseRequisitionsService } from './purchase-requisitions.service.js';
import { PurchaseRequisitionsController } from './purchase-requisitions.controller.js';

@Module({
  providers: [PurchaseRequisitionsService],
  controllers: [PurchaseRequisitionsController],
  exports: [PurchaseRequisitionsService],
})
export class PurchaseRequisitionsModule {}
