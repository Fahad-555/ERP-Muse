import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  FilePlus2,
  Layers,
  LayoutDashboard,
  Package,
  PlusCircle,
  Scissors,
  Settings,
  ShoppingCart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { initials } from '../../utils/format';

export interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
  { to: '/programs', label: 'Programs', icon: <Package className="h-[18px] w-[18px]" /> },
  { to: '/programs/new', label: 'Create Program', icon: <PlusCircle className="h-[18px] w-[18px]" /> },
  { to: '/bom-workspace', label: 'BOM Workspace', icon: <Layers className="h-[18px] w-[18px]" /> },
  { to: '/accessories', label: 'Accessories', icon: <Scissors className="h-[18px] w-[18px]" /> },
  { to: '/boms/new', label: 'Create BOM', icon: <FilePlus2 className="h-[18px] w-[18px]" /> },
  { to: '/purchase-orders', label: 'Purchase Orders', icon: <ShoppingCart className="h-[18px] w-[18px]" /> },
  { to: '/approvals', label: 'Approvals', icon: <CheckSquare className="h-[18px] w-[18px]" /> },
  { to: '/reports', label: 'Reports', icon: <BarChart3 className="h-[18px] w-[18px]" /> },
  { to: '/masters', label: 'Masters', icon: <Settings className="h-[18px] w-[18px]" /> },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const displayName = user?.name ?? user?.fullName ?? user?.email ?? 'User';
  const role = user?.role ?? user?.roles?.[0] ?? 'User';

  return (
    <div className="flex h-full flex-col bg-brand-950 text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-5">
        <img src="/logo.svg" alt="StitchERP" className="h-9 w-9 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">StitchERP</p>
          <p className="text-[11px] text-emerald-300/80">Production Suite</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        <p className="px-2 pb-2 text-[10px] font-semibold tracking-widest text-emerald-300/60 uppercase">
          Menu
        </p>
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-colors ${
                    isActive
                      ? 'bg-white/15 font-semibold text-white'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">
            {initials(displayName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-emerald-50">{displayName}</p>
            <p className="truncate text-[11px] text-emerald-300/70">{role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="hidden w-[230px] shrink-0 md:block" aria-label="Sidebar">
      <div className="fixed inset-y-0 left-0 w-[230px]">
        <SidebarContent />
      </div>
    </aside>
  );
}
