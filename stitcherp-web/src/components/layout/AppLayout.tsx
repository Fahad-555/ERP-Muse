import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileDrawer from './MobileDrawer';

const TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/programs': 'Programs',
  '/programs/new': 'Create Program',
  '/bom-workspace': 'BOM Workspace',
  '/accessories': 'Accessories',
  '/boms/new': 'Create BOM',
  '/purchase-orders': 'Purchase Orders',
  '/approvals': 'Approvals',
  '/reports': 'Reports',
  '/masters': 'Masters',
};

function titleFor(pathname: string): string {
  if (pathname.startsWith('/programs/') && pathname !== '/programs/new') return 'Program Detail';
  if (pathname.startsWith('/boms/')) return 'BOM';
  return TITLES[pathname] ?? 'StitchERP';
}

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex h-full bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={titleFor(location.pathname)} onMenuClick={() => setDrawerOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
