import type {
  AcademyState,
  ApplicationStatus,
  Certificate,
  Course,
  CourseCategory,
  CourseMaterial,
  Language,
  StudentReview,
  SyllabusModule,
  User,
} from '../types/academy';

export function filterCourses(
  courses: Course[],
  category: CourseCategory | 'all',
  searchQuery: string
): Course[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return courses.filter((course) => {
    const matchesCategory = category === 'all' || course.category === category;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      course.title,
      course.skillCode,
      course.category,
      course.instructor,
      course.shortDescription,
      ...course.targetSkills,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function formatPriceUZS(price: number, lang: Language = 'uz'): string {
  if (price <= 0) {
    return lang === 'uz' ? 'Bepul' : 'Бесплатно';
  }
  const formatted = Math.round(price)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} ${lang === 'uz' ? "so'm" : 'сум'}`;
}

export function isUserEnrolled(
  enrollments: AcademyState['enrollments'],
  userId: string | null | undefined,
  courseId: string
): boolean {
  if (!userId) return false;
  return enrollments.some((e) => e.userId === userId && e.courseId === courseId);
}

export function getUserApplicationStatus(
  applications: AcademyState['applications'],
  userId: string | null | undefined,
  courseId: string
): ApplicationStatus | null {
  if (!userId) return null;
  const matching = applications.filter(
    (a) => a.userId === userId && a.courseId === courseId
  );
  if (matching.length === 0) return null;
  // Return most recent status
  const sorted = [...matching].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
  return sorted[0].status;
}

export function authenticateUser(
  users: User[],
  login: string,
  password: string
): { user: User | null; error?: string } {
  const cleanLogin = login.trim().toLowerCase();
  const cleanPass = password.trim();
  if (!cleanLogin || !cleanPass) {
    return { user: null, error: "Login va parolni kiriting." };
  }
  const found = users.find(
    (u) => (u.login ?? '').toLowerCase() === cleanLogin && u.password === cleanPass
  );
  if (!found) {
    return { user: null, error: "Login yoki parol noto'g'ri." };
  }
  return { user: found };
}

export interface RegisterPayload {
  fullName: string;
  phone: string;
  email: string;
  birthYear?: string;
  region?: string;
  profession?: string;
  organization?: string;
  additionalInfo?: string;
  login: string;
  password: string;
}

export function registerStudent(
  state: AcademyState,
  payload: RegisterPayload,
  nowIso: string = new Date().toISOString()
): { state: AcademyState; user?: User; error?: string } {
  const fullName = payload.fullName.trim();
  const phone = payload.phone.trim();
  const email = payload.email.trim();
  const birthYear = (payload.birthYear ?? '').trim();
  const region = (payload.region ?? '').trim();
  const profession = (payload.profession ?? '').trim();
  const organization = (payload.organization ?? '').trim();
  const additionalInfo = (payload.additionalInfo ?? '').trim();
  const login = payload.login.trim();
  const password = payload.password.trim();

  if (fullName.length < 2) {
    return { state, error: "F.I.Sh ni to'liq kiriting." };
  }
  if (phone.length < 7) {
    return { state, error: "Telefon raqamingizni to'g'ri kiriting." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { state, error: "Email manzilingizni to'g'ri kiriting." };
  }
  if (birthYear && !/^(19|20)\d{2}$/.test(birthYear)) {
    return { state, error: "Tug'ilgan yilni 4 xonali ko'rinishda kiriting (masalan: 2002)." };
  }
  if (login.length < 3) {
    return { state, error: "Login kamida 3 ta belgidan iborat bo'lishi kerak." };
  }
  if (password.length < 3) {
    return { state, error: "Parol kamida 3 ta belgidan iborat bo'lishi kerak." };
  }
  const exists = state.users.some(
    (u) => (u.login ?? '').toLowerCase() === login.toLowerCase()
  );
  if (exists) {
    return { state, error: "Bu login band. Boshqa login tanlang." };
  }

  const newUser: User = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName,
    contact: `${phone} · ${email}`,
    phone,
    email,
    birthYear: birthYear || undefined,
    region: region || undefined,
    profession: profession || undefined,
    organization: organization || undefined,
    additionalInfo: additionalInfo || undefined,
    login,
    password,
    role: 'student',
    createdAt: nowIso,
  };

  return {
    user: newUser,
    state: {
      ...state,
      users: [...state.users, newUser],
      currentUserId: newUser.id,
    },
  };
}

export interface UpdateProfilePayload {
  fullName: string;
  phone: string;
  email: string;
  birthYear?: string;
  region?: string;
  profession?: string;
  organization?: string;
  additionalInfo?: string;
}

export function updateUserProfile(
  state: AcademyState,
  userId: string,
  payload: UpdateProfilePayload
): { state: AcademyState; user?: User; error?: string } {
  const existing = state.users.find((u) => u.id === userId);
  if (!existing) {
    return { state, error: 'Foydalanuvchi topilmadi.' };
  }

  const fullName = payload.fullName.trim();
  const phone = payload.phone.trim();
  const email = payload.email.trim();
  const birthYear = (payload.birthYear ?? '').trim();
  const region = (payload.region ?? '').trim();
  const profession = (payload.profession ?? '').trim();
  const organization = (payload.organization ?? '').trim();
  const additionalInfo = (payload.additionalInfo ?? '').trim();

  if (fullName.length < 2) {
    return { state, error: "F.I.Sh ni to'liq kiriting." };
  }
  if (phone.length < 7) {
    return { state, error: "Telefon raqamingizni to'g'ri kiriting." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { state, error: "Email manzilingizni to'g'ri kiriting." };
  }
  if (birthYear && !/^(19|20)\d{2}$/.test(birthYear)) {
    return { state, error: "Tug'ilgan yilni 4 xonali ko'rinishda kiriting (masalan: 2002)." };
  }

  const updatedUser: User = {
    ...existing,
    fullName,
    contact: `${phone} · ${email}`,
    phone,
    email,
    birthYear: birthYear || undefined,
    region: region || undefined,
    profession: profession || undefined,
    organization: organization || undefined,
    additionalInfo: additionalInfo || undefined,
  };

  return {
    user: updatedUser,
    state: {
      ...state,
      users: state.users.map((u) => (u.id === userId ? updatedUser : u)),
      reviews: state.reviews.map((r) =>
        r.userId === userId ? { ...r, authorName: fullName } : r
      ),
    },
  };
}

export function submitApplication(
  state: AcademyState,
  userId: string,
  courseId: string,
  nowIso: string = new Date().toISOString()
): { state: AcademyState; created: boolean; reason?: 'already_enrolled' | 'already_pending' } {
  if (isUserEnrolled(state.enrollments, userId, courseId)) {
    return { state, created: false, reason: 'already_enrolled' };
  }
  const existingPending = state.applications.some(
    (a) => a.userId === userId && a.courseId === courseId && a.status === 'pending'
  );
  if (existingPending) {
    return { state, created: false, reason: 'already_pending' };
  }

  const newApp = {
    id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    courseId,
    status: 'pending' as const,
    submittedAt: nowIso,
  };

  return {
    created: true,
    state: {
      ...state,
      applications: [newApp, ...state.applications],
    },
  };
}

export function approveApplication(
  state: AcademyState,
  applicationId: string,
  nowIso: string = new Date().toISOString()
): AcademyState {
  const target = state.applications.find((a) => a.id === applicationId);
  if (!target) return state;

  const updatedApps = state.applications.map((a) =>
    a.id === applicationId ? { ...a, status: 'approved' as const, reviewedAt: nowIso } : a
  );

  const alreadyEnrolled = isUserEnrolled(
    state.enrollments,
    target.userId,
    target.courseId
  );

  const nextEnrollments = alreadyEnrolled
    ? state.enrollments
    : [
        {
          id: `enr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          userId: target.userId,
          courseId: target.courseId,
          enrolledAt: nowIso,
          source: 'application' as const,
        },
        ...state.enrollments,
      ];

  const nextCourses = alreadyEnrolled
    ? state.courses
    : state.courses.map((c) =>
        c.id === target.courseId ? { ...c, studentsCount: c.studentsCount + 1 } : c
      );

  return {
    ...state,
    applications: updatedApps,
    enrollments: nextEnrollments,
    courses: nextCourses,
  };
}

