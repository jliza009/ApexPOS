// src/components/ui/Badge.jsx
const variants = {
  green:  'bg-rag-green-bg text-rag-green',
  amber:  'bg-rag-amber-bg text-rag-amber',
  red:    'bg-rag-red-bg text-rag-red',
  brand:  'bg-brand/12 text-brand',
  accent: 'bg-accent/25 text-rag-amber',
  muted:  'bg-surface-input text-slate-400 border border-white/7',
  blue:   'bg-blue-500/15 text-blue-500',
};

export default function Badge({ children, variant = 'muted', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold leading-none ${variants[variant] || variants.muted} ${className}`}>
      {children}
    </span>
  );
}
