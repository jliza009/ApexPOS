// src/components/ui/RAGDot.jsx
const colors = {
  green: 'bg-rag-green',
  amber: 'bg-rag-amber',
  red:   'bg-rag-red rag-dot-red',
};

export default function RAGDot({ status, size = 'sm' }) {
  const sz = size === 'lg' ? 'w-3 h-3' : 'w-2 h-2';
  return (
    <span className={`inline-block rounded-full shrink-0 ${sz} ${colors[status] || colors.green}`} />
  );
}

export function RAGBadge({ status, label }) {
  const variants = {
    green: 'bg-rag-green-bg text-rag-green',
    amber: 'bg-rag-amber-bg text-rag-amber',
    red:   'bg-rag-red-bg text-rag-red',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold leading-none ${variants[status] || variants.green}`}>
      <RAGDot status={status} />
      {label}
    </span>
  );
}
