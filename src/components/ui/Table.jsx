// src/components/ui/Table.jsx
import { useState } from 'react';
import { Search } from 'lucide-react';

export function TableToolbar({ children, onSearch, searchPlaceholder = 'Search...' }) {
  return (
    <div className="px-5 py-3.5 border-b border-white/7 flex items-center justify-between gap-4 flex-wrap bg-surface/50">
      {onSearch && (
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 bg-surface-input border border-white/8 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </div>
      )}
      <div className="flex items-center gap-2 ml-auto">{children}</div>
    </div>
  );
}

export function Th({ children, className = '' }) {
  return (
    <th className={`px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-500 bg-surface/60 border-b border-white/7 whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}

export function Td({ children, className = '' }) {
  return (
    <td className={`px-4 py-3 text-sm text-slate-200 align-middle ${className}`}>
      {children}
    </td>
  );
}

export function Tr({ children, onClick, className = '' }) {
  return (
    <tr
      onClick={onClick}
      className={`border-b border-white/5 transition-colors duration-150 hover:bg-white/3 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableEmpty({ icon = '📭', message = 'No data found' }) {
  return (
    <tr>
      <td colSpan={999} className="py-16 text-center">
        <div className="text-4xl mb-3 opacity-30">{icon}</div>
        <div className="text-slate-500 text-sm">{message}</div>
      </td>
    </tr>
  );
}

export default function DataTable({ children, className = '' }) {
  return (
    <div className={`bg-surface-card border border-white/7 rounded-2xl overflow-hidden ${className}`}>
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
