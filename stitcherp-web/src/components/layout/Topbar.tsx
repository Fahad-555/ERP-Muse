import { useState } from 'react';
import { Bell, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { initials } from '../../utils/format';

interface TopbarProps {
  title: string;
  onMenuClick: () => void;
}

export default function Topbar({ title, onMenuClick }: TopbarProps) {
  const { user, logout } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const displayName = user?.name ?? user?.fullName ?? user?.email ?? 'User';
  const role = user?.role ?? user?.roles?.[0] ?? 'User';

  return (
    <header className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 md:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base font-semibold text-slate-900 md:text-lg">{title}</h1>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        <div className="relative">
          <button type="button" aria-label="Notifications" title="Notifications" aria-expanded={showNotes} onClick={() => setShowNotes((v) => !v)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
            <Bell className="h-5 w-5" />
          </button>
          {showNotes && (
            <div className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              <p className="mt-1 text-sm text-slate-500">No new notifications. Pending BOM and PO approvals appear on the Dashboard and Approvals page.</p>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={showMenu}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-slate-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-white">
              {initials(displayName)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-[160px] truncate text-sm font-medium text-slate-800">
                {displayName}
              </span>
              <span className="block text-xs text-slate-500">{role}</span>
            </span>
          </button>
          {showMenu && (
            <div
              role="menu"
              className="absolute right-0 z-40 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
            >
              <div className="border-b border-slate-100 px-4 py-2.5">
                <p className="truncate text-sm font-medium text-slate-900">{displayName}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={logout}
                className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
