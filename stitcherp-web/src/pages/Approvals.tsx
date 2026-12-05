import { useEffect, useState } from 'react';
import { listPendingApprovals } from '../services/dashboard';
import { apiErrorMessage } from '../services/api';
import type { ApprovalItem } from '../types';
import { formatDate } from '../utils/format';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import DataTable from '../components/tables/DataTable';

export default function Approvals() {
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    listPendingApprovals()
      .then((res) => {
        if (!cancelled) setItems(res);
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
  }, []);

  return (
    <div className="space-y-5">
      <Card title="Pending Approvals" subtitle="BOMs and purchase orders waiting for an approver">
        {loading ? (
          <Spinner label="Loading approvals…" />
        ) : error ? (
          <EmptyState
            icon="offline"
            title="Backend not connected"
            description={error}
            action={<Button onClick={() => window.location.reload()}>Retry</Button>}
          />
        ) : (
          <DataTable<ApprovalItem>
            columns={[
              { key: 'type', header: 'Type', render: (a) => <Badge status={a.entity_type} tone="bg-slate-100 text-slate-600 ring-slate-500/20" /> },
              { key: 'label', header: 'Item', render: (a) => a.label },
              { key: 'by', header: 'Submitted By', render: (a) => a.submitted_by ?? '—' },
              { key: 'at', header: 'Submitted At', render: (a) => formatDate(a.submitted_at) },
              { key: 'status', header: 'Status', render: (a) => <Badge status={a.status} /> },
            ]}
            rows={items}
            rowKey={(a) => `${a.entity_type}-${a.id}`}
            emptyMessage="Nothing is waiting for approval right now."
          />
        )}
      </Card>

      <Card title="Approval actions" subtitle="Approve or reject with an audit record">
        <EmptyState
          title="Approve / Reject actions in progress"
          description="Approve and Reject buttons (server-side, approver must differ from submitter, recorded with actor and timestamp) will be wired here once the backend approval endpoints are available."
        />
      </Card>
    </div>
  );
}
