import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';

export default function CreateBom() {
  return (
    <div className="space-y-5">
      <Card title="Create BOM" subtitle="BOM header — program, article, version and approval status">
        <EmptyState
          title="BOM builder in progress"
          description="The BOM builder (header + fabric lines tab + accessories lines tab with consumption and waste % 0–100, plus the previously created BOMs list) will be built here, wired to POST /api/boms once the backend endpoint is available. BOMs already created can be viewed in the BOM Workspace."
        />
      </Card>
    </div>
  );
}
