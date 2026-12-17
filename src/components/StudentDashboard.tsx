import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  KeyRound,
  Send,
  User as UserIcon,
  X,
  XCircle,
} from 'lucide-react';
import type {
  CategoryItem,
  Certificate,
  Course,
  Enrollment,
  EnrollmentApplication,
  Language,
  User,
} from '../types/academy';
import { isProfileIncomplete, type UpdateProfilePayload } from '../utils/academyLogic';
import { getCategoryLabel, UZ_REGIONS, WORLDSKILLS_PROFESSIONS } from '../utils/i18n';
import { CourseCoverArt } from './CourseCoverArt';
import { ChangePasswordCard } from './ChangePasswordCard';

interface StudentDashboardProps {
  lang: Language;
  student: User;
  hasPasswordProvider: boolean;
  courses: Course[];
  categories: CategoryItem[];
  enrollments: Enrollment[];
  applications: EnrollmentApplication[];
  certificates: Certificate[];
  onBackToCatalog: () => void;
  onOpenCourse: (courseId: string) => void;
  onUpdateProfile: (payload: UpdateProfilePayload) => Promise<string | null>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<string | null>;
}

function getInitialPhone(user: User): string {
  if (user.phone) return user.phone;
  const parts = user.contact.split('·').map((p) => p.trim());
  return parts[0] ?? '';
}

