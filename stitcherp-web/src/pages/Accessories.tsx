import { useEffect, useState } from 'react';
import { listAccessories } from '../services/dashboard';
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

      <Card title="New Accessory" subtitle="Type-driven accessory definition">
        <EmptyState
          title="Accessory form in progress"
          description="The type-driven form (12 accessory types with auto-generated item code TYPE.SEG2.SEG3.COLOR) will be built here, wired to POST /api/accessories once the backend endpoint is available."
        />
      </Card>
    </div>
  );
}
