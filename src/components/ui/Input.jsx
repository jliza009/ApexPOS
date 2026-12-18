// src/components/ui/Input.jsx
export function Input({ label, className = '', error, ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>}
      <input
        className={`w-full bg-surface-input border border-white/8 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-600
          focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-200 ${error ? 'border-rag-red' : ''} ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rag-red">{error}</p>}
    </div>
  );
}

export function Select({ label, children, className = '', error, ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>}
      <select
        className={`w-full bg-surface-input border border-white/8 rounded-lg px-3.5 py-2.5 text-sm text-slate-100
          focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-200 cursor-pointer ${error ? 'border-rag-red' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-rag-red">{error}</p>}
    </div>
  );
}

export function Textarea({ label, className = '', error, ...props }) {
  return (
    <div>
      {label && <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>}
      <textarea
        className={`w-full bg-surface-input border border-white/8 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-600 resize-y min-h-[80px]
          focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-200 ${error ? 'border-rag-red' : ''} ${className}`}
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
  return <div className="space-y-1">{children}</div>;
}