function getInitialEmail(user: User): string {
  if (user.email) return user.email;
  const parts = user.contact.split('·').map((p) => p.trim());
  return parts[1] ?? '';
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildDigitalCertificateSvgUrl(cert: Certificate, fallbackName: string): string {
  const studentName = escapeXml(cert.studentName || fallbackName);
  const courseTitle = escapeXml(cert.courseTitle || cert.title);
  const certNumber = escapeXml(cert.certificateNumber);
  const issuedAt = escapeXml(cert.issuedAt);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840" viewBox="0 0 1200 840">
  <rect width="1200" height="840" fill="#F8FAFC"/>
  <rect x="28" y="28" width="1144" height="784" rx="24" fill="#FFFFFF" stroke="#0B1026" stroke-width="6"/>
  <rect x="46" y="46" width="1108" height="748" rx="16" fill="none" stroke="#5856D6" stroke-width="2" stroke-dasharray="10 6"/>
  <rect x="46" y="46" width="1108" height="130" rx="16" fill="#0B1026"/>
  <text x="600" y="108" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="34" font-weight="700">WORLDSKILLS UZBEKISTAN ACADEMY</text>
  <text x="600" y="148" text-anchor="middle" fill="#A5B4FC" font-family="Arial, sans-serif" font-size="16" font-weight="600" letter-spacing="3">RASMIY SERTIFIKAT</text>
  <text x="600" y="260" text-anchor="middle" fill="#64748B" font-family="Arial, sans-serif" font-size="20">Ushbu sertifikat egasi</text>
  <text x="600" y="335" text-anchor="middle" fill="#0F172A" font-family="Arial, sans-serif" font-size="44" font-weight="700">${studentName}</text>
  <line x1="260" y1="365" x2="940" y2="365" stroke="#E2E8F0" stroke-width="2"/>
  <text x="600" y="430" text-anchor="middle" fill="#64748B" font-family="Arial, sans-serif" font-size="20">quyidagi WorldSkills o'quv dasturini muvaffaqiyatli tamomlaganligini tasdiqlaydi:</text>
  <text x="600" y="490" text-anchor="middle" fill="#5856D6" font-family="Arial, sans-serif" font-size="28" font-weight="700">${courseTitle}</text>
  <text x="140" y="670" fill="#64748B" font-family="Arial, sans-serif" font-size="16">Sertifikat raqami:</text>
  <text x="140" y="702" fill="#0F172A" font-family="monospace" font-size="22" font-weight="700">${certNumber}</text>
  <text x="600" y="670" text-anchor="middle" fill="#64748B" font-family="Arial, sans-serif" font-size="16">Berilgan sana:</text>
  <text x="600" y="702" text-anchor="middle" fill="#0F172A" font-family="Arial, sans-serif" font-size="22" font-weight="700">${issuedAt}</text>
  <text x="1060" y="670" text-anchor="end" fill="#64748B" font-family="Arial, sans-serif" font-size="16">Texnik delegat:</text>
  <text x="1060" y="702" text-anchor="end" fill="#0F172A" font-family="Arial, sans-serif" font-size="22" font-weight="700">Dadaxon Hushmurodov</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function StudentDashboard({
  lang,
  student,
  hasPasswordProvider,
  courses,
  categories,
  enrollments,
  applications,
  certificates,
  onBackToCatalog,
  onOpenCourse,
  onUpdateProfile,
  onChangePassword,
}: StudentDashboardProps) {

  const profileIncomplete = isProfileIncomplete(student);
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(() =>
    isProfileIncomplete(student)
  );
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [fullName, setFullName] = useState(student.fullName);
  const [phone, setPhone] = useState(getInitialPhone(student));
  const [email, setEmail] = useState(getInitialEmail(student));
  const [birthYear, setBirthYear] = useState(student.birthYear ?? '');
  const [region, setRegion] = useState(student.region ?? '');
  const [profession, setProfession] = useState(student.profession ?? '');
  const [organization, setOrganization] = useState(student.organization ?? '');
  const [additionalInfo, setAdditionalInfo] = useState(student.additionalInfo ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);

  useEffect(() => {
    setFullName(student.fullName);
    setPhone(getInitialPhone(student));
    setEmail(getInitialEmail(student));
    setBirthYear(student.birthYear ?? '');
    setRegion(student.region ?? '');
    setProfession(student.profession ?? '');
    setOrganization(student.organization ?? '');
    setAdditionalInfo(student.additionalInfo ?? '');
  }, [student]);

  useEffect(() => {
    setIsEditingProfile(isProfileIncomplete(student));
    // Re-evaluate auto-open only when switching signed-in user identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student.id]);

  const myEnrollments = enrollments.filter((e) => e.userId === student.id);
  const enrolledCourses = myEnrollments
    .map((e) => ({
      enrollment: e,
      course: courses.find((c) => c.id === e.courseId),
    }))
    .filter((item): item is { enrollment: Enrollment; course: Course } => Boolean(item.course));

  const myApplications = applications
    .filter((a) => a.userId === student.id)
    .map((a) => ({
      app: a,
      course: courses.find((c) => c.id === a.courseId),
    }))
    .filter(
      (item): item is { app: EnrollmentApplication; course: Course } => Boolean(item.course)
    );

  const myCertificates = certificates
    .filter((c) => c.userId === student.id)
    .map((cert) => ({
      cert,
      course: courses.find((c) => c.id === cert.courseId),
    }));

  const pendingCount = myApplications.filter((x) => x.app.status === 'pending').length;

  const openProfileEditor = () => {
    setFullName(student.fullName);
    setPhone(getInitialPhone(student));
    setEmail(getInitialEmail(student));
    setBirthYear(student.birthYear ?? '');
    setRegion(student.region ?? '');
    setProfession(student.profession ?? '');
    setOrganization(student.organization ?? '');
    setAdditionalInfo(student.additionalInfo ?? '');
    setProfileError(null);
    setIsEditingProfile(true);
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setIsSavingProfile(true);
    try {
      const err = await onUpdateProfile({
        fullName,
        phone,
        email,
        birthYear,
        region,
        profession,
        organization,
        additionalInfo,
      });
      if (err) {
        setProfileError(err);
        return;
      }
      setIsEditingProfile(false);
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-white hover:text-[#0F172A] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Barcha kurslar</span>
          </button>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Shaxsiy kabinet
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {student.fullName} · {student.contact}
          </p>
          {(student.birthYear || student.region || student.profession || student.organization) && (
            <p className="mt-1 text-xs text-[#64748B]">
              {[
                student.birthYear ? `Tug‘ilgan yil: ${student.birthYear}` : '',
                student.region,
                student.profession,
                student.organization,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                isEditingProfile ? setIsEditingProfile(false) : openProfileEditor()
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-sm hover:border-[#5856D6]/40 hover:text-[#5856D6] transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isEditingProfile
                  ? 'Tahrirlashni yopish'
                  : 'Shaxsiy ma’lumotlarni tahrirlash'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsChangingPassword((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-sm hover:border-[#5856D6]/40 hover:text-[#5856D6] transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isChangingPassword
                  ? 'Parol oynasini yopish'
                  : hasPasswordProvider
                  ? 'Parolni o‘zgartirish'
                  : 'Parol o‘rnatish'}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-slate-200/70 sm:px-5">
            <div className="text-xs font-medium text-[#64748B]">Faol kurslar</div>
            <div className="mt-1 font-display text-2xl font-bold text-[#5856D6] tabular-nums">
              {enrolledCourses.length}
            </div>
          </div>
          <div className="rounded-2xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-slate-200/70 sm:px-5">
            <div className="text-xs font-medium text-[#64748B]">Sertifikatlarim</div>
            <div className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums">
              {myCertificates.length}
            </div>
          </div>
          <div className="rounded-2xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-slate-200/70 sm:px-5">
            <div className="text-xs font-medium text-[#64748B]">Kutilayotgan</div>
            <div className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
              {pendingCount}
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      {isChangingPassword && (
        <ChangePasswordCard
          hasPasswordProvider={hasPasswordProvider}
          onChangePassword={onChangePassword}
          onClose={() => setIsChangingPassword(false)}
        />
      )}

      {/* Personal Profile Editor */}
      {isEditingProfile && (
        <section
          aria-labelledby="profile-editor-heading"
          className="mt-8 rounded-2xl bg-white p-6 shadow-md ring-1 ring-slate-200 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                <UserIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="profile-editor-heading"
                  className="font-display text-lg font-bold text-[#0F172A]"
                >
                  {profileIncomplete
                    ? 'Shaxsiy ma’lumotlarni to‘ldiring'
                    : 'Shaxsiy ma’lumotlarni tahrirlash'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {profileIncomplete
                    ? 'Tug‘ilgan yil, hudud, kasb yo‘nalishi va muassasa ma’lumotlarini to‘ldirib saqlang.'
                    : 'Profil ma’lumotlaringizni yangilang. O‘zgarishlar sertifikat va arizalaringizda aks etadi.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsEditingProfile(false)}
              aria-label="Profil tahrirlashni yopish"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {profileError && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {profileError}
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="prof-fullname" className="block text-xs font-semibold text-slate-700">
                  F.I.Sh <span className="text-rose-500">*</span>
                </label>
                <input
                  id="prof-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700">
                  Telefon raqam <span className="text-rose-500">*</span>
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-email" className="block text-xs font-semibold text-slate-700">
                  Email <span className="text-rose-500">*</span>
                </label>
                <input
                  id="prof-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-birthyear" className="block text-xs font-semibold text-slate-700">
                  Tug‘ilgan yil
                </label>
                <input
                  id="prof-birthyear"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  placeholder="2002"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-region" className="block text-xs font-semibold text-slate-700">
                  Hudud
                </label>
                <select
                  id="prof-region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                >
                  <option value="">— tanlang —</option>
                  {UZ_REGIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prof-profession" className="block text-xs font-semibold text-slate-700">
                  Kasb yo‘nalishi
                </label>
                <select
                  id="prof-profession"
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                >
                  <option value="">— tanlang —</option>
                  {WORLDSKILLS_PROFESSIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prof-org" className="block text-xs font-semibold text-slate-700">
                  Tashkilot / o‘quv muassasasi
                </label>
                <input
                  id="prof-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Kollej, texnikum, universitet yoki korxona nomi"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prof-additional" className="block text-xs font-semibold text-slate-700">
                  Qo‘shimcha ma’lumot
                </label>
                <textarea
                  id="prof-additional"
                  rows={3}
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  placeholder="Qo‘shimcha izoh..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={isSavingProfile}
                className="rounded-xl bg-[#5856D6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
              >
                {isSavingProfile ? 'Saqlanmoqda...' : 'Saqlash'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Enrolled Courses Section */}
      <section className="mt-10" aria-labelledby="enrolled-courses-heading">
        <h2
          id="enrolled-courses-heading"
          className="font-display text-xl font-bold text-[#0F172A]"
        >
          Ochiq kurslar va materiallar
        </h2>

        {enrolledCourses.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-200/70">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#0F172A]">
              Hozircha tasdiqlangan kurslaringiz yo‘q
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
              Katalogdan o‘zingizga mos WorldSkills kursini tanlang va ariza yuboring. Admin
              tasdiqlaganidan so‘ng barcha darslar shu yerda ochiladi.
            </p>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="mt-5 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
            >
              Kurslarni ko‘rish
            </button>
          </div>
        ) : (
          <div
            data-testid="student-enrolled-grid"
            className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {enrolledCourses.map(({ course, enrollment }) => (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70"
              >
                <div className="aspect-video w-full bg-slate-100">
                  <CourseCoverArt
                    src={course.thumbnail}
                    alt={course.title}
                    skillCode={course.skillCode}
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>{getCategoryLabel(course.category, categories, lang)}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {enrollment.source === 'admin_assigned'
                          ? 'Admin biriktirgan'
                          : 'Tasdiqlangan'}
                      </span>
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                    {course.title}
                  </h3>

                  <p className="mt-1.5 text-xs text-[#64748B]">
                    Ekspert: {course.instructor} · {course.materials.length} ta material
                  </p>

                  <div className="mt-auto pt-5 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1026] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#141E46] transition-colors"
                    >
                      <FolderOpen className="h-4 w-4" aria-hidden="true" />
                      <span>Kurs materiallarini ochish</span>
                    </button>

                    {course.telegramLink && (
                      <a
                        href={course.telegramLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5856D6]/10 px-4 py-2.5 text-sm font-semibold text-[#5856D6] hover:bg-[#5856D6] hover:text-white transition-colors"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>Maxfiy Telegram Guruh</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Certificates Section (Sertifikatlarim) */}
      <section className="mt-12" aria-labelledby="certificates-heading">
        <div className="flex items-center gap-2.5">
          <Award className="h-5 w-5 text-[#5856D6]" aria-hidden="true" />
          <h2 id="certificates-heading" className="font-display text-xl font-bold text-[#0F172A]">
            Sertifikatlarim
          </h2>
        </div>

        {myCertificates.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200/70">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Award className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-[#0F172A]">
              Hozircha yuklangan sertifikatlaringiz yo‘q
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">
              Kursni muvaffaqiyatli yakunlaganingizdan so‘ng admin tomonidan rasmiy sertifikatingiz
              shu bo‘limga yuklanadi.
            </p>
          </div>
        ) : (
          <div
            data-testid="student-certificates-grid"
            className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2"
          >
            {myCertificates.map(({ cert, course }) => {
              const downloadUrl =
                cert.fileType === 'digital'
                  ? buildDigitalCertificateSvgUrl(cert, student.fullName)
                  : cert.fileDataUrl;

              return (
                <article
                  key={cert.id}
                  className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Rasmiy sertifikat</span>
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-600">
                        {cert.fileType === 'pdf'
                          ? 'PDF'
                          : cert.fileType === 'image'
                          ? 'Rasm'
                          : cert.fileType === 'digital'
                          ? 'Raqamli'
                          : 'Hujjat'}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
                      {cert.title}
                    </h3>
                    {(course?.title || cert.courseTitle) && (
                      <p className="mt-1 text-xs font-medium text-[#5856D6]">
                        {course?.title || cert.courseTitle}
                      </p>
                    )}

                    <div className="mt-3 space-y-1 text-xs text-[#64748B]">
                      <div>
                        Sertifikat raqami:{' '}
                        <span className="font-mono font-semibold text-[#0F172A]">
                          {cert.certificateNumber}
                        </span>
                      </div>
                      <div className="tabular-nums">
                        Berilgan sana: {new Date(cert.issuedAt).toLocaleDateString('uz-UZ')}
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{cert.fileName}</span>
                      </div>
                      {cert.note && <p className="pt-1 text-slate-600">{cert.note}</p>}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1026] px-4 py-2 text-xs font-semibold text-white hover:bg-[#141E46] transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ko‘rish</span>
                    </button>

                    {cert.fileType === 'link' ? (
                      <a
                        href={cert.fileDataUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#5856D6]/10 px-4 py-2 text-xs font-semibold text-[#5856D6] hover:bg-[#5856D6] hover:text-white transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Havolani ochish</span>
                      </a>
                    ) : (
                      <a
                        href={downloadUrl}
                        download={cert.fileName}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#5856D6]/10 px-4 py-2 text-xs font-semibold text-[#5856D6] hover:bg-[#5856D6] hover:text-white transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Yuklab olish</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Applications History Section */}
      <section className="mt-12" aria-labelledby="applications-history-heading">
        <h2
          id="applications-history-heading"
          className="font-display text-xl font-bold text-[#0F172A]"
        >
          Yuborilgan arizalar tarixi
        </h2>

        {myApplications.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-white p-6 text-sm text-[#64748B] shadow-sm ring-1 ring-slate-200/70">
            Hali birorta kursga ariza yubormagansiz.
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
            <div className="divide-y divide-slate-100">
              {myApplications.map(({ app, course }) => (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id)}
                      className="font-display text-base font-bold text-[#0F172A] hover:text-[#5856D6] text-left transition-colors"
                    >
                      {course.title}
                    </button>
                    <div className="mt-1 text-xs text-[#64748B] tabular-nums">
                      Yuborilgan sana:{' '}
                      {new Date(app.submittedAt).toLocaleDateString('uz-UZ')} ·{' '}
                      {course.instructor}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {app.status === 'approved' && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Tasdiqlangan</span>
                      </span>
                    )}
                    {app.status === 'pending' && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        <span>Kutilmoqda</span>
                      </span>
                    )}
                    {app.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Rad etilgan</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Certificate Preview Modal */}
      {previewCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1026]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-preview-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCert(null);
          }}
        >
          <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h3 id="cert-preview-title" className="font-display text-lg font-bold text-[#0F172A]">
                  {previewCert.title}
                </h3>
                <p className="text-xs text-[#64748B]">
                  Raqami: <span className="font-mono">{previewCert.certificateNumber}</span> · Sana:{' '}
                  {new Date(previewCert.issuedAt).toLocaleDateString('uz-UZ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                aria-label="Sertifikat oynasini yopish"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-50 p-6">
              {previewCert.fileType === 'digital' ? (
                <div className="space-y-4">
                  <img
                    src={buildDigitalCertificateSvgUrl(previewCert, student.fullName)}
                    alt={previewCert.title}
                    className="mx-auto w-full rounded-xl border border-slate-200 shadow-sm"
                  />
                  <div className="flex justify-center">
                    <a
                      href={buildDigitalCertificateSvgUrl(previewCert, student.fullName)}
                      download={previewCert.fileName}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5]"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Sertifikatni yuklab olish</span>
                    </a>
                  </div>
                </div>
              ) : previewCert.fileType === 'image' ? (
                <img
                  src={previewCert.fileDataUrl}
                  alt={previewCert.title}
                  className="mx-auto max-h-[65vh] rounded-xl border border-slate-200 object-contain shadow-sm"
                />
              ) : previewCert.fileType === 'pdf' ? (
                <iframe
                  title={previewCert.title}
                  src={previewCert.fileDataUrl}
                  className="h-[65vh] w-full rounded-xl border border-slate-200 bg-white"
                />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                  <Award className="mx-auto h-10 w-10 text-[#5856D6]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-[#0F172A]">
                    Sertifikat havolasi tayyor
                  </p>
                  <a
                    href={previewCert.fileDataUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5]"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Hujjatni ochish</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
