// src/components/ui/Card.jsx
export default function Card({ children, className = '', glass = false, ...props }) {
  const base = glass
    ? 'bg-white/5 backdrop-blur-md border border-white/6 rounded-2xl'
    : 'bg-surface-card border border-white/7 rounded-2xl';
  return (
    <div className={`${base} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-5 py-4 border-b border-white/7 flex items-center justify-between gap-4 ${className}`}>{children}</div>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
