import api from './api';
import type {
  Accessory,
  ApprovalItem,
  Bom,
  Customer,
  DashboardSummary,
  Material,
  Paginated,
  PurchaseOrder,
  Vendor,
} from '../types';

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await api.get<DashboardSummary>('/dashboard/summary');
  return {
    activePrograms: data.activePrograms ?? 0,
    pendingBomApprovals: data.pendingBomApprovals ?? 0,
    pendingPoApprovals: data.pendingPoApprovals ?? 0,
    totalPoValue: data.totalPoValue ?? 0,
    recentPrograms: data.recentPrograms ?? [],
    accessoryBreakdown: data.accessoryBreakdown ?? [],
  };
}

function normalizeList<T>(payload: unknown): Paginated<T> {
  if (Array.isArray(payload)) {
    return { data: payload, total: payload.length, page: 1, limit: payload.length, totalPages: 1 };
  }
  const p = payload as Paginated<T> & { items?: T[]; count?: number };
  const data = p.data ?? p.items ?? [];
  const total = p.total ?? p.count ?? data.length;
  const limit = p.limit ?? 10;
  return {
    data,
    total,
    page: p.page ?? 1,
    limit,
    totalPages: p.totalPages ?? Math.max(1, Math.ceil(total / limit)),
  };
}

export async function listCustomers(page = 1, limit = 50): Promise<Paginated<Customer>> {
  const { data } = await api.get('/customers', { params: { page, limit } });
  return normalizeList<Customer>(data);
}

export async function listVendors(page = 1, limit = 50): Promise<Paginated<Vendor>> {
  const { data } = await api.get('/vendors', { params: { page, limit } });
  return normalizeList<Vendor>(data);
}

export async function listMaterials(page = 1, limit = 50): Promise<Paginated<Material>> {
  const { data } = await api.get('/materials', { params: { page, limit } });
  return normalizeList<Material>(data);
}

export async function listAccessories(page = 1, limit = 10): Promise<Paginated<Accessory>> {
  const { data } = await api.get('/accessories', { params: { page, limit } });
  return normalizeList<Accessory>(data);
}

export async function listBoms(page = 1, limit = 10): Promise<Paginated<Bom>> {
  const { data } = await api.get('/boms', { params: { page, limit } });
  return normalizeList<Bom>(data);
}

export async function listPurchaseOrders(page = 1, limit = 10): Promise<Paginated<PurchaseOrder>> {
  const { data } = await api.get('/purchase-orders', { params: { page, limit } });
  return normalizeList<PurchaseOrder>(data);
}

export async function listPendingApprovals(): Promise<ApprovalItem[]> {
  const { data } = await api.get('/approvals/pending');
  if (Array.isArray(data)) return data as ApprovalItem[];
  const wrapped = data as { data?: ApprovalItem[]; items?: ApprovalItem[] };
  return wrapped.data ?? wrapped.items ?? [];
}
