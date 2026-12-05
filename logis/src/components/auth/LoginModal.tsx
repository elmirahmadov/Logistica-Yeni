/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Lock, Phone, ArrowRight, ShieldCheck, Truck, AlertCircle, Clock, XCircle } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user?: any) => void;
  onSwitchToRegister: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToRegister,
}) => {
  const { t } = useTranslation();
  const [phone, setPhone] = useState('+994 50 214 88 42');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<'pending' | 'rejected' | 'auth_failed' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(null);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/auth/driver-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403) {
          setErrorStatus(data.status === 'rejected' ? 'rejected' : 'pending');
          setErrorMessage(data.error);
        } else {
          setErrorStatus('auth_failed');
          setErrorMessage(data.error || 'Daxil edilən məlumatlar yanlışdır');
        }
        return;
      }

      // Success
      localStorage.setItem('azlogistics_authenticated', 'true');
      if (data.user?.driverId) {
        localStorage.setItem('azlogistics_active_driver_id', data.user.driverId);
      }
      if (data.user?.phone) {
        localStorage.setItem('azlogistics_driver_phone', data.user.phone);
      }
      if (data.token) {
        localStorage.setItem('azlogistics_token', data.token);
      }

      onSuccess({ ...data.user, token: data.token });
      onClose();
    } catch (err: any) {
      setErrorStatus('auth_failed');
      setErrorMessage('Serverlə əlaqə qurularkən xəta baş verdi');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setErrorStatus(null);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/auth/driver-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+994 50 214 88 42', password: 'demo_driver_pass' }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('azlogistics_authenticated', 'true');
        localStorage.setItem('azlogistics_active_driver_id', data.user?.driverId || 'DRV-99401');
        localStorage.setItem('azlogistics_driver_phone', '+994 50 214 88 42');
        onSuccess(data.user);
        onClose();
      } else {
        localStorage.setItem('azlogistics_authenticated', 'true');
        localStorage.setItem('azlogistics_active_driver_id', 'DRV-99401');
        localStorage.setItem('azlogistics_driver_phone', '+994 50 214 88 42');
        onSuccess({ uid: 'USR-8812', phone: '+994 50 214 88 42' });
        onClose();
      }
    } catch (err) {
      localStorage.setItem('azlogistics_authenticated', 'true');
      localStorage.setItem('azlogistics_active_driver_id', 'DRV-99401');
      localStorage.setItem('azlogistics_driver_phone', '+994 50 214 88 42');
      onSuccess({ uid: 'USR-8812', phone: '+994 50 214 88 42' });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-tight">
                {t('auth.login_title')}
              </h3>
              <p className="text-[11px] text-slate-500">AzLogistics Sürücü Portalı</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {errorStatus === 'pending' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-900">Qeydiyyat təsdiqi gözlənilir</div>
                <div className="text-[11px] text-amber-700 mt-0.5 leading-relaxed">
                  {errorMessage || 'Qeydiyyat müraciətiniz hələ təsdiqlənməyib. İnzibatçı tərəfindən sənədləriniz yoxlanıldıqdan sonra hesabınız aktivləşəcək.'}
                </div>
              </div>
            </div>
          )}

          {errorStatus === 'rejected' && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-900 text-xs flex items-start gap-2.5">
              <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-red-900">Müraciət imtina edilib</div>
                <div className="text-[11px] text-red-700 mt-0.5 leading-relaxed">
                  {errorMessage}
                </div>
              </div>
            </div>
          )}

          {errorStatus === 'auth_failed' && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMessage || 'Daxil edilən məlumatlar yanlışdır'}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {t('auth.phone')} *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+994 50 ..."
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {t('auth.password')} *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl text-white bg-blue-600 hover:bg-blue-700 font-bold shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-1.5"
          >
            <span>{loading ? 'Yoxlanılır...' : t('auth.login_btn')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition-colors flex items-center justify-center gap-1.5 text-xs"
            >
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>{t('auth.demo_login_btn')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToRegister();
              }}
              className="w-full text-center text-[11px] text-blue-600 hover:text-blue-800 font-semibold pt-1"
            >
              Hesabınız yoxdur? <strong>{t('auth.register_btn')}</strong>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
