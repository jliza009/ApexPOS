// src/pages/admin/Products.jsx
import { useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTable, { TableToolbar, Th, Td, Tr, TableEmpty, useTableFilter } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select, FormRow } from '../../components/ui/Input';
import { getCategory, fmt } from '../../data/helpers';

function ProductModal({ open, onClose, product }) {
  const { state, dispatch, logAudit, showToast } = useApp();
  const blank = { name:'', sku:'', barcode:'', category: state.categories[0]?.id || '', buyPrice:'', sellPrice:'', lowStockThreshold:10 };
  const [form, setForm] = useState(product || blank);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name || !form.sku) { showToast('Name and SKU are required', 'error'); return; }
    if (!form.category) { showToast('Select a category before saving this product', 'error'); return; }
    if (product) {
      dispatch({ type:'UPDATE_PRODUCT', payload: { ...product, ...form, buyPrice: +form.buyPrice, sellPrice: +form.sellPrice, lowStockThreshold: +form.lowStockThreshold } });
      logAudit('PRODUCT_EDIT', `Product "${form.name}" updated`);
    } else {
      dispatch({ type:'ADD_PRODUCT', payload: { id:'prod_'+Date.now(), ...form, buyPrice: +form.buyPrice, sellPrice: +form.sellPrice, lowStockThreshold: +form.lowStockThreshold } });
      logAudit('PRODUCT_CREATE', `Product "${form.name}" added`);
    }
    showToast('Product saved', 'success');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={product ? 'Edit Product' : 'Add Product'} size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save Product</Button></>}
    >
      <div className="space-y-4">
        <Input label="Product Name *" value={form.name} onChange={e => set('name', e.target.value)} />
        <FormRow>
          <Input label="SKU *" value={form.sku} onChange={e => set('sku', e.target.value)} />
          <Input label="Barcode" value={form.barcode || ''} onChange={e => set('barcode', e.target.value)} placeholder="Optional EAN/UPC" />
        </FormRow>
        <Select label="Category *" value={form.category} onChange={e => set('category', e.target.value)}>
          {state.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <FormRow>
          <Input label="Buying Price (KSh)" type="number" step="0.01" value={form.buyPrice} onChange={e => set('buyPrice', e.target.value)} />
          <Input label="Selling Price (KSh)" type="number" step="0.01" value={form.sellPrice} onChange={e => set('sellPrice', e.target.value)} />
        </FormRow>
        <Input label="Low Stock Threshold (units)" type="number" value={form.lowStockThreshold} onChange={e => set('lowStockThreshold', e.target.value)} />
      </div>
    </Modal>
  );
}

export default function Products() {
  const { state } = useApp();
  const { filtered, setQuery } = useTableFilter(state.products, ['name', 'sku']);
  const [modal, setModal] = useState({ open: false, product: null });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Products</h1><p className="text-sm text-slate-500 mt-0.5">Company-wide product catalog</p></div>
        <Button variant="primary" onClick={() => setModal({ open:true, product:null })}><Plus size={16} /> Add Product</Button>
      </div>
      <DataTable>
        <TableToolbar onSearch={setQuery} searchPlaceholder="Search products...">
          <Badge variant="brand">{state.products.length} Products</Badge>
        </TableToolbar>
        <table className="w-full">
          <thead><tr><Th>Product</Th><Th>SKU</Th><Th>Category</Th><Th>Buy</Th><Th>Sell</Th><Th>Low Stock At</Th><Th></Th></tr></thead>
          <tbody>
            {filtered.length === 0 ? <TableEmpty message="No products found" /> : filtered.map(p => {
              const cat = getCategory(p.category, state.categories);
              return (
                <Tr key={p.id}>
                  <Td><span className="font-semibold">{p.name}</span></Td>
                  <Td><code className="text-xs text-slate-500 bg-surface-input px-2 py-0.5 rounded">{p.sku}</code></Td>
                  <Td><span className="text-sm">{cat?.name}</span></Td>
                  <Td className="text-slate-400">{fmt(p.buyPrice)}</Td>
                  <Td><span className="font-bold text-brand">{fmt(p.sellPrice)}</span></Td>
                  <Td><Badge variant="amber">{p.lowStockThreshold} units</Badge></Td>
                  <Td><Button size="sm" variant="secondary" onClick={() => setModal({ open:true, product:p })}><Pencil size={13} /></Button></Td>
                </Tr>
              );
            })}
          </tbody>
        </table>
      </DataTable>
      <ProductModal open={modal.open} onClose={() => setModal({ open:false, product:null })} product={modal.product} />
    </div>
  );
}
