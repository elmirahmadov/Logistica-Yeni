/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Truck,
  Globe,
  Package,
  Navigation,
  Wallet,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { Language } from '../../types';

interface WelcomeScreenProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onDemoLogin: () => void;
  onNavigateToAdmin?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onOpenLogin,
  onOpenRegister,
  onDemoLogin,
  onNavigateToAdmin,
}) => {
  const { language, setLanguage, t } = useTranslation();
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const languages: { code: Language; label: string; flag: string }[] = [
    { code: 'az', label: 'Azərbaycan', flag: '🇦🇿' },
    { code: 'ru', label: 'Русский', flag: '🇷🇺' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-slate-900 via-slate-900 to-blue-950 text-white flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Top Bar with Brand & Language Selector */}
      <header className="max-w-md w-full mx-auto px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-white block leading-tight">
              {t('app.name')}
            </span>
            <span className="text-[10px] text-blue-300 font-medium">
              {t('app.tagline')}
            </span>
          </div>
        </div>

        {/* Language selector */}
        <div className="relative">
          <button
            onClick={() => setLangMenuOpen(!langMenuOpen)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-bold uppercase flex items-center gap-1.5 text-slate-200 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            <span>{language}</span>
          </button>

          {langMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setLangMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-36 bg-slate-800 rounded-xl shadow-xl border border-slate-700 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      setLanguage(lang.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center gap-2 hover:bg-slate-700 transition-colors ${
                      language === lang.code
                        ? 'text-blue-400 font-bold bg-slate-700/50'
                        : 'text-slate-300'
                    }`}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main Hero & Teaser Section */}
      <main className="max-w-md w-full mx-auto px-5 py-6 flex-1 flex flex-col justify-center space-y-6">
        <div className="space-y-2 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/25 text-blue-300 text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            <span>Qapalı Loqistika Ekspedisiya Şəbəkəsi</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
            {t('auth.welcome_title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm">
            {t('auth.welcome_subtitle')}
          </p>
        </div>

        {/* Feature Highlights Cards */}
        <div className="space-y-2.5">
          <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/70 backdrop-blur-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-white">
                {t('auth.welcome_feature1')}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Dispetçer tərəfindən dərc edilən real yük təklifləri
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/70 backdrop-blur-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-white">
                {t('auth.welcome_feature2')}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Səfər marşrutları, statuslar və canlı koordinatlar
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/70 backdrop-blur-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-white">
                {t('auth.welcome_feature3')}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Tamamlanmış və ləğv edilmiş səfərlər üzrə balans
              </p>
            </div>
          </div>
        </div>

        {/* Primary CTA Buttons */}
        <div className="space-y-2.5 pt-2">
          {/* Button 1: Qeydiyyatdan keç (Register) */}
          <button
            onClick={onOpenRegister}
            className="w-full h-13 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2"
          >
            <span>{t('auth.register_btn')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Button 2: Daxil ol (Login) */}
          <button
            onClick={onOpenLogin}
            className="w-full h-13 rounded-2xl bg-slate-800/90 hover:bg-slate-700/90 active:scale-[0.98] text-white border border-slate-700 font-bold text-sm transition-all flex items-center justify-center gap-2"
          >
            <span>{t('auth.login_btn')}</span>
          </button>
        </div>

        {/* Quick Demo Login Option */}
        <div className="text-center pt-1 flex items-center justify-center gap-4">
          <button
            onClick={onDemoLogin}
            className="text-[11px] text-blue-300 hover:text-white transition-colors underline underline-offset-4 cursor-pointer"
          >
            {t('auth.demo_login_btn')}
          </button>
          {onNavigateToAdmin && (
            <>
              <span className="text-slate-600 text-xs">·</span>
              <button
                onClick={onNavigateToAdmin}
                className="text-[11px] text-slate-400 hover:text-blue-300 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3 text-blue-400" />
                <span>İnzibatçı Girişi (Admin)</span>
              </button>
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-md w-full mx-auto px-5 py-4 text-center text-[10px] text-slate-400">
        © 2026 AzLogistics · {t('app.name')} {t('app.tagline')}
      </footer>
    </div>
  );
};
