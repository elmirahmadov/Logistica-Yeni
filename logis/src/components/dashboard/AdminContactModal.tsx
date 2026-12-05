/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Send, MapPin, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { useLogistics } from '../../context/LogisticsContext';

interface AdminContactModalProps {
  isOpen: boolean;
  type: 'load_request' | 'contact_admin';
  onClose: () => void;
}

export const AdminContactModal: React.FC<AdminContactModalProps> = ({
  isOpen,
  type,
  onClose,
}) => {
  const { t } = useTranslation();
  const { driver, sendAdminMessage } = useLogistics();

  const [message, setMessage] = useState('');
  const [includeLocation, setIncludeLocation] = useState(driver.gpsPermissionGranted);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    sendAdminMessage(type, message, includeLocation);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setMessage('');
      onClose();
    }, 1600);
  };

  const title =
    type === 'load_request'
      ? t('modal.request_load_title')
      : t('modal.contact_title');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center flex flex-col items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-2 animate-bounce" />
            <p className="text-sm font-bold text-slate-900">
              {t('modal.request_success')}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Location Sharing Checkbox */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLocation}
                  onChange={(e) => setIncludeLocation(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                />
                <div className="text-xs">
                  <div className="flex items-center gap-1 font-bold text-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>{t('modal.share_location')}</span>
                  </div>
                  <p className="text-slate-500 mt-0.5">
                    {includeLocation
                      ? `${driver.lastGpsLocation.city}, ${driver.lastGpsLocation.country}`
                      : t('modal.location_disclaimer')}
                  </p>
                </div>
              </label>
            </div>

            {/* Message input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {type === 'load_request' ? t('action.request_load') : t('modal.message_placeholder')}
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('modal.message_placeholder')}
                required
                className="w-full p-3 text-xs text-slate-900 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-hidden transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 text-xs font-semibold transition-colors flex items-center justify-center"
              >
                {t('modal.cancel')}
              </button>
              <button
                type="submit"
                disabled={!message.trim()}
                className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-bold shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t('modal.send')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
