interface SpinnerProps {
  label?: string;
}

export function Spinner({ label = 'Loading...' }: SpinnerProps) {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-8">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      <span className="text-sm text-slate-600">{label}</span>
    </div>
  );
}
