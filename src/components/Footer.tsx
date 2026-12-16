import type { Language, User } from '../types/academy';
import { UI_COPY } from '../utils/i18n';

interface FooterProps {
  lang: Language;
  currentUser: User | null;
  onNavigateHome: () => void;
  onOpenAuth: () => void;
  onOpenStudentDashboard: () => void;
  onOpenAdminDashboard: () => void;
}

export function Footer({
  lang,
  currentUser,
  onNavigateHome,
  onOpenAuth,
  onOpenStudentDashboard,
  onOpenAdminDashboard,
}: FooterProps) {
  const t = UI_COPY[lang];

  const scrollToSection = (id: string) => {
    onNavigateHome();
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <footer className="bg-[#0B1026] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="inline-flex items-center overflow-hidden rounded-xl bg-white px-2.5 py-1 shadow-sm">
              <span className="flex h-[52px] w-[100px] items-center justify-center overflow-hidden">
                <img
                  src="/assets/aistudio/image_ef4d0f1e.png"
                  alt="WorldSkills Uzbekistan"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover translate-y-[5.4%] scale-[1.60]"
                />
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              {t.footerDesc}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-semibold text-white">
              {t.footerLinksTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('courses-catalog')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {t.catalogTitle}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {t.howItWorksTitle}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('reviews')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {t.reviewsTitle}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) onOpenAuth();
                    else if (currentUser.role === 'admin') onOpenAdminDashboard();
                    else onOpenStudentDashboard();
                  }}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {!currentUser
                    ? t.loginBtn
                    : currentUser.role === 'admin'
                    ? t.adminPanelBtn
                    : t.myCoursesBtn}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-display text-sm font-semibold text-white">
              {t.footerContactTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>Toshkent sh., Amir Temur shoh ko‘chasi, 108</li>
              <li>info@worldskills.uz</li>
              <li className="tabular-nums">+998 (71) 200-45-90</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 WorldSkills Academy. Barcha huquqlar himoyalangan.</p>
          <p>Xalqaro WorldSkills (WSOS) metodologiyasi asosida</p>
        </div>
      </div>
    </footer>
  );
}
