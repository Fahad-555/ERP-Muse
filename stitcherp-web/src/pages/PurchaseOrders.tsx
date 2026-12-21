import { useEffect, useState } from 'react';
import { listCustomers, listPurchaseOrders, listVendors } from '../services/dashboard';
import { listPrograms } from '../services/programs';
import { createPurchaseOrder } from '../services/erp';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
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
  const [opts,setOpts]=useState<any>({programs:[],customers:[],vendors:[]}); const [form,setForm]=useState({program_id:'',customer_id:'',vendor_id:'',qty:'1000',rate:'500',po_date:new Date().toISOString().slice(0,10),delivery_date:'',currency:'PKR'}); const [msg,setMsg]=useState('');
  useEffect(()=>{Promise.all([listPrograms({limit:50}),listCustomers(1,50),listVendors(1,50)]).then(([a,b,c])=>{setOpts({programs:a.data,customers:b.data,vendors:c.data});setForm(f=>({...f,program_id:String(a.data[0]?.id??''),customer_id:String(b.data[0]?.id??''),vendor_id:String(c.data[0]?.id??'')}))}).catch(()=>{})},[]);
  const submit=async()=>{if(!form.program_id||!form.customer_id){setMsg('Program and customer are required.');return}if(!(Number(form.qty)>0)||!(Number(form.rate)>0)){setMsg('Quantity and rate must be greater than zero.');return}const total=(Number(form.qty)||0)*(Number(form.rate)||0);try{const po:any=await createPurchaseOrder({program_id:Number(form.program_id),customer_id:Number(form.customer_id),po_date:form.po_date,delivery_date:form.delivery_date||undefined,currency:form.currency,total_amount:total});setRows([po,...rows]);pagination.setTotal(pagination.total+1);setMsg(`PO ${po.po_number} created and submitted for approval. Total ${total.toLocaleString()}`)}catch(e){setMsg(apiErrorMessage(e))}};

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
                { key: 'program', header: 'Program', render: (p) => p.program?.program_name ?? p.program_name ?? '—' },
                { key: 'customer', header: 'Customer', render: (p) => p.customer?.customer_name ?? p.customer_name ?? '—' },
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

      <Card title="New Purchase Order" subtitle="Program, customer, vendor, qty and rate — submit for approval">
        {msg && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
        <div className="grid gap-4 md:grid-cols-3">
          <Select label="Program" value={form.program_id} onChange={e=>setForm({...form,program_id:e.target.value})}>{opts.programs.map((x:any)=><option key={x.id} value={x.id}>{x.program_name}</option>)}</Select>
          <Select label="Customer" value={form.customer_id} onChange={e=>setForm({...form,customer_id:e.target.value})}>{opts.customers.map((x:any)=><option key={x.id} value={x.id}>{x.customer_name}</option>)}</Select>
          <Select label="Vendor" value={form.vendor_id} onChange={e=>setForm({...form,vendor_id:e.target.value})}>{opts.vendors.map((x:any)=><option key={x.id} value={x.id}>{x.vendor_name}</option>)}</Select>
          <Input label="PO date" type="date" value={form.po_date} onChange={e=>setForm({...form,po_date:e.target.value})}/>
          <Input label="Delivery date" type="date" value={form.delivery_date} onChange={e=>setForm({...form,delivery_date:e.target.value})}/>
          <Input label="Quantity" type="number" value={form.qty} onChange={e=>setForm({...form,qty:e.target.value})}/>
          <Input label="Rate" type="number" value={form.rate} onChange={e=>setForm({...form,rate:e.target.value})}/>
          <Select label="Currency" value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}><option>PKR</option><option>USD</option><option>EUR</option></Select>
          <div className="flex items-end pb-2 text-sm font-semibold">Total: {((Number(form.qty)||0)*(Number(form.rate)||0)).toLocaleString()} {form.currency}</div>
        </div><div className="mt-5"><Button onClick={submit}>Create & submit PO</Button></div>
      </Card>
    </div>
  );
}
