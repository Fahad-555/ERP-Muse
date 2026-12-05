import { CustomerService } from './customers/customers.service.js';
import { CustomerController } from './customers/customers.controller.js';
import { VendorService } from './vendors/vendors.service.js';
import { VendorController } from './vendors/vendors.controller.js';
import { EmployeeService } from './employees/employees.service.js';
import { EmployeeController } from './employees/employees.controller.js';
import { ArticleService } from './articles/articles.service.js';
import { ArticleController } from './articles/articles.controller.js';
import { ColorService } from './colors/colors.service.js';
import { ColorController } from './colors/colors.controller.js';
import { SizeService } from './sizes/sizes.service.js';
import { SizeController } from './sizes/sizes.controller.js';
import { ArticleMatrixService } from './article_matrix/article_matrix.service.js';
import { ArticleMatrixController } from './article_matrix/article_matrix.controller.js';
import { MaterialService } from './materials/materials.service.js';
import { MaterialController } from './materials/materials.controller.js';
import { AccessoryService } from './accessories/accessories.service.js';
import { AccessoryController } from './accessories/accessories.controller.js';
import { MaterialVendorService } from './material_vendors/material_vendors.service.js';
import { MaterialVendorController } from './material_vendors/material_vendors.controller.js';
import { AccessoryVendorService } from './accessory_vendors/accessory_vendors.service.js';
import { AccessoryVendorController } from './accessory_vendors/accessory_vendors.controller.js';

import { Module } from '@nestjs/common';

@Module({
  providers: [
    CustomerService,
    VendorService,
    EmployeeService,
    ArticleService,
    ColorService,
    SizeService,
    ArticleMatrixService,
    MaterialService,
    AccessoryService,
    MaterialVendorService,
    AccessoryVendorService,
  ],
  controllers: [
    CustomerController,
    VendorController,
    EmployeeController,
    ArticleController,
    ColorController,
    SizeController,
    ArticleMatrixController,
    MaterialController,
    AccessoryController,
    MaterialVendorController,
    AccessoryVendorController,
  ],
})
export class MastersModule {}
