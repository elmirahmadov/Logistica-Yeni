/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Building2,
  KeyRound,
  Users,
  ScrollText,
  Save,
  Plus,
  RefreshCw,
  ShieldCheck,
  Truck,
  Ticket,
} from 'lucide-react';
import { useTranslation } from '../../../i18n/LanguageContext';

export type SettingsSection = 'company' | 'password' | 'users' | 'audit' | 'brands' | 'referrals';

interface AdminUser {
  uid: string;
  fullName: string;
  email: string;
  role: string;
  department: string;
}

interface AdminSettingsViewProps {
  section: SettingsSection;
  adminUser: AdminUser;
  onAdminUserChange?: (admin: AdminUser) => void;
}

interface CompanyForm {
  name: string;
  legalName: string;
  taxId: string;
  phone: string;
  email: string;
  country: string;
  city: string;
  address: string;
  website: string;
}

interface StaffMember {
  uid: string;
  email: string;
  phone: string;
  role: string;
  isActive: boolean;
  fullName: string;
  department: string;
}

interface AuditLogItem {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  performedBy: string;
  changeDetailsJson: string;
  createdAt: string;
}

const emptyCompany: CompanyForm = {
  name: '',
  legalName: '',
  taxId: '',
  phone: '',
  email: '',
  country: 'Azərbaycan',
  city: 'Bakı',
  address: '',
  website: '',
};

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  section,
  adminUser,
  onAdminUserChange,
}) => {
  const { language } = useTranslation();

  const titles = {
    az: {
      company: 'Şirkət məlumatları',
      password: 'Şifrə',
      users: 'İstifadəçilər və rollar',
      audit: 'Audit jurnalı',
      brands: 'Maşın markaları',
      referrals: 'Referans kodları',
    },
    ru: {
      company: 'Данные компании',
      password: 'Пароль',
      users: 'Пользователи и роли',
      audit: 'Журнал аудита',
      brands: 'Марки машин',
      referrals: 'Реферальные коды',
    },
    en: {
      company: 'Company details',
      password: 'Password',
      users: 'Users and roles',
      audit: 'Audit log',
      brands: 'Vehicle brands',
      referrals: 'Referral codes',
    },
  }[language];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-slate-900">{titles[section]}</h1>
        <p className="text-xs text-slate-500 mt-1">
          {section === 'company' && 'Panel və sənədlərdə istifadə olunan rəsmi rekvizitlər.'}
          {section === 'password' && 'Hesab məlumatlarınızı və giriş şifrənizi yeniləyin.'}
          {section === 'users' && 'Panelə daxil olan işçiləri, rolları və hesab statusunu idarə edin.'}
          {section === 'audit' && 'İnzibatçı əməliyyatlarının son qeydləri.'}
          {section === 'brands' && 'Qeydiyyatda görünən yük maşını markalarını idarə edin.'}
          {section === 'referrals' && 'Referans kodlarını yaradın və kimlərin bu kodla qeydiyyatdan keçdiyini izləyin.'}
        </p>
      </div>

      {section === 'company' && <CompanySettingsCard performedBy={adminUser.fullName} />}
      {section === 'password' && (
        <PasswordSettingsCard adminUser={adminUser} onAdminUserChange={onAdminUserChange} />
      )}
      {section === 'users' && <StaffSettingsCard adminUser={adminUser} />}
      {section === 'audit' && <AuditLogCard />}
      {section === 'brands' && <BrandsSettingsCard performedBy={adminUser.fullName} />}
      {section === 'referrals' && <ReferralsSettingsCard />}
    </div>
  );
};

const fieldClass =
  'w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium';

