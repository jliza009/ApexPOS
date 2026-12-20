import { Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function ThemeToggle({ showLabel = false, className = '' }) {
  const { state, toggleTheme } = useApp();
  const isDark = state.theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      onClick={toggleTheme}
      className={`group inline-flex items-center gap-2.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 select-none ${className}`}
    >
      <span
        className={`relative inline-flex h-8 w-[60px] items-center rounded-full border p-1 shadow-button-sm transition-colors duration-300 ease-out
          ${isDark
            ? 'bg-slate-800 border-white/15'
            : 'bg-surface border-slate-900/15'
          }`}
      >
        {/* Background track icons */}
        <Sun
          size={13}
          strokeWidth={2.2}
          className={`pointer-events-none absolute left-2 transition-all duration-300
            ${isDark ? 'opacity-40 text-amber-300 scale-90' : 'opacity-0 scale-75'}`}
        />
        <Moon
          size={13}
          strokeWidth={2.2}
          className={`pointer-events-none absolute right-2 transition-all duration-300
            ${isDark ? 'opacity-0 scale-75' : 'opacity-45 text-slate-500 scale-90'}`}
        />

        {/* Sliding thumb with active icon */}
        <span
          style={{
            transition: 'transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 280ms ease, color 280ms ease, box-shadow 280ms ease',
          }}
          className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full shadow-button-sm
            ${isDark
              ? 'translate-x-[26px] bg-brand text-slate-900 shadow-[0_2px_10px_rgba(45,212,191,0.45)]'
              : 'translate-x-0 bg-accent text-accent-fg shadow-[0_2px_10px_rgba(235,175,20,0.45)]'
            }`}
        >
          {isDark ? <Moon size={13} strokeWidth={2.4} /> : <Sun size={13} strokeWidth={2.4} />}
        </span>
      </span>
      {showLabel && (
        <span className="text-xs font-semibold text-slate-400 group-hover:text-slate-100 transition-colors duration-200 whitespace-nowrap">
          {isDark ? 'Dark' : 'Light'}
        </span>
      )}
    </button>
  );
}
