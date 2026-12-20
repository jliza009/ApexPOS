// src/components/ui/Modal.jsx
import { useEffect } from 'react';
import { X } from 'lucide-react';
import Button from './Button';

export default function Modal({
  open, onClose, title, children, footer,
  size = 'md', // sm | md | lg | xl
}) {
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizes = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 animate-fade-in"
      style={{ background: 'rgba(14, 20, 24, 0.58)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      <div className={`bg-surface-card border border-white/10 rounded-2xl w-full ${sizes[size]} max-h-[90vh] flex flex-col shadow-modal animate-slide-up`}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/7 shrink-0 sm:px-6">
          <h2 className="text-base font-bold text-slate-100">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-100 transition-colors p-1.5 rounded-lg hover:bg-white/5"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="px-4 py-4 border-t border-white/7 flex flex-wrap items-center justify-end gap-2 shrink-0 bg-surface/40 rounded-b-2xl sm:gap-3 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button>
      </>}
    >
      <p className="text-slate-400 text-sm leading-relaxed">{message}</p>
    </Modal>
  );
}
