import api from './api';
import type { Paginated, Program, ProgramCreateInput } from '../types';

export interface ProgramListParams {
  page?: number;
  limit?: number;
  q?: string;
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

export async function listPrograms(params: ProgramListParams = {}): Promise<Paginated<Program>> {
  const { data } = await api.get('/programs', {
    params: { page: params.page ?? 1, limit: params.limit ?? 10, q: params.q || undefined },
  });
  return normalizeList<Program>(data);
}

export async function getProgram(id: string | number): Promise<Program> {
  const { data } = await api.get<Program>(`/programs/${id}`);
  return data;
}

export async function createProgram(input: ProgramCreateInput): Promise<Program> {
  const { data } = await api.post<Program>('/programs', input);
  return data;
}

export async function generateCombos(programId: string | number): Promise<unknown> {
  const { data } = await api.post(`/programs/${programId}/generate-combos`);
  return data;
}
