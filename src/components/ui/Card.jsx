// src/components/ui/Card.jsx
export default function Card({ children, className = '', glass = false, interactive = false, ...props }) {
  const base = interactive
    ? 'card-surface-interactive rounded-2xl'
    : glass
      ? 'bg-surface-card/90 backdrop-blur-md border border-white/10 rounded-2xl shadow-card'
      : 'bg-surface-card border border-white/10 rounded-2xl shadow-card';
  return (
    <div className={`${base} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 ${className}`}>{children}</div>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}
