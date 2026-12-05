export default function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16" role="status" aria-label={label}>
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-700" />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}
