export interface User {
  id?: number | string;
  email: string;
  name?: string;
  fullName?: string;
  role?: string;
  roles?: string[];
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export interface DashboardSummary {
  activePrograms: number;
  pendingBomApprovals: number;
  pendingPoApprovals: number;
  totalPoValue: number;
  recentPrograms: Program[];
  accessoryBreakdown: { type: string; count: number }[];
}

export interface Customer {
  id: number | string;
  customer_code?: string;
  customer_name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
}

export interface Vendor {
  id: number | string;
  vendor_name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
}

export interface Material {
  id: number | string;
  item_code: string;
  description: string;
  uom: string;
  material_type?: string;
  rate?: number;
  moq?: number;
}

export interface Accessory {
  id: number | string;
  item_code: string;
  acc_type: string;
  description: string;
  uom: string;
}

export interface Program {
  id: number | string;
  program_name: string;
  customer_id?: number | string;
  customer_name?: string;
  customer?: Customer;
  brand: string;
  thread_count: string;
  weave: string;
  season?: string;
  sale_order_no?: string;
  delivery_date?: string;
  currency?: string;
  remarks?: string;
  pmgr?: string;
  lmgr?: string;
  status?: string;
  articles?: number;
  combos?: number;
  total_qty?: number;
}

export interface ProgramCreateInput {
  customer_id: number | string;
  brand: string;
  thread_count: string;
  weave: string;
  season?: string;
  sale_order_no?: string;
  delivery_date?: string;
  currency?: string;
  remarks?: string;
  pmgr?: string;
  lmgr?: string;
}

export interface Bom {
  id: number | string;
  program_id?: number | string;
  program_name?: string;
  program?: { program_name?: string };
  article?: { article_name?: string } | string;
  version_no?: number | string;
  version_label?: string;
  approval_status: string;
  submitted_by?: string;
  submitted_at?: string;
  approved_by?: string;
}

export interface PurchaseOrder {
  id: number | string;
  po_number: string;
  program_id?: number | string;
  program_name?: string;
  program?: { program_name?: string };
  customer_name?: string;
  customer?: { customer_name?: string };
  sale_order_no?: string;
  po_date?: string;
  delivery_date?: string;
  currency?: string;
  status: string;
  total_amount?: number;
  submitted_by?: string;
  submitted_at?: string;
}

export interface ApprovalItem {
  id: number | string;
  entity_type: 'BOM' | 'PO' | 'PR';
  entity_id: number | string;
  label: string;
  submitted_by?: string;
  submitted_at?: string;
  status: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}

export interface ApiError {
  message: string;
  status?: number;
}
