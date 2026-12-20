// src/components/ui/Button.jsx
export default function Button({
  children, variant = 'secondary', size = 'md', className = '', disabled = false, onClick, type = 'button', ...props
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-brand/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none';

  const variants = {
    primary:   'btn-primary',
    teal:      'btn-teal',
    brand:     'bg-brand brand-foreground shadow-pill hover:bg-brand-dim hover:-translate-y-0.5',
    secondary: 'bg-surface-card border border-white/10 text-slate-200 shadow-button-sm hover:bg-surface-hover hover:border-white/20 hover:shadow-button hover:-translate-y-0.5',
    danger:    'bg-rag-red-bg border border-rag-red/25 text-rag-red shadow-button-sm hover:bg-rag-red/20',
    ghost:     'text-slate-400 hover:text-slate-100 hover:bg-brand/10',
    amber:     'bg-rag-amber-bg border border-rag-amber/25 text-rag-amber shadow-button-sm hover:bg-rag-amber/20',
  };

  const sizes = {
    xs: 'px-2.5 py-1.5 text-xs min-h-[28px]',
    sm: 'px-3.5 py-1.5 text-xs min-h-[34px]',
    md: 'px-4 py-2.5 text-sm min-h-[40px]',
    lg: 'px-6 py-3 text-sm sm:text-base min-h-[46px]',
    icon: 'w-9 h-9 p-0',
    'icon-sm': 'w-8 h-8 p-0',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${variants[variant] || variants.secondary} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
