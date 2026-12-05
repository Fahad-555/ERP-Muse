import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { createProgram, listPrograms } from '../services/programs';
import { listCustomers } from '../services/dashboard';
import { apiErrorMessage } from '../services/api';
import type { Customer, Program } from '../types';
import { buildProgramName, formatNumber } from '../utils/format';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Pagination from '../components/ui/Pagination';
import DataTable from '../components/tables/DataTable';
import { usePagination } from '../hooks/usePagination';

const THREAD_COUNTS = ['T144', 'T200', 'T400', 'T600'];
const WEAVES = ['Percale', 'Sateen', 'Twill', 'Dobby', 'Jacquard'];
const CURRENCIES = ['PKR', 'USD', 'EUR', 'GBP'];

interface CreateFormState {
  customer_id: string;
  brand: string;
  thread_count: string;
  weave: string;
  season: string;
  sale_order_no: string;
  delivery_date: string;
  currency: string;
  remarks: string;
  pmgr: string;
  lmgr: string;
}

const EMPTY_FORM: CreateFormState = {
  customer_id: '',
  brand: '',
  thread_count: 'T144',
  weave: 'Percale',
  season: '',
  sale_order_no: '',
  delivery_date: '',
  currency: 'PKR',
  remarks: '',
  pmgr: '',
  lmgr: '',
};

