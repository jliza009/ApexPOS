// src/components/layout/Sidebar.jsx
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, GitBranch, Truck, Tag, DollarSign, Package,
  Users, Calendar, ClipboardList, TrendingDown,
  ShoppingCart, Boxes, ArrowLeftRight, ClipboardCheck, LogOut, Wifi, WifiOff, Settings, History,
  BarChart3, Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getEmployee, getBranch, initials, getExpiryAlertCount } from '../../data/helpers';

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
  { to: '/superadmin/domains', icon: Building2, label: 'Domains' },
  { to: '/superadmin/employees', icon: Users, label: 'All Employees' },
];

const CASHIER_NAV = [
  { to: '/cashier/checkout',  icon: ShoppingCart,    label: 'Checkout'       },
  { to: '/cashier/inventory', icon: Boxes,           label: 'Inventory'      },
  { to: '/cashier/receiving', icon: Truck,           label: 'Goods Receiving'},
  { to: '/cashier/transfers', icon: ArrowLeftRight,  label: 'Transfers'      },
  { to: '/cashier/stocktake', icon: ClipboardCheck,  label: 'Stocktake'      },
];

export default function Sidebar() {
  const { state, dispatch, logAudit } = useApp();
  const navigate = useNavigate();
  const { session, inventory, branches, products, transfers, isOnline, company } = state;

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
    `flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-none border-l-[3px] transition-all duration-150 mx-0
     ${isActive
       ? 'border-brand text-brand bg-brand/8'
       : 'border-transparent text-slate-500 hover:text-slate-200 hover:bg-white/4'
     }`;

  return (
    <aside className="fixed top-0 left-0 bottom-0 w-64 bg-surface-sidebar border-r border-white/7 flex flex-col z-40">
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-white/7 shrink-0">
        {company.logo ? (
          <img src={company.logo} alt="Logo" className="w-9 h-9 object-contain rounded-xl" />
        ) : (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand to-cyan-400 flex items-center justify-center font-black text-sm text-gray-900 shadow-glow-sm">
            {company.name ? company.name[0].toUpperCase() : 'A'}
          </div>
        )}
        <div className="font-bold text-base text-slate-100 truncate max-w-[150px]">
          {company.name || 'ApexPOS'}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3">
        {isSuperAdmin && (
          <>
            <p className="px-5 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">Super Admin</p>
            {SUPERADMIN_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={navLinkClass}>
                <Icon size={16} className="shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </>
        )}

        {isAdmin && (
          <>
            <p className="px-5 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">Admin</p>
            {ADMIN_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={navLinkClass}>
                <Icon size={16} className="shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </>
        )}

        {!isSuperAdmin && (
          <>
        <p className="px-5 py-2 mt-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
          {isAdmin ? 'Operations' : 'My Workspace'}
        </p>
        {CASHIER_NAV.map(({ to, icon: Icon, label }) => {
          if (isAdmin && to.includes('stocktake')) return null;
          return (
            <NavLink key={to} to={to} className={navLinkClass}>
              <Icon size={16} className="shrink-0" />
              <span className="flex-1">{label}</span>
              {to.includes('inventory') && expiryCount > 0 && (
                <span className="bg-rag-red text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{expiryCount}</span>
              )}
              {to.includes('transfers') && pendingTransfers > 0 && (
                <span className="bg-rag-amber text-gray-900 text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingTransfers}</span>
              )}
            </NavLink>
          );
        })}
          </>
        )}
      </nav>

      {/* User Footer */}
      <div className="border-t border-white/7 p-4 shrink-0">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand to-indigo-500 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
            {initials(emp?.name || session?.name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-200 truncate">{emp?.name || session?.name}</p>
            <p className="text-xs text-slate-500 truncate">
              {session?.role || emp?.role}{branch ? ` · ${branch.name}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className={`flex items-center gap-1.5 text-xs font-medium ${isOnline && state.apiConnected ? 'text-rag-green' : 'text-rag-amber'}`}>
            {isOnline && state.apiConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {isOnline && state.apiConnected ? 'Connected' : 'Disconnected'}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-rag-red transition-colors"
          >
            <LogOut size={13} />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
