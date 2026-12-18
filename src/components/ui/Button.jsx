// src/components/ui/Button.jsx
export default function Button({
  children, variant = 'secondary', size = 'md', className = '', disabled = false, onClick, type = 'button', ...props
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-all duration-200 whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-brand/50 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary:   'bg-gradient-to-r from-brand to-brand-dim text-gray-900 shadow-glow-sm hover:shadow-glow hover:-translate-y-0.5',
    secondary: 'bg-surface-card border border-white/10 text-slate-200 hover:bg-surface-hover hover:border-white/20',
    danger:    'bg-rag-red/15 border border-rag-red/30 text-rag-red hover:bg-rag-red/25',
    ghost:     'text-slate-400 hover:text-slate-100 hover:bg-brand/10',
    amber:     'bg-rag-amber/15 border border-rag-amber/30 text-rag-amber hover:bg-rag-amber/25',
  };

  const sizes = {
    xs: 'px-2.5 py-1 text-xs min-h-[26px]',
    sm: 'px-3 py-1.5 text-xs min-h-[30px]',
    md: 'px-4 py-2 text-sm min-h-[38px]',
    lg: 'px-6 py-3 text-base min-h-[46px]',
    icon: 'w-9 h-9 p-0',
    'icon-sm': 'w-7 h-7 p-0',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
