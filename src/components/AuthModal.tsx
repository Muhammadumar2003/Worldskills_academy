import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
  X,
} from 'lucide-react';
import type { UpdateProfilePayload } from '../utils/academyLogic';

interface AuthModalProps {
  isOpen: boolean;
  needsEmailVerification: boolean;
  needsProfileCompletion: boolean;
  initialFullName?: string;
  initialEmail?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<string | null>;
  onEmailSignIn: (email: string, password: string) => Promise<string | null>;
  onEmailRegister: (email: string, password: string) => Promise<string | null>;
  onResendVerification: () => Promise<string | null>;
  onCheckVerification: () => Promise<string | null>;
  onResetPassword: (email: string) => Promise<string | null>;
  onCompleteProfile: (payload: UpdateProfilePayload) => Promise<string | null>;
  onSignOut: () => Promise<void>;
}

export function AuthModal({
  isOpen,
  needsEmailVerification,
  needsProfileCompletion,
  initialFullName = '',
  initialEmail = '',
  isSubmitting,
  onClose,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailRegister,
  onResendVerification,
  onCheckVerification,
  onResetPassword,
  onCompleteProfile,
  onSignOut,
}: AuthModalProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(initialEmail);

  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const isLockedStep = needsEmailVerification || needsProfileCompletion;

  useEffect(() => {
    if (needsProfileCompletion) {
      setFullName((prev) => prev || initialFullName);
      setEmail((prev) => prev || initialEmail);
      setError(null);
      setInfoMessage(null);
    }
  }, [needsProfileCompletion, initialFullName, initialEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLockedStep) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isLockedStep, onClose]);

  if (!isOpen) return null;

  const handleGoogleClick = async () => {
    setError(null);
    setInfoMessage(null);
    const err = await onGoogleSignIn();
    if (err) setError(err);
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    const err =
      authTab === 'login'
        ? await onEmailSignIn(loginEmail, loginPassword)
        : await onEmailRegister(loginEmail, loginPassword);
    if (err) setError(err);
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMessage(null);
    const err = await onResetPassword(loginEmail);
    if (err) {
      setError(err);
    } else {
      setInfoMessage(
        `${loginEmail.trim()} manziliga parolni tiklash havolasi yuborildi.`
      );
    }
  };

  const handleCheckVerifiedClick = async () => {
    setError(null);
    setInfoMessage(null);
    const err = await onCheckVerification();
    if (err) setError(err);
  };

  const handleResendClick = async () => {
    setError(null);
    setInfoMessage(null);
    const err = await onResendVerification();
    if (err) {
      setError(err);
    } else {
      setInfoMessage("Tasdiqlash xati qayta yuborildi. Pochtangizni tekshiring.");
    }
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    const err = await onCompleteProfile({
      fullName,
      phone,
      email,
    });
    if (err) setError(err);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1026]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLockedStep) onClose();
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200 max-h-[92vh] overflow-y-auto transition-all">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h2 id="auth-modal-title" className="font-display text-lg font-bold text-[#0F172A]">
            {needsEmailVerification
              ? 'Emailni tasdiqlash'
              : needsProfileCompletion
              ? "Ro‘yxatdan o‘tishni yakunlash"
              : 'Platformaga kirish'}
          </h2>
          {!isLockedStep && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Modalni yopish"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{infoMessage}</span>
            </div>
          )}

          {needsEmailVerification ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-slate-50 p-5 text-center ring-1 ring-slate-200/70">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                  <MailCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#0F172A]">
                  Elektron pochtangizni tasdiqlang
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  <span className="font-semibold text-[#0F172A]">{initialEmail}</span> manziliga
                  tasdiqlash havolasi yuborildi. Xatdagi havolani bosib tasdiqlagach, quyidagi
                  tugmani bosing.
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleCheckVerifiedClick}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5856D6] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Tasdiqladim, davom etish</span>
                </button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleResendClick}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Qayta yuborish</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Chiqish</span>
                  </button>
                </div>
              </div>
            </div>
          ) : needsProfileCompletion ? (
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <p className="rounded-xl bg-indigo-50 px-4 py-3 text-xs leading-relaxed font-medium text-indigo-900">
                Boshlash uchun F.I.Sh va telefon raqamingizni kiriting. Qolgan ma’lumotlarni
                (tug‘ilgan yil, hudud, kasb yo‘nalishi, tashkilot) keyingi qadamda shaxsiy
                kabinetingizda to‘ldirib qo‘yasiz.
              </p>

              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-xs font-semibold text-slate-700"
                >
                  F.I.Sh <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ism familiya sharifingiz"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Telefon raqam <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Boshqa hisob</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>Davom etish</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Segmented Tab Switcher: Kirish | Ro'yxatdan o'tish */}
              <div
                role="tablist"
                aria-label="Kirish yoki ro'yxatdan o'tish"
                className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'login'}
                  onClick={() => {
                    setAuthTab('login');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    authTab === 'login'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Kirish
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'register'}
                  onClick={() => {
                    setAuthTab('register');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    authTab === 'register'
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Ro‘yxatdan o‘tish
                </button>
              </div>

              {/* Manual Email & Password Form */}
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="ism@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Parol <span className="text-rose-500">*</span>
                    </label>
                    {authTab === 'login' && (
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs font-medium text-[#5856D6] hover:underline"
                      >
                        Parolni unutdingizmi?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Kamida 6 ta belgi"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1026] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#141E46] disabled:opacity-60 transition-colors"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {authTab === 'login' ? 'Email va parol bilan kirish' : 'Hisob yaratish'}
                  </span>
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="mx-3 shrink-0 text-xs font-medium text-slate-400">yoki</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleClick}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] shadow-sm hover:bg-slate-50 disabled:opacity-60 transition-colors"
              >
                <svg className="h-4 w-4 text-[#5856D6]" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>Google hisob bilan kirish</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
