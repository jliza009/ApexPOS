// src/components/ui/Table.jsx
import { useState } from 'react';
import { Search } from 'lucide-react';

export function TableToolbar({ children, onSearch, searchPlaceholder = 'Search...' }) {
  return (
    <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 flex-wrap bg-surface/40">
      {onSearch && (
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface-card border border-white/10 rounded-full text-sm text-slate-100 placeholder-slate-500 shadow-button-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all"
          />
        </div>
      )}
      <div className="flex items-center gap-2.5 ml-auto flex-wrap">{children}</div>
    </div>
  );
}

export function Th({ children, className = '' }) {
  return (
    <th className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-surface/45 border-b border-white/10 whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}

export function Td({ children, className = '' }) {
  return (
    <td className={`px-5 py-3.5 text-sm text-slate-200 align-middle ${className}`}>
      {children}
    </td>
  );
}

export function Tr({ children, onClick, className = '' }) {
  return (
    <tr
      onClick={onClick}
      className={`border-b border-white/5 last:border-b-0 transition-colors duration-150 surface-row-hover ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableEmpty({ icon = '📭', message = 'No data found' }) {
  return (
    <tr>
      <td colSpan={999} className="py-16 text-center">
        <div className="text-4xl mb-3 opacity-35">{icon}</div>
        <div className="text-slate-500 text-sm">{message}</div>
      </td>
    </tr>
  );
}

export default function DataTable({ children, className = '' }) {
  return (
    <div className={`bg-surface-card border border-white/10 rounded-2xl overflow-hidden shadow-card ${className}`}>
      {children}
    </div>
  );
}

// Simple client-side filter hook
export function useTableFilter(data, keys) {
  const [query, setQuery] = useState('');
  const filtered = query
    ? data.filter(item => keys.some(k => String(item[k] || '').toLowerCase().includes(query.toLowerCase())))
    : data;
  return { filtered, query, setQuery };
}
