const tones: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  teal: 'bg-teal-50 text-teal-700 ring-teal-600/20',
};

export function statusTone(status: string | undefined | null): string {
  const s = (status ?? '').toLowerCase();
  if (['approved', 'active', 'received', 'paid', 'delivered', 'accepted'].includes(s)) return tones.green;
  if (['submitted', 'pending', 'draft', 'in progress', 'partially paid', 'inspected'].includes(s)) return tones.amber;
  if (['rejected', 'cancelled', 'overdue', 'inactive'].includes(s)) return tones.red;
  if (['converted', 'matched', 'sent'].includes(s)) return tones.blue;
  return tones.slate;
}

export default function Badge({ status, tone }: { status: string; tone?: string }) {
  const cls = tone ?? statusTone(status);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
    >
      {status}
    </span>
  );
}
