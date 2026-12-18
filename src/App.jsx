// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import ToastContainer from './components/ui/Toast';
import AppLayout from './components/layout/AppLayout';

// Pages
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/admin/Dashboard';
import Branches from './pages/admin/Branches';
import Suppliers from './pages/admin/Suppliers';
import Categories from './pages/admin/Categories';
import PricingCatalog from './pages/admin/PricingCatalog';
import Products from './pages/admin/Products';
import Employees from './pages/admin/Employees';
import Roster from './pages/admin/Roster';
import AuditLog from './pages/admin/AuditLog';
import Variance from './pages/admin/Variance';
import Settings from './pages/admin/Settings';
import StockMovement from './pages/admin/StockMovement';
import BranchRevenue from './pages/admin/BranchRevenue';

import Domains from './pages/superadmin/Domains';
import SuperAdminEmployees from './pages/superadmin/SuperAdminEmployees';

import Checkout from './pages/cashier/Checkout';
import Inventory from './pages/cashier/Inventory';
import GoodsReceiving from './pages/cashier/GoodsReceiving';
import Transfers from './pages/cashier/Transfers';
import Stocktake from './pages/cashier/Stocktake';

// Route guard component
function ProtectedRoute({ children, adminOnly = false, superAdminOnly = false }) {
  const { state } = useApp();
  const { session } = state;
  const location = useLocation();

  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;
  if (superAdminOnly && session.role !== 'SuperAdmin') {
    return <Navigate to={session.role === 'Admin' ? '/admin/dashboard' : '/cashier/checkout'} replace />;
  }
  if (
    !superAdminOnly &&
    session.role === 'SuperAdmin' &&
    !location.pathname.startsWith('/superadmin')
  ) {
    return <Navigate to="/superadmin/domains" replace />;
  }
  if (adminOnly && session.role !== 'Admin') return <Navigate to="/cashier/checkout" replace />;
  return children;
}

function RoleHomeRedirect() {
  const { state } = useApp();
  const role = state.session?.role;
  if (role === 'SuperAdmin') return <Navigate to="/superadmin/domains" replace />;
  if (role === 'Admin') return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/cashier/checkout" replace />;
}

// Page titles map
const PAGE_TITLES = {
  '/admin/dashboard':  'Dashboard',
  '/admin/branches':   'Branches',
  '/admin/suppliers':  'Suppliers',
  '/admin/categories': 'Categories',
  '/admin/pricing':    'Pricing Catalog',
  '/admin/products':   'Products',
  '/admin/employees':  'Employees',
  '/admin/roster':     'Staff Roster',
  '/admin/audit':      'Audit Log',
  '/admin/variance':   'Variance Report',
  '/admin/settings':   'Settings',
  '/admin/movements':  'Stock Movement',
  '/admin/revenue':    'Branch Revenue',
  '/superadmin/domains': 'Domains',
  '/superadmin/employees': 'All Employees',
  '/cashier/checkout': 'Point of Sale',
  '/cashier/inventory':'Inventory',
  '/cashier/receiving':'Goods Receiving',
  '/cashier/transfers':'Stock Transfers',
  '/cashier/stocktake':'Daily Stocktake',
};

function TitledLayout() {
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] || 'ApexPOS';
  return <AppLayout title={title} />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Protected — Admin + Cashier shell */}
          <Route path="/*" element={
            <ProtectedRoute>
              <TitledLayout />
            </ProtectedRoute>
          }>
            {/* Admin routes */}
            <Route path="admin/dashboard"  element={<ProtectedRoute adminOnly><Dashboard /></ProtectedRoute>} />
            <Route path="admin/branches"   element={<ProtectedRoute adminOnly><Branches /></ProtectedRoute>} />
            <Route path="admin/suppliers"  element={<ProtectedRoute adminOnly><Suppliers /></ProtectedRoute>} />
            <Route path="admin/categories" element={<ProtectedRoute adminOnly><Categories /></ProtectedRoute>} />
            <Route path="admin/pricing"    element={<ProtectedRoute adminOnly><PricingCatalog /></ProtectedRoute>} />
            <Route path="admin/products"   element={<ProtectedRoute adminOnly><Products /></ProtectedRoute>} />
            <Route path="admin/employees"  element={<ProtectedRoute adminOnly><Employees /></ProtectedRoute>} />
            <Route path="admin/roster"     element={<ProtectedRoute adminOnly><Roster /></ProtectedRoute>} />
            <Route path="admin/audit"      element={<ProtectedRoute adminOnly><AuditLog /></ProtectedRoute>} />
            <Route path="admin/variance"   element={<ProtectedRoute adminOnly><Variance /></ProtectedRoute>} />
            <Route path="admin/settings"   element={<ProtectedRoute adminOnly><Settings /></ProtectedRoute>} />
            <Route path="admin/movements"  element={<ProtectedRoute adminOnly><StockMovement /></ProtectedRoute>} />
            <Route path="admin/revenue"    element={<ProtectedRoute adminOnly><BranchRevenue /></ProtectedRoute>} />

            {/* SuperAdmin routes */}
            <Route path="superadmin/domains" element={<ProtectedRoute superAdminOnly><Domains /></ProtectedRoute>} />
            <Route path="superadmin/employees" element={<ProtectedRoute superAdminOnly><SuperAdminEmployees /></ProtectedRoute>} />

            {/* Cashier + Admin routes */}
            <Route path="cashier/checkout"  element={<Checkout />} />
            <Route path="cashier/inventory" element={<Inventory />} />
            <Route path="cashier/receiving" element={<GoodsReceiving />} />
            <Route path="cashier/transfers" element={<Transfers />} />
            <Route path="cashier/stocktake" element={<Stocktake />} />

            <Route index element={<RoleHomeRedirect />} />
            <Route path="*" element={<RoleHomeRedirect />} />
          </Route>
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
