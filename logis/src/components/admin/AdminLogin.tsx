/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, Truck, Lock, User, AlertCircle, ArrowLeft, Globe } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { Language } from '../../types';

interface AdminLoginProps {
  onSuccess: (adminData: any) => void;
  onNavigateToDriverApp: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  onSuccess,
  onNavigateToDriverApp,
}) => {
  const { language, setLanguage } = useTranslation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Giriş uğursuz oldu. Məlumatları yoxlayın.');
      }

      localStorage.setItem('azlogistics_admin_user', JSON.stringify(data.admin));
      localStorage.setItem('azlogistics_admin_token', data.token);
      onSuccess(data.admin);
    } catch (err: any) {
      setError(err.message || 'Serverlə əlaqə qurularkən xəta baş verdi');
    } finally {
      setLoading(false);
    }
  };

  const labels = {
    az: {
      portalTitle: 'AzLogistics İdarəetmə Paneli',
      portalSubtitle: 'Beynəlxalq Yük Daşımaları İnzibati Mərkəzi',
      loginHeading: 'İnzibatçı Girişi',
      loginDesc: 'Sistemə daxil olmaq üçün təyin edilmiş korporativ istifadəçi adı və şifrənizi daxil edin.',
      identifierLabel: 'İstifadəçi adı / E-poçt və ya Telefon',
      identifierPlaceholder: 'adil.ulvi@gmail.com',
      passwordLabel: 'Şifrə',
      passwordPlaceholder: '••••••••',
      submitBtn: 'Daxil ol',
      submittingBtn: 'Giriş edilir...',
      driverPortalLink: 'Sürücü Mobil Tətbiqinə keçid',
      secNotice: 'Təhlükəsizlik bildirişi: Bütün idarəetmə əməliyyatları və status dəyişiklikləri audit qeydlərinə yazılır.',
    },
    ru: {
      portalTitle: 'Панель Управления AzLogistics',
      portalSubtitle: 'Административный Центр Грузоперевозок',
      loginHeading: 'Вход для Администратора',
      loginDesc: 'Введите корпоративный логин и пароль для доступа к панели.',
      identifierLabel: 'Логин / E-mail или Телефон',
      identifierPlaceholder: 'adil.ulvi@gmail.com',
      passwordLabel: 'Пароль',
      passwordPlaceholder: '••••••••',
      submitBtn: 'Войти в панель',
      submittingBtn: 'Вход...',
      driverPortalLink: 'Перейти в приложение водителя',
      secNotice: 'Уведомление безопасности: Все действия администратора фиксируются в журнале аудита.',
    },
    en: {
      portalTitle: 'AzLogistics Control Center',
      portalSubtitle: 'Freight Forwarding & Operations Admin',
      loginHeading: 'Administrator Login',
      loginDesc: 'Enter your assigned corporate credentials to access the management portal.',
      identifierLabel: 'Username / Email or Phone',
      identifierPlaceholder: 'adil.ulvi@gmail.com',
      passwordLabel: 'Password',
      passwordPlaceholder: '••••••••',
      submitBtn: 'Sign In',
      submittingBtn: 'Signing In...',
      driverPortalLink: 'Switch to Driver App',
      secNotice: 'Security notice: All administrative actions and approvals are strictly logged.',
    },
  }[language];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-950/70 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 ring-1 ring-white/10">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold tracking-tight text-white flex items-center gap-2">
              AzLogistics
              <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                Admin
              </span>
            </div>
            <div className="text-xs text-slate-400 hidden sm:block">
              {labels.portalSubtitle}
            </div>
          </div>
        </div>

        {/* Right actions: Language selector & Driver app shortcut */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-lg border border-slate-700/60">
            <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            {(['az', 'ru', 'en'] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`text-xs px-2 py-1 rounded font-medium uppercase transition-colors ${
                  language === lang
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <button
            onClick={onNavigateToDriverApp}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{labels.driverPortalLink}</span>
          </button>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-8 shadow-2xl relative overflow-hidden ring-1 ring-white/5">
            {/* Top decorative glow */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-blue-950/80 border border-blue-800/50 flex items-center justify-center mb-6 text-blue-400 shadow-inner">
                <ShieldCheck className="w-6 h-6" />
              </div>

              <h1 className="text-2xl font-bold text-white tracking-tight">
                {labels.loginHeading}
              </h1>
              <p className="text-sm text-slate-400 mt-1.5 mb-6">
                {labels.loginDesc}
              </p>

              {error && (
                <div className="mb-6 p-3.5 rounded-xl bg-red-950/60 border border-red-800/60 text-red-300 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {labels.identifierLabel}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={labels.identifierPlaceholder}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {labels.passwordLabel}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={labels.passwordPlaceholder}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-medium text-sm py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? labels.submittingBtn : labels.submitBtn}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-800/80 text-[11px] text-slate-500 text-center">
                {labels.secNotice}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-4 text-center text-xs text-slate-500">
        © 2026 AzLogistics Global Operations. Bütün hüquqlar qorunur.
      </footer>
    </div>
  );
};
