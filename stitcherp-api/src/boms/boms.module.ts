import { Module } from '@nestjs/common';
import { BomsService } from './boms.service.js';
import { BomsController } from './boms.controller.js';

@Module({
  providers: [BomsService],
  controllers: [BomsController],
  exports: [BomsService],
})
export class BomsModule {}