export default function Programs() {
  const [rows, setRows] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CreateFormState, string>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const pagination = usePagination(10);
  const location = useLocation();

  // The "Create Program" nav item lands on /programs/new — open the form.
  useEffect(() => {
    if (location.pathname === '/programs/new') setModalOpen(true);
  }, [location.pathname]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listPrograms({ page: pagination.page, limit: pagination.limit, q: search });
      setRows(res.data);
      pagination.setTotal(res.total);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    listCustomers(1, 100)
      .then((res) => setCustomers(res.data))
      .catch(() => setCustomers([]));
  }, []);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    pagination.setPage(1);
    setSearch(searchInput.trim());
  }

  const selectedCustomer = customers.find((c) => String(c.id) === form.customer_id);
  const previewName = buildProgramName(
    selectedCustomer?.customer_code ?? selectedCustomer?.customer_name ?? '',
    form.brand,
    form.thread_count,
    form.weave,
  );

  function validateForm(): boolean {
    const errors: Partial<Record<keyof CreateFormState, string>> = {};
    if (!form.customer_id) errors.customer_id = 'Customer is required.';
    if (!form.brand.trim()) errors.brand = 'Brand is required.';
    if (!form.thread_count) errors.thread_count = 'Thread count is required.';
    if (!form.weave) errors.weave = 'Weave is required.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!validateForm()) return;
    setSaving(true);
    try {
      await createProgram({
        customer_id: form.customer_id,
        brand: form.brand.trim(),
        thread_count: form.thread_count,
        weave: form.weave,
        season: form.season.trim() || undefined,
        sale_order_no: form.sale_order_no.trim() || undefined,
        delivery_date: form.delivery_date || undefined,
        currency: form.currency,
        remarks: form.remarks.trim() || undefined,
        pmgr: form.pmgr.trim() || undefined,
        lmgr: form.lmgr.trim() || undefined,
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      setFormErrors({});
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const setField = <K extends keyof CreateFormState>(key: K, value: CreateFormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFormErrors((e) => ({ ...e, [key]: undefined }));
  };

  return (
    <div className="space-y-5">
      <Card
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Program
          </Button>
        }
      >
        <form onSubmit={handleSearchSubmit} className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search programs by name, customer or brand…"
              aria-label="Search programs"
              className="h-10 min-h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm focus:border-brand-700 focus:ring-2 focus:ring-brand-500/30 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        {loading ? (
          <Spinner label="Loading programs…" />
        ) : error ? (
          <EmptyState
            icon="offline"
            title="Backend not connected"
            description={error}
            action={<Button onClick={load}>Retry</Button>}
          />
        ) : (
          <>
            <DataTable<Program>
              columns={[
                {
                  key: 'name',
                  header: 'Program Name',
                  render: (p) => (
                    <Link to={`/programs/${p.id}`} className="font-medium text-brand-800 hover:underline">
                      {p.program_name}
                    </Link>
                  ),
                },
                { key: 'customer', header: 'Customer', render: (p) => p.customer_name ?? p.customer?.customer_name ?? '—' },
                { key: 'brand', header: 'Brand', render: (p) => p.brand },
                { key: 'thread', header: 'Thread', render: (p) => p.thread_count },
                { key: 'weave', header: 'Weave', render: (p) => p.weave },
                { key: 'combos', header: 'Combos', render: (p) => formatNumber(p.combos) },
                { key: 'qty', header: 'Total Qty', render: (p) => formatNumber(p.total_qty) },
                { key: 'status', header: 'Status', render: (p) => <Badge status={p.status ?? 'Active'} /> },
              ]}
              rows={rows}
              rowKey={(p) => p.id}
              emptyMessage="No programs found. Create your first program to get started."
            />
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={pagination.setPage}
            />
          </>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Program"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => (document.getElementById('create-program-form') as HTMLFormElement | null)?.requestSubmit()}>
              Create Program
            </Button>
          </>
        }
      >
        <form id="create-program-form" onSubmit={handleCreate} noValidate>
          {formError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
              {formError}
            </div>
          )}

          {previewName && (
            <div className="mb-4 rounded-lg bg-brand-50 px-3 py-2.5 text-sm text-brand-950">
              <span className="font-medium">Program name preview: </span>
              {previewName}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Customer"
              name="customer_id"
              value={form.customer_id}
              onChange={(e) => setField('customer_id', e.target.value)}
              error={formErrors.customer_id}
              required
            >
              <option value="">Select a customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.customer_name}
                </option>
              ))}
            </Select>
            <Input
              label="Brand"
              name="brand"
              value={form.brand}
              onChange={(e) => setField('brand', e.target.value)}
              error={formErrors.brand}
              placeholder="e.g. Bouchara Home"
              required
            />
            <Select
              label="Thread Count"
              name="thread_count"
              value={form.thread_count}
              onChange={(e) => setField('thread_count', e.target.value)}
              error={formErrors.thread_count}
              required
            >
              {THREAD_COUNTS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Select
              label="Weave"
              name="weave"
              value={form.weave}
              onChange={(e) => setField('weave', e.target.value)}
              error={formErrors.weave}
              required
            >
              {WEAVES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </Select>
            <Input
              label="Season"
              name="season"
              value={form.season}
              onChange={(e) => setField('season', e.target.value)}
              placeholder="e.g. SUMMER-26"
            />
            <Input
              label="Sale Order #"
              name="sale_order_no"
              value={form.sale_order_no}
              onChange={(e) => setField('sale_order_no', e.target.value)}
              placeholder="e.g. 19626"
            />
            <Input
              label="Delivery Date"
              name="delivery_date"
              type="date"
              value={form.delivery_date}
              onChange={(e) => setField('delivery_date', e.target.value)}
            />
            <Select
              label="Currency"
              name="currency"
              value={form.currency}
              onChange={(e) => setField('currency', e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Input
              label="Program Manager"
              name="pmgr"
              value={form.pmgr}
              onChange={(e) => setField('pmgr', e.target.value)}
              placeholder="Program manager name"
            />
            <Input
              label="Line Manager"
              name="lmgr"
              value={form.lmgr}
              onChange={(e) => setField('lmgr', e.target.value)}
              placeholder="Line manager name"
            />
            <div className="sm:col-span-2">
              <label htmlFor="remarks" className="mb-1.5 block text-sm font-medium text-slate-700">
                Remarks
              </label>
              <textarea
                id="remarks"
                name="remarks"
                rows={3}
                value={form.remarks}
                onChange={(e) => setField('remarks', e.target.value)}
                placeholder="Any notes about this program…"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-700 focus:ring-2 focus:ring-brand-500/30 focus:outline-none"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
