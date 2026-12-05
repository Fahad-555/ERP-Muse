import { useEffect, useState } from 'react';
import { listBoms } from '../services/dashboard';
import { apiErrorMessage } from '../services/api';
import type { Bom } from '../types';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import DataTable from '../components/tables/DataTable';
import { usePagination } from '../hooks/usePagination';

export default function BomWorkspace() {
  const [rows, setRows] = useState<Bom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pagination = usePagination(10);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listBoms(pagination.page, pagination.limit)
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
      <Card title="BOM Workspace" subtitle="Bills of material across all programs">
        {loading ? (
          <Spinner label="Loading BOMs…" />
        ) : error ? (
          <EmptyState
            icon="offline"
            title="Backend not connected"
            description={error}
            action={<Button onClick={() => window.location.reload()}>Retry</Button>}
          />
        ) : (
          <>
            <DataTable<Bom>
              columns={[
                { key: 'bom', header: 'BOM', render: (b) => b.version_label ?? `BOM #${b.id}` },
                { key: 'program', header: 'Program', render: (b) => b.program_name ?? '—' },
                { key: 'article', header: 'Article', render: (b) => b.article ?? 'Program level' },
                { key: 'status', header: 'Approval Status', render: (b) => <Badge status={b.approval_status} /> },
                { key: 'submitted', header: 'Submitted By', render: (b) => b.submitted_by ?? '—' },
                { key: 'approved', header: 'Approved By', render: (b) => b.approved_by ?? '—' },
              ]}
              rows={rows}
              rowKey={(b) => b.id}
              emptyMessage="No BOMs yet. Create a BOM from the Create BOM page."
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

      <Card title="BOM Lines" subtitle="Fabric and accessory lines for the selected BOM">
        <EmptyState
          title="BOM line editor in progress"
          description="Selecting a BOM above will open its fabric and accessory lines here (consumption, waste %, active flag), wired to GET /api/boms/:id."
        />
      </Card>
    </div>
  );
}
