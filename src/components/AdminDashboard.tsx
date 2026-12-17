import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  Search,
  Send,
  Shield,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_CATEGORY_NAME,
  type AcademyState,
  type CategoryItem,
  type Certificate,
  type Course,
  type CourseCategory,
  type CourseMaterial,
  type Language,
  type SyllabusModule,
  type User,
} from '../types/academy';
import { getCategoryLabel } from '../utils/i18n';
import {
  formatPriceUZS,
  type CategoryInput,
  type CourseInput,
  type UploadCertificatePayload,
} from '../utils/academyLogic';
import { ADMIN_EMAIL } from '../firebase';
import { ChangePasswordCard } from './ChangePasswordCard';
import { CourseCoverArt } from './CourseCoverArt';
import { CourseCoverPicker } from './CourseCoverPicker';

interface AdminDashboardProps {
  lang: Language;
  state: AcademyState;
  categories: CategoryItem[];
  hasPasswordProvider: boolean;
  initialEditingCourseId?: string | null;
  onBackToCatalog: () => void;
  onCreateCourse: (input: CourseInput) => Promise<string | null>;
  onUpdateCourse: (courseId: string, input: CourseInput) => Promise<string | null>;
  onUpdateCourseCover: (courseId: string, thumbnail: string) => Promise<string | null>;
  onUploadCourseCoverFile: (
    courseKey: string,
    file: File
  ) => Promise<{ url?: string; error?: string }>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  onSaveCategory: (categoryId: string | null, input: CategoryInput) => Promise<string | null>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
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

function createEmptyCourseForm(defaultCategory: string): CourseInput {
  return {
    title: '',
    skillCode: 'WSUZ-NEW',
    category: defaultCategory || DEFAULT_CATEGORY_NAME,
    instructor: 'Dadaxon Hushmurodov',
    instructorTitle: 'WorldSkills Uzbekistan Texnik Delegati',
    duration: '6 hafta',
    price: 0,
    thumbnail: '/src/assets/images/hero_worldskills_training_1797274848156.jpg',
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
  categories,
  hasPasswordProvider,
  initialEditingCourseId,
  onBackToCatalog,
  onCreateCourse,
  onUpdateCourse,
  onUpdateCourseCover,
  onUploadCourseCoverFile,
  onDeleteCourse,
  onSaveCategory,
  onDeleteCategory,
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
  const defaultCategoryName = categories[0]?.nameUz || DEFAULT_CATEGORY_NAME;
  const [activeTab, setActiveTab] = useState<'courses' | 'categories' | 'users' | 'certificates'>(
    'courses'
  );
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
    initialCourse ? courseToForm(initialCourse) : createEmptyCourseForm(defaultCategoryName)
  );
  const [skillsText, setSkillsText] = useState(
    (initialCourse ? initialCourse.targetSkills : ['Amaliy loyiha', 'Xalqaro standart']).join(', ')
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingCourse, setIsSavingCourse] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState<string | null>(null);

  // Quick Cover Editor Modal state
  const [coverModalCourse, setCoverModalCourse] = useState<Course | null>(null);
  const [coverDraft, setCoverDraft] = useState<string>('svg:default');
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isSavingCover, setIsSavingCover] = useState(false);

  // Users & Applications state
  const participants = useMemo(
    () => state.users.filter((u) => u.email?.toLowerCase() !== ADMIN_EMAIL),
    [state.users]
  );
  const students = useMemo(
    () => state.users.filter((u) => u.role === 'student'),
    [state.users]
  );
  const [assignUserId, setAssignUserId] = useState<string>(students[0]?.id ?? '');
  const [assignCourseId, setAssignCourseId] = useState<string>(state.courses[0]?.id ?? '');
  const [assignFeedback, setAssignFeedback] = useState<string | null>(null);
  const [appFilter, setAppFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'student' | 'admin'>('all');

  // Certificate upload state
  const [showCertForm, setShowCertForm] = useState(false);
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
  const [certSearch, setCertSearch] = useState('');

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

  useEffect(() => {
    if (!coverModalCourse) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSavingCover) setCoverModalCourse(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [coverModalCourse, isSavingCover]);

  const openCoverEditorModal = (course: Course) => {
    setCoverModalCourse(course);
    setCoverDraft(course.thumbnail || 'svg:default');
    setCoverError(null);
  };

  const handleQuickCoverSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!coverModalCourse) return;
    setCoverError(null);
    setIsSavingCover(true);
    try {
      const err = await onUpdateCourseCover(coverModalCourse.id, coverDraft);
      if (err) {
        setCoverError(err);
        return;
      }
      setCoverModalCourse(null);
    } finally {
      setIsSavingCover(false);
    }
  };

