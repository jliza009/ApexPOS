// src/components/layout/Topbar.jsx
import { Wifi, WifiOff, Store, Globe, Menu } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getBranch } from '../../data/helpers';

export default function Topbar({ title, onOpenNavigation }) {
  const { state } = useApp();
  const { session, isOnline, apiConnected } = state;
  const branch = getBranch(session?.branchId, state.branches);

  const formattedDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-white/10 bg-surface-base/90 px-3 backdrop-blur-md sm:px-6 lg:h-[72px] lg:gap-4 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onOpenNavigation}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-surface-hover hover:text-slate-100 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <h1 className="min-w-0 truncate text-lg font-extrabold tracking-tight text-slate-100 sm:text-xl lg:text-2xl">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <span className="hidden md:inline-block text-xs font-medium text-slate-500 mr-1">
          {formattedDate}
        </span>

        {/* Grouped connection & scope status pills */}
        <div className="flex items-center gap-1 bg-surface-card border border-white/10 rounded-full p-0.5 sm:gap-2 sm:p-1 shadow-button-sm">
          <div aria-label={apiConnected ? 'API Live' : 'API Offline'} className={`flex items-center gap-1.5 text-[11px] font-semibold px-2 py-1 rounded-full sm:px-2.5
            ${apiConnected ? 'bg-rag-green-bg text-rag-green' : 'bg-rag-red-bg text-rag-red'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${apiConnected ? 'bg-rag-green' : 'bg-rag-red'}`} />
            <span className="hidden sm:inline">{apiConnected ? 'API Live' : 'API Offline'}</span>
          </div>

          <div className={`hidden sm:flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full
            ${isOnline ? 'bg-brand/10 text-brand' : 'bg-rag-amber-bg text-rag-amber'}`}>
            {isOnline ? <Wifi size={11} /> : <WifiOff size={11} />}
            {isOnline ? 'Online' : 'Offline'}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 px-2 py-1 rounded-full bg-surface-input sm:px-2.5">
            {branch ? <Store size={11} className="text-slate-400" /> : <Globe size={11} className="text-slate-400" />}
            <span className="max-w-[72px] truncate sm:max-w-[130px]">
              {branch ? branch.name : session?.role === 'SuperAdmin' ? 'Platform' : 'All Branches'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
