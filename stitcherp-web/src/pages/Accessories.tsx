import { useEffect, useState } from 'react';
import { listAccessories } from '../services/dashboard';
import { createAccessory } from '../services/erp';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { apiErrorMessage } from '../services/api';
import type { Accessory } from '../types';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import Pagination from '../components/ui/Pagination';
import DataTable from '../components/tables/DataTable';
import { usePagination } from '../hooks/usePagination';

export default function Accessories() {
  const [rows, setRows] = useState<Accessory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pagination = usePagination(10);
  const [form,setForm]=useState({acc_type:'ZIP',description:'',uom:'PCS',color:'WHT'}); const [msg,setMsg]=useState('');
  const submit=async()=>{if(!form.description.trim()){setMsg('Description required hai.');return}const code=`${form.acc_type}.${form.description.trim().split(/\s+/)[0].toUpperCase().slice(0,6)}.${form.color}`;try{const row:any=await createAccessory({item_code:code,acc_type:form.acc_type,description:form.description,uom:form.uom});setRows([row,...rows]);pagination.setTotal(pagination.total+1);setMsg(`Accessory ${code} saved.`);setForm({...form,description:''})}catch(e){setMsg(apiErrorMessage(e))}};

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listAccessories(pagination.page, pagination.limit)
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
      <Card title="Saved Accessories" subtitle="Accessories by type — ZIP, BTN, LAB, TAG, INS, PBG, CTN, PIP, LAC, ELS, DRS, HAN">
        {loading ? (
          <Spinner label="Loading accessories…" />
        ) : error ? (
          <EmptyState
            icon="offline"
            title="Backend not connected"
            description={error}
            action={<Button onClick={() => window.location.reload()}>Retry</Button>}
          />
        ) : (
          <>
            <DataTable<Accessory>
              columns={[
                { key: 'code', header: 'Item Code', render: (a) => a.item_code },
                { key: 'type', header: 'Type', render: (a) => a.acc_type },
                { key: 'desc', header: 'Description', render: (a) => a.description },
                { key: 'uom', header: 'UOM', render: (a) => a.uom },
              ]}
              rows={rows}
              rowKey={(a) => a.id}
              emptyMessage="No accessories saved yet."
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

      <Card title="New Accessory" subtitle="Type-driven accessory — item code auto-generated">
        {msg && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
        <div className="grid gap-4 md:grid-cols-4">
          <Select label="Type" value={form.acc_type} onChange={e=>setForm({...form,acc_type:e.target.value})}>{['ZIP','BTN','LAB','TAG','INS','PBG','CTN','PIP','LAC','ELS','DRS','HAN'].map(t=><option key={t}>{t}</option>)}</Select>
          <Input label="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="5 inch white zip"/>
          <Input label="Color code" value={form.color} onChange={e=>setForm({...form,color:e.target.value.toUpperCase()})}/>
          <Select label="UOM" value={form.uom} onChange={e=>setForm({...form,uom:e.target.value})}><option>PCS</option><option>MTR</option><option>KG</option><option>SET</option></Select>
        </div><div className="mt-5"><Button onClick={submit}>Save accessory</Button></div>
      </Card>
    </div>
  );
}
