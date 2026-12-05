import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { ApprovalsModule } from './approvals/approvals.module.js';
import { VendorPaymentsModule } from './vendor-payments/vendor-payments.module.js';
import { SupplierInvoicesModule } from './supplier-invoices/supplier-invoices.module.js';
import { StockModule } from './stock/stock.module.js';
import { GrnsModule } from './grns/grns.module.js';
import { PurchaseRequisitionsModule } from './purchase-requisitions/purchase-requisitions.module.js';
import { PurchaseOrdersModule } from './purchase-orders/purchase-orders.module.js';
import { BomsModule } from './boms/boms.module.js';
import { ProgramsModule } from './programs/programs.module.js';
import { MastersModule } from './masters/masters.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    DashboardModule,
    ApprovalsModule,
    VendorPaymentsModule,
    SupplierInvoicesModule,
    StockModule,
    GrnsModule,
    PurchaseRequisitionsModule,
    PurchaseOrdersModule,
    BomsModule,
    ProgramsModule,
    MastersModule,
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'stitcherp-api',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
