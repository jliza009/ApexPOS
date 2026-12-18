// src/components/ui/Toast.jsx
import { useEffect } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const icons = { success: CheckCircle, error: XCircle, warning: AlertTriangle, info: Info };
const colors = {
  success: 'border-l-rag-green text-rag-green',
  error:   'border-l-rag-red text-rag-red',
  warning: 'border-l-rag-amber text-rag-amber',
  info:    'border-l-brand text-brand',
};

function ToastItem({ toast }) {
  const { dispatch } = useApp();
  const Icon = icons[toast.type] || Info;
  const color = colors[toast.type] || colors.info;

  return (
    <div className={`flex items-center gap-3 p-3 pl-4 bg-surface-card border border-white/10 border-l-4 ${color} rounded-xl shadow-card min-w-[280px] max-w-[400px] animate-slide-in-right`}>
      <Icon size={16} className="shrink-0" />
      <span className="text-sm text-slate-200 flex-1">{toast.message}</span>
      <button
        onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: toast.id })}
        className="text-slate-500 hover:text-slate-300 shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const { state } = useApp();
  return (
    <div className="fixed bottom-5 right-5 z-[2000] flex flex-col gap-2">
      {state.toasts.map(t => <ToastItem key={t.id} toast={t} />)}
    </div>
  );
}
