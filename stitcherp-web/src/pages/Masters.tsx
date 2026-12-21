import { useEffect, useState } from 'react';
import { listCustomers, listMaterials, listVendors } from '../services/dashboard';
import { createMaster } from '../services/erp';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { apiErrorMessage } from '../services/api';
import type { Customer, Material, Vendor } from '../types';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import DataTable from '../components/tables/DataTable';

export default function Masters() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [kind,setKind]=useState<'customers'|'vendors'|'materials'>('customers'); const [name,setName]=useState(''); const [code,setCode]=useState(''); const [msg,setMsg]=useState('');
  const add=async()=>{if(!name.trim())return;const row:any=kind==='customers'?{customer_code:code||`CUS-${customers.length+1}`,customer_name:name}:kind==='vendors'?{vendor_name:name}:{item_code:code||`MAT-${materials.length+1}`,description:name,uom:'MTR',material_type:'Fabric'};try{const saved:any=await createMaster(kind,row);if(kind==='customers')setCustomers([saved,...customers]);else if(kind==='vendors')setVendors([saved,...vendors]);else setMaterials([saved,...materials]);setName('');setCode('');setMsg('Master record saved.')}catch(e){setMsg(apiErrorMessage(e))}};

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listCustomers(1, 10).catch(() => ({ data: [] as Customer[], total: 0, page: 1, limit: 10, totalPages: 1 })),
      listVendors(1, 10).catch(() => ({ data: [] as Vendor[], total: 0, page: 1, limit: 10, totalPages: 1 })),
      listMaterials(1, 10).catch(() => ({ data: [] as Material[], total: 0, page: 1, limit: 10, totalPages: 1 })),
    ])
      .then(([c, v, m]) => {
        if (cancelled) return;
        setCustomers(c.data);
        setVendors(v.data);
        setMaterials(m.data);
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

  if (loading) return <Spinner label="Loading masters…" />;

  if (error) {
    return (
      <EmptyState
        icon="offline"
        title="Backend not connected"
        description={error}
        action={<Button onClick={() => window.location.reload()}>Retry</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card title="Add master record" subtitle="Customer, vendor ya material add karo">
        {msg && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>}
        <div className="grid gap-4 md:grid-cols-4"><Select label="Type" value={kind} onChange={e=>setKind(e.target.value as any)}><option value="customers">Customer</option><option value="vendors">Vendor</option><option value="materials">Material</option></Select><Input label="Code (optional)" value={code} onChange={e=>setCode(e.target.value)}/><Input label="Name / description" value={name} onChange={e=>setName(e.target.value)}/><div className="flex items-end"><Button onClick={add}>Add record</Button></div></div>
      </Card>
      <Card title="Customers" subtitle="Customer master data">
        <DataTable<Customer>
          columns={[
            { key: 'code', header: 'Code', render: (c) => c.customer_code ?? '—' },
            { key: 'name', header: 'Name', render: (c) => c.customer_name },
            { key: 'contact', header: 'Contact Person', render: (c) => c.contact_person ?? '—' },
            { key: 'email', header: 'Email', render: (c) => c.email ?? '—' },
            { key: 'phone', header: 'Phone', render: (c) => c.phone ?? '—' },
          ]}
          rows={customers}
          rowKey={(c) => c.id}
          emptyMessage="No customers yet."
        />
      </Card>

      <Card title="Vendors" subtitle="Supplier master data">
        <DataTable<Vendor>
          columns={[
            { key: 'name', header: 'Name', render: (v) => v.vendor_name },
            { key: 'contact', header: 'Contact Person', render: (v) => v.contact_person ?? '—' },
            { key: 'email', header: 'Email', render: (v) => v.email ?? '—' },
            { key: 'phone', header: 'Phone', render: (v) => v.phone ?? '—' },
          ]}
          rows={vendors}
          rowKey={(v) => v.id}
          emptyMessage="No vendors yet."
        />
      </Card>

      <Card title="Materials" subtitle="Fabric / material master data">
        <DataTable<Material>
          columns={[
            { key: 'code', header: 'Item Code', render: (m) => m.item_code },
            { key: 'desc', header: 'Description', render: (m) => m.description },
            { key: 'uom', header: 'UOM', render: (m) => m.uom },
            { key: 'type', header: 'Type', render: (m) => m.material_type ?? '—' },
          ]}
          rows={materials}
          rowKey={(m) => m.id}
          emptyMessage="No materials yet."
        />
      </Card>
    </div>
  );
}
