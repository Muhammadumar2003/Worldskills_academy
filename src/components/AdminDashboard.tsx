import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileText,
  KeyRound,
  Plus,
  Send,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AcademyState,
  Certificate,
  Course,
  CourseCategory,
  CourseMaterial,
  Language,
  SyllabusModule,
  User,
} from '../types/academy';
import { CATEGORY_LABELS, CATEGORY_LIST } from '../utils/i18n';
import {
  formatPriceUZS,
  type CourseInput,
  type UploadCertificatePayload,
} from '../utils/academyLogic';
import { ADMIN_EMAIL } from '../firebase';
import { ChangePasswordCard } from './ChangePasswordCard';

interface AdminDashboardProps {
  lang: Language;
  state: AcademyState;
  hasPasswordProvider: boolean;
  initialEditingCourseId?: string | null;
  onBackToCatalog: () => void;
  onCreateCourse: (input: CourseInput) => Promise<string | null>;
  onUpdateCourse: (courseId: string, input: CourseInput) => Promise<string | null>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onApproveApplication: (applicationId: string, userId: string, courseId: string) => Promise<void>;
  onRejectApplication: (applicationId: string) => Promise<void>;
  onAssignUserToCourse: (userId: string, courseId: string) => Promise<boolean>;
  onRemoveUserFromCourse: (userId: string, courseId: string) => Promise<void>;
  onUploadCertificate: (
    payload: UploadCertificatePayload & { studentName: string; courseTitle: string },
    file?: File | null
  ) => Promise<string | null>;
  onDeleteCertificate: (certificateId: string) => Promise<void>;
  onToggleAdmin: (targetUser: User, grant: boolean) => Promise<void>;
  onOpenCourse: (courseId: string) => void;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<string | null>;
}

const THUMBNAIL_PRESETS = [
  { label: 'Web Technologies (Foto)', value: '/src/assets/images/course_web_tech_1797274849424.jpg' },
  { label: 'Network Systems (Foto)', value: '/src/assets/images/course_network_sys_1797274847286.jpg' },
  { label: 'Graphic Design (Foto)', value: '/src/assets/images/course_graphic_design_1797274850246.jpg' },
  { label: 'Mobile Robotics (Foto)', value: '/src/assets/images/course_mobile_robotics_1797274848678.jpg' },
  { label: 'CAD Engineering (Foto)', value: '/src/assets/images/course_cad_engineering_1797274848489.jpg' },
  { label: '3D Game Art (Texnik SVG)', value: 'svg:3d-game-art' },
  { label: 'Cyber Security (Texnik SVG)', value: 'svg:cyber-security' },
  { label: 'Hospitality (Texnik SVG)', value: 'svg:hospitality' },
  { label: 'WorldSkills Standart (Texnik SVG)', value: 'svg:default' },
];

function createEmptyCourseForm(): CourseInput {
  return {
    title: '',
    skillCode: 'WSUZ-NEW',
    category: 'Ekspertlik asoslari',
    instructor: 'Dadaxon Hushmurodov',
    instructorTitle: 'WorldSkills Uzbekistan Texnik Delegati',
    duration: '6 hafta',
    price: 0,
    thumbnail: 'svg:default',
    shortDescription: '',
    worldSkillsOverview: '',
    targetSkills: ['Amaliy loyiha', 'Xalqaro standart'],
    syllabus: [
      {
        id: `mod-${Date.now()}`,
        title: 'Modul 1: Kirish va standartlar',
        duration: '2 hafta',
        summary: 'WorldSkills test loyihasi talablari bilan tanishish.',
      },
    ],
    materials: [
      {
        id: `mat-${Date.now()}`,
        title: '1-dars: Kirish va baholash mezonlari',
        type: 'video',
        durationOrSize: '35 daqiqa',
        url: 'https://academy.worldskills.uz/videos/intro',
        description: 'Asosiy texnik talablar va amaliy ko‘rsatmalar.',
      },
    ],
    telegramLink: 'https://t.me/+WSGroup2026',
  };
}

