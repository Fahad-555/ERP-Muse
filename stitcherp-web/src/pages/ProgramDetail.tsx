import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getProgram } from '../services/programs';
import { apiErrorMessage } from '../services/api';
import type { Program } from '../types';
import { formatDate } from '../utils/format';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';

export default function ProgramDetail() {
  const { id } = useParams<{ id: string }>();
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getProgram(id)
      .then(setProgram)
      .catch((err: unknown) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Loading program…" />;

  if (error || !program) {
    return (
      <EmptyState
        icon="offline"
        title="Could not load program"
        description={error || 'The program could not be found.'}
        action={<Button onClick={() => window.location.reload()}>Retry</Button>}
      />
    );
  }

  const fields: [string, string][] = [
    ['Customer', program.customer_name ?? program.customer?.customer_name ?? '—'],
    ['Brand', program.brand],
    ['Thread Count', program.thread_count],
    ['Weave', program.weave],
    ['Season', program.season ?? '—'],
    ['Sale Order #', program.sale_order_no ?? '—'],
    ['Delivery Date', formatDate(program.delivery_date)],
    ['Currency', program.currency ?? 'PKR'],
    ['Program Manager', program.pmgr ?? '—'],
    ['Line Manager', program.lmgr ?? '—'],
    ['Remarks', program.remarks ?? '—'],
  ];

  return (
    <div className="space-y-6">
      <Card title={program.program_name} subtitle={`Program #${program.id}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge status={program.status ?? 'Active'} />
        </div>
        <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Articles, Colors & Sizes" subtitle="Matrix combinations for this program">
        <EmptyState
          title="Matrix workspace in progress"
          description="Article, color and size selection plus the combination matrix (article × color × size) and order quantities will be built here, wired to GET /api/programs/:id and POST /api/programs/:id/generate-combos."
        />
      </Card>
    </div>
  );
}
