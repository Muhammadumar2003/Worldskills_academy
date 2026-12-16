import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-react';

interface ChangePasswordCardProps {
  hasPasswordProvider: boolean;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<string | null>;
  onClose: () => void;
}

export function ChangePasswordCard({
  hasPasswordProvider,
  onChangePassword,
  onClose,
}: ChangePasswordCardProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const err = await onChangePassword(currentPassword, newPassword, confirmPassword);
      if (err) {
        setError(err);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="change-password-heading"
      className="mt-6 rounded-2xl bg-white p-6 shadow-md ring-1 ring-slate-200 sm:p-7"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="change-password-heading"
              className="font-display text-lg font-bold text-[#0F172A]"
            >
              {hasPasswordProvider
                ? 'Parolni o‘zgartirish'
                : 'Email va parol orqali kirish uchun parol o‘rnatish'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {hasPasswordProvider
                ? 'Xavfsizlik uchun avval joriy parolingizni, so‘ng yangi parolni kiriting.'
                : 'Ushbu parolni o‘rnatgach, Google’dan tashqari email va parol bilan ham kirishingiz mumkin.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Parol oynasini yopish"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {hasPasswordProvider && (
            <div className="sm:col-span-2">
              <label
                htmlFor="cp-current"
                className="block text-xs font-semibold text-slate-700"
              >
                Joriy parol <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="cp-current"
                  type={showCurrent ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Amaldagi parolingiz"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? 'Joriy parolni yashirish' : 'Joriy parolni ko‘rsatish'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                >
                  {showCurrent ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="cp-new" className="block text-xs font-semibold text-slate-700">
              Yangi parol <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="cp-new"
                type={showNew ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Kamida 6 ta belgi"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Yangi parolni yashirish' : 'Yangi parolni ko‘rsatish'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                {showNew ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="cp-confirm" className="block text-xs font-semibold text-slate-700">
              Yangi parolni tasdiqlang <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="cp-confirm"
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Yangi parolni qayta kiriting"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm ? 'Tasdiqlash parolini yashirish' : 'Tasdiqlash parolini ko‘rsatish'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Bekor qilish
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isSubmitting ? 'Saqlanmoqda...' : 'Parolni saqlash'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