function courseToForm(course: Course): CourseInput {
  return {
    title: course.title,
    skillCode: course.skillCode,
    category: course.category,
    instructor: course.instructor,
    instructorTitle: course.instructorTitle,
    duration: course.duration,
    price: course.price,
    thumbnail: course.thumbnail,
    shortDescription: course.shortDescription,
    worldSkillsOverview: course.worldSkillsOverview,
    targetSkills: course.targetSkills,
    syllabus: course.syllabus,
    materials: course.materials,
    telegramLink: course.telegramLink,
  };
}

export function AdminDashboard({
  lang,
  state,
  hasPasswordProvider,
  initialEditingCourseId,
  onBackToCatalog,
  onCreateCourse,
  onUpdateCourse,
  onDeleteCourse,
  onApproveApplication,
  onRejectApplication,
  onAssignUserToCourse,
  onRemoveUserFromCourse,
  onUploadCertificate,
  onDeleteCertificate,
  onToggleAdmin,
  onOpenCourse,
  onChangePassword,
}: AdminDashboardProps) {
  const catLabels = CATEGORY_LABELS[lang];
  const [activeTab, setActiveTab] = useState<'courses' | 'users' | 'certificates'>('courses');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Course editor state
  const initialCourse = initialEditingCourseId
    ? state.courses.find((c) => c.id === initialEditingCourseId) ?? null
    : null;
  const [showCourseForm, setShowCourseForm] = useState(Boolean(initialCourse));
  const [editingCourseId, setEditingCourseId] = useState<string | null>(
    initialCourse?.id ?? null
  );
  const [courseForm, setCourseForm] = useState<CourseInput>(
    initialCourse ? courseToForm(initialCourse) : createEmptyCourseForm()
  );
  const [skillsText, setSkillsText] = useState(
    (initialCourse ? initialCourse.targetSkills : ['Amaliy loyiha', 'Xalqaro standart']).join(', ')
  );
  const [formError, setFormError] = useState<string | null>(null);

  // Direct assignment state
  const participants = state.users.filter((u) => u.email?.toLowerCase() !== ADMIN_EMAIL);
  const students = state.users.filter((u) => u.role === 'student');
  const [assignUserId, setAssignUserId] = useState<string>(students[0]?.id ?? '');
  const [assignCourseId, setAssignCourseId] = useState<string>(state.courses[0]?.id ?? '');
  const [assignFeedback, setAssignFeedback] = useState<string | null>(null);

  // Certificate upload state
  const [certUserId, setCertUserId] = useState<string>(students[0]?.id ?? '');
  const [certCourseId, setCertCourseId] = useState<string>(state.courses[0]?.id ?? '');
  const [certTitle, setCertTitle] = useState<string>(
    state.courses[0] ? `${state.courses[0].title} — Sertifikat` : 'WorldSkills Rasmiy Sertifikati'
  );
  const [certNumber, setCertNumber] = useState<string>('');
  const [certIssuedAt, setCertIssuedAt] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certFileName, setCertFileName] = useState<string>('');
  const [certFileType, setCertFileType] = useState<Certificate['fileType']>('digital');
  const [certUrlFallback, setCertUrlFallback] = useState<string>('');
  const [certNote, setCertNote] = useState<string>('');
  const [certError, setCertError] = useState<string | null>(null);
  const [certFeedback, setCertFeedback] = useState<string | null>(null);
  const [isCertSubmitting, setIsCertSubmitting] = useState(false);

  useEffect(() => {
    if (!assignUserId && students[0]?.id) setAssignUserId(students[0].id);
    if (!certUserId && students[0]?.id) setCertUserId(students[0].id);
  }, [students, assignUserId, certUserId]);

  useEffect(() => {
    if (!assignCourseId && state.courses[0]?.id) setAssignCourseId(state.courses[0].id);
    if (!certCourseId && state.courses[0]?.id) {
      setCertCourseId(state.courses[0].id);
      setCertTitle(`${state.courses[0].title} — Sertifikat`);
    }
  }, [state.courses, assignCourseId, certCourseId]);

  useEffect(() => {
    if (!editingCourseId) return;
    const found = state.courses.find((c) => c.id === editingCourseId);
    if (found && !courseForm.telegramLink && found.telegramLink) {
      setCourseForm((prev) => ({
        ...prev,
        telegramLink: found.telegramLink,
        materials: prev.materials.length > 0 ? prev.materials : found.materials,
      }));
    }
  }, [editingCourseId, state.courses, courseForm.telegramLink]);

  const openNewCourseForm = () => {
    setEditingCourseId(null);
    const empty = createEmptyCourseForm();
    setCourseForm(empty);
    setSkillsText(empty.targetSkills.join(', '));
    setFormError(null);
    setShowCourseForm(true);
  };

  const openEditCourseForm = (course: Course) => {
    setEditingCourseId(course.id);
    setCourseForm(courseToForm(course));
    setSkillsText(course.targetSkills.join(', '));
    setFormError(null);
    setShowCourseForm(true);
  };

  const handleCourseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const payload: CourseInput = {
      ...courseForm,
      targetSkills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const err = editingCourseId
      ? await onUpdateCourse(editingCourseId, payload)
      : await onCreateCourse(payload);

    if (err) {
      setFormError(err);
      return;
    }
    setShowCourseForm(false);
    setEditingCourseId(null);
  };

  const addSyllabusModule = () => {
    const newMod: SyllabusModule = {
      id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `Modul ${courseForm.syllabus.length + 1}: Yangi mavzu`,
      duration: '2 hafta',
      summary: 'Amaliy topshiriq va tahlil.',
    };
    setCourseForm((prev) => ({ ...prev, syllabus: [...prev.syllabus, newMod] }));
  };

  const updateSyllabusModule = (idx: number, patch: Partial<SyllabusModule>) => {
    setCourseForm((prev) => ({
      ...prev,
      syllabus: prev.syllabus.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const removeSyllabusModule = (idx: number) => {
    setCourseForm((prev) => ({
      ...prev,
      syllabus: prev.syllabus.filter((_, i) => i !== idx),
    }));
  };

  const addMaterialItem = () => {
    const newMat: CourseMaterial = {
      id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${courseForm.materials.length + 1}-material: Amaliy dars`,
      type: 'video',
      durationOrSize: '30 daqiqa',
      url: 'https://academy.worldskills.uz/videos/lesson',
      description: 'Video dars yoki PDF test loyiha tavsifi.',
    };
    setCourseForm((prev) => ({ ...prev, materials: [...prev.materials, newMat] }));
  };

  const updateMaterialItem = (idx: number, patch: Partial<CourseMaterial>) => {
    setCourseForm((prev) => ({
      ...prev,
      materials: prev.materials.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const removeMaterialItem = (idx: number) => {
    setCourseForm((prev) => ({
      ...prev,
      materials: prev.materials.filter((_, i) => i !== idx),
    }));
  };

  const handleAssignSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignUserId || !assignCourseId) return;
    const ok = await onAssignUserToCourse(assignUserId, assignCourseId);
    const student = students.find((s) => s.id === assignUserId);
    const course = state.courses.find((c) => c.id === assignCourseId);
    if (ok && student && course) {
      setAssignFeedback(
        `${student.fullName} muvaffaqiyatli «${course.title}» kursiga a'zo qilindi.`
      );
    } else if (student && course) {
      setAssignFeedback(
        `${student.fullName} allaqachon «${course.title}» kursiga a'zo qilingan.`
      );
    }
    setTimeout(() => setAssignFeedback(null), 4500);
  };

  const handleCertFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setCertError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setCertFile(null);
      setCertFileName('');
      setCertFileType('digital');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setCertError('Fayl hajmi 5 MB dan oshmasligi kerak.');
      return;
    }
    setCertFile(file);
    setCertFileName(file.name);
    setCertFileType(file.type.startsWith('image/') ? 'image' : 'pdf');
  };

  const handleCertSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCertError(null);
    setCertFeedback(null);

    const student = students.find((s) => s.id === certUserId);
    const course = state.courses.find((c) => c.id === certCourseId);
    if (!student || !course) {
      setCertError('Talaba va kursni tanlang.');
      return;
    }

    const trimmedUrl = certUrlFallback.trim();
    const finalFileType: Certificate['fileType'] = certFile
      ? certFileType
      : trimmedUrl
      ? 'link'
      : 'digital';

    setIsCertSubmitting(true);
    try {
      const err = await onUploadCertificate(
        {
          userId: student.id,
          courseId: course.id,
          studentName: student.fullName,
          courseTitle: course.title,
          title: certTitle,
          certificateNumber: certNumber,
          issuedAt: certIssuedAt,
          fileName: certFile ? certFileName : `${certNumber.trim() || 'sertifikat'}.svg`,
          fileType: finalFileType,
          fileDataUrl: trimmedUrl,
          note: certNote,
        },
        certFile
      );
      if (err) {
        setCertError(err);
        return;
      }

      setCertNumber('');
      setCertFile(null);
      setCertFileName('');
      setCertUrlFallback('');
      setCertNote('');
      setCertFeedback(
        `${student.fullName} uchun sertifikat muvaffaqiyatli yuklandi!`
      );
      setTimeout(() => setCertFeedback(null), 4500);
    } finally {
      setIsCertSubmitting(false);
    }
  };

  const pendingAppsCount = state.applications.filter((a) => a.status === 'pending').length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-white hover:text-[#0F172A] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Bosh sahifaga qaytish</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Admin Boshqaruv Paneli
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Kurslar, materiallar, Telegram havolalar va talabalar arizalarini boshqaring
          </p>
        </div>

        {/* Admin Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Admin bo'limlari"
          className="inline-flex flex-wrap rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200/70 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'courses'}
            onClick={() => setActiveTab('courses')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'courses'
                ? 'bg-[#5856D6] text-white'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Kurslar ({state.courses.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-[#5856D6] text-white'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>
              Foydalanuvchilar va Arizalar ({pendingAppsCount} yangi)
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'certificates'}
            onClick={() => setActiveTab('certificates')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'certificates'
                ? 'bg-[#5856D6] text-white'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>Sertifikatlar ({state.certificates.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setIsChangingPassword((prev) => !prev)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              isChangingPassword
                ? 'bg-[#0B1026] text-white'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>{hasPasswordProvider ? 'Parolni o‘zgartirish' : 'Parol o‘rnatish'}</span>
          </button>
        </div>
      </div>

      {isChangingPassword && (
        <ChangePasswordCard
          hasPasswordProvider={hasPasswordProvider}
          onChangePassword={onChangePassword}
          onClose={() => setIsChangingPassword(false)}
        />
      )}

      {/* TAB 1: KURSLAR BOSHQARUVI */}
      {activeTab === 'courses' && (
        <section className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Mavjud WorldSkills kurslari
            </h2>
            <button
              type="button"
              onClick={openNewCourseForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4F46E5] transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Yangi kurs qo‘shish</span>
            </button>
          </div>

          {/* Add / Edit Course Form */}
          {showCourseForm && (
            <form
              onSubmit={handleCourseSubmit}
              className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-slate-200 sm:p-8"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  {editingCourseId ? 'Kursni tahrirlash' : "Yangi WorldSkills kursi yaratish"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCourseForm(false)}
                  aria-label="Formani yopish"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                >
                  {formError}
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="c-title" className="block text-xs font-semibold text-slate-700">
                    Kurs nomi *
                  </label>
                  <input
                    id="c-title"
                    type="text"
                    required
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    placeholder="Masalan: Cloud Computing (Skill 53)"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="c-code" className="block text-xs font-semibold text-slate-700">
                      Kompetensiya kodi
                    </label>
                    <input
                      id="c-code"
                      type="text"
                      value={courseForm.skillCode}
                      onChange={(e) => setCourseForm({ ...courseForm, skillCode: e.target.value })}
                      placeholder="WSOS-53"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-cat" className="block text-xs font-semibold text-slate-700">
                      Yo‘nalish
                    </label>
                    <select
                      id="c-cat"
                      value={courseForm.category}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          category: e.target.value as CourseCategory,
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                    >
                      {CATEGORY_LIST.map((cat) => (
                        <option key={cat} value={cat}>
                          {catLabels[cat]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="c-inst" className="block text-xs font-semibold text-slate-700">
                    Ekspert / Ustoz ismi
                  </label>
                  <input
                    id="c-inst"
                    type="text"
                    value={courseForm.instructor}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, instructor: e.target.value })
                    }
                    placeholder="Masalan: Javohir Olimov"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="c-price" className="block text-xs font-semibold text-slate-700">
                      Narxi (so‘m, 0 = Bepul)
                    </label>
                    <input
                      id="c-price"
                      type="number"
                      min={0}
                      step={50000}
                      value={courseForm.price}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, price: Number(e.target.value) })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-dur" className="block text-xs font-semibold text-slate-700">
                      Davomiyligi
                    </label>
                    <input
                      id="c-dur"
                      type="text"
                      value={courseForm.duration}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, duration: e.target.value })
                      }
                      placeholder="10 hafta"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="c-tg" className="block text-xs font-semibold text-slate-700">
                    Maxfiy Telegram Guruh Havolasi (Invite Link) *
                  </label>
                  <input
                    id="c-tg"
                    type="url"
                    required
                    value={courseForm.telegramLink}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, telegramLink: e.target.value })
                    }
                    placeholder="https://t.me/+..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="c-thumb" className="block text-xs font-semibold text-slate-700">
                    Kurs muqovasi (Rasm / Texnik grafika)
                  </label>
                  <select
                    id="c-thumb"
                    value={courseForm.thumbnail}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, thumbnail: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  >
                    {THUMBNAIL_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="c-short" className="block text-xs font-semibold text-slate-700">
                    Qisqacha tavsif *
                  </label>
                  <textarea
                    id="c-short"
                    rows={2}
                    required
                    value={courseForm.shortDescription}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, shortDescription: e.target.value })
                    }
                    placeholder="Kurs haqida asosiy ma'lumot..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="c-overview" className="block text-xs font-semibold text-slate-700">
                    WorldSkills kompetensiyasi tafsiloti
                  </label>
                  <textarea
                    id="c-overview"
                    rows={2}
                    value={courseForm.worldSkillsOverview}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, worldSkillsOverview: e.target.value })
                    }
                    placeholder="Xalqaro baholash mezonlari va musobaqa formati..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="c-skills" className="block text-xs font-semibold text-slate-700">
                    O‘zlashtiriladigan ko‘nikmalar (vergul bilan ajrating)
                  </label>
                  <input
                    id="c-skills"
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="Docker, Kubernetes, AWS, Terraform"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Syllabus Modules Editor */}
              <div className="mt-7 border-t border-slate-100 pt-6">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    O‘quv modullari (Syllabus)
                  </h4>
                  <button
                    type="button"
                    onClick={addSyllabusModule}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Modul qo‘shish</span>
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {courseForm.syllabus.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        aria-label={`Modul ${idx + 1} nomi`}
                        value={mod.title}
                        onChange={(e) => updateSyllabusModule(idx, { title: e.target.value })}
                        placeholder="Modul nomi"
                        className="sm:col-span-5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F172A]"
                      />
                      <input
                        type="text"
                        aria-label={`Modul ${idx + 1} davomiyligi`}
                        value={mod.duration}
                        onChange={(e) => updateSyllabusModule(idx, { duration: e.target.value })}
                        placeholder="2 hafta"
                        className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F172A]"
                      />
                      <input
                        type="text"
                        aria-label={`Modul ${idx + 1} tavsifi`}
                        value={mod.summary}
                        onChange={(e) => updateSyllabusModule(idx, { summary: e.target.value })}
                        placeholder="Qisqacha mazmun"
                        className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F172A]"
                      />
                      <button
                        type="button"
                        onClick={() => removeSyllabusModule(idx)}
                        aria-label={`Modul ${idx + 1} ni o'chirish`}
                        className="sm:col-span-1 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 py-1.5"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Course Materials Editor */}
              <div className="mt-7 border-t border-slate-100 pt-6">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#0F172A]">
                    Kurs materiallari (Video darslar / PDF havolalar)
                  </h4>
                  <button
                    type="button"
                    onClick={addMaterialItem}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Material qo‘shish</span>
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {courseForm.materials.map((mat, idx) => (
                    <div
                      key={mat.id}
                      className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        aria-label={`Material ${idx + 1} nomi`}
                        value={mat.title}
                        onChange={(e) => updateMaterialItem(idx, { title: e.target.value })}
                        placeholder="Material sarlavhasi"
                        className="sm:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F172A]"
                      />
                      <select
                        aria-label={`Material ${idx + 1} turi`}
                        value={mat.type}
                        onChange={(e) =>
                          updateMaterialItem(idx, {
                            type: e.target.value as CourseMaterial['type'],
                          })
                        }
                        className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-[#0F172A]"
                      >
                        <option value="video">Video</option>
                        <option value="pdf">PDF Loyiha</option>
                        <option value="criteria">Mezonlar</option>
                      </select>
                      <input
                        type="text"
                        aria-label={`Material ${idx + 1} havolasi`}
                        value={mat.url}
                        onChange={(e) => updateMaterialItem(idx, { url: e.target.value })}
                        placeholder="https://..."
                        className="sm:col-span-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-[#0F172A]"
                      />
                      <input
                        type="text"
                        aria-label={`Material ${idx + 1} hajmi`}
                        value={mat.durationOrSize}
                        onChange={(e) =>
                          updateMaterialItem(idx, { durationOrSize: e.target.value })
                        }
                        placeholder="40 daqiqa"
                        className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-[#0F172A]"
                      />
                      <button
                        type="button"
                        onClick={() => removeMaterialItem(idx)}
                        aria-label={`Material ${idx + 1} ni o'chirish`}
                        className="sm:col-span-1 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 py-1.5"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-7 flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => setShowCourseForm(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#5856D6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors"
                >
                  {editingCourseId ? 'O‘zgarishlarni saqlash' : 'Kursni saqlash va e’lon qilish'}
                </button>
              </div>
            </form>
          )}

          {/* Courses Table */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
            <div className="divide-y divide-slate-100">
              {state.courses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-mono font-semibold text-[#5856D6]">
                        {course.skillCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{catLabels[course.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatPriceUZS(course.price, lang)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCourse(course.id)}
                      className="mt-1 font-display text-base font-bold text-[#0F172A] hover:text-[#5856D6] text-left transition-colors"
                    >
                      {course.title}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                      <span>Ekspert: {course.instructor}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                        <Send className="h-3 w-3 text-[#5856D6]" aria-hidden="true" />
                        {course.telegramLink}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditCourseForm(course)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tahrirlash</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCourse(course.id)}
                      aria-label={`${course.title} kursini o'chirish`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>O‘chirish</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: FOYDALANUVCHILAR VA ARIZALAR */}
      {activeTab === 'users' && (
        <div className="mt-8 space-y-10">
          {/* Direct Course Assignment Box */}
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Talabani kursga to‘g‘ridan-to‘g‘ri a’zo qilish
                </h2>
                <p className="text-xs text-[#64748B]">
                  Tanlangan foydalanuvchi o‘z kabinetida darhol kurs materiallari va maxfiy Telegram
                  guruhga kirish huquqini oladi
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAssignSubmit}
              className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
            >
              <div className="md:col-span-5">
                <label
                  htmlFor="assign-student"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Ro‘yxatdan o‘tgan talabani tanlang
                </label>
                <select
                  id="assign-student"
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                >
                  {students.length === 0 ? (
                    <option value="">Ro‘yxatdan o‘tgan talabalar yo‘q</option>
                  ) : (
                    students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.email || s.contact})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="assign-course"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kursni tanlang
                </label>
                <select
                  id="assign-course"
                  value={assignCourseId}
                  onChange={(e) => setAssignCourseId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#5856D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap"
                >
                  Kursga a’zo qilish
                </button>
              </div>
            </form>

            {assignFeedback && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{assignFeedback}</span>
              </div>
            )}
          </section>

          {/* Applications Management */}
          <section>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Kiruvchi arizalar ({state.applications.length})
            </h2>
            <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
              {state.applications.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#64748B]">
                  Hozircha arizalar mavjud emas.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {state.applications.map((app) => {
                    const user = state.users.find((u) => u.id === app.userId);
                    const course = state.courses.find((c) => c.id === app.courseId);
                    if (!user || !course) return null;
                    return (
                      <div
                        key={app.id}
                        className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold text-[#0F172A]">
                              {user.fullName}
                            </span>
                            <span className="text-xs text-[#64748B]">· {user.contact}</span>
                          </div>
                          <div className="mt-1 text-sm text-slate-700">
                            Kurs: <span className="font-semibold">{course.title}</span>
                          </div>
                          {(user.region || user.profession || user.organization) && (
                            <div className="mt-1 text-xs text-[#64748B]">
                              {[user.region, user.profession, user.organization]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          )}
                          <div className="mt-1 text-xs text-[#64748B] tabular-nums">
                            Sana: {new Date(app.submittedAt).toLocaleDateString('uz-UZ')}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {app.status === 'pending' && (
                            <>
                              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 mr-1">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Kutilmoqda</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => onApproveApplication(app.id, app.userId, app.courseId)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Tasdiqlash</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onRejectApplication(app.id)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Rad etish</span>
                              </button>
                            </>
                          )}
                          {app.status === 'approved' && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              <span>Tasdiqlangan</span>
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
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Registered Students & Their Active Enrollments */}
          <section>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Ro‘yxatdan o‘tgan foydalanuvchilar ({participants.length})
            </h2>
            {participants.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-white p-8 text-center text-sm text-[#64748B] shadow-sm ring-1 ring-slate-200/70">
                Hozircha ro‘yxatdan o‘tgan talabalar yo‘q.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {participants.map((student) => {
                  const studentEnrollments = state.enrollments
                    .filter((e) => e.userId === student.id)
                    .map((e) => state.courses.find((c) => c.id === e.courseId))
                    .filter((c): c is Course => Boolean(c));

                  return (
                    <div
                      key={student.id}
                      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-base font-bold text-[#0F172A]">
                              {student.fullName}
                            </span>
                            {student.role === 'admin' && (
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-[#5856D6]">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-[#64748B]">{student.contact}</div>
                          {(student.birthYear ||
                            student.region ||
                            student.profession ||
                            student.organization ||
                            student.additionalInfo) && (
                            <div className="mt-2 space-y-1 text-xs text-slate-600">
                              {(student.region || student.birthYear) && (
                                <div>
                                  {[
                                    student.region,
                                    student.birthYear ? `Tug‘ilgan yil: ${student.birthYear}` : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </div>
                              )}
                              {student.profession && (
                                <div>Yo‘nalish: {student.profession}</div>
                              )}
                              {student.organization && (
                                <div>Muassasa: {student.organization}</div>
                              )}
                              {student.additionalInfo && (
                                <div className="text-slate-500">Izoh: {student.additionalInfo}</div>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="text-xs font-semibold text-[#5856D6] tabular-nums">
                            {studentEnrollments.length} ta kurs
                          </span>
                          {student.role === 'student' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCertUserId(student.id);
                                setActiveTab('certificates');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <Award className="h-3 w-3" aria-hidden="true" />
                              <span>Sertifikat yuklash</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleAdmin(student, student.role !== 'admin')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                          >
                            <Shield className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {student.role === 'admin' ? 'Adminlikni olish' : 'Admin qilish'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        {studentEnrollments.length === 0 ? (
                          <p className="text-xs text-[#64748B]">Biriktirilgan kurslar yo‘q</p>
                        ) : (
                          <ul className="space-y-2">
                            {studentEnrollments.map((course) => (
                              <li
                                key={course.id}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-medium text-slate-700 truncate">
                                  {course.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onRemoveUserFromCourse(student.id, course.id)}
                                  className="shrink-0 text-rose-600 hover:underline font-medium"
                                >
                                  Chiqarish
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: SERTIFIKATLAR */}
      {activeTab === 'certificates' && (
        <div className="mt-8 space-y-10">
          {/* Upload Certificate Box */}
          <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 sm:p-7">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Upload className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Talaba uchun sertifikat yuklash
                </h2>
                <p className="text-xs text-[#64748B]">
                  Yuklangan sertifikat darhol talabaning shaxsiy kabinetidagi «Sertifikatlarim»
                  bo‘limida paydo bo‘ladi
                </p>
              </div>
            </div>

            {certError && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {certError}
              </div>
            )}

            {certFeedback && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{certFeedback}</span>
              </div>
            )}

            <form onSubmit={handleCertSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="cert-student" className="block text-xs font-semibold text-slate-700">
                  Talabani tanlang *
                </label>
                <select
                  id="cert-student"
                  value={certUserId}
                  onChange={(e) => setCertUserId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                >
                  {students.length === 0 ? (
                    <option value="">Ro‘yxatdan o‘tgan talabalar yo‘q</option>
                  ) : (
                    students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.email || s.contact})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="cert-course" className="block text-xs font-semibold text-slate-700">
                  Kursni tanlang *
                </label>
                <select
                  id="cert-course"
                  value={certCourseId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCertCourseId(nextId);
                    const found = state.courses.find((c) => c.id === nextId);
                    if (found) setCertTitle(`${found.title} — Sertifikat`);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                >
                  {state.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="cert-title" className="block text-xs font-semibold text-slate-700">
                  Sertifikat nomi *
                </label>
                <input
                  id="cert-title"
                  type="text"
                  required
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  placeholder="Masalan: WorldSkills milliy ekspertlik asoslari Farg'ona — Sertifikat"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cert-number" className="block text-xs font-semibold text-slate-700">
                  Sertifikat raqami *
                </label>
                <input
                  id="cert-number"
                  type="text"
                  required
                  value={certNumber}
                  onChange={(e) => setCertNumber(e.target.value)}
                  placeholder="WSUZ-2026-001"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cert-date" className="block text-xs font-semibold text-slate-700">
                  Berilgan sana *
                </label>
                <input
                  id="cert-date"
                  type="date"
                  required
                  value={certIssuedAt}
                  onChange={(e) => setCertIssuedAt(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cert-file" className="block text-xs font-semibold text-slate-700">
                  Sertifikat faylini yuklash (PDF yoki Rasm)
                </label>
                <input
                  id="cert-file"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={handleCertFileChange}
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#5856D6] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#4F46E5]"
                />
                {certFileName && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tanlandi: {certFileName}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="cert-url" className="block text-xs font-semibold text-slate-700">
                  Yoki hujjat havolasi (ixtiyoriy URL)
                </label>
                <input
                  id="cert-url"
                  type="url"
                  value={certUrlFallback}
                  onChange={(e) => setCertUrlFallback(e.target.value)}
                  placeholder="https://academy.worldskills.uz/certs/..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="cert-note" className="block text-xs font-semibold text-slate-700">
                  Izoh (ixtiyoriy)
                </label>
                <input
                  id="cert-note"
                  type="text"
                  value={certNote}
                  onChange={(e) => setCertNote(e.target.value)}
                  placeholder="Masalan: Yakuniy imtihondan 96 ball bilan muvaffaqiyatli o‘tgani uchun"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-[#64748B]">
                  Fayl yuklamasangiz va URL kiritmasangiz, talaba uchun avtomatik rasmiy raqamli
                  sertifikat yaratiladi.
                </p>
                <button
                  type="submit"
                  disabled={isCertSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>{isCertSubmitting ? 'Yuklanmoqda...' : 'Sertifikatni yuklash'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Issued Certificates List */}
          <section>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Yuklangan sertifikatlar ({state.certificates.length})
            </h2>
            <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
              {state.certificates.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#64748B]">
                  Hozircha yuklangan sertifikatlar mavjud emas.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {state.certificates.map((cert) => {
                    const user = state.users.find((u) => u.id === cert.userId);
                    const course = state.courses.find((c) => c.id === cert.courseId);
                    return (
                      <div
                        key={cert.id}
                        className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold text-[#0F172A]">
                              {cert.title}
                            </span>
                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                              {cert.certificateNumber}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-[#64748B]">
                            Talaba:{' '}
                            <span className="font-semibold text-[#0F172A]">
                              {user?.fullName ?? 'Noma’lum'}
                            </span>{' '}
                            {course ? `· Kurs: ${course.title}` : ''}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
                            <span>Berilgan sana: {new Date(cert.issuedAt).toLocaleDateString('uz-UZ')}</span>
                            <span className="inline-flex items-center gap-1">
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              {cert.fileName}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {cert.fileDataUrl && (
                            <a
                              href={cert.fileDataUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={cert.fileType === 'link' ? undefined : cert.fileName}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Yuklab olish</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteCertificate(cert.id)}
                            aria-label={`${cert.title} sertifikatini o'chirish`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>O‘chirish</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
