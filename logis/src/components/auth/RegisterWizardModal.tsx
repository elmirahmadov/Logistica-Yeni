/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X,
  User,
  CreditCard,
  Truck,
  Building,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  FileText,
} from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { TrailerType } from '../../types';

interface RegisterWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const RegisterWizardModal: React.FC<RegisterWizardModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const [step, setStep] = useState<number>(1);
  const [submitted, setSubmitted] = useState<boolean>(false);

  // Step 1: Personal
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [idDocFront, setIdDocFront] = useState<string>('');
  const [idDocBack, setIdDocBack] = useState<string>('');

  // Step 2: Driving
  const [licenseNumber, setLicenseNumber] = useState('');
  const [categories, setCategories] = useState<string[]>(['C', 'CE']);
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [licenseDocFront, setLicenseDocFront] = useState<string>('');
  const [licenseDocBack, setLicenseDocBack] = useState<string>('');

  // Step 3: Vehicle (Tractor & Trailer)
  const [tractorPlate, setTractorPlate] = useState('');
  const [tractorBrand, setTractorBrand] = useState('Mercedes-Benz');
  const [tractorModel, setTractorModel] = useState('Actros 1845');
  const [tractorYear, setTractorYear] = useState('2021');
  const [tractorCountry, setTractorCountry] = useState('Azərbaycan');
  const [tractorDoc, setTractorDoc] = useState<string>('');

  const [trailerPlate, setTrailerPlate] = useState('');
  const [trailerType, setTrailerType] = useState<TrailerType>('curtain');
  const [trailerCapacity, setTrailerCapacity] = useState('92');
  const [maxCargoWeight, setMaxCargoWeight] = useState('24');
  const [trailerDoc, setTrailerDoc] = useState<string>('');

  // Step 4: Company
  const [ownsVehicle, setOwnsVehicle] = useState<boolean>(true);
  const [companyName, setCompanyName] = useState('');
  const [companyTaxNumber, setCompanyTaxNumber] = useState('');
  const [companyCountry, setCompanyCountry] = useState('Azərbaycan');
  const [companyContact, setCompanyContact] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyDoc, setCompanyDoc] = useState<string>('');

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [registeredData, setRegisteredData] = useState<{
    name: string;
    phone: string;
    plate: string;
    requestId: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validate Step 1 passwords
    if (step === 1) {
      if (password.length < 6) {
        setErrorMessage('Şifrə ən azı 6 simvoldan ibarət olmalıdır.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Daxil edilən şifrələr bir-biri ilə uyğun gəlmir.');
        return;
      }
    }

    if (step < 4) {
      setStep(step + 1);
    } else {
      // Step 4 completion -> Submit to PostgreSQL backend
      setLoading(true);
      try {
        const payload = {
          firstName,
          lastName,
          phone,
          email,
          birthDate,
          idNumber,
          password,
          licenseNumber,
          categories,
          licenseExpiry,
          tractorPlate,
          tractorBrand,
          tractorModel,
          tractorYear,
          tractorCountry,
          trailerPlate,
          trailerType,
          trailerCapacity,
          maxCargoWeight,
          ownsVehicle,
          companyName: ownsVehicle ? '' : companyName,
          companyTaxNumber: ownsVehicle ? '' : companyTaxNumber,
          companyCountry: ownsVehicle ? '' : companyCountry,
          companyContact: ownsVehicle ? '' : companyContact,
          companyPhone: ownsVehicle ? '' : companyPhone,
          documents: [idDocFront, idDocBack, licenseDocFront, licenseDocBack, tractorDoc, trailerDoc, companyDoc].filter(Boolean),
        };

        const res = await fetch('/api/auth/register-driver', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          setErrorMessage(data.error || 'Qeydiyyat zamanı xəta baş verdi');
          return;
        }

        // Successfully registered and pending admin review
        setRegisteredData({
          name: `${firstName} ${lastName}`,
          phone,
          plate: `${tractorPlate} / ${trailerPlate}`,
          requestId: data.requestId || 'REQ-REG',
        });
        setSubmitted(true);
      } catch (err: any) {
        setErrorMessage('Serverlə əlaqə qurularkən xəta baş verdi');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCategoryToggle = (cat: string) => {
    if (categories.includes(cat)) {
      setCategories(categories.filter((c) => c !== cat));
    } else {
      setCategories([...categories, cat]);
    }
  };

  const handleFinishAndClose = () => {
    setSubmitted(false);
    setRegisteredData(null);
    setStep(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {t('auth.register_title')}
            </h3>
            <span className="text-xs text-blue-600 font-semibold">
              Addım {step} / 4
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="grid grid-cols-4 gap-1.5 mb-4">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                s <= step ? 'bg-blue-600' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {submitted && registeredData ? (
          <div className="py-6 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">
                Qeydiyyat Müraciətiniz Qəbul Edildi!
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                Müraciətiniz sistemə daxil edildi və İnzibatçı yoxlanışına göndərildi. Təsdiqləndikdən sonra təyin etdiyiniz şifrə ilə sistemə daxil ola bilərsiniz.
              </p>
            </div>

            <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-left space-y-2">
              <div className="flex justify-between items-center text-slate-500">
                <span>Müraciət kodu:</span>
                <span className="font-mono font-bold text-blue-600">{registeredData.requestId}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500">
                <span>Sürücü:</span>
                <span className="font-semibold text-slate-900">{registeredData.name}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500">
                <span>Telefon:</span>
                <span className="font-mono text-slate-900">{registeredData.phone}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500">
                <span>Nəqliyyat:</span>
                <span className="font-mono font-semibold text-slate-800">{registeredData.plate}</span>
              </div>
              <div className="flex justify-between items-center text-slate-500 pt-1 border-t border-slate-200">
                <span>Cari status:</span>
                <span className="px-2 py-0.5 rounded-md font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                  İnzibatçı Təsdiqi Gözlənilir
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishAndClose}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shadow-md shadow-blue-600/20 cursor-pointer"
            >
              Anladım, Giriş Ekranına Qayıt
            </button>
          </div>
        ) : (
          <form onSubmit={handleNext} className="space-y-3.5 text-xs">
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* STEP 1: Personal Info */}
            {step === 1 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 pb-1 border-b border-slate-100">
                  <User className="w-4 h-4 text-blue-600" />
                  <span>{t('auth.step1')}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Ad *</label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Məs: Kamran"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Soyad *</label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Məs: Qasımov"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Telefon *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+994 50 123 45 67"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">E-poçt</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="sürücü@mail.az"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Doğum tarixi *</label>
                    <input
                      type="date"
                      required
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Ş.V. FİN nömrəsi *</label>
                    <input
                      type="text"
                      required
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder="7 simvollu FİN"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono uppercase"
                    />
                  </div>
                </div>

                {/* Password Fields */}
                <div className="grid grid-cols-2 gap-2 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">Şifrə təyin edin *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ən azı 6 simvol"
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-800 mb-1">Şifrənin təkrarı *</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Təkrar daxil edin"
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono text-xs focus:ring-2 focus:ring-blue-500 outline-hidden"
                    />
                  </div>
                </div>

                {/* ID Card Front and Back upload */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-800 block">Şəxsiyyət Vəsiqəsi (Ön və Arxa)</span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                      <span className="text-[10px] block truncate">
                        {idDocFront || 'Ön tərəfi yüklə'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && setIdDocFront(e.target.files[0].name)}
                      />
                    </label>
                    <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                      <span className="text-[10px] block truncate">
                        {idDocBack || 'Arxa tərəfi yüklə'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && setIdDocBack(e.target.files[0].name)}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Driving Information */}
            {step === 2 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 pb-1 border-b border-slate-100">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>{t('auth.step2')}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Vəsiqə nömrəsi *</label>
                    <input
                      type="text"
                      required
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="Məs: AZ 123456"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Bitmə tarixi *</label>
                    <input
                      type="date"
                      required
                      value={licenseExpiry}
                      onChange={(e) => setLicenseExpiry(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Sürücülük Kateqoriyaları *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {['B', 'C', 'CE', 'D', 'DE'].map((cat) => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => handleCategoryToggle(cat)}
                        className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                          categories.includes(cat)
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* License Document upload */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-800 block">Sürücülük Vəsiqəsi Sənədi</span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                      <span className="text-[10px] block truncate">
                        {licenseDocFront || 'Ön üzü yüklə'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && setLicenseDocFront(e.target.files[0].name)}
                      />
                    </label>
                    <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                      <span className="text-[10px] block truncate">
                        {licenseDocBack || 'Arxa üzü yüklə'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && setLicenseDocBack(e.target.files[0].name)}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Vehicle Information */}
            {step === 3 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 pb-1 border-b border-slate-100">
                  <Truck className="w-4 h-4 text-blue-600" />
                  <span>{t('auth.step3')}</span>
                </div>

                {/* Tractor */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-800 block">Dartıcı (Tractor) Məlumatları</span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Dövlət nömrəsi *</label>
                      <input
                        type="text"
                        required
                        value={tractorPlate}
                        onChange={(e) => setTractorPlate(e.target.value)}
                        placeholder="99-XX-999"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">İstehsalçı / Marka *</label>
                      <input
                        type="text"
                        required
                        value={tractorBrand}
                        onChange={(e) => setTractorBrand(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Model *</label>
                      <input
                        type="text"
                        required
                        value={tractorModel}
                        onChange={(e) => setTractorModel(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">İl</label>
                      <input
                        type="number"
                        value={tractorYear}
                        onChange={(e) => setTractorYear(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                    <span className="text-[10px] block truncate">
                      {tractorDoc || 'Dartıcı Texniki Pasportunu yüklə (PDF, JPG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && setTractorDoc(e.target.files[0].name)}
                    />
                  </label>
                </div>

                {/* Trailer */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-800 block">Yarımqoşqu (Trailer) Məlumatları</span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Qoşqu nömrəsi *</label>
                      <input
                        type="text"
                        required
                        value={trailerPlate}
                        onChange={(e) => setTrailerPlate(e.target.value)}
                        placeholder="99-ZA-999"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Qoşqu növü *</label>
                      <select
                        value={trailerType}
                        onChange={(e) => setTrailerType(e.target.value as TrailerType)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-semibold"
                      >
                        <option value="curtain">Tentli (Curtain-side)</option>
                        <option value="refrigerated">Soyuduculu (Ref)</option>
                        <option value="flatbed">Açıq bortlu (Flatbed)</option>
                        <option value="lowbed">Ağırtonnajlı (Lowbed)</option>
                        <option value="container">Konteyner daşıyıcı</option>
                        <option value="other">Digər</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Həcm (m³)</label>
                      <input
                        type="number"
                        value={trailerCapacity}
                        onChange={(e) => setTrailerCapacity(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">Maksimal yük (ton) *</label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        value={maxCargoWeight}
                        onChange={(e) => setMaxCargoWeight(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                    <span className="text-[10px] block truncate">
                      {trailerDoc || 'Qoşqu Texniki Pasportunu yüklə (PDF, JPG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && setTrailerDoc(e.target.files[0].name)}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* STEP 4: Company Information (Conditional) */}
            {step === 4 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 pb-1 border-b border-slate-100">
                  <Building className="w-4 h-4 text-blue-600" />
                  <span>{t('auth.step4')}</span>
                </div>

                {/* Ownership Selector */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-2">
                    {t('auth.ownership_question')}
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                      <input
                        type="radio"
                        name="ownership"
                        checked={ownsVehicle}
                        onChange={() => setOwnsVehicle(true)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs font-semibold text-slate-800">
                        {t('auth.own_vehicle')}
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50 transition-colors">
                      <input
                        type="radio"
                        name="ownership"
                        checked={!ownsVehicle}
                        onChange={() => setOwnsVehicle(false)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-xs font-semibold text-slate-800">
                        {t('auth.company_vehicle')}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Conditional Company Fields */}
                {!ownsVehicle && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 animate-in fade-in">
                    <span className="font-bold text-slate-800 block text-xs">
                      Daşıyıcı Şirkət Məlumatları
                    </span>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        {t('auth.company_name')} *
                      </label>
                      <input
                        type="text"
                        required={!ownsVehicle}
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Məs: Caspian Freight Logistics MMC"
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          {t('auth.tax_number')} (VÖEN) *
                        </label>
                        <input
                          type="text"
                          required={!ownsVehicle}
                          value={companyTaxNumber}
                          onChange={(e) => setCompanyTaxNumber(e.target.value)}
                          placeholder="10 rəqəmli VÖEN"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          Ölkə *
                        </label>
                        <input
                          type="text"
                          required={!ownsVehicle}
                          value={companyCountry}
                          onChange={(e) => setCompanyCountry(e.target.value)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          {t('auth.company_contact')} *
                        </label>
                        <input
                          type="text"
                          required={!ownsVehicle}
                          value={companyContact}
                          onChange={(e) => setCompanyContact(e.target.value)}
                          placeholder="Menecer adı"
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                          Əlaqə telefonu *
                        </label>
                        <input
                          type="tel"
                          required={!ownsVehicle}
                          value={companyPhone}
                          onChange={(e) => setCompanyPhone(e.target.value)}
                          placeholder="+994 12 ..."
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900"
                        />
                      </div>
                    </div>
                    <label className="cursor-pointer p-2 bg-white border border-dashed border-slate-300 rounded-lg text-center block text-slate-600">
                      <span className="text-[10px] block truncate">
                        {companyDoc || 'Şirkət qeydiyyat şəhadətnaməsini yüklə (VÖEN sənədi)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && setCompanyDoc(e.target.files[0].name)}
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('auth.back')}</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-blue-600/20"
              >
                <span>{step === 4 ? t('auth.finish') : t('auth.next')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
