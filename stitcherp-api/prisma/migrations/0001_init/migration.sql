-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'MERCHANDISER', 'APPROVER', 'USER');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('Draft', 'Submitted', 'Approved', 'Rejected');

-- CreateEnum
CREATE TYPE "ProgramStatus" AS ENUM ('Active', 'Inactive');

-- CreateEnum
CREATE TYPE "LineType" AS ENUM ('FABRIC', 'ACCESSORY');

-- CreateEnum
CREATE TYPE "AccType" AS ENUM ('ZIP', 'BTN', 'LAB', 'TAG', 'INS', 'PBG', 'CTN', 'PIP', 'LAC', 'ELS', 'DRS', 'HAN');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('Cash', 'Bank', 'Online');

-- CreateEnum
CREATE TYPE "MovementType" AS ENUM ('GRN', 'ISSUE', 'ADJUSTMENT', 'ALLOCATION', 'RELEASE', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('Draft', 'Sent', 'Accepted', 'Rejected');

-- CreateEnum
CREATE TYPE "SalesOrderStatus" AS ENUM ('Open', 'Confirmed', 'Partially Delivered', 'Delivered', 'Cancelled');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('Packed', 'Dispatched', 'Delivered');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('Draft', 'Issued', 'Paid', 'Partially Paid', 'Overdue', 'Cancelled');

-- CreateEnum
CREATE TYPE "PrStatus" AS ENUM ('Draft', 'Approved', 'Rejected', 'Converted');

-- CreateEnum
CREATE TYPE "GrnStatus" AS ENUM ('Received', 'Inspected', 'Rejected');

-- CreateEnum
CREATE TYPE "SupplierInvoiceStatus" AS ENUM ('Pending', 'Matched', 'Approved', 'Paid');

-- CreateEnum
CREATE TYPE "ApprovalAction" AS ENUM ('Submitted', 'Approved', 'Rejected');

-- CreateTable
CREATE TABLE "st_customers" (
    "customer_id" SERIAL NOT NULL,
    "customer_code" VARCHAR(20) NOT NULL,
    "customer_name" VARCHAR(100) NOT NULL,
    "contact_person" VARCHAR(100),
    "email" VARCHAR(150),
    "phone" VARCHAR(30),
    "address" VARCHAR(400),
    "payment_terms" VARCHAR(50),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_customers_pkey" PRIMARY KEY ("customer_id")
);

-- CreateTable
CREATE TABLE "st_employees" (
    "employee_id" SERIAL NOT NULL,
    "emp_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150),
    "role" "Role" NOT NULL,
    "is_active" VARCHAR(1) NOT NULL DEFAULT 'Y',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_employees_pkey" PRIMARY KEY ("employee_id")
);

-- CreateTable
CREATE TABLE "st_vendors" (
    "vendor_id" SERIAL NOT NULL,
    "vendor_name" VARCHAR(100) NOT NULL,
    "contact_person" VARCHAR(100),
    "email" VARCHAR(150),
    "phone" VARCHAR(30),
    "address" VARCHAR(400),
    "payment_terms" VARCHAR(50),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_vendors_pkey" PRIMARY KEY ("vendor_id")
);

-- CreateTable
CREATE TABLE "st_articles" (
    "article_id" SERIAL NOT NULL,
    "article_name" VARCHAR(100) NOT NULL,
    "article_code" VARCHAR(30),
    "category" VARCHAR(50),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_articles_pkey" PRIMARY KEY ("article_id")
);

-- CreateTable
CREATE TABLE "st_colors" (
    "color_id" SERIAL NOT NULL,
    "color_name" VARCHAR(50) NOT NULL,
    "hex_code" VARCHAR(7),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_colors_pkey" PRIMARY KEY ("color_id")
);

-- CreateTable
CREATE TABLE "st_sizes" (
    "size_id" SERIAL NOT NULL,
    "size_name" VARCHAR(30) NOT NULL,
    "sort_order" INTEGER,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_sizes_pkey" PRIMARY KEY ("size_id")
);

-- CreateTable
CREATE TABLE "st_article_matrix" (
    "matrix_id" SERIAL NOT NULL,
    "article_id" INTEGER NOT NULL,
    "color_id" INTEGER NOT NULL,
    "size_id" INTEGER NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_article_matrix_pkey" PRIMARY KEY ("matrix_id")
);

-- CreateTable
CREATE TABLE "st_programs" (
    "program_id" SERIAL NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "program_name" VARCHAR(150) NOT NULL,
    "brand" VARCHAR(100) NOT NULL,
    "thread_count" VARCHAR(10) NOT NULL,
    "weave" VARCHAR(30) NOT NULL,
    "season" VARCHAR(30),
    "sale_order_no" VARCHAR(30),
    "delivery_date" DATE,
    "currency" VARCHAR(5) NOT NULL DEFAULT 'PKR',
    "remarks" VARCHAR(500),
    "pmgr_id" INTEGER NOT NULL,
    "lmgr_id" INTEGER NOT NULL,
    "status" "ProgramStatus" NOT NULL DEFAULT 'Active',
    "is_active" VARCHAR(1) NOT NULL DEFAULT 'Y',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_programs_pkey" PRIMARY KEY ("program_id")
);

-- CreateTable
CREATE TABLE "st_program_articles" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "article_id" INTEGER NOT NULL,
    "instructions" VARCHAR(500),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_program_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "st_program_colors" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "color_id" INTEGER NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_program_colors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "st_program_sizes" (
    "id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "size_id" INTEGER NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_program_sizes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "st_article_combos" (
    "combo_id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "article_id" INTEGER NOT NULL,
    "color_id" INTEGER NOT NULL,
    "size_id" INTEGER NOT NULL,
    "sku_code" VARCHAR(80) NOT NULL,
    "order_qty" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "unit_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_article_combos_pkey" PRIMARY KEY ("combo_id")
);

-- CreateTable
CREATE TABLE "st_materials" (
    "material_id" SERIAL NOT NULL,
    "item_code" VARCHAR(20) NOT NULL,
    "description" VARCHAR(200) NOT NULL,
    "uom" VARCHAR(10) NOT NULL,
    "material_type" VARCHAR(20),
    "consumption" DECIMAL(10,4),
    "rate" DECIMAL(12,2),
    "moq" DECIMAL(12,2),
    "is_active" VARCHAR(1) NOT NULL DEFAULT 'Y',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_materials_pkey" PRIMARY KEY ("material_id")
);

-- CreateTable
CREATE TABLE "st_accessories" (
    "accessory_id" SERIAL NOT NULL,
    "item_code" VARCHAR(30) NOT NULL,
    "acc_type" "AccType" NOT NULL,
    "description" VARCHAR(200) NOT NULL,
    "uom" VARCHAR(10) NOT NULL,
    "spec_json" TEXT,
    "is_active" VARCHAR(1) NOT NULL DEFAULT 'Y',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_accessories_pkey" PRIMARY KEY ("accessory_id")
);

-- CreateTable
CREATE TABLE "st_material_vendors" (
    "id" SERIAL NOT NULL,
    "material_id" INTEGER NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "rate" DECIMAL(12,2),
    "currency" VARCHAR(5),
    "moq" DECIMAL(12,2),
    "lead_time_days" INTEGER,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_material_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "st_accessory_vendors" (
    "id" SERIAL NOT NULL,
    "accessory_id" INTEGER NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "rate" DECIMAL(12,2),
    "currency" VARCHAR(5),
    "moq" DECIMAL(12,2),
    "lead_time_days" INTEGER,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_accessory_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "st_boms" (
    "bom_id" SERIAL NOT NULL,
    "program_id" INTEGER NOT NULL,
    "article_id" INTEGER,
    "version_no" INTEGER NOT NULL,
    "version_label" VARCHAR(30),
    "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'Draft',
    "submitted_by" VARCHAR(100),
    "submitted_at" TIMESTAMP(3),
    "approved_by" VARCHAR(100),
    "approved_at" TIMESTAMP(3),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_boms_pkey" PRIMARY KEY ("bom_id")
);

-- CreateTable
CREATE TABLE "st_bom_lines" (
    "bom_line_id" SERIAL NOT NULL,
    "bom_id" INTEGER NOT NULL,
    "line_type" "LineType" NOT NULL,
    "material_id" INTEGER,
    "accessory_id" INTEGER,
    "consumption" DECIMAL(10,4) NOT NULL,
    "waste_pct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "active" VARCHAR(1) NOT NULL DEFAULT 'Y',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_bom_lines_pkey" PRIMARY KEY ("bom_line_id")
);

-- CreateTable
CREATE TABLE "st_purchase_orders" (
    "po_id" SERIAL NOT NULL,
    "po_number" VARCHAR(30) NOT NULL,
    "program_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "sale_order_no" VARCHAR(30),
    "po_date" DATE NOT NULL,
    "delivery_date" DATE,
    "currency" VARCHAR(5) NOT NULL DEFAULT 'PKR',
    "status" "ApprovalStatus" NOT NULL DEFAULT 'Draft',
    "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "submitted_by" VARCHAR(100),
    "submitted_at" TIMESTAMP(3),
    "approved_by" VARCHAR(100),
    "approved_at" TIMESTAMP(3),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_purchase_orders_pkey" PRIMARY KEY ("po_id")
);

-- CreateTable
CREATE TABLE "st_po_lines" (
    "po_line_id" SERIAL NOT NULL,
    "po_id" INTEGER NOT NULL,
    "line_type" "LineType" NOT NULL,
    "material_id" INTEGER,
    "accessory_id" INTEGER,
    "uom" VARCHAR(10),
    "currency" VARCHAR(5),
    "consumption" DECIMAL(10,4),
    "total_so_qty" DECIMAL(12,2),
    "free_stock" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "alloc_stock" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_cons" DECIMAL(12,2),
    "po_qty" DECIMAL(12,2) NOT NULL,
    "rate" DECIMAL(12,2) NOT NULL,
    "moq" DECIMAL(12,2),
    "vendor_id" INTEGER NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_po_lines_pkey" PRIMARY KEY ("po_line_id")
);

-- CreateTable
CREATE TABLE "st_po_line_splits" (
    "split_id" SERIAL NOT NULL,
    "po_line_id" INTEGER NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "split_qty" DECIMAL(12,2) NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_po_line_splits_pkey" PRIMARY KEY ("split_id")
);

-- CreateTable
CREATE TABLE "st_approval_history" (
    "history_id" SERIAL NOT NULL,
    "entity_type" VARCHAR(30) NOT NULL,
    "entity_id" INTEGER NOT NULL,
    "action" "ApprovalAction" NOT NULL,
    "actor" VARCHAR(100) NOT NULL,
    "action_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" VARCHAR(500),

    CONSTRAINT "st_approval_history_pkey" PRIMARY KEY ("history_id")
);

-- CreateTable
CREATE TABLE "st_quotations" (
    "quotation_id" SERIAL NOT NULL,
    "quotation_no" VARCHAR(30) NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "program_id" INTEGER,
    "quotation_date" DATE NOT NULL,
    "valid_until" DATE,
    "currency" VARCHAR(5) NOT NULL DEFAULT 'PKR',
    "status" "QuotationStatus" NOT NULL DEFAULT 'Draft',
    "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_quotations_pkey" PRIMARY KEY ("quotation_id")
);

-- CreateTable
CREATE TABLE "st_quotation_lines" (
    "quotation_line_id" SERIAL NOT NULL,
    "quotation_id" INTEGER NOT NULL,
    "combo_id" INTEGER NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_quotation_lines_pkey" PRIMARY KEY ("quotation_line_id")
);

-- CreateTable
CREATE TABLE "st_sales_orders" (
    "so_id" SERIAL NOT NULL,
    "so_number" VARCHAR(30) NOT NULL,
    "program_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "order_date" DATE NOT NULL,
    "delivery_date" DATE,
    "currency" VARCHAR(5) NOT NULL DEFAULT 'PKR',
    "status" "SalesOrderStatus" NOT NULL DEFAULT 'Open',
    "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_sales_orders_pkey" PRIMARY KEY ("so_id")
);

-- CreateTable
CREATE TABLE "st_deliveries" (
    "delivery_id" SERIAL NOT NULL,
    "delivery_no" VARCHAR(30) NOT NULL,
    "so_id" INTEGER NOT NULL,
    "delivery_date" DATE NOT NULL,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'Packed',
    "tracking_ref" VARCHAR(100),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_deliveries_pkey" PRIMARY KEY ("delivery_id")
);

-- CreateTable
CREATE TABLE "st_delivery_lines" (
    "delivery_line_id" SERIAL NOT NULL,
    "delivery_id" INTEGER NOT NULL,
    "combo_id" INTEGER NOT NULL,
    "qty_ordered" DECIMAL(12,2) NOT NULL,
    "qty_delivered" DECIMAL(12,2) NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_delivery_lines_pkey" PRIMARY KEY ("delivery_line_id")
);

-- CreateTable
CREATE TABLE "st_invoices" (
    "invoice_id" SERIAL NOT NULL,
    "invoice_no" VARCHAR(30) NOT NULL,
    "so_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "invoice_date" DATE NOT NULL,
    "due_date" DATE,
    "currency" VARCHAR(5) NOT NULL DEFAULT 'PKR',
    "subtotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "tax_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'Draft',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_invoices_pkey" PRIMARY KEY ("invoice_id")
);

-- CreateTable
CREATE TABLE "st_invoice_lines" (
    "invoice_line_id" SERIAL NOT NULL,
    "invoice_id" INTEGER NOT NULL,
    "combo_id" INTEGER NOT NULL,
    "qty" DECIMAL(12,2) NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_invoice_lines_pkey" PRIMARY KEY ("invoice_line_id")
);

-- CreateTable
CREATE TABLE "st_receipts" (
    "receipt_id" SERIAL NOT NULL,
    "receipt_no" VARCHAR(30) NOT NULL,
    "invoice_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "receipt_date" DATE NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "reference" VARCHAR(100),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_receipts_pkey" PRIMARY KEY ("receipt_id")
);

-- CreateTable
CREATE TABLE "st_purchase_requisitions" (
    "pr_id" SERIAL NOT NULL,
    "pr_number" VARCHAR(30) NOT NULL,
    "program_id" INTEGER NOT NULL,
    "requested_by" VARCHAR(100),
    "request_date" DATE NOT NULL,
    "status" "PrStatus" NOT NULL DEFAULT 'Draft',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_purchase_requisitions_pkey" PRIMARY KEY ("pr_id")
);

-- CreateTable
CREATE TABLE "st_pr_lines" (
    "pr_line_id" SERIAL NOT NULL,
    "pr_id" INTEGER NOT NULL,
    "line_type" "LineType" NOT NULL,
    "material_id" INTEGER,
    "accessory_id" INTEGER,
    "qty_required" DECIMAL(12,2) NOT NULL,
    "uom" VARCHAR(10),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_pr_lines_pkey" PRIMARY KEY ("pr_line_id")
);

-- CreateTable
CREATE TABLE "st_grns" (
    "grn_id" SERIAL NOT NULL,
    "grn_number" VARCHAR(30) NOT NULL,
    "po_id" INTEGER NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "receipt_date" DATE NOT NULL,
    "status" "GrnStatus" NOT NULL DEFAULT 'Received',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_grns_pkey" PRIMARY KEY ("grn_id")
);

-- CreateTable
CREATE TABLE "st_grn_lines" (
    "grn_line_id" SERIAL NOT NULL,
    "grn_id" INTEGER NOT NULL,
    "po_line_id" INTEGER NOT NULL,
    "qty_ordered" DECIMAL(12,2) NOT NULL,
    "qty_received" DECIMAL(12,2) NOT NULL,
    "qty_accepted" DECIMAL(12,2) NOT NULL,
    "qty_rejected" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "remarks" VARCHAR(500),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_grn_lines_pkey" PRIMARY KEY ("grn_line_id")
);

-- CreateTable
CREATE TABLE "st_supplier_invoices" (
    "sup_inv_id" SERIAL NOT NULL,
    "invoice_no" VARCHAR(50) NOT NULL,
    "po_id" INTEGER NOT NULL,
    "grn_id" INTEGER,
    "vendor_id" INTEGER NOT NULL,
    "invoice_date" DATE NOT NULL,
    "due_date" DATE,
    "total_amount" DECIMAL(14,2) NOT NULL,
    "status" "SupplierInvoiceStatus" NOT NULL DEFAULT 'Pending',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_supplier_invoices_pkey" PRIMARY KEY ("sup_inv_id")
);

-- CreateTable
CREATE TABLE "st_vendor_payments" (
    "payment_id" SERIAL NOT NULL,
    "payment_no" VARCHAR(30) NOT NULL,
    "sup_inv_id" INTEGER NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "payment_date" DATE NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "reference" VARCHAR(100),
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_vendor_payments_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "st_stock_ledger" (
    "ledger_id" SERIAL NOT NULL,
    "material_id" INTEGER,
    "accessory_id" INTEGER,
    "movement_type" "MovementType" NOT NULL,
    "qty_in" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "qty_out" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "balance_after" DECIMAL(12,2),
    "reference_type" VARCHAR(30),
    "reference_id" INTEGER,
    "movement_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" VARCHAR(100),

    CONSTRAINT "st_stock_ledger_pkey" PRIMARY KEY ("ledger_id")
);

-- CreateTable
CREATE TABLE "st_users" (
    "user_id" SERIAL NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "employee_id" INTEGER,
    "role" "Role" NOT NULL,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3),

    CONSTRAINT "st_users_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "st_email_verifications" (
    "verification_id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "token" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "st_email_verifications_pkey" PRIMARY KEY ("verification_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "st_customers_customer_code_key" ON "st_customers"("customer_code");

-- CreateIndex
CREATE UNIQUE INDEX "st_employees_email_key" ON "st_employees"("email");

-- CreateIndex
CREATE UNIQUE INDEX "st_vendors_vendor_name_key" ON "st_vendors"("vendor_name");

-- CreateIndex
CREATE UNIQUE INDEX "st_articles_article_name_key" ON "st_articles"("article_name");

-- CreateIndex
CREATE UNIQUE INDEX "st_articles_article_code_key" ON "st_articles"("article_code");

-- CreateIndex
CREATE UNIQUE INDEX "st_colors_color_name_key" ON "st_colors"("color_name");

-- CreateIndex
CREATE UNIQUE INDEX "st_sizes_size_name_key" ON "st_sizes"("size_name");

-- CreateIndex
CREATE UNIQUE INDEX "st_article_matrix_article_id_color_id_size_id_key" ON "st_article_matrix"("article_id", "color_id", "size_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_programs_program_name_key" ON "st_programs"("program_name");

-- CreateIndex
CREATE UNIQUE INDEX "st_program_articles_program_id_article_id_key" ON "st_program_articles"("program_id", "article_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_program_colors_program_id_color_id_key" ON "st_program_colors"("program_id", "color_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_program_sizes_program_id_size_id_key" ON "st_program_sizes"("program_id", "size_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_article_combos_sku_code_key" ON "st_article_combos"("sku_code");

-- CreateIndex
CREATE INDEX "st_article_combos_program_id_idx" ON "st_article_combos"("program_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_article_combos_program_id_article_id_color_id_size_id_key" ON "st_article_combos"("program_id", "article_id", "color_id", "size_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_materials_item_code_key" ON "st_materials"("item_code");

-- CreateIndex
CREATE UNIQUE INDEX "st_accessories_item_code_key" ON "st_accessories"("item_code");

-- CreateIndex
CREATE UNIQUE INDEX "st_material_vendors_material_id_vendor_id_key" ON "st_material_vendors"("material_id", "vendor_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_accessory_vendors_accessory_id_vendor_id_key" ON "st_accessory_vendors"("accessory_id", "vendor_id");

-- CreateIndex
CREATE INDEX "st_boms_program_id_idx" ON "st_boms"("program_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_boms_program_id_article_id_version_no_key" ON "st_boms"("program_id", "article_id", "version_no");

-- CreateIndex
CREATE INDEX "st_bom_lines_bom_id_idx" ON "st_bom_lines"("bom_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_purchase_orders_po_number_key" ON "st_purchase_orders"("po_number");

-- CreateIndex
CREATE INDEX "st_purchase_orders_program_id_idx" ON "st_purchase_orders"("program_id");

-- CreateIndex
CREATE INDEX "st_po_lines_po_id_idx" ON "st_po_lines"("po_id");

-- CreateIndex
CREATE INDEX "st_approval_history_entity_type_entity_id_idx" ON "st_approval_history"("entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_quotations_quotation_no_key" ON "st_quotations"("quotation_no");

-- CreateIndex
CREATE INDEX "st_quotation_lines_quotation_id_idx" ON "st_quotation_lines"("quotation_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_sales_orders_so_number_key" ON "st_sales_orders"("so_number");

-- CreateIndex
CREATE UNIQUE INDEX "st_deliveries_delivery_no_key" ON "st_deliveries"("delivery_no");

-- CreateIndex
CREATE INDEX "st_deliveries_so_id_idx" ON "st_deliveries"("so_id");

-- CreateIndex
CREATE INDEX "st_delivery_lines_delivery_id_idx" ON "st_delivery_lines"("delivery_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_invoices_invoice_no_key" ON "st_invoices"("invoice_no");

-- CreateIndex
CREATE INDEX "st_invoice_lines_invoice_id_idx" ON "st_invoice_lines"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_receipts_receipt_no_key" ON "st_receipts"("receipt_no");

-- CreateIndex
CREATE INDEX "st_receipts_invoice_id_idx" ON "st_receipts"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_purchase_requisitions_pr_number_key" ON "st_purchase_requisitions"("pr_number");

-- CreateIndex
CREATE INDEX "st_pr_lines_pr_id_idx" ON "st_pr_lines"("pr_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_grns_grn_number_key" ON "st_grns"("grn_number");

-- CreateIndex
CREATE INDEX "st_grn_lines_grn_id_idx" ON "st_grn_lines"("grn_id");

-- CreateIndex
CREATE INDEX "st_supplier_invoices_po_id_idx" ON "st_supplier_invoices"("po_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_supplier_invoices_vendor_id_invoice_no_key" ON "st_supplier_invoices"("vendor_id", "invoice_no");

-- CreateIndex
CREATE UNIQUE INDEX "st_vendor_payments_payment_no_key" ON "st_vendor_payments"("payment_no");

-- CreateIndex
CREATE INDEX "st_vendor_payments_sup_inv_id_idx" ON "st_vendor_payments"("sup_inv_id");

-- CreateIndex
CREATE INDEX "st_stock_ledger_material_id_idx" ON "st_stock_ledger"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_users_email_key" ON "st_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "st_users_employee_id_key" ON "st_users"("employee_id");

-- CreateIndex
CREATE UNIQUE INDEX "st_email_verifications_token_key" ON "st_email_verifications"("token");

-- AddForeignKey
ALTER TABLE "st_article_matrix" ADD CONSTRAINT "st_article_matrix_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "st_articles"("article_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_article_matrix" ADD CONSTRAINT "st_article_matrix_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "st_colors"("color_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_article_matrix" ADD CONSTRAINT "st_article_matrix_size_id_fkey" FOREIGN KEY ("size_id") REFERENCES "st_sizes"("size_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_programs" ADD CONSTRAINT "st_programs_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "st_customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_programs" ADD CONSTRAINT "st_programs_pmgr_id_fkey" FOREIGN KEY ("pmgr_id") REFERENCES "st_employees"("employee_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_programs" ADD CONSTRAINT "st_programs_lmgr_id_fkey" FOREIGN KEY ("lmgr_id") REFERENCES "st_employees"("employee_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_program_articles" ADD CONSTRAINT "st_program_articles_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_program_articles" ADD CONSTRAINT "st_program_articles_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "st_articles"("article_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_program_colors" ADD CONSTRAINT "st_program_colors_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_program_colors" ADD CONSTRAINT "st_program_colors_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "st_colors"("color_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_program_sizes" ADD CONSTRAINT "st_program_sizes_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_program_sizes" ADD CONSTRAINT "st_program_sizes_size_id_fkey" FOREIGN KEY ("size_id") REFERENCES "st_sizes"("size_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_article_combos" ADD CONSTRAINT "st_article_combos_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_article_combos" ADD CONSTRAINT "st_article_combos_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "st_articles"("article_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_article_combos" ADD CONSTRAINT "st_article_combos_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "st_colors"("color_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_article_combos" ADD CONSTRAINT "st_article_combos_size_id_fkey" FOREIGN KEY ("size_id") REFERENCES "st_sizes"("size_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_material_vendors" ADD CONSTRAINT "st_material_vendors_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "st_materials"("material_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_material_vendors" ADD CONSTRAINT "st_material_vendors_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_accessory_vendors" ADD CONSTRAINT "st_accessory_vendors_accessory_id_fkey" FOREIGN KEY ("accessory_id") REFERENCES "st_accessories"("accessory_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_accessory_vendors" ADD CONSTRAINT "st_accessory_vendors_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_boms" ADD CONSTRAINT "st_boms_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_boms" ADD CONSTRAINT "st_boms_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "st_articles"("article_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bom_lines_bom_id_fkey" FOREIGN KEY ("bom_id") REFERENCES "st_boms"("bom_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bom_lines_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "st_materials"("material_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bom_lines_accessory_id_fkey" FOREIGN KEY ("accessory_id") REFERENCES "st_accessories"("accessory_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_purchase_orders" ADD CONSTRAINT "st_purchase_orders_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_purchase_orders" ADD CONSTRAINT "st_purchase_orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "st_customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_po_lines_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES "st_purchase_orders"("po_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_po_lines_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "st_materials"("material_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_po_lines_accessory_id_fkey" FOREIGN KEY ("accessory_id") REFERENCES "st_accessories"("accessory_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_po_lines_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_po_line_splits" ADD CONSTRAINT "st_po_line_splits_po_line_id_fkey" FOREIGN KEY ("po_line_id") REFERENCES "st_po_lines"("po_line_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_po_line_splits" ADD CONSTRAINT "st_po_line_splits_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_quotations" ADD CONSTRAINT "st_quotations_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "st_customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_quotations" ADD CONSTRAINT "st_quotations_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_quotation_lines" ADD CONSTRAINT "st_quotation_lines_quotation_id_fkey" FOREIGN KEY ("quotation_id") REFERENCES "st_quotations"("quotation_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_quotation_lines" ADD CONSTRAINT "st_quotation_lines_combo_id_fkey" FOREIGN KEY ("combo_id") REFERENCES "st_article_combos"("combo_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_sales_orders" ADD CONSTRAINT "st_sales_orders_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_sales_orders" ADD CONSTRAINT "st_sales_orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "st_customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_deliveries" ADD CONSTRAINT "st_deliveries_so_id_fkey" FOREIGN KEY ("so_id") REFERENCES "st_sales_orders"("so_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_delivery_lines" ADD CONSTRAINT "st_delivery_lines_delivery_id_fkey" FOREIGN KEY ("delivery_id") REFERENCES "st_deliveries"("delivery_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_delivery_lines" ADD CONSTRAINT "st_delivery_lines_combo_id_fkey" FOREIGN KEY ("combo_id") REFERENCES "st_article_combos"("combo_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_invoices" ADD CONSTRAINT "st_invoices_so_id_fkey" FOREIGN KEY ("so_id") REFERENCES "st_sales_orders"("so_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_invoices" ADD CONSTRAINT "st_invoices_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "st_customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_invoice_lines" ADD CONSTRAINT "st_invoice_lines_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "st_invoices"("invoice_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_invoice_lines" ADD CONSTRAINT "st_invoice_lines_combo_id_fkey" FOREIGN KEY ("combo_id") REFERENCES "st_article_combos"("combo_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_receipts" ADD CONSTRAINT "st_receipts_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "st_invoices"("invoice_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_receipts" ADD CONSTRAINT "st_receipts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "st_customers"("customer_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_purchase_requisitions" ADD CONSTRAINT "st_purchase_requisitions_program_id_fkey" FOREIGN KEY ("program_id") REFERENCES "st_programs"("program_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_pr_lines" ADD CONSTRAINT "st_pr_lines_pr_id_fkey" FOREIGN KEY ("pr_id") REFERENCES "st_purchase_requisitions"("pr_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_pr_lines" ADD CONSTRAINT "st_pr_lines_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "st_materials"("material_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_pr_lines" ADD CONSTRAINT "st_pr_lines_accessory_id_fkey" FOREIGN KEY ("accessory_id") REFERENCES "st_accessories"("accessory_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_grns" ADD CONSTRAINT "st_grns_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES "st_purchase_orders"("po_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_grns" ADD CONSTRAINT "st_grns_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_grn_lines" ADD CONSTRAINT "st_grn_lines_grn_id_fkey" FOREIGN KEY ("grn_id") REFERENCES "st_grns"("grn_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_grn_lines" ADD CONSTRAINT "st_grn_lines_po_line_id_fkey" FOREIGN KEY ("po_line_id") REFERENCES "st_po_lines"("po_line_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_supplier_invoices" ADD CONSTRAINT "st_supplier_invoices_po_id_fkey" FOREIGN KEY ("po_id") REFERENCES "st_purchase_orders"("po_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_supplier_invoices" ADD CONSTRAINT "st_supplier_invoices_grn_id_fkey" FOREIGN KEY ("grn_id") REFERENCES "st_grns"("grn_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_supplier_invoices" ADD CONSTRAINT "st_supplier_invoices_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_vendor_payments" ADD CONSTRAINT "st_vendor_payments_sup_inv_id_fkey" FOREIGN KEY ("sup_inv_id") REFERENCES "st_supplier_invoices"("sup_inv_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_vendor_payments" ADD CONSTRAINT "st_vendor_payments_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "st_vendors"("vendor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_stock_ledger" ADD CONSTRAINT "st_stock_ledger_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "st_materials"("material_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_stock_ledger" ADD CONSTRAINT "st_stock_ledger_accessory_id_fkey" FOREIGN KEY ("accessory_id") REFERENCES "st_accessories"("accessory_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_users" ADD CONSTRAINT "st_users_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "st_employees"("employee_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "st_email_verifications" ADD CONSTRAINT "st_email_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "st_users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- CHECK constraints ported from the Oracle DDL (ddl_phase1.sql / ddl_phase2.sql).
-- Prisma cannot express CHECKs in the schema, so they live here and are also
-- enforced by service-layer validation. The enum-backed CHECKs from the DDL
-- (role / status / line_type / acc_type / movement_type / action /
-- payment_method value lists) are NOT repeated here: Prisma creates native
-- PostgreSQL ENUM types for them above, which enforce the same value lists.
-- The generated line_total columns (po_lines, quotation_lines, invoice_lines)
-- are computed in the service layer, as in the Oracle DDL where they are
-- VIRTUAL columns — see prisma/schema.prisma header comment.
-- ---------------------------------------------------------------------------
ALTER TABLE "st_customers" ADD CONSTRAINT "st_customers_email_ck" CHECK (email IS NULL OR email LIKE '%@%.%');
ALTER TABLE "st_employees" ADD CONSTRAINT "st_employees_active_ck" CHECK (is_active IN ('Y', 'N'));
ALTER TABLE "st_employees" ADD CONSTRAINT "st_employees_email_ck" CHECK (email IS NULL OR email LIKE '%@%.%');
ALTER TABLE "st_vendors" ADD CONSTRAINT "st_vendors_email_ck" CHECK (email IS NULL OR email LIKE '%@%.%');
ALTER TABLE "st_programs" ADD CONSTRAINT "st_programs_active_ck" CHECK (is_active IN ('Y', 'N'));
ALTER TABLE "st_article_combos" ADD CONSTRAINT "st_ac_qty_ck" CHECK (order_qty >= 0);
ALTER TABLE "st_article_combos" ADD CONSTRAINT "st_ac_price_ck" CHECK (unit_price >= 0);
ALTER TABLE "st_materials" ADD CONSTRAINT "st_materials_active_ck" CHECK (is_active IN ('Y', 'N'));
ALTER TABLE "st_materials" ADD CONSTRAINT "st_materials_rate_ck" CHECK (rate IS NULL OR rate >= 0);
ALTER TABLE "st_materials" ADD CONSTRAINT "st_materials_moq_ck" CHECK (moq IS NULL OR moq >= 0);
ALTER TABLE "st_accessories" ADD CONSTRAINT "st_acc_active_ck" CHECK (is_active IN ('Y', 'N'));
ALTER TABLE "st_material_vendors" ADD CONSTRAINT "st_mv_rate_ck" CHECK (rate IS NULL OR rate >= 0);
ALTER TABLE "st_accessory_vendors" ADD CONSTRAINT "st_av_rate_ck" CHECK (rate IS NULL OR rate >= 0);
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bl_one_fk_ck" CHECK ((material_id IS NOT NULL AND accessory_id IS NULL) OR (material_id IS NULL AND accessory_id IS NOT NULL));
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bl_cons_ck" CHECK (consumption > 0);
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bl_waste_ck" CHECK (waste_pct BETWEEN 0 AND 100);
ALTER TABLE "st_bom_lines" ADD CONSTRAINT "st_bl_active_ck" CHECK (active IN ('Y', 'N'));
ALTER TABLE "st_purchase_orders" ADD CONSTRAINT "st_po_total_ck" CHECK (total_amount >= 0);
ALTER TABLE "st_purchase_orders" ADD CONSTRAINT "st_po_dates_ck" CHECK (delivery_date IS NULL OR delivery_date >= po_date);
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_pl_one_fk_ck" CHECK ((material_id IS NOT NULL AND accessory_id IS NULL) OR (material_id IS NULL AND accessory_id IS NOT NULL));
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_pl_qty_ck" CHECK (po_qty >= 0);
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_pl_rate_ck" CHECK (rate >= 0);
ALTER TABLE "st_po_lines" ADD CONSTRAINT "st_pl_stock_ck" CHECK (free_stock >= 0 AND alloc_stock >= 0);
ALTER TABLE "st_po_line_splits" ADD CONSTRAINT "st_ps_qty_ck" CHECK (split_qty > 0);
ALTER TABLE "st_quotations" ADD CONSTRAINT "st_qt_total_ck" CHECK (total_amount >= 0);
ALTER TABLE "st_quotations" ADD CONSTRAINT "st_qt_dates_ck" CHECK (valid_until IS NULL OR valid_until >= quotation_date);
ALTER TABLE "st_quotation_lines" ADD CONSTRAINT "st_ql_qty_ck" CHECK (qty >= 0);
ALTER TABLE "st_quotation_lines" ADD CONSTRAINT "st_ql_price_ck" CHECK (unit_price >= 0);
ALTER TABLE "st_sales_orders" ADD CONSTRAINT "st_so_total_ck" CHECK (total_amount >= 0);
ALTER TABLE "st_sales_orders" ADD CONSTRAINT "st_so_dates_ck" CHECK (delivery_date IS NULL OR delivery_date >= order_date);
ALTER TABLE "st_delivery_lines" ADD CONSTRAINT "st_dl_qty_ck" CHECK (qty_delivered >= 0 AND qty_delivered <= qty_ordered);
ALTER TABLE "st_invoices" ADD CONSTRAINT "st_inv_total_ck" CHECK (total_amount >= 0 AND subtotal >= 0 AND tax_amount >= 0);
ALTER TABLE "st_invoices" ADD CONSTRAINT "st_inv_dates_ck" CHECK (due_date IS NULL OR due_date >= invoice_date);
ALTER TABLE "st_invoice_lines" ADD CONSTRAINT "st_il_qty_ck" CHECK (qty >= 0);
ALTER TABLE "st_invoice_lines" ADD CONSTRAINT "st_il_price_ck" CHECK (unit_price >= 0);
ALTER TABLE "st_receipts" ADD CONSTRAINT "st_rc_amount_ck" CHECK (amount > 0);
ALTER TABLE "st_pr_lines" ADD CONSTRAINT "st_prl_one_fk_ck" CHECK ((material_id IS NOT NULL AND accessory_id IS NULL) OR (material_id IS NULL AND accessory_id IS NOT NULL));
ALTER TABLE "st_pr_lines" ADD CONSTRAINT "st_prl_qty_ck" CHECK (qty_required > 0);
ALTER TABLE "st_grn_lines" ADD CONSTRAINT "st_gl_qty_ck" CHECK (qty_received >= 0 AND qty_accepted >= 0 AND qty_rejected >= 0 AND qty_accepted + qty_rejected <= qty_received);
ALTER TABLE "st_supplier_invoices" ADD CONSTRAINT "st_si_total_ck" CHECK (total_amount >= 0);
ALTER TABLE "st_vendor_payments" ADD CONSTRAINT "st_vp_amount_ck" CHECK (amount > 0);
ALTER TABLE "st_stock_ledger" ADD CONSTRAINT "st_sl_one_fk_ck" CHECK ((material_id IS NOT NULL AND accessory_id IS NULL) OR (material_id IS NULL AND accessory_id IS NOT NULL));
ALTER TABLE "st_stock_ledger" ADD CONSTRAINT "st_sl_qty_ck" CHECK (qty_in >= 0 AND qty_out >= 0);