  // Categories editor state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catNameUz, setCatNameUz] = useState('');
  const [catNameRu, setCatNameRu] = useState('');
  const [catOrder, setCatOrder] = useState<number>(() => categories.length + 1);
  const [catError, setCatError] = useState<string | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState<string | null>(null);

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatNameUz('');
    setCatNameRu('');
    setCatOrder(categories.length + 1);
    setCatError(null);
  };

  const openEditCategoryForm = (cat: CategoryItem) => {
    setEditingCategoryId(cat.id);
    setCatNameUz(cat.nameUz);
    setCatNameRu(cat.nameRu);
    setCatOrder(cat.order);
    setCatError(null);
  };

  const handleCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCatError(null);
    setIsSavingCategory(true);
    try {
      const err = await onSaveCategory(editingCategoryId, {
        nameUz: catNameUz,
        nameRu: catNameRu,
        order: catOrder,
      });
      if (err) {
        setCatError(err);
        return;
      }
      resetCategoryForm();
    } finally {
      setIsSavingCategory(false);
    }
  };

  const openNewCourseForm = () => {
    setEditingCourseId(null);
    const empty = createEmptyCourseForm(defaultCategoryName);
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

    setIsSavingCourse(true);
    try {
      const err = editingCourseId
        ? await onUpdateCourse(editingCourseId, payload)
        : await onCreateCourse(payload);

      if (err) {
        setFormError(err);
        return;
      }
      setShowCourseForm(false);
      setEditingCourseId(null);
    } finally {
      setIsSavingCourse(false);
    }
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
      setShowCertForm(false);
      setCertFeedback(`${student.fullName} uchun sertifikat muvaffaqiyatli yuklandi!`);
      setTimeout(() => setCertFeedback(null), 4500);
    } finally {
      setIsCertSubmitting(false);
    }
  };

  const pendingAppsCount = state.applications.filter((a) => a.status === 'pending').length;

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return state.courses;
    return state.courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.skillCode.toLowerCase().includes(q) ||
        c.instructor.toLowerCase().includes(q)
    );
  }, [state.courses, courseSearch]);

  const filteredApplications = useMemo(() => {
    if (appFilter === 'all') return state.applications;
    return state.applications.filter((a) => a.status === appFilter);
  }, [state.applications, appFilter]);

  const filteredParticipants = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return participants.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        (u.phone ?? '').toLowerCase().includes(q) ||
        (u.region ?? '').toLowerCase().includes(q) ||
        (u.profession ?? '').toLowerCase().includes(q)
      );
    });
  }, [participants, userRoleFilter, userSearch]);

  const filteredCertificates = useMemo(() => {
    const q = certSearch.trim().toLowerCase();
    if (!q) return state.certificates;
    return state.certificates.filter((cert) => {
      const user = state.users.find((u) => u.id === cert.userId);
      return (
        cert.title.toLowerCase().includes(q) ||
        cert.certificateNumber.toLowerCase().includes(q) ||
        (user?.fullName ?? cert.studentName ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.certificates, state.users, certSearch]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Top Workspace Header + Tabular Metrics Strip */}
      <div className="flex flex-col gap-6 border-b border-slate-200/80 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5856D6] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bosh sahifaga qaytish</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Admin boshqaruv paneli
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Kurslar muqovasi, dars materiallari, foydalanuvchilar va sertifikatlar boshqaruvi
          </p>
        </div>

        {/* Unified KPI Strip (Single-level elevation, tabular-nums, hairline dividers) */}
        <dl className="grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-y-0 sm:divide-x divide-slate-200 rounded-2xl border border-slate-200/80 bg-white">
          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Kurslar</dt>
            <dd className="mt-0.5 font-display text-xl font-bold text-[#0F172A] tabular-nums">
              {state.courses.length}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Kutilayotgan arizalar
            </dt>
            <dd
              className={`mt-0.5 font-display text-xl font-bold tabular-nums ${
                pendingAppsCount > 0 ? 'text-amber-600' : 'text-[#0F172A]'
              }`}
            >
              {pendingAppsCount}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Foydalanuvchilar
            </dt>
            <dd className="mt-0.5 font-display text-xl font-bold text-[#0F172A] tabular-nums">
              {participants.length}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Sertifikatlar
            </dt>
            <dd className="mt-0.5 font-display text-xl font-bold text-[#0F172A] tabular-nums">
              {state.certificates.length}
            </dd>
          </div>
        </dl>
      </div>

      {/* Workspace Split: Left Navigation Rail + Main Content Viewport */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Sidebar Rail */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24">
          <nav
            aria-label="Admin bo'limlari"
            className="rounded-2xl border border-slate-200/80 bg-white p-2.5"
          >
            <div className="px-3 pb-2 pt-1 text-[11px] font-semibold text-slate-400">
              Bo‘limlar
            </div>
            <div
              role="tablist"
              aria-orientation="vertical"
              className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'courses'}
                onClick={() => setActiveTab('courses')}
                className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'courses'
                    ? 'bg-[#5856D6] text-white'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Kurslar</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    activeTab === 'courses' ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {state.courses.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'categories'}
                onClick={() => setActiveTab('categories')}
                className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'categories'
                    ? 'bg-[#5856D6] text-white'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Yo‘nalishlar</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    activeTab === 'categories' ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {categories.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'users'}
                onClick={() => setActiveTab('users')}
                className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'users'
                    ? 'bg-[#5856D6] text-white'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Foydalanuvchilar</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    activeTab === 'users'
                      ? 'text-indigo-100'
                      : pendingAppsCount > 0
                      ? 'text-amber-600 font-bold'
                      : 'text-slate-400'
                  }`}
                >
                  {pendingAppsCount > 0 ? `+${pendingAppsCount}` : participants.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'certificates'}
                onClick={() => setActiveTab('certificates')}
                className={`flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'certificates'
                    ? 'bg-[#5856D6] text-white'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Sertifikatlar</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    activeTab === 'certificates' ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {state.certificates.length}
                </span>
              </button>
            </div>

            <div className="mt-2.5 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={() => setIsChangingPassword((prev) => !prev)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isChangingPassword
                    ? 'bg-[#0B1026] text-white'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{hasPasswordProvider ? 'Parolni o‘zgartirish' : 'Parol o‘rnatish'}</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9 space-y-6">
          {isChangingPassword && (
            <div className="-mt-6">
              <ChangePasswordCard
                hasPasswordProvider={hasPasswordProvider}
                onChangePassword={onChangePassword}
                onClose={() => setIsChangingPassword(false)}
              />
            </div>
          )}

          {/* TAB 1: KURSLAR BOSHQARUVI */}
          {activeTab === 'courses' && (
            <section className="space-y-6" aria-labelledby="admin-courses-heading">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2
                    id="admin-courses-heading"
                    className="font-display text-xl font-bold text-[#0F172A]"
                  >
                    Kurslar va muqovalar
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Kurs muqovasini alohida o‘zgartiring yoki o‘quv dasturini tahrirlang
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {state.courses.length > 1 && (
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        placeholder="Kurs izlash..."
                        aria-label="Kurs izlash"
                        className="w-48 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={openNewCourseForm}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Yangi kurs qo‘shish</span>
                  </button>
                </div>
              </div>

              {/* Add / Edit Course Form */}
              {showCourseForm && (
                <form
                  onSubmit={handleCourseSubmit}
                  className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0F172A]">
                        {editingCourseId ? 'Kursni tahrirlash' : 'Yangi WorldSkills kursi yaratish'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Barcha o‘zgarishlar saqlangach katalogda darhol ko‘rinadi
                      </p>
                    </div>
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

                  {/* 01. Asosiy ma'lumotlar */}
                  <div className="mt-6">
                    <h4 className="font-display text-sm font-bold text-[#0F172A]">
                      01. Asosiy ma’lumotlar
                    </h4>
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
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
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                            onChange={(e) =>
                              setCourseForm({ ...courseForm, skillCode: e.target.value })
                            }
                            placeholder="WSOS-53"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                          >
                            {categories.map((cat) => (
                              <option key={cat.id} value={cat.nameUz}>
                                {getCategoryLabel(cat.nameUz, categories, lang)}
                              </option>
                            ))}
                            {courseForm.category &&
                              !categories.some((c) => c.nameUz === courseForm.category) && (
                                <option value={courseForm.category}>{courseForm.category}</option>
                              )}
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
                          placeholder="Masalan: Dadaxon Hushmurodov"
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                              setCourseForm({
                                ...courseForm,
                                price: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                            placeholder="6 hafta"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <label htmlFor="c-tg" className="block text-xs font-semibold text-slate-700">
                          Maxfiy Telegram guruh havolasi *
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
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                        />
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
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                            setCourseForm({
                              ...courseForm,
                              worldSkillsOverview: e.target.value,
                            })
                          }
                          placeholder="Xalqaro baholash mezonlari va musobaqa formati..."
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 02. Kurs muqovasi */}
                  <div className="mt-7 border-t border-slate-100 pt-6">
                    <h4 className="font-display text-sm font-bold text-[#0F172A] mb-4">
                      02. Kurs muqovasi
                    </h4>
                    <CourseCoverPicker
                      value={courseForm.thumbnail}
                      courseTitle={courseForm.title}
                      skillCode={courseForm.skillCode}
                      courseKey={editingCourseId ?? 'new-course'}
                      onChange={(nextThumb) =>
                        setCourseForm((prev) => ({ ...prev, thumbnail: nextThumb }))
                      }
                      onUploadCoverFile={onUploadCourseCoverFile}
                    />
                  </div>

                  {/* 03. O'quv modullari */}
                  <div className="mt-7 border-t border-slate-100 pt-6">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-sm font-bold text-[#0F172A]">
                        03. O‘quv modullari (Syllabus)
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

                    <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/40">
                      {courseForm.syllabus.map((mod, idx) => (
                        <div
                          key={mod.id}
                          className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-12"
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
                            onChange={(e) =>
                              updateSyllabusModule(idx, { duration: e.target.value })
                            }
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

                  {/* 04. Dars materiallari */}
                  <div className="mt-7 border-t border-slate-100 pt-6">
                    <div className="flex items-center justify-between">
                      <h4 className="font-display text-sm font-bold text-[#0F172A]">
                        04. Kurs materiallari (Video darslar / PDF havolalar)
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

                    <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/40">
                      {courseForm.materials.map((mat, idx) => (
                        <div
                          key={mat.id}
                          className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-12"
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
                      disabled={isSavingCourse}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
                    >
                      {isSavingCourse && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>
                        {editingCourseId ? 'O‘zgarishlarni saqlash' : 'Kursni saqlash va e’lon qilish'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* Courses Directory List */}
              {filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center">
                  <p className="text-sm font-medium text-[#0F172A]">Kurs topilmadi</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Qidiruv so‘rovini o‘zgartiring yoki yangi kurs yarating.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                  {filteredCourses.map((course) => {
                    const isDeletingThis = confirmDeleteCourseId === course.id;
                    return (
                      <div
                        key={course.id}
                        className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center"
                      >
                        {/* Course Cover Thumbnail with quick-change overlay */}
                        <div className="group relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 sm:w-48">
                          <CourseCoverArt
                            src={course.thumbnail}
                            alt={course.title}
                            skillCode={course.skillCode}
                          />
                          <button
                            type="button"
                            onClick={() => openCoverEditorModal(course)}
                            aria-label={`${course.title} muqovasini o'zgartirish`}
                            className="absolute inset-0 flex items-center justify-center gap-1.5 bg-[#0B1026]/65 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                          >
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Muqovani o‘zgartirish</span>
                          </button>
                        </div>

                        {/* Course Metadata (Zero-pill clean typography) */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                            <span className="font-mono font-semibold text-[#5856D6]">
                              {course.skillCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{getCategoryLabel(course.category, categories, lang)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{course.duration}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0F172A] tabular-nums">
                              {formatPriceUZS(course.price, lang)}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenCourse(course.id)}
                            className="mt-1 block text-left font-display text-base font-bold text-[#0F172A] hover:text-[#5856D6] transition-colors"
                          >
                            {course.title}
                          </button>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                            <span>Ekspert: {course.instructor}</span>
                            <span className="tabular-nums">
                              {course.studentsCount} ta talaba
                            </span>
                            {course.telegramLink && (
                              <span className="inline-flex items-center gap-1 font-mono text-slate-500 truncate max-w-[240px]">
                                <Send className="h-3 w-3 shrink-0 text-[#5856D6]" aria-hidden="true" />
                                <span className="truncate">{course.telegramLink}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Course Action Controls */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openCoverEditorModal(course)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#5856D6]/30 bg-[#5856D6]/5 px-3.5 py-2 text-xs font-semibold text-[#5856D6] hover:bg-[#5856D6]/10 transition-colors whitespace-nowrap"
                          >
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Muqova</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditCourseForm(course)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tahrirlash</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenCourse(course.id)}
                            aria-label={`${course.title} sahifasini ochish`}
                            title="Kurs sahifasini ko‘rish"
                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-[#5856D6] transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          {isDeletingThis ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteCourseId(null);
                                  void onDeleteCourse(course.id);
                                }}
                                className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
                              >
                                Tasdiqlash
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCourseId(null)}
                                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Bekor
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCourseId(course.id)}
                              aria-label={`${course.title} kursini o'chirish`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors whitespace-nowrap"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>O‘chirish</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB: YO'NALISHLAR BOSHQARUVI */}
          {activeTab === 'categories' && (
            <section className="space-y-6" aria-labelledby="admin-categories-heading">
              <div>
                <h2
                  id="admin-categories-heading"
                  className="font-display text-xl font-bold text-[#0F172A]"
                >
                  Yo‘nalishlar boshqaruvi
                </h2>
                <p className="text-xs text-[#64748B]">
                  Sayt menyusi, kurslar filtri va kurs qo‘shish formasidagi yo‘nalishlarni qo‘shing yoki o‘zgartiring
                </p>
              </div>

              {/* Add / Edit Category Form */}
              <form
                onSubmit={handleCategorySubmit}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        {editingCategoryId ? 'Yo‘nalishni tahrirlash' : 'Yangi yo‘nalish qo‘shish'}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {editingCategoryId
                          ? 'Nom o‘zgartirilganda ushbu yo‘nalishdagi barcha kurslar ham yangilanadi'
                          : 'Yangi yo‘nalish darhol sayt menyusi va filtrlariga qo‘shiladi'}
                      </p>
                    </div>
                  </div>
                  {editingCategoryId && (
                    <button
                      type="button"
                      onClick={resetCategoryForm}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Bekor qilish
                    </button>
                  )}
                </div>

                {catError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                  >
                    {catError}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="cat-name-uz"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Yo‘nalish nomi (O‘zbekcha) *
                    </label>
                    <input
                      id="cat-name-uz"
                      type="text"
                      required
                      value={catNameUz}
                      onChange={(e) => setCatNameUz(e.target.value)}
                      placeholder="Masalan: WorldSkills milliy eksperti"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor="cat-name-ru"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Yo‘nalish nomi (Ruscha, ixtiyoriy)
                    </label>
                    <input
                      id="cat-name-ru"
                      type="text"
                      value={catNameRu}
                      onChange={(e) => setCatNameRu(e.target.value)}
                      placeholder="Masalan: Национальный эксперт"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-end gap-2">
                    <div className="w-20 shrink-0">
                      <label
                        htmlFor="cat-order"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Tartib
                      </label>
                      <input
                        id="cat-order"
                        type="number"
                        min={1}
                        max={1000}
                        value={catOrder}
                        onChange={(e) => setCatOrder(Number(e.target.value) || 1)}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSavingCategory}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#5856D6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {isSavingCategory ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : editingCategoryId ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{editingCategoryId ? 'Saqlash' : 'Qo‘shish'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Categories List */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                <div className="divide-y divide-slate-100">
                  {categories.map((cat, idx) => {
                    const linkedCoursesCount = state.courses.filter(
                      (c) => c.category.toLowerCase() === cat.nameUz.toLowerCase()
                    ).length;
                    const isDeletingCat = confirmDeleteCategoryId === cat.id;
                    const cannotDelete = categories.length <= 1 || linkedCoursesCount > 0;
                    const deleteBlockReason =
                      categories.length <= 1
                        ? 'Kamida bitta yo‘nalish qolishi kerak'
                        : `${linkedCoursesCount} ta kurs biriktirilgan`;

                    return (
                      <div
                        key={cat.id}
                        className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex items-center gap-4">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 font-mono text-xs font-bold text-[#5856D6] tabular-nums">
                            {String(cat.order || idx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <div className="font-display text-base font-bold text-[#0F172A] truncate">
                              {cat.nameUz}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                              {cat.nameRu && cat.nameRu !== cat.nameUz && (
                                <>
                                  <span>RU: {cat.nameRu}</span>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              <span className="tabular-nums">
                                {linkedCoursesCount} ta kurs
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditCategoryForm(cat)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tahrirlash</span>
                          </button>

                          {cannotDelete ? (
                            <span className="text-xs text-slate-400 px-2">
                              {deleteBlockReason}
                            </span>
                          ) : isDeletingCat ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteCategoryId(null);
                                  if (editingCategoryId === cat.id) resetCategoryForm();
                                  void onDeleteCategory(cat.id);
                                }}
                                className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap"
                              >
                                Tasdiqlash
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCategoryId(null)}
                                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Bekor
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCategoryId(cat.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>O‘chirish</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: FOYDALANUVCHILAR VA ARIZALAR */}
          {activeTab === 'users' && (
            <div className="space-y-8">
              {/* Direct Enrollment Compact Bar */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#5856D6]/10 text-[#5856D6]">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      Talabani kursga to‘g‘ridan-to‘g‘ri a’zo qilish
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Tanlangan talabaga darhol kurs materiallari va Telegram guruhi ochiladi
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleAssignSubmit}
                  className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end"
                >
                  <div className="md:col-span-5">
                    <label
                      htmlFor="assign-student"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Talaba
                    </label>
                    <select
                      id="assign-student"
                      value={assignUserId}
                      onChange={(e) => setAssignUserId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                      Kurs
                    </label>
                    <select
                      id="assign-course"
                      value={assignCourseId}
                      onChange={(e) => setAssignCourseId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                      className="w-full rounded-xl bg-[#5856D6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap"
                    >
                      A’zo qilish
                    </button>
                  </div>
                </form>

                {assignFeedback && (
                  <div
                    role="status"
                    className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>{assignFeedback}</span>
                  </div>
                )}
              </section>

              {/* Applications Queue */}
              <section className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Kiruvchi arizalar ({filteredApplications.length})
                  </h2>

                  <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
                    {(
                      [
                        { key: 'all', label: 'Barchasi' },
                        { key: 'pending', label: 'Kutilmoqda' },
                        { key: 'approved', label: 'Tasdiqlangan' },
                        { key: 'rejected', label: 'Rad etilgan' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setAppFilter(item.key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          appFilter === item.key
                            ? 'bg-white text-[#0F172A] shadow-sm'
                            : 'text-slate-600 hover:text-[#0F172A]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                  {filteredApplications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-[#64748B]">
                      Tanlangan holat bo‘yicha arizalar topilmadi.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredApplications.map((app) => {
                        const user = state.users.find((u) => u.id === app.userId);
                        const course = state.courses.find((c) => c.id === app.courseId);
                        if (!user || !course) return null;
                        return (
                          <div
                            key={app.id}
                            className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                                <span className="font-display text-sm font-bold text-[#0F172A]">
                                  {user.fullName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{user.contact}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {new Date(app.submittedAt).toLocaleDateString('uz-UZ')}
                                </span>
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
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {app.status === 'pending' && (
                                <>
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 mr-2">
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Kutilmoqda</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onApproveApplication(app.id, app.userId, app.courseId)
                                    }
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
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                  <span>Tasdiqlangan</span>
                                </span>
                              )}
                              {app.status === 'rejected' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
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

              {/* Registered Users Directory */}
              <section className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Ro‘yxatdan o‘tgan foydalanuvchilar ({filteredParticipants.length})
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Foydalanuvchi izlash..."
                        aria-label="Foydalanuvchi izlash"
                        className="w-48 rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                      />
                    </div>

                    <div className="inline-flex rounded-xl bg-slate-100 p-1">
                      {(
                        [
                          { key: 'all', label: 'Barchasi' },
                          { key: 'student', label: 'Talabalar' },
                          { key: 'admin', label: 'Adminlar' },
                        ] as const
                      ).map((r) => (
                        <button
                          key={r.key}
                          type="button"
                          onClick={() => setUserRoleFilter(r.key)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                            userRoleFilter === r.key
                              ? 'bg-white text-[#0F172A] shadow-sm'
                              : 'text-slate-600 hover:text-[#0F172A]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredParticipants.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-[#64748B]">
                    Mos keluvchi foydalanuvchi topilmadi.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredParticipants.map((student) => {
                      const studentEnrollments = state.enrollments
                        .filter((e) => e.userId === student.id)
                        .map((e) => state.courses.find((c) => c.id === e.courseId))
                        .filter((c): c is Course => Boolean(c));

                      return (
                        <div
                          key={student.id}
                          className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-base font-bold text-[#0F172A]">
                                    {student.fullName}
                                  </span>
                                  {student.role === 'admin' && (
                                    <span className="text-xs font-semibold text-[#5856D6]">
                                      · Admin
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 text-xs text-[#64748B] truncate">
                                  {student.contact}
                                </div>
                              </div>
                              <span className="text-xs font-semibold text-[#5856D6] tabular-nums shrink-0">
                                {studentEnrollments.length} ta kurs
                              </span>
                            </div>

                            {(student.birthYear ||
                              student.region ||
                              student.profession ||
                              student.organization ||
                              student.additionalInfo) && (
                              <div className="mt-3 space-y-1 text-xs text-slate-600">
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
                                {student.profession && <div>Yo‘nalish: {student.profession}</div>}
                                {student.organization && (
                                  <div>Muassasa: {student.organization}</div>
                                )}
                                {student.additionalInfo && (
                                  <div className="text-slate-500">Izoh: {student.additionalInfo}</div>
                                )}
                              </div>
                            )}

                            <div className="mt-4 border-t border-slate-100 pt-3">
                              {studentEnrollments.length === 0 ? (
                                <p className="text-xs text-[#64748B]">Biriktirilgan kurslar yo‘q</p>
                              ) : (
                                <ul className="space-y-1.5">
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
                                        onClick={() =>
                                          onRemoveUserFromCourse(student.id, course.id)
                                        }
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

                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                            {student.role === 'student' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCertUserId(student.id);
                                  setShowCertForm(true);
                                  setActiveTab('certificates');
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                              >
                                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Sertifikat yuklash</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onToggleAdmin(student, student.role !== 'admin')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                            >
                              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {student.role === 'admin' ? 'Adminlikni olish' : 'Admin qilish'}
                              </span>
                            </button>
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
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    Sertifikatlar boshqaruvi
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Berilgan sertifikatlarni boshqaring yoki talaba uchun yangi sertifikat yuklang
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={certSearch}
                      onChange={(e) => setCertSearch(e.target.value)}
                      placeholder="Raqam yoki talaba..."
                      aria-label="Sertifikat izlash"
                      className="w-48 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#5856D6] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCertForm((prev) => !prev)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>{showCertForm ? 'Formani yopish' : 'Sertifikat yuklash'}</span>
                  </button>
                </div>
              </div>

              {certFeedback && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>{certFeedback}</span>
                </div>
              )}

              {/* Upload Certificate Box */}
              {showCertForm && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        Talaba uchun yangi sertifikat
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Fayl yuklamasangiz, talaba kabinetiga rasmiy raqamli sertifikat yuboriladi
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCertForm(false)}
                      aria-label="Sertifikat formasini yopish"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>

                  {certError && (
                    <div
                      role="alert"
                      className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                    >
                      {certError}
                    </div>
                  )}

                  <form
                    onSubmit={handleCertSubmit}
                    className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2"
                  >
                    <div>
                      <label htmlFor="cert-student" className="block text-xs font-semibold text-slate-700">
                        Talaba *
                      </label>
                      <select
                        id="cert-student"
                        value={certUserId}
                        onChange={(e) => setCertUserId(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                        Kurs *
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="cert-file" className="block text-xs font-semibold text-slate-700">
                        Sertifikat fayli (PDF yoki Rasm)
                      </label>
                      <input
                        id="cert-file"
                        type="file"
                        accept=".pdf,image/*"
                        onChange={handleCertFileChange}
                        className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#5856D6] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#4F46E5]"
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
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-mono text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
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
                        placeholder="Masalan: Yakuniy imtihondan muvaffaqiyatli o‘tgani uchun"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#5856D6] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-2 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => setShowCertForm(false)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        Bekor qilish
                      </button>
                      <button
                        type="submit"
                        disabled={isCertSubmitting}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        <span>{isCertSubmitting ? 'Yuklanmoqda...' : 'Sertifikatni yuklash'}</span>
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* Issued Certificates List */}
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                {filteredCertificates.length === 0 ? (
                  <div className="p-10 text-center">
                    <p className="text-sm font-medium text-[#0F172A]">
                      {state.certificates.length === 0
                        ? 'Hozircha yuklangan sertifikatlar yo‘q'
                        : 'Sertifikat topilmadi'}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Talaba uchun sertifikat berish uchun yuqoridagi «Sertifikat yuklash» tugmasini
                      bosing.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredCertificates.map((cert) => {
                      const user = state.users.find((u) => u.id === cert.userId);
                      const course = state.courses.find((c) => c.id === cert.courseId);
                      return (
                        <div
                          key={cert.id}
                          className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                              <span className="font-mono font-semibold text-[#5856D6]">
                                {cert.certificateNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {new Date(cert.issuedAt).toLocaleDateString('uz-UZ')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{cert.fileName}</span>
                            </div>
                            <div className="mt-1 font-display text-base font-bold text-[#0F172A]">
                              {cert.title}
                            </div>
                            <div className="mt-0.5 text-xs text-[#64748B]">
                              Talaba:{' '}
                              <span className="font-semibold text-[#0F172A]">
                                {user?.fullName ?? cert.studentName ?? 'Noma’lum'}
                              </span>
                              {course ? ` · ${course.title}` : ''}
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
            </div>
          )}
        </div>
      </div>

      {/* Focused Quick Cover Picker Modal for Existing Courses */}
      {coverModalCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1026]/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cover-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSavingCover) {
              setCoverModalCourse(null);
            }
          }}
        >
          <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
              <div>
                <h2 id="cover-modal-title" className="font-display text-lg font-bold text-[#0F172A]">
                  Kurs muqovasini o‘zgartirish
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {coverModalCourse.skillCode} · {coverModalCourse.title}
                </p>
              </div>
              <button
                type="button"
                disabled={isSavingCover}
                onClick={() => setCoverModalCourse(null)}
                aria-label="Muqova oynasini yopish"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleQuickCoverSave} className="p-6">
              {coverError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                >
                  {coverError}
                </div>
              )}

              <CourseCoverPicker
                value={coverDraft}
                courseTitle={coverModalCourse.title}
                skillCode={coverModalCourse.skillCode}
                courseKey={coverModalCourse.id}
                onChange={(nextThumb) => {
                  setCoverError(null);
                  setCoverDraft(nextThumb);
                }}
                onUploadCoverFile={onUploadCourseCoverFile}
              />

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={isSavingCover}
                  onClick={() => setCoverModalCourse(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={isSavingCover}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5856D6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#4F46E5] disabled:opacity-60 transition-colors"
                >
                  {isSavingCover && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{isSavingCover ? 'Saqlanmoqda...' : 'Muqovani saqlash'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
