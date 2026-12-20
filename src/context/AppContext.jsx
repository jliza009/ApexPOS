import { createContext, useContext, useReducer, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { EMPTY_COMPANY } from '../data/db';
import { api, SYNC_ACTIONS } from '../services/api';

const emptyState = {
  company: { ...EMPTY_COMPANY },
  branches: [],
  suppliers: [],
  categories: [],
  products: [],
  employees: [],
  roster: {},
  sales: [],
  transfers: [],
  goodsReceiving: [],
  adjustments: [],
  stocktakes: [],
  auditLog: [],
  inventory: {},
  session: null,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  apiConnected: false,
  apiLoading: true,
  theme: 'light',
  domainId: null,
  domains: [],
  toasts: [],
};

function reducer(state, action) {
  switch (action.type) {
    case 'UPDATE_COMPANY': return { ...state, company: { ...state.company, ...action.payload } };
    case 'SET_SESSION': return { ...state, session: action.payload };
    case 'CLEAR_SESSION': return { ...state, session: null };
    case 'SET_API_CONNECTED': return { ...state, apiConnected: action.payload };
    case 'SET_API_LOADING': return { ...state, apiLoading: action.payload };
    case 'SET_THEME': return { ...state, theme: action.payload };
    case 'SET_ONLINE': return { ...state, isOnline: action.payload };
    case 'HYDRATE_FROM_API': {
      const p = action.payload;
      return {
        ...state,
        domainId: p.domainId ?? state.domainId,
        domains: p.domains ?? state.domains,
        company: p.company || { ...EMPTY_COMPANY },
        branches: p.branches ?? [],
        suppliers: p.suppliers ?? [],
        categories: p.categories ?? [],
        products: p.products ?? [],
        employees: p.employees ?? [],
        roster: p.roster ?? {},
        sales: p.sales ?? [],
        transfers: p.transfers ?? [],
        goodsReceiving: p.goodsReceiving ?? [],
        adjustments: p.adjustments ?? [],
        stocktakes: p.stocktakes ?? [],
        auditLog: p.auditLog ?? [],
        inventory: p.inventory ?? {},
      };
    }
    case 'ADD_DOMAIN': return { ...state, domains: [...state.domains, action.payload] };
    case 'UPDATE_DOMAIN': return { ...state, domains: state.domains.map(d => d.id === action.payload.id ? action.payload : d) };
    case 'LOG_AUDIT': return { ...state, auditLog: [action.payload, ...state.auditLog] };
    case 'ADD_BRANCH': return { ...state, branches: [...state.branches, action.payload] };
    case 'UPDATE_BRANCH': return { ...state, branches: state.branches.map(b => b.id === action.payload.id ? action.payload : b) };
    case 'ADD_SUPPLIER': return { ...state, suppliers: [...state.suppliers, action.payload] };
    case 'UPDATE_SUPPLIER': return { ...state, suppliers: state.suppliers.map(s => s.id === action.payload.id ? action.payload : s) };
    case 'ADD_CATEGORY': return { ...state, categories: [...state.categories, action.payload] };
    case 'UPDATE_CATEGORY': return { ...state, categories: state.categories.map(c => c.id === action.payload.id ? action.payload : c) };
    case 'ADD_PRODUCT': return { ...state, products: [...state.products, action.payload] };
    case 'UPDATE_PRODUCT': return { ...state, products: state.products.map(p => p.id === action.payload.id ? action.payload : p) };
    case 'ADD_EMPLOYEE': return { ...state, employees: [...state.employees, action.payload] };
    case 'UPDATE_EMPLOYEE': return { ...state, employees: state.employees.map(e => e.id === action.payload.id ? action.payload : e) };
    case 'SET_ROSTER_CELL': {
      const { date, empId, value } = action.payload;
      return { ...state, roster: { ...state.roster, [date]: { ...state.roster[date], [empId]: value } } };
    }
    case 'ADD_SALE': return { ...state, sales: [action.payload, ...state.sales] };
    case 'VOID_SALE': return { ...state, sales: state.sales.map(s => s.id === action.payload.id ? { ...s, status: 'Voided', voidReason: action.payload.reason, voidedBy: action.payload.by } : s) };
    case 'ADD_TRANSFER': return { ...state, transfers: [action.payload, ...state.transfers] };
    case 'CONFIRM_TRANSFER': return { ...state, transfers: state.transfers.map(t => t.id === action.payload.id ? { ...t, status: 'Confirmed', confirmedBy: action.payload.by, confirmedAt: action.payload.at } : t) };
    case 'ADD_RECEIVING': return { ...state, goodsReceiving: [action.payload, ...state.goodsReceiving] };
    case 'ADD_ADJUSTMENT': return { ...state, adjustments: [action.payload, ...state.adjustments] };
    case 'ADD_STOCKTAKE': return { ...state, stocktakes: [action.payload, ...state.stocktakes] };
    case 'UPDATE_INVENTORY': {
      const { branchId, productId, qty, batches } = action.payload;
      const newInv = JSON.parse(JSON.stringify(state.inventory));
      if (!newInv[branchId]) newInv[branchId] = {};
      const existing = newInv[branchId][productId] || { qty: 0, batches: [] };
      newInv[branchId][productId] = {
        qty: qty !== undefined ? qty : existing.qty,
        batches: batches !== undefined ? batches : existing.batches,
      };
      return { ...state, inventory: newInv };
    }
    case 'DEDUCT_INVENTORY': {
      const newInv = JSON.parse(JSON.stringify(state.inventory));
      for (const item of action.payload.items) {
        const { branchId, productId, qty } = item;
        if (!newInv[branchId]) newInv[branchId] = {};
        if (!newInv[branchId][productId]) newInv[branchId][productId] = { qty: 0, batches: [] };
        newInv[branchId][productId].qty = Math.max(0, newInv[branchId][productId].qty - qty);
      }
      return { ...state, inventory: newInv };
    }
    case 'ADD_TOAST': return { ...state, toasts: [...state.toasts, action.payload] };
    case 'REMOVE_TOAST': return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };
    default: return state;
  }
}

