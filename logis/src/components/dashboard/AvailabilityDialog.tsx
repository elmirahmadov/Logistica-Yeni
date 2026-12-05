/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { DriverAvailability } from '../../types';

interface AvailabilityDialogProps {
  isOpen: boolean;
  targetStatus: DriverAvailability | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AvailabilityDialog: React.FC<AvailabilityDialogProps> = ({
  isOpen,
  targetStatus,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation();

  if (!isOpen || !targetStatus) return null;

  const getStatusColor = (status: DriverAvailability) => {
    switch (status) {
      case 'BOSH':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'DOLU':
        return 'text-amber-700 bg-amber-50 border-amber-200';
      case 'TEZLIKLE':
        return 'text-blue-700 bg-blue-50 border-blue-200';
    }
  };

  const getStatusIcon = (status: DriverAvailability) => {
    switch (status) {
      case 'BOSH':
        return <CheckCircle className="w-6 h-6 text-emerald-600" />;
      case 'DOLU':
        return <AlertCircle className="w-6 h-6 text-amber-600" />;
      case 'TEZLIKLE':
        return <Clock className="w-6 h-6 text-blue-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-slate-100 shrink-0">
            {getStatusIcon(targetStatus)}
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {t('status.change_title')}
            </h3>
            <p className="text-xs text-slate-500">
              {t('status.change_note')}
            </p>
          </div>
        </div>

        <div className={`p-3 rounded-xl border mb-5 ${getStatusColor(targetStatus)}`}>
          <div className="flex items-center justify-between font-bold text-sm mb-1">
            <span>{t(`status.${targetStatus.toLowerCase()}`)}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/80">
              {targetStatus}
            </span>
          </div>
          <p className="text-xs leading-relaxed opacity-90">
            {t(`status.${targetStatus.toLowerCase()}_desc`)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors flex items-center justify-center"
          >
            {t('status.change_cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 text-xs font-bold shadow-md shadow-blue-600/20 transition-colors flex items-center justify-center"
          >
            {t('status.change_confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};
