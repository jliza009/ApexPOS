// src/pages/admin/Categories.jsx
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';

function CategoryModal({ open, onClose, category }) {
  const { dispatch, logAudit, showToast } = useApp();
  const [form, setForm] = useState(category || { name: '' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name) { showToast('Category name is required', 'error'); return; }
    if (category) {
      dispatch({ type: 'UPDATE_CATEGORY', payload: { ...category, ...form } });
      logAudit('CATEGORY_EDIT', `Category "${form.name}" updated`);
    } else {
      dispatch({ type: 'ADD_CATEGORY', payload: { id: 'cat_' + Date.now(), ...form } });
      logAudit('CATEGORY_EDIT', `Category "${form.name}" created`);
    }
    showToast('Category saved', 'success');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={category ? 'Edit Category' : 'New Category'} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}
    >
      <div className="space-y-4">
        <Input label="Category Name *" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Dairy" />
      </div>
    </Modal>
  );
}

export default function Categories() {
  const { state } = useApp();
  const [modal, setModal] = useState({ open: false, category: null });

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <p className="text-sm text-slate-500">Company-wide categories shared across all branches</p>
        <Button variant="primary" onClick={() => setModal({ open: true, category: null })}><Plus size={16} /> Add Category</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {state.categories.map(c => (
          <div key={c.id} onClick={() => setModal({ open: true, category: c })}
            className="card-surface-interactive rounded-2xl p-5 text-center cursor-pointer flex flex-col items-center justify-center min-h-[112px]">
            <div className="font-bold text-sm text-slate-100">{c.name}</div>
            <div className="text-xs text-slate-500 mt-1">{state.products.filter(p => p.category === c.id).length} products</div>
          </div>
        ))}
        <div onClick={() => setModal({ open: true, category: null })}
          className="bg-surface-card border-2 border-dashed border-white/10 rounded-2xl p-5 text-center cursor-pointer hover:border-brand/50 hover:bg-brand/5 shadow-button-sm flex flex-col items-center justify-center min-h-[112px] transition-all duration-200">
          <div className="text-2xl text-brand mb-1">+</div>
          <div className="text-xs font-semibold text-slate-500">Add Category</div>
        </div>
      </div>

      <CategoryModal open={modal.open} onClose={() => setModal({ open: false, category: null })} category={modal.category} />
    </div>
  );
}
