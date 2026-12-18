// src/pages/admin/PricingCatalog.jsx
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTable, { TableToolbar, Th, Td, Tr, TableEmpty, useTableFilter } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, FormRow } from '../../components/ui/Input';
import { getCategory, fmt } from '../../data/helpers';

function PriceEditModal({ open, onClose, product }) {
  const { dispatch, logAudit, showToast } = useApp();
  const [buyPrice, setBuyPrice] = useState(product?.buyPrice || 0);
  const [sellPrice, setSellPrice] = useState(product?.sellPrice || 0);

  const save = () => {
    const oldSell = product.sellPrice;
    dispatch({ type: 'UPDATE_PRODUCT', payload: { ...product, buyPrice: parseFloat(buyPrice), sellPrice: parseFloat(sellPrice) } });
    logAudit('PRICE_CHANGE', `Price updated: ${product.name} — sell ${fmt(oldSell)} → ${fmt(sellPrice)}`);
    showToast('Price updated and propagated to all branches', 'success');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={`Edit Price: ${product?.name}`} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Update Price</Button></>}
    >
      <div className="space-y-4">
        <FormRow>
          <Input label="Buying Price (KSh)" type="number" step="0.01" value={buyPrice} onChange={e => setBuyPrice(e.target.value)} />
          <Input label="Selling Price (KSh)" type="number" step="0.01" value={sellPrice} onChange={e => setSellPrice(e.target.value)} />
        </FormRow>
        <div className="flex items-start gap-2 bg-rag-amber/10 border border-rag-amber/25 rounded-xl p-3 text-xs text-rag-amber">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          Price changes propagate immediately to all branches and affect all future sales.
        </div>
        {sellPrice > 0 && buyPrice > 0 && (
          <div className="flex justify-between text-sm bg-surface-input rounded-xl p-3">
            <span className="text-slate-400">Gross Margin</span>
            <span className="font-bold text-rag-green">{(((sellPrice - buyPrice) / sellPrice) * 100).toFixed(1)}%</span>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function PricingCatalog() {
  const { state } = useApp();
  const { filtered, setQuery } = useTableFilter(state.products, ['name', 'sku']);
  const [editModal, setEditModal] = useState({ open: false, product: null });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Pricing Catalog</h1>
          <p className="text-sm text-slate-500 mt-0.5">Central price list — changes propagate to all branches instantly</p></div>
      </div>

      <DataTable>
        <TableToolbar onSearch={setQuery} searchPlaceholder="Search products...">
          <span className="text-xs text-slate-500">Click a row to edit pricing</span>
        </TableToolbar>
        <table className="w-full">
          <thead><tr><Th>Product</Th><Th>SKU</Th><Th>Category</Th><Th>Buying Price</Th><Th>Selling Price</Th><Th>Margin</Th><Th></Th></tr></thead>
          <tbody>
            {filtered.length === 0 ? <TableEmpty message="No products found" /> : filtered.map(p => {
              const cat = getCategory(p.category, state.categories);
              const margin = (((p.sellPrice - p.buyPrice) / p.sellPrice) * 100).toFixed(1);
              return (
                <Tr key={p.id} onClick={() => setEditModal({ open: true, product: p })}>
                  <Td><span className="font-semibold">{p.name}</span></Td>
                  <Td><code className="text-xs text-slate-500 bg-surface-input px-2 py-0.5 rounded">{p.sku}</code></Td>
                  <Td><span className="text-sm">{cat?.icon} {cat?.name}</span></Td>
                  <Td className="text-slate-400">{fmt(p.buyPrice)}</Td>
                  <Td><span className="font-bold text-brand">{fmt(p.sellPrice)}</span></Td>
                  <Td><Badge variant="green">{margin}%</Badge></Td>
                  <Td><Button size="sm" variant="secondary" onClick={e => { e.stopPropagation(); setEditModal({ open: true, product: p }); }}>Edit</Button></Td>
                </Tr>
              );
            })}
          </tbody>
        </table>
      </DataTable>

      <PriceEditModal open={editModal.open} onClose={() => setEditModal({ open: false, product: null })} product={editModal.product} />
    </div>
  );
}
