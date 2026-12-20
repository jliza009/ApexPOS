// src/components/layout/Sidebar.jsx
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, GitBranch, Truck, Tag, DollarSign, Package,
  Users, Calendar, ClipboardList, TrendingDown,
  ShoppingCart, Boxes, ArrowLeftRight, ClipboardCheck, LogOut, Settings, History,
  BarChart3, Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getEmployee, getBranch, initials, getExpiryAlertCount } from '../../data/helpers';
import ThemeToggle from '../ui/ThemeToggle';

const ADMIN_NAV = [
  { to: '/admin/dashboard',  icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/admin/branches',   icon: GitBranch,       label: 'Branches'        },
  { to: '/admin/suppliers',  icon: Truck,           label: 'Suppliers'       },
  { to: '/admin/categories', icon: Tag,             label: 'Categories'      },
  { to: '/admin/pricing',    icon: DollarSign,      label: 'Pricing Catalog' },
  { to: '/admin/products',   icon: Package,         label: 'Products'        },
  { to: '/admin/employees',  icon: Users,           label: 'Employees'       },
  { to: '/admin/roster',     icon: Calendar,        label: 'Roster'          },
  { to: '/admin/audit',      icon: ClipboardList,   label: 'Audit Log'       },
  { to: '/admin/variance',   icon: TrendingDown,    label: 'Variance'        },
  { to: '/admin/revenue',    icon: BarChart3,       label: 'Branch Revenue'  },
  { to: '/admin/movements',  icon: History,         label: 'Stock Movement'  },
  { to: '/admin/settings',   icon: Settings,        label: 'Settings'        },
];

const SUPERADMIN_NAV = [
  { to: '/superadmin/domains',   icon: Building2, label: 'Domains'       },
  { to: '/superadmin/employees', icon: Users,     label: 'All Employees' },
];

const CASHIER_NAV = [
  { to: '/cashier/checkout',  icon: ShoppingCart,    label: 'Checkout'        },
  { to: '/cashier/inventory', icon: Boxes,           label: 'Inventory'       },
  { to: '/cashier/receiving', icon: Truck,           label: 'Goods Receiving' },
  { to: '/cashier/transfers', icon: ArrowLeftRight,  label: 'Transfers'       },
  { to: '/cashier/stocktake', icon: ClipboardCheck,  label: 'Stocktake'       },
];

export default function Sidebar({ mobileOpen = false, onNavigate }) {
  const { state, dispatch, logAudit } = useApp();
  const navigate = useNavigate();
  const { session, inventory, branches, products, transfers, company } = state;

  const emp = getEmployee(session?.employeeId, state.employees);
  const branch = getBranch(session?.branchId, state.branches);
  const isAdmin = session?.role === 'Admin';
  const isSuperAdmin = session?.role === 'SuperAdmin';

  const expiryCount = getExpiryAlertCount(inventory, branches, products, company.expiryWarningDays);
  const pendingTransfers = transfers.filter(t => t.status === 'Pending').length;

  const handleLogout = () => {
    logAudit('LOGOUT', `${emp?.name || session?.name} logged out`);
    dispatch({ type: 'CLEAR_SESSION' });
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 text-sm rounded-xl transition-all duration-200 mx-3
     ${isActive
       ? 'sidebar-link-active'
       : 'font-semibold text-slate-300 hover:text-slate-100 hover:bg-white/5'
     }`;

  return (
    <aside className={`fixed top-0 left-0 bottom-0 z-40 flex w-64 flex-col border-r border-white/10 bg-surface-sidebar shadow-sidebar transition-transform duration-200 lg:translate-x-0 ${
      mobileOpen ? 'translate-x-0' : '-translate-x-full'
    }`}>
      {/* Brand Header */}
      <div className="h-[72px] flex items-center gap-3 px-6 shrink-0 border-b border-white/10">
        {company.logo ? (
          <img src={company.logo} alt="Logo" className="w-10 h-10 object-contain rounded-xl shadow-button-sm" />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-brand brand-foreground flex items-center justify-center font-extrabold text-base shadow-glow-sm">
            {company.name ? company.name[0].toUpperCase() : 'A'}
          </div>
        )}
        <div className="min-w-0">
          <div className="font-extrabold text-lg tracking-tight text-brand truncate max-w-[156px] leading-tight">
            {company.name || 'ApexPOS'}
          </div>
          <div className="text-[11px] font-medium text-slate-400 truncate">
            {isSuperAdmin ? 'Platform Console' : isAdmin ? 'Admin Portal' : 'Store Terminal'}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto py-4 space-y-5">
        {isSuperAdmin && (
          <div className="space-y-1">
            <p className="px-6 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Super Admin
            </p>
            {SUPERADMIN_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={navLinkClass} onClick={onNavigate}>
                <Icon size={17} className="shrink-0" strokeWidth={2} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        )}

        {isAdmin && (
          <div className="space-y-1">
            <p className="px-6 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Management
            </p>
            {ADMIN_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={navLinkClass} onClick={onNavigate}>
                <Icon size={17} className="shrink-0" strokeWidth={2} />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        )}

        {!isSuperAdmin && (
          <div className="space-y-1">
            <p className="px-6 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {isAdmin ? 'Operations' : 'My Workspace'}
            </p>
            {CASHIER_NAV.map(({ to, icon: Icon, label }) => {
              if (isAdmin && to.includes('stocktake')) return null;
              return (
                <NavLink key={to} to={to} className={navLinkClass} onClick={onNavigate}>
                  <Icon size={17} className="shrink-0" strokeWidth={2} />
                  <span className="flex-1">{label}</span>
                  {to.includes('inventory') && expiryCount > 0 && (
                    <span className="bg-rag-red text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                      {expiryCount}
                    </span>
                  )}
                  {to.includes('transfers') && pendingTransfers > 0 && (
                    <span className="bg-rag-amber rag-amber-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                      {pendingTransfers}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        )}
      </nav>

      {/* Footer: Profile + Theme Slider (no helper label) & Sign Out */}
      <div className="border-t border-white/10 p-4 shrink-0 bg-surface-sidebar">
        <div className="rounded-2xl bg-surface-input border border-white/10 p-3 space-y-3 shadow-button-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand brand-foreground flex items-center justify-center text-xs font-bold shrink-0 shadow-glow-sm">
              {initials(emp?.name || session?.name)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-100 truncate leading-tight">
                {emp?.name || session?.name}
              </p>
              <p className="text-[11px] font-medium text-slate-400 truncate mt-0.5">
                {session?.role || emp?.role}{branch ? ` · ${branch.name}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-white/10">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-rag-red transition-colors px-2.5 py-1.5 rounded-lg hover:bg-rag-red-bg"
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
