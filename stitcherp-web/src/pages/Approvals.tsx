import { useEffect, useState } from 'react';
import { listPendingApprovals } from '../services/dashboard';
import { transitionApproval } from '../services/erp';
import { apiErrorMessage } from '../services/api';
import type { ApprovalItem } from '../types';
import { formatDateTime } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import DataTable from '../components/tables/DataTable';

export default function Approvals() {
  const { user } = useAuth();
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [msg,setMsg]=useState(''); const act=async(a:ApprovalItem,action:'approve'|'reject')=>{let remarks='';if(action==='approve'){if(!window.confirm(`Approve ${a.label}?`))return}else{remarks=window.prompt(`Reason for rejecting ${a.label} (required):`)??'';if(!remarks.trim()){setMsg('Rejection cancelled — a reason is required.');return}}try{await transitionApproval(a.entity_type,Number(a.entity_id??a.id),action,remarks);setItems(items.filter(x=>!(x.entity_type===a.entity_type&&String(x.entity_id??x.id)===String(a.entity_id??a.id))));setMsg(`${a.label} ${action==='approve'?'approved':'rejected'} — audit recorded.`)}catch(e){setMsg(apiErrorMessage(e))}};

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
              { key: 'at', header: 'Submitted At', render: (a) => formatDateTime(a.submitted_at) },
              { key: 'status', header: 'Status', render: (a) => <Badge status={a.status} /> }, { key:'actions',header:'Actions',render:(a)=>a.submitted_by&&user?.email&&a.submitted_by.toLowerCase()===user.email.toLowerCase()?(<span className="text-xs text-slate-500">Own submission — another approver required</span>):(<span className="flex gap-2"><Button size="sm" onClick={()=>act(a,'approve')}>Approve</Button><Button size="sm" variant="danger" onClick={()=>act(a,'reject')}>Reject</Button></span>) },
            ]}
            rows={items}
            rowKey={(a) => `${a.entity_type}-${a.id}`}
            emptyMessage="Nothing is waiting for approval right now."
          />
        )}
      </Card>

      {msg && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
    </div>
  );
}
