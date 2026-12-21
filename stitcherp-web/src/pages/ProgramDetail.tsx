import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getProgram } from '../services/programs';
import { apiErrorMessage } from '../services/api';
import type { Program } from '../types';
import { formatDate } from '../utils/format';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import DataTable from '../components/tables/DataTable';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';

export default function ProgramDetail() {
  const { id } = useParams<{ id: string }>();
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [articles, setArticles] = useState('Duvet Cover, Flat Sheet');
  const [colors, setColors] = useState('White, Ivory');
  const [sizes, setSizes] = useState('Single, Double, King');
  const [qty, setQty] = useState('1000');
  const [combos, setCombos] = useState<{id:string;article:string;color:string;size:string;qty:number}[]>([]);
  const [matrixMsg, setMatrixMsg] = useState('');
  const split=(s:string)=>s.split(',').map(x=>x.trim()).filter(Boolean);
  const generate=()=>{const a=split(articles),c=split(colors),s=split(sizes),q=Number(qty);if(!a.length||!c.length||!s.length||!(q>0)){setMatrixMsg('Enter at least one article, color and size, and a quantity greater than zero.');return}const rows=a.flatMap(article=>c.flatMap(color=>s.map(size=>({id:`${article}-${color}-${size}`,article,color,size,qty:q}))));setCombos(rows);setMatrixMsg(`${rows.length} combinations generated. Total quantity ${(rows.length*q).toLocaleString()}.`)};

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

      <Card title="Articles, Colors & Sizes" subtitle="Generate the combination matrix (article × color × size)">
        <div className="grid gap-4 md:grid-cols-4">
          <Input label="Articles (comma separated)" value={articles} onChange={(e)=>setArticles(e.target.value)} />
          <Input label="Colors (comma separated)" value={colors} onChange={(e)=>setColors(e.target.value)} />
          <Input label="Sizes (comma separated)" value={sizes} onChange={(e)=>setSizes(e.target.value)} />
          <Input label="Qty per combination" type="number" value={qty} onChange={(e)=>setQty(e.target.value)} />
        </div>
        <div className="mt-4 flex items-center gap-3"><Button onClick={generate}>Generate combinations</Button>{matrixMsg && <p className="text-sm text-slate-600">{matrixMsg}</p>}</div>
        {combos.length>0 && <div className="mt-4"><DataTable columns={[{key:'a',header:'Article',render:(r:any)=>r.article},{key:'c',header:'Color',render:(r:any)=>r.color},{key:'s',header:'Size',render:(r:any)=>r.size},{key:'q',header:'Qty',render:(r:any)=>r.qty.toLocaleString()}]} rows={combos} rowKey={(r:any)=>r.id} /></div>}
      </Card>
    </div>
  );
}
