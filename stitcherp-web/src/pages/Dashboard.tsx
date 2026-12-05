import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, FileText, Layers, Package } from 'lucide-react';
import { getDashboardSummary, listBoms, listPurchaseOrders } from '../services/dashboard';
import { apiErrorMessage } from '../services/api';
import type { Bom, DashboardSummary, PurchaseOrder } from '../types';
import { formatCurrency, formatNumber } from '../utils/format';
import Card from '../components/ui/Card';
import KpiCard from '../components/ui/KpiCard';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import DataTable from '../components/tables/DataTable';
import Button from '../components/ui/Button';

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [boms, setBoms] = useState<Bom[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, b, p] = await Promise.all([
          getDashboardSummary(),
          listBoms(1, 5).catch(() => ({ data: [] as Bom[], total: 0, page: 1, limit: 5, totalPages: 1 })),
          listPurchaseOrders(1, 5).catch(() => ({
            data: [] as PurchaseOrder[],
            total: 0,
            page: 1,
            limit: 5,
            totalPages: 1,
          })),
        ]);
        if (cancelled) return;
        setSummary(s);
        setBoms(b.data);
        setPos(p.data);
      } catch (err) {
        if (!cancelled) setError(apiErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <Spinner label="Loading dashboard…" />;

  if (error || !summary) {
    return (
      <EmptyState
        icon="offline"
        title="Backend not connected"
        description={error || 'Could not load the dashboard. Start the StitchERP API (NestJS) on http://localhost:3000 and refresh.'}
        action={<Button onClick={() => window.location.reload()}>Retry</Button>}
      />
    );
  }

  const maxBreakdown = Math.max(1, ...summary.accessoryBreakdown.map((b) => b.count));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Active Programs"
          value={formatNumber(summary.activePrograms)}
          icon={<Package className="h-5 w-5" />}
        />
        <KpiCard
          label="Pending BOM Approvals"
          value={formatNumber(summary.pendingBomApprovals)}
          icon={<Layers className="h-5 w-5" />}
          accent="bg-amber-500"
        />
        <KpiCard
          label="Pending PO Approvals"
          value={formatNumber(summary.pendingPoApprovals)}
          icon={<FileText className="h-5 w-5" />}
          accent="bg-blue-600"
        />
        <KpiCard
          label="Total PO Value"
          value={formatCurrency(summary.totalPoValue)}
          icon={<CheckSquare className="h-5 w-5" />}
          accent="bg-brand-700"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card
          title="BOM Approval Queue"
          subtitle="Bills of material waiting for approval"
          actions={
            <Link to="/approvals" className="text-sm font-medium text-brand-700 hover:underline">
              View all
            </Link>
          }
        >
          <DataTable<Bom>
            columns={[
              { key: 'bom', header: 'BOM', render: (b) => b.version_label ?? `BOM #${b.id}` },
              { key: 'program', header: 'Program', render: (b) => b.program_name ?? '—' },
              { key: 'status', header: 'Status', render: (b) => <Badge status={b.approval_status} /> },
            ]}
            rows={boms.filter((b) => b.approval_status?.toLowerCase() === 'submitted')}
            rowKey={(b) => b.id}
            emptyMessage="No BOMs waiting for approval."
          />
        </Card>

        <Card
          title="PO Approval Queue"
          subtitle="Purchase orders waiting for approval"
          actions={
            <Link to="/approvals" className="text-sm font-medium text-brand-700 hover:underline">
              View all
            </Link>
          }
        >
          <DataTable<PurchaseOrder>
            columns={[
              { key: 'po', header: 'PO Number', render: (p) => p.po_number },
              { key: 'program', header: 'Program', render: (p) => p.program_name ?? '—' },
              { key: 'total', header: 'Total', render: (p) => formatCurrency(p.total_amount, p.currency) },
              { key: 'status', header: 'Status', render: (p) => <Badge status={p.status} /> },
            ]}
            rows={pos.filter((p) => p.status?.toLowerCase() === 'submitted')}
            rowKey={(p) => p.id}
            emptyMessage="No purchase orders waiting for approval."
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Recent Programs" subtitle="Latest programs created">
          <DataTable
            columns={[
              { key: 'name', header: 'Program', render: (p) => p.program_name },
              { key: 'customer', header: 'Customer', render: (p) => p.customer_name ?? p.customer?.customer_name ?? '—' },
              { key: 'status', header: 'Status', render: (p) => <Badge status={p.status ?? 'Active'} /> },
            ]}
            rows={summary.recentPrograms}
            rowKey={(p) => p.id}
            emptyMessage="No programs yet."
          />
        </Card>

        <Card title="Accessory Breakdown" subtitle="Accessories by type">
          {summary.accessoryBreakdown.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No accessory data yet.</p>
          ) : (
            <ul className="space-y-3 py-1">
              {summary.accessoryBreakdown.map((item) => (
                <li key={item.type} className="flex items-center gap-3">
                  <span className="w-16 shrink-0 text-sm font-medium text-slate-700">{item.type}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{ width: `${Math.round((item.count / maxBreakdown) * 100)}%` }}
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right text-sm text-slate-600">{item.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
