import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Search,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { CategoryItem, CourseCategory, Language, User } from '../types/academy';
import { getCategoryLabel, UI_COPY } from '../utils/i18n';

interface NavbarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categories: CategoryItem[];
  selectedCategory: CourseCategory | 'all';
  onSelectCategory: (cat: CourseCategory | 'all') => void;
  currentUser: User | null;
  activeView: 'landing' | 'course' | 'student' | 'admin';
  onNavigateHome: () => void;
  onOpenStudentDashboard: () => void;
  onOpenAdminDashboard: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Navbar({
  lang,
  onChangeLang,
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  currentUser,
  activeView,
  onNavigateHome,
  onOpenStudentDashboard,
  onOpenAdminDashboard,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const t = UI_COPY[lang];
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCategoryPick = (cat: CourseCategory | 'all') => {
    onSelectCategory(cat);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    if (activeView !== 'landing') {
      onNavigateHome();
    }
    setTimeout(() => {
      const el = document.getElementById('courses-catalog');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand & Categories Dropdown */}
        <div className="flex items-center gap-6 shrink-0">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label="WorldSkills Uzbekistan Academy — Bosh sahifa"
            className="flex items-center rounded-lg shrink-0"
          >
            <span className="flex h-[52px] w-[100px] items-center justify-center overflow-hidden rounded-lg bg-white">
              <img
                src="/assets/aistudio/image_ef4d0f1e.png"
                alt="WorldSkills Uzbekistan"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover translate-y-[5.4%] scale-[1.60]"
              />
            </span>
          </button>

          <div className="relative hidden md:block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-expanded={dropdownOpen}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.categoriesBtn}</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleCategoryPick('all')}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-[#5856D6]/10 text-[#5856D6]'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{getCategoryLabel('all', categories, lang)}</span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleCategoryPick(cat.nameUz)}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                        selectedCategory === cat.nameUz
                          ? 'bg-[#5856D6]/10 text-[#5856D6]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{getCategoryLabel(cat.nameUz, categories, lang)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Search Input */}
        <div className="hidden lg:flex flex-1 max-w-md items-center">
          <div className="relative w-full">
            <label htmlFor="navbar-course-search" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="navbar-course-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'landing' && e.target.value.trim()) {
                  onNavigateHome();
                }
              }}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-8 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#5856D6] focus:bg-white focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Qidiruvni tozalash"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Zone 3: Language Switcher & Primary Action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onChangeLang(lang === 'uz' ? 'ru' : 'uz')}
            aria-label="Tilni almashtirish"
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="h-3.5 w-3.5 text-[#5856D6]" aria-hidden="true" />
            <span>{lang === 'uz' ? "O'zbek / Русский" : "Русский / O'zbek"}</span>
          </button>

          {!currentUser ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
            >
              {t.loginBtn}
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              {currentUser.role === 'admin' ? (
                <button
                  type="button"
                  onClick={onOpenAdminDashboard}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeView === 'admin'
                      ? 'bg-[#0B1026] text-white'
                      : 'bg-[#5856D6] text-white hover:bg-[#4F46E5]'
                  }`}
                >
                  <Shield className="h-4 w-4" aria-hidden="true" />
                  <span>{t.adminPanelBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenStudentDashboard}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeView === 'student'
                      ? 'bg-[#0B1026] text-white'
                      : 'bg-[#5856D6] text-white hover:bg-[#4F46E5]'
                  }`}
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{t.myCoursesBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                aria-label={t.logoutBtn}
                title={`${currentUser.fullName} — ${t.logoutBtn}`}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
              >
                <UserIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span className="max-w-[110px] truncate">{currentUser.fullName.split(' ')[0]}</span>
                <LogOut className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-label="Menyuni ochish"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="space-y-4">
            <div className="relative">
              <label htmlFor="mobile-course-search" className="sr-only">
                {t.searchPlaceholder}
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="mobile-course-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-[#0F172A]"
              />
            </div>

            <div className="space-y-1">
              <p className="px-2 text-xs font-semibold text-slate-400">{t.categoriesBtn}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCategoryPick('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedCategory === 'all'
                      ? 'bg-[#5856D6] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {getCategoryLabel('all', categories, lang)}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryPick(cat.nameUz)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      selectedCategory === cat.nameUz
                        ? 'bg-[#5856D6] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {getCategoryLabel(cat.nameUz, categories, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => onChangeLang(lang === 'uz' ? 'ru' : 'uz')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <Globe className="h-3.5 w-3.5 text-[#5856D6]" aria-hidden="true" />
                <span>{lang === 'uz' ? "O'zbek / Русский" : "Русский / O'zbek"}</span>
              </button>

              {!currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth();
                  }}
                  className="rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  {t.loginBtn}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  {currentUser.role === 'admin' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenAdminDashboard();
                      }}
                      className="rounded-xl bg-[#5856D6] px-4 py-2 text-sm font-semibold text-white"
                    >
                      {t.adminPanelBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenStudentDashboard();
                      }}
                      className="rounded-xl bg-[#5856D6] px-4 py-2 text-sm font-semibold text-white"
                    >
                      {t.myCoursesBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
                  >
                    {t.logoutBtn}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
