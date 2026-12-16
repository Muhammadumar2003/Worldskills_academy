import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import type { UpdateProfilePayload } from '../utils/academyLogic';

interface AuthModalProps {
  isOpen: boolean;
  needsProfileCompletion: boolean;
  initialFullName?: string;
  initialEmail?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<string | null>;
  onCompleteProfile: (payload: UpdateProfilePayload) => Promise<string | null>;
  onSignOut: () => Promise<void>;
}

export function AuthModal({
  isOpen,
  needsProfileCompletion,
  initialFullName = '',
  initialEmail = '',
  isSubmitting,
  onClose,
  onGoogleSignIn,
  onCompleteProfile,
  onSignOut,
}: AuthModalProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (needsProfileCompletion) {
      setFullName((prev) => prev || initialFullName);
      setEmail((prev) => prev || initialEmail);
      setError(null);
    }
  }, [needsProfileCompletion, initialFullName, initialEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !needsProfileCompletion) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, needsProfileCompletion, onClose]);

  if (!isOpen) return null;

  const handleGoogleClick = async () => {
    setError(null);
    const err = await onGoogleSignIn();
    if (err) setError(err);
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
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
        if (e.target === e.currentTarget && !needsProfileCompletion) onClose();
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200 max-h-[92vh] overflow-y-auto transition-all">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h2 id="auth-modal-title" className="font-display text-lg font-bold text-[#0F172A]">
            {needsProfileCompletion ? "Ro‘yxatdan o‘tishni yakunlash" : 'Platformaga kirish'}
          </h2>
          {!needsProfileCompletion && (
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

          {!needsProfileCompletion ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-slate-50 p-5 text-center ring-1 ring-slate-200/70">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#0F172A]">
                  Google hisob orqali xavfsiz kirish
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  Kurslarga ariza yuborish, dars materiallari va shaxsiy sertifikatlaringizni
                  istalgan qurilmadan ko‘rish uchun Google akkauntingiz bilan kiring.
                </p>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleClick}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#5856D6] px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                )}
                <span>Google bilan kirish / Ro‘yxatdan o‘tish</span>
              </button>
            </div>
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
