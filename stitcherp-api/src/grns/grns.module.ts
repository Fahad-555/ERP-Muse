import { Module } from '@nestjs/common';
import { GrnsService } from './grns.service.js';
import { GrnsController } from './grns.controller.js';

@Module({
  providers: [GrnsService],
  controllers: [GrnsController],
  exports: [GrnsService],
})
export class GrnsModule {}
