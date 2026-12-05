import { useEffect, useState } from 'react';
import { listPurchaseOrders } from '../services/dashboard';
import { apiErrorMessage } from '../services/api';
import type { PurchaseOrder } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import DataTable from '../components/tables/DataTable';
import { usePagination } from '../hooks/usePagination';

export default function PurchaseOrders() {
  const [rows, setRows] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pagination = usePagination(10);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listPurchaseOrders(pagination.page, pagination.limit)
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        pagination.setTotal(res.total);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page]);

  return (
    <div className="space-y-5">
      <Card title="Purchase Orders" subtitle="All purchase orders — header, lines, vendors and totals">
        {loading ? (
          <Spinner label="Loading purchase orders…" />
        ) : error ? (
          <EmptyState
            icon="offline"
            title="Backend not connected"
            description={error}
            action={<Button onClick={() => window.location.reload()}>Retry</Button>}
          />
        ) : (
          <>
            <DataTable<PurchaseOrder>
              columns={[
                { key: 'po', header: 'PO Number', render: (p) => p.po_number },
                { key: 'program', header: 'Program', render: (p) => p.program_name ?? '—' },
                { key: 'customer', header: 'Customer', render: (p) => p.customer_name ?? '—' },
                { key: 'date', header: 'PO Date', render: (p) => formatDate(p.po_date) },
                { key: 'total', header: 'Total', render: (p) => formatCurrency(p.total_amount, p.currency) },
                { key: 'status', header: 'Status', render: (p) => <Badge status={p.status} /> },
              ]}
              rows={rows}
              rowKey={(p) => p.id}
              emptyMessage="No purchase orders yet."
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

      <Card title="New Purchase Order" subtitle="Load from an approved BOM">
        <EmptyState
          title="PO builder in progress"
          description="The PO builder (header auto-filled from the program, “Load from Approved BOM” lines, per-line vendor, MOQ and rate, currency-aware totals) will be built here, wired to POST /api/purchase-orders once the backend endpoint is available."
        />
      </Card>
    </div>
  );
}