export function rejectApplication(
  state: AcademyState,
  applicationId: string,
  nowIso: string = new Date().toISOString()
): AcademyState {
  return {
    ...state,
    applications: state.applications.map((a) =>
      a.id === applicationId ? { ...a, status: 'rejected' as const, reviewedAt: nowIso } : a
    ),
  };
}

export function assignUserToCourse(
  state: AcademyState,
  userId: string,
  courseId: string,
  nowIso: string = new Date().toISOString()
): { state: AcademyState; assigned: boolean } {
  const userExists = state.users.some((u) => u.id === userId);
  const courseExists = state.courses.some((c) => c.id === courseId);
  if (!userExists || !courseExists) {
    return { state, assigned: false };
  }

  const alreadyEnrolled = isUserEnrolled(state.enrollments, userId, courseId);

  const updatedApps = state.applications.map((a) =>
    a.userId === userId && a.courseId === courseId && a.status === 'pending'
      ? { ...a, status: 'approved' as const, reviewedAt: nowIso }
      : a
  );

  if (alreadyEnrolled) {
    return {
      assigned: false,
      state: {
        ...state,
        applications: updatedApps,
      },
    };
  }

  return {
    assigned: true,
    state: {
      ...state,
      applications: updatedApps,
      enrollments: [
        {
          id: `enr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          userId,
          courseId,
          enrolledAt: nowIso,
          source: 'admin_assigned',
        },
        ...state.enrollments,
      ],
      courses: state.courses.map((c) =>
        c.id === courseId ? { ...c, studentsCount: c.studentsCount + 1 } : c
      ),
    },
  };
}

export function removeUserFromCourse(
  state: AcademyState,
  userId: string,
  courseId: string
): AcademyState {
  const existed = isUserEnrolled(state.enrollments, userId, courseId);
  if (!existed) return state;
  return {
    ...state,
    enrollments: state.enrollments.filter(
      (e) => !(e.userId === userId && e.courseId === courseId)
    ),
    courses: state.courses.map((c) =>
      c.id === courseId ? { ...c, studentsCount: Math.max(0, c.studentsCount - 1) } : c
    ),
  };
}

export interface CourseInput {
  title: string;
  skillCode: string;
  category: CourseCategory;
  instructor: string;
  instructorTitle: string;
  duration: string;
  price: number;
  thumbnail: string;
  shortDescription: string;
  worldSkillsOverview: string;
  targetSkills: string[];
  syllabus: SyllabusModule[];
  materials: CourseMaterial[];
  telegramLink: string;
}

export function createCourse(
  state: AcademyState,
  input: CourseInput,
  nowIso: string = new Date().toISOString()
): { state: AcademyState; course?: Course; error?: string } {
  if (!input.title.trim()) {
    return { state, error: 'Kurs nomini kiriting.' };
  }
  if (!input.telegramLink.trim()) {
    return { state, error: 'Maxfiy Telegram guruh havolasini kiriting.' };
  }

  const newCourse: Course = {
    id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: input.title.trim(),
    skillCode: input.skillCode.trim() || 'WSOS-NEW',
    category: input.category,
    instructor: input.instructor.trim() || 'WorldSkills Eksperti',
    instructorTitle: input.instructorTitle.trim() || 'Sertifikatlangan Ekspert',
    rating: 5.0,
    studentsCount: 0,
    duration: input.duration.trim() || '8 hafta',
    price: Math.max(0, Number(input.price) || 0),
    thumbnail: input.thumbnail.trim() || 'svg:default',
    shortDescription: input.shortDescription.trim(),
    worldSkillsOverview: input.worldSkillsOverview.trim() || input.shortDescription.trim(),
    targetSkills: input.targetSkills.filter(Boolean),
    syllabus: input.syllabus,
    materials: input.materials,
    telegramLink: input.telegramLink.trim(),
    createdAt: nowIso,
  };

  return {
    course: newCourse,
    state: {
      ...state,
      courses: [newCourse, ...state.courses],
    },
  };
}

export function updateCourse(
  state: AcademyState,
  courseId: string,
  input: CourseInput
): { state: AcademyState; error?: string } {
  if (!input.title.trim()) {
    return { state, error: 'Kurs nomini kiriting.' };
  }
  if (!input.telegramLink.trim()) {
    return { state, error: 'Maxfiy Telegram guruh havolasini kiriting.' };
  }

  return {
    state: {
      ...state,
      courses: state.courses.map((c) =>
        c.id === courseId
          ? {
              ...c,
              title: input.title.trim(),
              skillCode: input.skillCode.trim() || c.skillCode,
              category: input.category,
              instructor: input.instructor.trim() || c.instructor,
              instructorTitle: input.instructorTitle.trim() || c.instructorTitle,
              duration: input.duration.trim() || c.duration,
              price: Math.max(0, Number(input.price) || 0),
              thumbnail: input.thumbnail.trim() || c.thumbnail,
              shortDescription: input.shortDescription.trim(),
              worldSkillsOverview:
                input.worldSkillsOverview.trim() || input.shortDescription.trim(),
              targetSkills: input.targetSkills.filter(Boolean),
              syllabus: input.syllabus,
              materials: input.materials,
              telegramLink: input.telegramLink.trim(),
            }
          : c
      ),
    },
  };
}

export function deleteCourse(state: AcademyState, courseId: string): AcademyState {
  return {
    ...state,
    courses: state.courses.filter((c) => c.id !== courseId),
    applications: state.applications.filter((a) => a.courseId !== courseId),
    enrollments: state.enrollments.filter((e) => e.courseId !== courseId),
  };
}

export interface ReviewInput {
  courseTitle: string;
  rating: number;
  comment: string;
}

export function submitReview(
  state: AcademyState,
  userId: string | null | undefined,
  input: ReviewInput,
  nowIso: string = new Date().toISOString()
): { state: AcademyState; review?: StudentReview; error?: string } {
  if (!userId) {
    return { state, error: "Fikr qoldirish uchun ro'yxatdan o'ting yoki tizimga kiring." };
  }
  const user = state.users.find((u) => u.id === userId);
  if (!user) {
    return { state, error: "Foydalanuvchi topilmadi. Qaytadan kiring." };
  }

  const cleanComment = input.comment.trim();
  if (cleanComment.length < 5) {
    return { state, error: "Fikr matni kamida 5 ta belgidan iborat bo'lishi kerak." };
  }

  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const courseTitle =
    input.courseTitle.trim() ||
    state.courses[0]?.title ||
    "WorldSkills milliy ekspertlik asoslari Farg'ona";

  const review: StudentReview = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    authorName: user.fullName,
    courseTitle,
    rating,
    comment: cleanComment,
    createdAt: nowIso,
  };

  return {
    review,
    state: {
      ...state,
      reviews: [review, ...state.reviews],
    },
  };
}

export function deleteReview(
  state: AcademyState,
  reviewId: string,
  actorUserId: string | null | undefined
): AcademyState {
  if (!actorUserId) return state;
  const actor = state.users.find((u) => u.id === actorUserId);
  const target = state.reviews.find((r) => r.id === reviewId);
  if (!actor || !target) return state;
  if (actor.role !== 'admin' && target.userId !== actor.id) return state;

  return {
    ...state,
    reviews: state.reviews.filter((r) => r.id !== reviewId),
  };
}

export interface UploadCertificatePayload {
  userId: string;
  courseId: string;
  title: string;
  certificateNumber: string;
  issuedAt: string;
  fileName: string;
  fileType: Certificate['fileType'];
  fileDataUrl: string;
  note?: string;
}

export function uploadCertificate(
  state: AcademyState,
  payload: UploadCertificatePayload,
  nowIso: string = new Date().toISOString()
): { state: AcademyState; certificate?: Certificate; error?: string } {
  const student = state.users.find((u) => u.id === payload.userId && u.role === 'student');
  if (!student) {
    return { state, error: 'Talaba topilmadi.' };
  }
  const course = state.courses.find((c) => c.id === payload.courseId);
  if (!course) {
    return { state, error: 'Kurs topilmadi.' };
  }

  const title = payload.title.trim();
  const certificateNumber = payload.certificateNumber.trim();
  const issuedAt = payload.issuedAt.trim();
  const fileDataUrl = payload.fileDataUrl.trim();
  const fileName = payload.fileName.trim() || `${certificateNumber || 'sertifikat'}.pdf`;

  if (title.length < 3) {
    return { state, error: 'Sertifikat nomini kiriting.' };
  }
  if (certificateNumber.length < 2) {
    return { state, error: 'Sertifikat raqamini kiriting.' };
  }
  if (!issuedAt) {
    return { state, error: 'Berilgan sanani tanlang.' };
  }
  if (!fileDataUrl) {
    return { state, error: 'Sertifikat faylini yuklang yoki hujjat havolasini kiriting.' };
  }

  const certificate: Certificate = {
    id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: student.id,
    courseId: course.id,
    title,
    certificateNumber,
    issuedAt,
    fileName,
    fileType: payload.fileType,
    fileDataUrl,
    note: payload.note?.trim() || undefined,
    uploadedAt: nowIso,
  };

  return {
    certificate,
    state: {
      ...state,
      certificates: [certificate, ...state.certificates],
    },
  };
}

export function deleteCertificate(state: AcademyState, certificateId: string): AcademyState {
  return {
    ...state,
    certificates: state.certificates.filter((c) => c.id !== certificateId),
  };
}

export function isProfileIncomplete(user: User): boolean {
  return (
    !(user.birthYear ?? '').trim() ||
    !(user.region ?? '').trim() ||
    !(user.profession ?? '').trim() ||
    !(user.organization ?? '').trim()
  );
}

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  requiresCurrentPassword: boolean;
}

export function validatePasswordChange(input: PasswordChangeInput): string | null {
  if (input.requiresCurrentPassword && !input.currentPassword) {
    return 'Joriy parolni kiriting.';
  }
  if (input.newPassword.length < 6) {
    return "Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak.";
  }
  if (input.newPassword !== input.confirmPassword) {
    return 'Yangi parol va tasdiqlash paroli mos kelmadi.';
  }
  if (input.requiresCurrentPassword && input.currentPassword === input.newPassword) {
    return 'Yangi parol joriy paroldan farq qilishi kerak.';
  }
  return null;
}

const ALLOWED_SVG_COVERS = new Set([
  'svg:default',
  'svg:3d-game-art',
  'svg:cyber-security',
  'svg:hospitality',
]);

const RASTER_DATA_URL_REGEX = /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function validateCourseThumbnail(thumbnail: string): string | null {
  const clean = thumbnail.trim();
  if (clean.length < 2) {
    return 'Kurs muqovasini tanlang yoki rasm havolasini kiriting.';
  }
  if (ALLOWED_SVG_COVERS.has(clean)) {
    return null;
  }
  if (clean.startsWith('data:')) {
    if (clean.length > 180000) {
      return "Yuklangan rasm hajmi juda katta. Kichikroq rasm tanlang yoki URL kiriting.";
    }
    if (RASTER_DATA_URL_REGEX.test(clean)) {
      return null;
    }
    return 'Faqat JPG, PNG yoki WEBP rasm formatini yuklash mumkin.';
  }
  if (clean.length > 500) {
    return "Muqova havolasi 500 ta belgidan oshmasligi kerak. Fayl yuklang yoki qisqaroq havola kiriting.";
  }
  if (/^\/[a-zA-Z0-9_./-]+$/.test(clean)) {
    return null;
  }
  if (/^https?:\/\/[^\s]+$/i.test(clean)) {
    return null;
  }
  return "To'g'ri rasm havolasini (https://...) kiriting yoki tayyor muqovadan tanlang.";
}

export interface CategoryInput {
  nameUz: string;
  nameRu?: string;
  order?: number;
}

export function validateCategoryInput(
  input: CategoryInput,
  existingCategories: Array<{ id: string; nameUz: string }>,
  editingId: string | null = null
): { nameUz: string; nameRu: string; order: number; error?: string } {
  const nameUz = input.nameUz.trim();
  const nameRu = (input.nameRu ?? '').trim() || nameUz;
  const order = Math.max(0, Math.min(10000, Math.round(Number(input.order) || 1)));

  if (nameUz.length < 2 || nameUz.length > 100) {
    return {
      nameUz,
      nameRu,
      order,
      error: "Yo'nalish nomi kamida 2 ta belgidan iborat bo'lishi kerak (maks. 100 ta).",
    };
  }
  if (['all', 'barchasi', 'все'].includes(nameUz.toLowerCase())) {
    return {
      nameUz,
      nameRu,
      order,
      error: "Bu nom tizim filtri uchun ajratilgan. Boshqa nom kiriting.",
    };
  }
  if (nameRu.length < 2 || nameRu.length > 100) {
    return {
      nameUz,
      nameRu,
      order,
      error: "Ruscha yo'nalish nomi 2 dan 100 belgigacha bo'lishi kerak.",
    };
  }
  const duplicate = existingCategories.some(
    (c) => c.id !== editingId && c.nameUz.trim().toLowerCase() === nameUz.toLowerCase()
  );
  if (duplicate) {
    return {
      nameUz,
      nameRu,
      order,
      error: "Bu nomdagi yo'nalish allaqachon mavjud.",
    };
  }
  return { nameUz, nameRu, order };
}


