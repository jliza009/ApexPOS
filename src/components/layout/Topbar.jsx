// src/components/layout/Topbar.jsx
import { Wifi, WifiOff, Store, Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getBranch } from '../../data/helpers';

export default function Topbar({ title }) {
  const { state } = useApp();
  const { session, isOnline, apiConnected } = state;
  const branch = getBranch(session?.branchId, state.branches);

  return (
    <header className="h-16 bg-surface-card/80 backdrop-blur-sm border-b border-white/7 flex items-center px-6 gap-4 sticky top-0 z-30">
      <h1 className="text-lg font-bold text-slate-100 flex-1">{title}</h1>

      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full
          ${apiConnected ? 'bg-brand/10 text-brand' : 'bg-rag-red/10 text-rag-red'}`}>
          {apiConnected ? 'API connected' : 'API offline'}
        </div>

        <div className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full
          ${isOnline ? 'bg-rag-green/10 text-rag-green' : 'bg-rag-amber/10 text-rag-amber'}`}>
          {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
          {isOnline ? 'Online' : 'Offline'}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-surface-input border border-white/8 px-3 py-1.5 rounded-full">
          {branch ? <Store size={12} /> : <Globe size={12} />}
          {branch ? branch.name : session?.role === 'SuperAdmin' ? 'Platform' : 'All Branches'}
        </div>
      </div>
    </header>
  );
}
