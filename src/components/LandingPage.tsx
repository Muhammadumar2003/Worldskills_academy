import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  Layers,
  MessageSquarePlus,
  Quote,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  CategoryItem,
  Course,
  CourseCategory,
  Language,
  StudentReview,
  User,
} from '../types/academy';
import { getCategoryLabel, UI_COPY } from '../utils/i18n';
import { formatPriceUZS, type ReviewInput } from '../utils/academyLogic';
import { CourseCoverArt } from './CourseCoverArt';

interface LandingPageProps {
  lang: Language;
  courses: Course[];
  allCourses: Course[];
  categories: CategoryItem[];
  reviews: StudentReview[];
  currentUser: User | null;
  selectedCategory: CourseCategory | 'all';
  searchQuery: string;
  onSelectCategory: (cat: CourseCategory | 'all') => void;
  onResetFilters: () => void;
  onOpenCourse: (courseId: string) => void;
  onOpenAuth: () => void;
  onSubmitReview: (input: ReviewInput) => Promise<string | null> | string | null;
  onDeleteReview: (reviewId: string) => Promise<void> | void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'WS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function LandingPage({
  lang,
  courses,
  allCourses,
  categories,
  reviews,
  currentUser,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onResetFilters,
  onOpenCourse,
  onOpenAuth,
  onSubmitReview,
  onDeleteReview,
}: LandingPageProps) {
  const t = UI_COPY[lang];

  const [reviewCourseTitle, setReviewCourseTitle] = useState<string>(
    allCourses[0]?.title ?? "WorldSkills milliy ekspertlik asoslari Farg'ona"
  );
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  const scrollToCatalog = () => {
    const el = document.getElementById('courses-catalog');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    const err = await onSubmitReview({
      courseTitle:
        reviewCourseTitle ||
        allCourses[0]?.title ||
        "WorldSkills milliy ekspertlik asoslari Farg'ona",
      rating: reviewRating,
      comment: reviewComment,
    });
    if (err) {
      setReviewError(err);
      return;
    }
    setReviewComment('');
    setReviewRating(5);
  };

  return (
    <main>
      {/* 1. Hero Section + Overlapping Floating Value-Prop Bar */}
      <section className="relative overflow-x-clip">
        <div className="hero-navy-gradient pb-28 pt-12 text-white sm:pt-16 lg:pb-32 lg:pt-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left column */}
              <div className="flex min-w-0 flex-col justify-center lg:col-span-7">
                <p className="mb-4 text-xs font-semibold tracking-wider text-indigo-300">
                  WORLDSKILLS UZBEKISTAN · WSOS STANDARTI
                </p>
                <h1
                  className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[3.125rem] lg:leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  {t.heroTitle}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
                  {t.heroSubtitle}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#6366F1] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{t.heroCta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Right column: Hero Media */}
              <div className="min-w-0 lg:col-span-5 flex items-center justify-center">
                <div className="relative w-full max-w-[440px] lg:max-w-none overflow-hidden rounded-2xl border border-white/20 bg-[#0B1026] shadow-[0_0_50px_rgba(99,102,241,0.28)] aspect-[4/4.3] lg:aspect-[5/4.6] lg:max-h-[440px]">
                  <img
                    src="/assets/aistudio/image_2cb77488.png"
                    alt="WorldSkills Uzbekistan jamoasi a'zolari xalqaro musobaqa medallari bilan"
                    className="h-full w-full object-cover object-[center_22%]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1026]/45 via-transparent to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Value-Prop Bar overlapping bottom of Hero */}
        <div className="relative z-10 mx-auto -mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-slate-200/70 sm:p-8">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { Icon: Layers, ...t.pillars[0] },
                { Icon: Users, ...t.pillars[1] },
                { Icon: Award, ...t.pillars[2] },
                { Icon: Clock, ...t.pillars[3] },
              ].map((pillar) => (
                <div key={pillar.title} className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                    <pillar.Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm font-bold text-[#0F172A]">
                      {pillar.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. "3 Qadamda O'qishni Boshlang" */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 pt-20 pb-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            {t.howItWorksTitle}
          </h2>
          <p className="mt-3 text-base text-[#64748B]">{t.howItWorksSubtitle}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {t.steps.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5856D6] font-display text-lg font-bold text-white tabular-nums">
                {step.num}
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-[#0F172A]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Course Catalog ("Barcha kurslar") */}
      <section id="courses-catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              {t.catalogTitle}
            </h2>
            <p className="mt-2 text-base text-[#64748B]">{t.catalogSubtitle}</p>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div
            role="tablist"
            aria-label="Kurs yo'nalishlari"
            className="flex flex-wrap items-center gap-2 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => onSelectCategory('all')}
              className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#5856D6] text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              {getCategoryLabel('all', categories, lang)}
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category.nameUz}
                onClick={() => onSelectCategory(category.nameUz)}
                className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === category.nameUz
                    ? 'bg-[#5856D6] text-white shadow-sm'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                {getCategoryLabel(category.nameUz, categories, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* Courses Grid */}
        {courses.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-slate-200/70">
            <p className="text-base font-medium text-[#0F172A]">{t.emptySearch}</p>
            {(selectedCategory !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
              >
                {t.resetFilters}
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="courses-grid"
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {courses.map((course) => (
              <article
                key={course.id}
                className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition-transform duration-200 hover:-translate-y-1"
              >
                <button
                  type="button"
                  onClick={() => onOpenCourse(course.id)}
                  className="flex flex-1 flex-col text-left focus-visible:outline-none"
                >
                  <div className="aspect-video w-full overflow-hidden bg-slate-100">
                    <CourseCoverArt
                      src={course.thumbnail}
                      alt={course.title}
                      skillCode={course.skillCode}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span>{getCategoryLabel(course.category, categories, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{course.duration}</span>
                    </div>

                    <h3 className="mt-2 font-display text-base font-bold leading-snug text-[#0F172A] group-hover:text-[#5856D6] transition-colors line-clamp-2">
                      {course.title}
                    </h3>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#64748B]">
                      <span className="truncate">{course.instructor}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A] tabular-nums shrink-0">
                        <Star
                          className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {course.rating.toFixed(1)}
                      </span>
                    </div>

                    <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                      <span
                        className={`inline-flex items-center rounded-lg px-3 py-1 text-xs font-semibold tabular-nums ${
                          course.price === 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#5856D6]/10 text-[#5856D6]'
                        }`}
                      >
                        {formatPriceUZS(course.price, lang)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 group-hover:text-[#5856D6] transition-colors">
                        Batafsil →
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 4. Student Reviews ("Talabalar fikrlari" — only appears from registered users) */}
      <section id="reviews" className="mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              {t.reviewsTitle}
            </h2>
            <p className="mt-2 text-base text-[#64748B]">{t.reviewsSubtitle}</p>
          </div>

          {!currentUser && reviews.length > 0 && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] shadow-sm hover:border-[#5856D6] hover:text-[#5856D6] transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              <MessageSquarePlus className="h-4 w-4 text-[#5856D6]" aria-hidden="true" />
              <span>{t.reviewsLoginPrompt}</span>
            </button>
          )}
        </div>

        {/* Review Submission Form for Logged-In Registered Users */}
        {currentUser && (
          <form
            onSubmit={handleReviewSubmit}
            className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  {t.reviewsFormTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {currentUser.fullName} sifatida fikr qoldiryapsiz
                </p>
              </div>

              {/* Star Rating Picker */}
              <div className="flex items-center gap-1" role="group" aria-label="Baho tanlang">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} yulduz`}
                    aria-pressed={reviewRating >= star}
                    className="rounded-lg p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= reviewRating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            {reviewError && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
              >
                {reviewError}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
              {allCourses.length > 0 && (
                <div className="md:col-span-4">
                  <label
                    htmlFor="review-course"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Kursni tanlang
                  </label>
                  <select
                    id="review-course"
                    value={reviewCourseTitle}
                    onChange={(e) => setReviewCourseTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  >
                    {allCourses.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={allCourses.length > 0 ? 'md:col-span-8' : 'md:col-span-12'}>
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kurs haqidagi fikringiz
                </label>
                <textarea
                  id="review-comment"
                  rows={2}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Kurs sifati, amaliy modullar va natijalaringiz haqida yozing..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] transition-colors"
              >
                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                <span>Fikrni yuborish</span>
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid vs Empty State */}
        {reviews.length === 0 ? (
          <div
            data-testid="reviews-empty-state"
            className="mt-8 rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200/70"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
              <Quote className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0F172A]">
              {t.reviewsEmptyTitle}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
              {currentUser
                ? "Yuqoridagi shakl orqali kurs haqida birinchi fikringizni qoldiring."
                : t.reviewsEmptyDesc}
            </p>
            {!currentUser && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] transition-colors"
              >
                <span>{t.loginBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="reviews-grid"
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            {reviews.map((review) => {
              const canDelete =
                currentUser &&
                (currentUser.id === review.userId || currentUser.role === 'admin');
              return (
                <article
                  key={review.id}
                  className="flex flex-col justify-between rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <Quote
                        className="h-7 w-7 text-[#5856D6]/35"
                        aria-hidden="true"
                      />
                      <div className="flex items-center gap-1" aria-label={`${review.rating} / 5`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-4 text-base leading-relaxed text-[#0F172A]">
                      “{review.comment}”
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B1026] font-display text-sm font-bold text-white">
                        {getInitials(review.authorName)}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                          {review.authorName}
                        </div>
                        <div className="text-xs text-[#64748B] truncate">
                          {review.courseTitle} ·{' '}
                          <span className="tabular-nums">
                            {new Date(review.createdAt).toLocaleDateString('uz-UZ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteReview(review.id)}
                        aria-label={`${review.authorName} fikrini o'chirish`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors shrink-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