export const AppContext = createContext(null);

function getInitialTheme() {
  return localStorage.getItem('apexpos-theme') === 'dark' ? 'dark' : 'light';
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, emptyState, (initialState) => ({
    ...initialState,
    theme: getInitialTheme(),
  }));
  const stateRef = useRef(state);
  stateRef.current = state;

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.theme !== state.theme) {
      root.dataset.theme = state.theme;
    }
    localStorage.setItem('apexpos-theme', state.theme);
  }, [state.theme]);

  const loadFromApi = useCallback(async (domainId = null, silent = false) => {
    if (!silent) dispatch({ type: 'SET_API_LOADING', payload: true });
    try {
      await api.health();
      const data = await api.bootstrap(domainId);
      dispatch({ type: 'HYDRATE_FROM_API', payload: data });
      dispatch({ type: 'SET_API_CONNECTED', payload: true });
    } catch {
      dispatch({ type: 'SET_API_CONNECTED', payload: false });
    } finally {
      if (!silent) dispatch({ type: 'SET_API_LOADING', payload: false });
    }
  }, []);

  useEffect(() => {
    loadFromApi();
  }, [loadFromApi]);

  useEffect(() => {
    const onOnline = () => dispatch({ type: 'SET_ONLINE', payload: true });
    const onOffline = () => dispatch({ type: 'SET_ONLINE', payload: false });
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = 'toast_' + Date.now();
    dispatch({ type: 'ADD_TOAST', payload: { id, message, type } });
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), duration);
  }, []);

  const smartDispatch = useCallback((action) => {
    dispatch(action);
    if (!stateRef.current.apiConnected || !SYNC_ACTIONS.has(action.type)) return;
    const domainId = stateRef.current.session?.domainId || stateRef.current.domainId || stateRef.current.domains[0]?.id;
    if (!domainId) return;
    api.sync(action.type, action.payload, domainId).catch((err) => {
      console.warn('API sync failed:', action.type, err.message);
      showToast('Unable to save changes to the server. Please try again.', 'error');
    });
  }, [showToast]);

  const logAudit = useCallback((action, description, branchId = null) => {
    const entry = {
      id: 'aud_' + Date.now(),
      timestamp: new Date().toISOString(),
      userId: stateRef.current.session?.employeeId || 'system',
      branchId: branchId || stateRef.current.session?.branchId || null,
      action,
      description,
    };
    smartDispatch({ type: 'LOG_AUDIT', payload: entry });
    return entry;
  }, [smartDispatch]);

  const toggleTheme = useCallback(() => {
    const next = stateRef.current.theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyTheme = () => {
      root.dataset.theme = next;
      localStorage.setItem('apexpos-theme', next);
      flushSync(() => {
        dispatch({ type: 'SET_THEME', payload: next });
      });
    };

    if (typeof document !== 'undefined' && document.startViewTransition && !prefersReduced) {
      try {
        document.startViewTransition(applyTheme);
        return;
      } catch {
        // Fall through to lightweight CSS fallback
      }
    }

    root.classList.add('theme-fade');
    applyTheme();
    window.setTimeout(() => root.classList.remove('theme-fade'), 260);
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch: smartDispatch, logAudit, showToast, reloadFromApi: loadFromApi, toggleTheme }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
