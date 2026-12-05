import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';

export default function Reports() {
  return (
    <div className="space-y-5">
      <Card title="Reports" subtitle="Program status, BOM cost, PO by vendor, pending approvals and stock">
        <EmptyState
          title="Reports in progress"
          description="Reports (program status, PO value by customer, BOM cost, pending approvals, delivery and invoice ageing, stock report) will be built here once the backend reporting endpoints are available. The dashboard already shows the key live KPIs."
        />
      </Card>
    </div>
  );
}
