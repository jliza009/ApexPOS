// Empty defaults — all live data comes from the MySQL API.

export const EMPTY_COMPANY = {
  id: null,
  name: '',
  address: '',
  phone: '',
  email: '',
  taxPin: '',
  businessReg: '',
  currency: 'KSh',
  expiryWarningDays: 30,
  logo: null,
  createdAt: null,
};

export const COMPANY = { ...EMPTY_COMPANY };
export const BRANCHES = [];
export const SUPPLIERS = [];
export const CATEGORIES = [];
export const PRODUCTS = [];
export const EMPLOYEES = [];
export const ROSTER = {};
export const SALES = [];
export const TRANSFERS = [];
export const GOODS_RECEIVING = [];
export const ADJUSTMENTS = [];
export const STOCKTAKES = [];
export const AUDIT_LOG = [];
export const INVENTORY = {};
