// src/components/ui/Input.jsx
import { ChevronDown } from 'lucide-react';

export function Input({ label, icon: Icon, className = '', error, ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-semibold text-slate-300 mb-1.5">{label}</label>}
      <div className="relative">
        {Icon && (
          <Icon
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}
        <input
          className={`w-full bg-surface-input border border-white/10 rounded-xl ${Icon ? 'pl-10 pr-4' : 'px-4'} py-2.5 text-sm text-slate-100 placeholder-slate-500 shadow-sm
            focus:outline-none focus:bg-surface-card focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-200 ${error ? 'border-rag-red' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-rag-red">{error}</p>}
    </div>
  );
}

export function Select({ label, icon: Icon, children, className = '', error, ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-semibold text-slate-300 mb-1.5">{label}</label>}
      <div className="relative">
        {Icon && (
          <Icon
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}
        <select
          className={`w-full appearance-none bg-surface-input border border-white/10 rounded-xl ${Icon ? 'pl-10' : 'pl-4'} pr-10 py-2.5 text-sm text-slate-100 shadow-sm
            focus:outline-none focus:bg-surface-card focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${error ? 'border-rag-red' : ''} ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
      {error && <p className="mt-1 text-xs text-rag-red">{error}</p>}
    </div>
  );
}

export function Textarea({ label, className = '', error, ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-semibold text-slate-300 mb-1.5">{label}</label>}
      <textarea
        className={`w-full bg-surface-input border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 shadow-sm resize-y min-h-[80px]
          focus:outline-none focus:bg-surface-card focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-200 ${error ? 'border-rag-red' : ''} ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rag-red">{error}</p>}
    </div>
  );
}

export function FormRow({ children, cols = 2 }) {
  return (
    <div className={`grid gap-4 ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'} max-sm:grid-cols-1`}>
      {children}
    </div>
  );
}

export function FormGroup({ children }) {
  return <div className="space-y-1.5">{children}</div>;
}
