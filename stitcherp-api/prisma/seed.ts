/**
 * StitchERP seed — masters + article matrix + seed ADMIN user.
 *
 * Run:  npm run db:seed        (tsx prisma/seed.ts)
 * Needs a live PostgreSQL at DATABASE_URL (see .env). NOT run against any
 * live DB yet — there is no database on this VM. Idempotent: every row is
 * upserted on its unique key, so re-running is safe.
 *
 * Seed ADMIN credentials come ONLY from SEED_ADMIN_EMAIL /
 * SEED_ADMIN_PASSWORD in .env — never hard-code them here.
 */
import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { PrismaClient, type Role } from '@prisma/client';

const prisma = new PrismaClient();

const CUSTOMERS: Array<{ customerCode: string; customerName: string }> = [
  { customerCode: 'BOUCHARA', customerName: 'Bouchara' },
  { customerCode: 'IKEA', customerName: 'IKEA' },
  { customerCode: 'ABBASCO', customerName: 'Abbas & Co' },
  { customerCode: 'PRIMARK', customerName: 'Primark' },
  { customerCode: 'WALMART', customerName: 'Walmart' },
  { customerCode: 'XYZGROUP', customerName: 'XYZ Home Group' },
];

const VENDORS: string[] = [
  'Gul Ahmed Textile Mills',
  'Nishat Mills Ltd',
  'Interspan Fabrics',
  'Ahmad Poly Bags (PVT) LTD',
  'YKK Pakistan',
  'SBS Pakistan',
  'ABC Textiles',
  'Local Supplier',
];

const EMPLOYEES: Array<{ empName: string; role: Role }> = [
  { empName: 'Khayam Shah', role: 'MANAGER' },
  { empName: 'Ahmed Ali', role: 'MANAGER' },
  { empName: 'Saad Khan', role: 'APPROVER' },
  { empName: 'Bilal Ahmad', role: 'MERCHANDISER' },
];

const ARTICLES: string[] = [
  'Bed Sheet Set',
  'Pillow Case',
  'Duvet Cover',
  'Comforter',
  'Quilt',
  'Bath Towel',
  'Curtain',
];

const COLORS: string[] = ['Ivory', 'White', 'Navy', 'Black', 'Grey'];

const SIZES: string[] = ['Single', 'Double', 'Queen', 'King'];

const MATERIALS: Array<{ itemCode: string; description: string }> = [
  { itemCode: 'FAB001001', description: 'Cotton Fabric 200TC' },
  { itemCode: 'FAB001002', description: 'Cotton Fabric 300TC' },
  { itemCode: 'FAB001003', description: 'Percale Fabric 200TC' },
  { itemCode: 'FAB001004', description: 'Sateen Fabric 300TC' },
  { itemCode: 'FAB001005', description: 'Flannel Fabric' },
];

// Valid Bed Sheet Set colour/size triples (Oracle matrix rule).
// NOTE: Bed Sheet Set + Ivory + King is explicitly NOT allowed.
const MATRIX_TRIPLES: Array<[string, string, string]> = [
  ['Bed Sheet Set', 'Ivory', 'Queen'],
  ['Bed Sheet Set', 'Navy', 'King'],
  ['Bed Sheet Set', 'White', 'King'],
  ['Bed Sheet Set', 'White', 'Queen'],
];

async function main(): Promise<void> {
  for (const c of CUSTOMERS) {
    await prisma.customer.upsert({
      where: { customerCode: c.customerCode },
      update: { customerName: c.customerName },
      create: c,
    });
  }
  console.log(`seed: ${CUSTOMERS.length} customers`);

  for (const vendorName of VENDORS) {
    await prisma.vendor.upsert({
      where: { vendorName },
      update: {},
      create: { vendorName },
    });
  }
  console.log(`seed: ${VENDORS.length} vendors`);

  for (const e of EMPLOYEES) {
    await prisma.employee.upsert({
      // No unique key on (emp_name, role); match on name via findFirst.
      where: { email: `${e.empName.toLowerCase().replace(/[^a-z]+/g, '.')}@stitcherp.local` },
      update: { role: e.role },
      create: {
        empName: e.empName,
        role: e.role,
        email: `${e.empName.toLowerCase().replace(/[^a-z]+/g, '.')}@stitcherp.local`,
      },
    });
  }
  console.log(`seed: ${EMPLOYEES.length} employees`);

  const articleIds = new Map<string, number>();
  for (const articleName of ARTICLES) {
    const row = await prisma.article.upsert({
      where: { articleName },
      update: {},
      create: { articleName },
    });
    articleIds.set(articleName, row.id);
  }

  const colorIds = new Map<string, number>();
  for (const colorName of COLORS) {
    const row = await prisma.color.upsert({
      where: { colorName },
      update: {},
      create: { colorName },
    });
    colorIds.set(colorName, row.id);
  }

  const sizeIds = new Map<string, number>();
  for (const [i, sizeName] of SIZES.entries()) {
    const row = await prisma.size.upsert({
      where: { sizeName },
      update: { sortOrder: i + 1 },
      create: { sizeName, sortOrder: i + 1 },
    });
    sizeIds.set(sizeName, row.id);
  }
  console.log(`seed: ${ARTICLES.length} articles, ${COLORS.length} colors, ${SIZES.length} sizes`);

  for (const [article, color, size] of MATRIX_TRIPLES) {
    await prisma.articleMatrix.upsert({
      where: {
        articleId_colorId_sizeId: {
          articleId: articleIds.get(article)!,
          colorId: colorIds.get(color)!,
          sizeId: sizeIds.get(size)!,
        },
      },
      update: {},
      create: {
        articleId: articleIds.get(article)!,
        colorId: colorIds.get(color)!,
        sizeId: sizeIds.get(size)!,
      },
    });
  }
  console.log(`seed: ${MATRIX_TRIPLES.length} article-matrix triples (Ivory+King excluded)`);

  for (const m of MATERIALS) {
    await prisma.material.upsert({
      where: { itemCode: m.itemCode },
      update: { description: m.description },
      create: { ...m, uom: 'MTR', materialType: 'FABRIC' },
    });
  }
  console.log(`seed: ${MATERIALS.length} materials (FAB001001-FAB001005)`);

  // Seed ADMIN — pre-verified, credentials only from .env.
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in .env');
  }
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: 'StitchERP Admin', role: 'ADMIN', isVerified: true, isActive: true },
    create: {
      name: 'StitchERP Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
      isVerified: true,
      isActive: true,
    },
  });
  console.log('seed: ADMIN user (pre-verified)');
}

main()
  .catch((err: unknown) => {
    console.error('seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
