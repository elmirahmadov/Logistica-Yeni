/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Globe, Settings, ShieldCheck } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';
import { Language } from '../../types';

interface TopBarProps {
  onOpenSettings: () => void;
  onOpenAdminPreview: () => void;
  onNavigateToAdmin?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenSettings, onOpenAdminPreview, onNavigateToAdmin }) => {
  const { language, setLanguage, t } = useTranslation();
  const { driver, changeRequests } = useLogistics();
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const pendingCount = changeRequests.filter((r) => r.status === 'pending').length;

  const languages: { code: Language; label: string; flag: string }[] = [
    { code: 'az', label: 'Azərbaycan', flag: '🇦🇿' },
    { code: 'ru', label: 'Русский', flag: '🇷🇺' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Brand / Active Driver Profile info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <img
              src={driver.avatarUrl}
              alt={`${driver.firstName} ${driver.lastName}`}
              className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-600/20"
              referrerPolicy="no-referrer"
            />
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${
                driver.availability === 'BOSH'
                  ? 'bg-emerald-500'
                  : driver.availability === 'DOLU'
                  ? 'bg-amber-500'
                  : 'bg-blue-500'
              }`}
              title={t(`status.${driver.availability.toLowerCase()}`)}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-slate-900 truncate">
                {driver.firstName} {driver.lastName}
              </h1>
              <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                {driver.tractor.plateNumber}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate">
              {driver.tractor.brand} {driver.tractor.model.split(' ')[0]} · {driver.trailer.plateNumber}
            </p>
          </div>
        </div>

        {/* Actions: Admin Preview, Language Selector, Settings */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Admin Simulation Button */}
          <button
            onClick={onOpenAdminPreview}
            className="relative p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium"
            title={t('nav.admin_preview')}
          >
            <ShieldCheck className="w-4 h-4 text-slate-600" />
            <span className="hidden sm:inline">{t('nav.admin_preview')}</span>
            {pendingCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </button>

          {onNavigateToAdmin && (
            <button
              onClick={onNavigateToAdmin}
              className="p-2 text-slate-700 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              title="İnzibatçı Paneli (/admin)"
            >
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span className="hidden md:inline">Admin Paneli</span>
            </button>
          )}

          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold uppercase"
              aria-label="Change language"
            >
              <Globe className="w-4 h-4 text-slate-500" />
              <span>{language}</span>
            </button>

            {langMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setLangMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center gap-2 hover:bg-slate-50 transition-colors ${
                        language === lang.code ? 'text-blue-600 font-bold bg-blue-50/50' : 'text-slate-700'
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

          {/* Settings Trigger */}
          <button
            onClick={onOpenSettings}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            title={t('nav.settings')}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
