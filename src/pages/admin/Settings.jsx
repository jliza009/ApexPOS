// src/pages/admin/Settings.jsx
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, FormRow } from '../../components/ui/Input';
import { Save, UploadCloud } from 'lucide-react';

export default function Settings() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { company } = state;

  const [name, setName] = useState(company.name || '');
  const [address, setAddress] = useState(company.address || '');
  const [phone, setPhone] = useState(company.phone || '');
  const [email, setEmail] = useState(company.email || '');
  const [taxPin, setTaxPin] = useState(company.taxPin || '');
  const [expiryWarningDays, setExpiryWarningDays] = useState(company.expiryWarningDays || 30);
  const [logo, setLogo] = useState(company.logo || '');

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setLogo(event.target.result);
        showToast('Logo loaded successfully', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!name) {
      showToast('Business Name is required', 'error');
      return;
    }
    dispatch({
      type: 'UPDATE_COMPANY',
      payload: { name, address, phone, email, taxPin, expiryWarningDays: parseInt(expiryWarningDays) || 30, logo },
    });
    logAudit('SETTINGS_CHANGE', `System settings updated: Name changed to "${name}"`);
    showToast('Settings saved successfully', 'success');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">Configure system parameters, business profile, and receipt preferences</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="p-6">
          <h3 className="text-base font-bold text-slate-300 mb-4">Business Profile</h3>
          <div className="space-y-4">
            <FormRow>
              <Input label="Business / System Name *" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. ApexPOS" />
              <Input label="Tax PIN" value={taxPin} onChange={e => setTaxPin(e.target.value)} placeholder="e.g. P051234567X" />
            </FormRow>
            <Input label="Physical Address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Location details" />
            <FormRow>
              <Input label="Support Phone" value={phone} onChange={e => setPhone(e.target.value)} />
              <Input label="Support Email" type="email" value={email} onChange={e => setEmail(e.target.value)} />
            </FormRow>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-slate-300 mb-4">Receipt & Branding Preferences</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Business Logo</label>
              <div className="flex items-center gap-6">
                {logo ? (
                  <div className="relative group shrink-0">
                    <img src={logo} alt="Business logo preview" className="w-20 h-20 object-contain rounded-xl border border-white/10 bg-white/5" />
                    <button type="button" onClick={() => setLogo('')}
                      className="absolute -top-1.5 -right-1.5 bg-rag-red text-white w-5 h-5 rounded-full text-xs flex items-center justify-center shadow hover:bg-red-600 transition-colors">
                      ✕
                    </button>
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-xl border-2 border-dashed border-white/10 flex items-center justify-center text-slate-600 text-xs shrink-0">
                    No Logo
                  </div>
                )}
                <div className="flex-1">
                  <label className="relative cursor-pointer bg-surface-hover hover:bg-surface-hover/80 text-slate-300 border border-white/8 rounded-xl px-4 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 max-w-[200px]">
                    <UploadCloud size={16} />
                    <span>Upload Logo Image</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  <p className="text-[10px] text-slate-600 mt-2">Supports JPG, PNG or WebP. Transparent backgrounds recommended.</p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-slate-300 mb-4">Inventory Parameters</h3>
          <div className="space-y-4">
            <Input label="Expiry Warning Threshold (days)" type="number" min={1} max={365} value={expiryWarningDays}
              onChange={e => setExpiryWarningDays(e.target.value)} />
            <p className="text-[10px] text-slate-600">Days before a batch expires that it should trigger a warning alert across the dashboard and inventory screens.</p>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto">
            <Save size={16} /> Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
