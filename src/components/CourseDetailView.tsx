import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Lock,
  PlayCircle,
  Send,
  Star,
  Users,
  AlertCircle,
} from 'lucide-react';
import type {
  ApplicationStatus,
  CategoryItem,
  Course,
  CourseMaterial,
  Language,
  User,
} from '../types/academy';
import { getCategoryLabel, UI_COPY } from '../utils/i18n';
import { formatPriceUZS } from '../utils/academyLogic';
import { CourseCoverArt } from './CourseCoverArt';

interface CourseDetailViewProps {
  lang: Language;
  course: Course;
  categories: CategoryItem[];
  currentUser: User | null;
  isEnrolled: boolean;
  applicationStatus: ApplicationStatus | null;
  onBack: () => void;
  onRequestEnroll: (courseId: string) => void;
  onOpenAuthForCourse: (courseId: string) => void;
  onOpenStudentDashboard: () => void;
  onOpenAdminEditCourse: (courseId: string) => void;
}

export function CourseDetailView({
  lang,
  course,
  categories,
  currentUser,
  isEnrolled,
  applicationStatus,
  onBack,
  onRequestEnroll,
  onOpenAuthForCourse,
  onOpenStudentDashboard,
  onOpenAdminEditCourse,
}: CourseDetailViewProps) {
  const t = UI_COPY[lang];
  const [selectedMaterial, setSelectedMaterial] = useState<CourseMaterial | null>(
    course.materials[0] ?? null
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const hasAccess = isEnrolled || currentUser?.role === 'admin';

  useEffect(() => {
    if (!selectedMaterial && course.materials.length > 0) {
      setSelectedMaterial(course.materials[0]);
    }
  }, [course.materials, selectedMaterial]);

  const handleCopyTelegram = async () => {
    try {
      await navigator.clipboard.writeText(course.telegramLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-white hover:text-[#0F172A] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t.backToCatalog}</span>
      </button>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Content Column */}
        <div className="space-y-8 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
            <div className="aspect-video w-full bg-slate-100">
              <CourseCoverArt
                src={course.thumbnail}
                alt={course.title}
                skillCode={course.skillCode}
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#64748B]">
                <span>{getCategoryLabel(course.category, categories, lang)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#5856D6]">{course.skillCode}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{course.duration}</span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                {course.title}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-[#64748B]">
                {course.shortDescription}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  WorldSkills kompetensiyasi haqida
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base whitespace-pre-line [overflow-wrap:anywhere]">
                  {course.worldSkillsOverview}
                </p>
              </div>

              {/* Target Skills */}
              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  O‘zlashtiriladigan ko‘nikmalar
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {course.targetSkills.map((skill) => (
                    <li
                      key={skill}
                      className="flex items-start gap-2.5 text-sm text-slate-700"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#5856D6]"
                        aria-hidden="true"
                      />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Syllabus / Modules */}
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              O‘quv dasturi va modullar
            </h2>
            <div className="mt-5 divide-y divide-slate-100">
              {course.syllabus.map((mod, idx) => (
                <div key={mod.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      <span className="mr-2 font-mono text-xs text-[#5856D6]">
                        0{idx + 1}.{' '}
                      </span>
                      {mod.title}
                    </h3>
                    <span className="text-xs font-medium text-[#64748B] tabular-nums">
                      {mod.duration}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                    {mod.summary}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Exclusive Materials & Secret Telegram Section */}
          <section
            data-testid="course-materials-section"
            className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Kurs materiallari va yopiq hamjamiyat
                </h2>
                <p className="mt-1 text-sm text-[#64748B]">
                  Video darslar, WorldSkills PDF test loyihalari va ekspertlar bilan Telegram guruh
                </p>
              </div>
              {hasAccess ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ochiq</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Yopiq</span>
                </span>
              )}
            </div>

            {hasAccess ? (
              <div className="mt-6 space-y-6">
                {/* Highlighted Secret Telegram Group Card */}
                <div className="navy-banner-gradient rounded-2xl p-6 text-white">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-xs font-semibold tracking-wider text-indigo-300">
                        EKSPERT VA TALABALAR GURUHI
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">
                        Maxfiy Telegram guruhga qo‘shiling
                      </h3>
                      <p className="mt-1 text-xs text-slate-300 font-mono break-all">
                        {course.telegramLink}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={course.telegramLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#6366F1] transition-colors whitespace-nowrap"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>Maxfiy Telegram Guruhga Qo‘shilish</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyTelegram}
                        aria-label="Telegram havolasini nusxalash"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-3 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copiedLink ? 'Nusxalandi' : 'Nusxalash'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Materials List */}
                <div className="space-y-3">
                  {course.materials.map((mat) => {
                    const isSelected = selectedMaterial?.id === mat.id;
                    return (
                      <div
                        key={mat.id}
                        className={`rounded-xl border transition-colors ${
                          isSelected
                            ? 'border-[#5856D6] bg-[#5856D6]/[0.03]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedMaterial(mat)}
                          className="flex w-full items-center justify-between gap-4 p-4 text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                mat.type === 'video'
                                  ? 'bg-[#5856D6]/10 text-[#5856D6]'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {mat.type === 'video' ? (
                                <PlayCircle className="h-5 w-5" aria-hidden="true" />
                              ) : (
                                <FileText className="h-5 w-5" aria-hidden="true" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display text-sm font-semibold text-[#0F172A] truncate">
                                {mat.title}
                              </div>
                              <div className="mt-0.5 text-xs text-[#64748B]">
                                {mat.type === 'video'
                                  ? 'Video dars'
                                  : mat.type === 'pdf'
                                  ? 'WorldSkills PDF Test Loyiha'
                                  : 'Baholash Mezonlari'}{' '}
                                · <span className="tabular-nums">{mat.durationOrSize}</span>
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#5856D6] shrink-0">
                            {isSelected ? 'Ochilgan' : 'Ochish'}
                          </span>
                        </button>

                        {isSelected && (
                          <div className="border-t border-slate-100 px-4 py-4 bg-slate-50/70 rounded-b-xl">
                            <p className="text-sm text-slate-600">{mat.description}</p>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <span className="text-xs font-mono text-slate-500 break-all">
                                {mat.url}
                              </span>
                              <a
                                href={mat.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1026] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#141E46] transition-colors whitespace-nowrap"
                              >
                                <span>
                                  {mat.type === 'video' ? 'Videoni ochish' : 'Hujjatni yuklash'}
                                </span>
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[#0F172A]">
                  Materiallar faqat a’zo bo‘lgan talabalar uchun
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
                  {course.materials.length > 0
                    ? `${course.materials.length} ta amaliy video dars va PDF test loyihalari hamda maxfiy Telegram guruh havolasi arizangiz tasdiqlanganidan so‘ng ochiladi.`
                    : 'Amaliy video darslar, PDF test loyihalari hamda maxfiy Telegram guruh havolasi arizangiz tasdiqlanganidan so‘ng ochiladi.'}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Sidebar Enrollment Card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-[#64748B]">Kurs narxi</span>
                <div className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                  {formatPriceUZS(course.price, lang)}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F172A] tabular-nums">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                {course.rating.toFixed(1)}
              </span>
            </div>

            <div className="mt-6 space-y-3 border-y border-slate-100 py-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#64748B]">
                  <Award className="h-4 w-4 text-[#5856D6]" aria-hidden="true" />
                  Ekspert
                </span>
                <span className="font-semibold text-[#0F172A] text-right">
                  {course.instructor}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#64748B]">
                  <Clock className="h-4 w-4 text-[#5856D6]" aria-hidden="true" />
                  Davomiyligi
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {course.duration}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#64748B]">
                  <Users className="h-4 w-4 text-[#5856D6]" aria-hidden="true" />
                  Talabalar
                </span>
                <span className="font-semibold text-[#0F172A] tabular-nums">
                  {course.studentsCount} nafar
                </span>
              </div>
            </div>

            {/* Role-based Action Area */}
            <div className="mt-6 space-y-3">
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => onOpenAuthForCourse(course.id)}
                  className="w-full rounded-xl bg-[#5856D6] px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] transition-colors"
                >
                  Obuna bo‘lish / Sotib olish
                </button>
              )}

              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => onOpenAdminEditCourse(course.id)}
                  className="w-full rounded-xl bg-[#0B1026] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#141E46] transition-colors"
                >
                  Admin panelda boshqarish
                </button>
              )}

              {currentUser?.role === 'student' && isEnrolled && (
                <>
                  <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Siz ushbu kursga a’zo bo‘lgansiz</span>
                  </div>
                  <a
                    href={course.telegramLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5856D6] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Maxfiy Telegram Guruhga Qo‘shilish</span>
                  </a>
                </>
              )}

              {currentUser?.role === 'student' &&
                !isEnrolled &&
                applicationStatus === 'pending' && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                      <div>
                        <div className="font-semibold">Arizangiz ko‘rib chiqilmoqda</div>
                        <p className="mt-1 text-xs text-amber-800">
                          Admin tasdiqlashidan so‘ng kurs materiallari va Telegram guruh ochiladi.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenStudentDashboard}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Mening kurslarimga o‘tish
                    </button>
                  </div>
                )}

              {currentUser?.role === 'student' &&
                !isEnrolled &&
                applicationStatus === 'rejected' && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                      <span>Oldingi arizangiz rad etilgan. Qayta yuborishingiz mumkin.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRequestEnroll(course.id)}
                      className="w-full rounded-xl bg-[#5856D6] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
                    >
                      Qayta ariza yuborish
                    </button>
                  </div>
                )}

              {currentUser?.role === 'student' &&
                !isEnrolled &&
                applicationStatus !== 'pending' &&
                applicationStatus !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => onRequestEnroll(course.id)}
                    className="w-full rounded-xl bg-[#5856D6] px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] transition-colors"
                  >
                    Sotib olish / Obuna bo‘lish
                  </button>
                )}
            </div>

            <p className="mt-4 text-center text-xs text-[#64748B]">
              {course.instructorTitle}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