const CompanySettingsCard: React.FC<{ performedBy: string }> = ({ performedBy }) => {
  const [form, setForm] = useState<CompanyForm>(emptyCompany);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/settings/company');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Məlumat yüklənmədi');
      setForm({
        name: data.name || '',
        legalName: data.legalName || '',
        taxId: data.taxId || '',
        phone: data.phone || '',
        email: data.email || '',
        country: data.country || 'Azərbaycan',
        city: data.city || 'Bakı',
        address: data.address || '',
        website: data.website || '',
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const update = (key: keyof CompanyForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/settings/company', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, performedBy }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Yadda saxlanılmadı');
      setMessage('Şirkət məlumatları yadda saxlanıldı.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white p-6 rounded-xl border border-slate-200 text-xs text-slate-500">Yüklənir...</div>;
  }

  return (
    <form onSubmit={save} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-center gap-2 text-slate-700">
        <Building2 className="w-4 h-4 text-blue-600" />
        <span className="text-xs font-semibold">Rəsmi rekvizitlər</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="text-[11px] font-semibold text-slate-500">
          Qısa ad
          <input className={`${fieldClass} mt-1`} value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          Hüquqi ad
          <input className={`${fieldClass} mt-1`} value={form.legalName} onChange={(e) => update('legalName', e.target.value)} required />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          VÖEN
          <input className={`${fieldClass} mt-1`} value={form.taxId} onChange={(e) => update('taxId', e.target.value)} />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          Telefon
          <input className={`${fieldClass} mt-1`} value={form.phone} onChange={(e) => update('phone', e.target.value)} />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          E-poçt
          <input className={`${fieldClass} mt-1`} value={form.email} onChange={(e) => update('email', e.target.value)} />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          Veb sayt
          <input className={`${fieldClass} mt-1`} value={form.website} onChange={(e) => update('website', e.target.value)} />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          Ölkə
          <input className={`${fieldClass} mt-1`} value={form.country} onChange={(e) => update('country', e.target.value)} />
        </label>
        <label className="text-[11px] font-semibold text-slate-500">
          Şəhər
          <input className={`${fieldClass} mt-1`} value={form.city} onChange={(e) => update('city', e.target.value)} />
        </label>
      </div>

      <label className="text-[11px] font-semibold text-slate-500 block">
        Ünvan
        <input className={`${fieldClass} mt-1`} value={form.address} onChange={(e) => update('address', e.target.value)} />
      </label>

      {error && <p className="text-xs text-red-600">{error}</p>}
      {message && <p className="text-xs text-emerald-600">{message}</p>}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
      >
        <Save className="w-3.5 h-3.5" />
        {saving ? 'Yadda saxlanılır...' : 'Yadda saxla'}
      </button>
    </form>
  );
};

const PasswordSettingsCard: React.FC<{
  adminUser: AdminUser;
  onAdminUserChange?: (admin: AdminUser) => void;
}> = ({ adminUser, onAdminUserChange }) => {
  const [fullName, setFullName] = useState(adminUser.fullName || '');
  const [department, setDepartment] = useState(adminUser.department || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/account/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: adminUser.uid, fullName, department }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Profil yenilənmədi');
      const next = { ...adminUser, fullName: data.fullName, department: data.department };
      localStorage.setItem('azlogistics_admin_user', JSON.stringify(next));
      onAdminUserChange?.(next);
      setMessage('Hesab məlumatları yeniləndi.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (newPassword !== confirmPassword) {
      setError('Yeni şifrə təkrarı uyğun gəlmir');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/admin/account/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: adminUser.uid, currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Şifrə dəyişmədi');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage('Şifrə yeniləndi.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form onSubmit={saveProfile} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-slate-700">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold">Hesab</span>
        </div>
        <label className="text-[11px] font-semibold text-slate-500 block">
          Ad
          <input className={`${fieldClass} mt-1`} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </label>
        <label className="text-[11px] font-semibold text-slate-500 block">
          Şöbə
          <input className={`${fieldClass} mt-1`} value={department} onChange={(e) => setDepartment(e.target.value)} />
        </label>
        <p className="text-[11px] text-slate-400">{adminUser.email}</p>
        {error && <p className="text-xs text-red-600">{error}</p>}
        {message && <p className="text-xs text-emerald-600">{message}</p>}
        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {savingProfile ? 'Yadda saxlanılır...' : 'Hesabı yadda saxla'}
        </button>
      </form>

      <form onSubmit={savePassword} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-slate-700">
          <KeyRound className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold">Şifrəni dəyiş</span>
        </div>
        <label className="text-[11px] font-semibold text-slate-500 block">
          Cari şifrə
          <input type="password" className={`${fieldClass} mt-1`} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </label>
        <label className="text-[11px] font-semibold text-slate-500 block">
          Yeni şifrə
          <input type="password" className={`${fieldClass} mt-1`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        </label>
        <label className="text-[11px] font-semibold text-slate-500 block">
          Yeni şifrənin təkrarı
          <input type="password" className={`${fieldClass} mt-1`} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
        </label>
        {error && <p className="text-xs text-red-600">{error}</p>}
        {message && <p className="text-xs text-emerald-600">{message}</p>}
        <button
          type="submit"
          disabled={savingPassword}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {savingPassword ? 'Yenilənir...' : 'Şifrəni yenilə'}
        </button>
      </form>
    </div>
  );
};

const StaffSettingsCard: React.FC<{ adminUser: AdminUser }> = ({ adminUser }) => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'dispatcher',
    department: 'Operations',
  });

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/staff');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Siyahı yüklənmədi');
      setStaff(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, performedBy: adminUser.fullName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'İşçi əlavə edilmədi');
      setForm({ fullName: '', email: '', phone: '', password: '', role: 'dispatcher', department: 'Operations' });
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const updateStaff = async (uid: string, patch: Partial<StaffMember>) => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/staff/${uid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...patch, performedBy: adminUser.fullName, actorUid: adminUser.uid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Yenilənmədi');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const roleLabel = (role: string) => {
    if (role === 'admin') return 'Admin';
    if (role === 'dispatcher') return 'Dispetçer';
    if (role === 'accountant') return 'Mühasib';
    return role;
  };

  return (
    <div className="space-y-4">
      <form onSubmit={createStaff} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-slate-700">
          <Plus className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold">Yeni işçi</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input className={fieldClass} placeholder="Ad Soyad" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          <input className={fieldClass} placeholder="E-poçt" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className={fieldClass} placeholder="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          <input className={fieldClass} placeholder="Şifrə" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <select className={fieldClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="admin">Admin</option>
            <option value="dispatcher">Dispetçer</option>
            <option value="accountant">Mühasib</option>
          </select>
          <input className={fieldClass} placeholder="Şöbə" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          {creating ? 'Əlavə edilir...' : 'İşçi əlavə et'}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-700">
            <Users className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-semibold">İşçilər</span>
          </div>
          <button onClick={load} className="text-slate-400 hover:text-slate-700">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        {error && <p className="px-5 py-2 text-xs text-red-600">{error}</p>}
        {loading ? (
          <p className="px-5 py-6 text-xs text-slate-500">Yüklənir...</p>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left font-semibold px-5 py-2.5">Ad</th>
                <th className="text-left font-semibold px-5 py-2.5">Əlaqə</th>
                <th className="text-left font-semibold px-5 py-2.5">Rol</th>
                <th className="text-left font-semibold px-5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member.uid} className="border-t border-slate-100">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-slate-800">{member.fullName}</div>
                    <div className="text-[11px] text-slate-400">{member.department}</div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">
                    <div>{member.email}</div>
                    <div className="text-[11px] text-slate-400">{member.phone}</div>
                  </td>
                  <td className="px-5 py-3">
                    <select
                      className={fieldClass}
                      value={member.role}
                      onChange={(e) => updateStaff(member.uid, { role: e.target.value })}
                    >
                      <option value="admin">Admin</option>
                      <option value="dispatcher">Dispetçer</option>
                      <option value="accountant">Mühasib</option>
                    </select>
                    <div className="text-[10px] text-slate-400 mt-1">{roleLabel(member.role)}</div>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() => updateStaff(member.uid, { isActive: !member.isActive })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                        member.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {member.isActive ? 'Aktiv' : 'Bağlı'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const AuditLogCard: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/audit-logs');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Jurnal yüklənmədi');
      setLogs(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2 text-slate-700">
          <ScrollText className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold">Son əməliyyatlar</span>
        </div>
        <button onClick={load} className="text-slate-400 hover:text-slate-700">
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>
      {error && <p className="px-5 py-2 text-xs text-red-600">{error}</p>}
      {loading ? (
        <p className="px-5 py-6 text-xs text-slate-500">Yüklənir...</p>
      ) : logs.length === 0 ? (
        <p className="px-5 py-6 text-xs text-slate-500">Hələ audit qeydi yoxdur.</p>
      ) : (
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left font-semibold px-5 py-2.5">Tarix</th>
              <th className="text-left font-semibold px-5 py-2.5">Əməliyyat</th>
              <th className="text-left font-semibold px-5 py-2.5">Obyekt</th>
              <th className="text-left font-semibold px-5 py-2.5">İcraçı</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-t border-slate-100">
                <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                  {log.createdAt ? new Date(log.createdAt).toLocaleString('az-AZ') : '—'}
                </td>
                <td className="px-5 py-3 font-semibold text-slate-800">{log.action}</td>
                <td className="px-5 py-3 text-slate-600">
                  {log.entityType} · {log.entityId}
                </td>
                <td className="px-5 py-3 text-slate-600">{log.performedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const BrandsSettingsCard: React.FC<{ performedBy: string }> = ({ performedBy }) => {
  const [brands, setBrands] = useState<Array<{ id: string; name: string; isActive: boolean }>>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch('/api/admin/brands');
    const data = await res.json();
    setBrands(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    load();
  }, []);

  const addBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/brands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, performedBy }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Marka əlavə edilmədi');
      return;
    }
    setName('');
    await load();
  };

  const toggle = async (id: string, isActive: boolean) => {
    await fetch(`/api/admin/brands/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    });
    await load();
  };

  return (
    <div className="space-y-4">
      <form onSubmit={addBrand} className="bg-white p-5 rounded-xl border border-slate-200 flex gap-2">
        <Truck className="w-4 h-4 text-blue-600 mt-2" />
        <input className={fieldClass} placeholder="Yeni marka adı" value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Əlavə et</button>
      </form>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {brands.map((brand) => (
          <div key={brand.id} className="px-5 py-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">{brand.name}</span>
            <button
              onClick={() => toggle(brand.id, brand.isActive)}
              className={`px-2.5 py-1 rounded-lg font-semibold ${brand.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
            >
              {brand.isActive ? 'Aktiv' : 'Bağlı'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const ReferralsSettingsCard: React.FC = () => {
  const [codes, setCodes] = useState<Array<{ id: string; code: string; ownerName: string; note?: string | null; isActive: boolean; usageCount: number }>>([]);
  const [usages, setUsages] = useState<Array<{ id: string; name: string; phone?: string; code: string; source: string; status?: string }>>([]);
  const [form, setForm] = useState({ code: '', ownerName: '', note: '' });
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch('/api/admin/referrals');
    const data = await res.json();
    setCodes(Array.isArray(data.codes) ? data.codes : []);
    setUsages(Array.isArray(data.usages) ? data.usages : []);
  };

  useEffect(() => {
    load();
  }, []);

  const addCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/referrals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Kod yaradılmadı');
      return;
    }
    setForm({ code: '', ownerName: '', note: '' });
    await load();
  };

  const toggle = async (id: string, isActive: boolean) => {
    await fetch(`/api/admin/referrals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    });
    await load();
  };

  return (
    <div className="space-y-4">
      <form onSubmit={addCode} className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-2">
        <Ticket className="w-4 h-4 text-blue-600 mt-2 hidden md:block" />
        <input className={fieldClass} placeholder="Kod" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
        <input className={fieldClass} placeholder="Sahib adı" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} required />
        <input className={fieldClass} placeholder="Qeyd" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <button className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Kod yarat</button>
      </form>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left px-5 py-2.5">Kod</th>
              <th className="text-left px-5 py-2.5">Sahib</th>
              <th className="text-left px-5 py-2.5">İstifadə</th>
              <th className="text-left px-5 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {codes.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="px-5 py-3 font-mono font-bold">{item.code}</td>
                <td className="px-5 py-3">{item.ownerName}</td>
                <td className="px-5 py-3">{item.usageCount}</td>
                <td className="px-5 py-3">
                  <button onClick={() => toggle(item.id, item.isActive)} className={`px-2.5 py-1 rounded-lg font-semibold ${item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {item.isActive ? 'Aktiv' : 'Bağlı'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 text-xs font-semibold">Referansla qeydiyyatdan keçənlər</div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left px-5 py-2.5">Ad</th>
              <th className="text-left px-5 py-2.5">Kod</th>
              <th className="text-left px-5 py-2.5">Mənbə</th>
            </tr>
          </thead>
          <tbody>
            {usages.map((item) => (
              <tr key={`${item.source}-${item.id}`} className="border-t border-slate-100">
                <td className="px-5 py-3">{item.name}</td>
                <td className="px-5 py-3 font-mono">{item.code}</td>
                <td className="px-5 py-3">{item.source === 'driver' ? 'Aktiv sürücü' : `Tələb (${item.status || 'pending'})`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
