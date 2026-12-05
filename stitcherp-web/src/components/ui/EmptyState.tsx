import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, WifiOff } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: 'inbox' | 'error' | 'offline';
  action?: ReactNode;
}

const icons = {
  inbox: Inbox,
  error: AlertTriangle,
  offline: WifiOff,
};

export default function EmptyState({ title, description, icon = 'inbox', action }: EmptyStateProps) {
  const Icon = icons[icon];
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-800">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-1 text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
