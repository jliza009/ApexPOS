// src/components/ui/Badge.jsx
const variants = {
  green:  'bg-rag-green/15 text-rag-green',
  amber:  'bg-rag-amber/15 text-rag-amber',
  red:    'bg-rag-red/15 text-rag-red',
  brand:  'bg-brand/15 text-brand',
  muted:  'bg-white/8 text-slate-400',
  blue:   'bg-blue-500/15 text-blue-400',
};

export default function Badge({ children, variant = 'muted', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant] || variants.muted} ${className}`}>
      {children}
    </span>
  );
}
