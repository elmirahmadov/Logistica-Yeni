/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, Info } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { DEMO_EXCHANGE_RATES, CURRENCY_SYMBOLS } from '../../services/currency';
import { Currency } from '../../types';

interface ExchangeRatesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExchangeRatesModal: React.FC<ExchangeRatesModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();

  if (!isOpen) return null;

  const currencies: Currency[] = ['EUR', 'USD', 'RUB', 'TRY', 'AZN'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">
              {t('rates.title')}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <p className="text-slate-600 leading-relaxed bg-blue-50/60 p-3 rounded-xl border border-blue-100">
            {t('rates.desc')}
          </p>

          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 font-bold text-slate-800">
            {t('rates.base_currency')}
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-slate-100 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Valyuta</th>
                  <th className="py-2.5 px-3 text-right">Məzənnə (AZN)</th>
                  <th className="py-2.5 px-3 text-right">100 Vahidin Dəyəri</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-mono">
                {currencies.map((curr) => {
                  const rate = DEMO_EXCHANGE_RATES[curr];
                  const symbol = CURRENCY_SYMBOLS[curr];
                  return (
                    <tr key={curr} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 font-sans font-bold text-slate-900">
                        {curr} ({symbol})
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-700">
                        1 {curr} = {rate.toFixed(3)} AZN
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                        {(100 * rate).toFixed(2)} ₼
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors"
          >
            {t('rates.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
