import type {
  AcademyState,
  CategoryItem,
  Certificate,
  Course,
  Enrollment,
  EnrollmentApplication,
  StudentReview,
  User,
} from '../types/academy';

export const SEED_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-ws-milliy-eksperti',
    nameUz: 'WorldSkills milliy eksperti',
    nameRu: 'Национальный эксперт WorldSkills',
    order: 1,
    createdAt: '2026-10-01T10:00:00Z',
  },
];

export const SEED_COURSES: Course[] = [
  {
    id: 'course-national-expert-fergana',
    title: "WorldSkills milliy ekspertlik asoslari Farg'ona",
    skillCode: 'WSUZ-EXP',
    category: 'WorldSkills milliy eksperti',
    instructor: 'Dadaxon Hushmurodov',
    instructorTitle: 'WorldSkills Uzbekistan Texnik Delegati',
    rating: 5.0,
    studentsCount: 42,
    duration: '6 hafta',
    price: 2000000,
    thumbnail: 'svg:default',
    shortDescription:
      "Kurslar WorldSkills Uzbekistan texnik delegati Dadaxon Hushmurodovning o'zlari tomonidan olib boriladi. Real musobaqa topshiriqlari va amaliy modullar asosida milliy ekspertlarni tayyorlash dasturi.",
    worldSkillsOverview:
      "Ushbu maxsus o'quv kursi Farg'ona viloyati mutaxassislari va ta'lim ustalari uchun mo'ljallangan bo'lib, WorldSkills Occupational Standards (WSOS), musobaqa test loyihalarini tuzish, CIS tizimida ob'ektiv baholash hamda milliy ekspert sifatida faoliyat yuritish metodologiyasini qamrab oladi. Kursni muvaffaqiyatli yakunlagan ishtirokchilarga kurs oxirida rasmiy sertifikat topshiriladi.",
    targetSkills: [
      'WorldSkills Occupational Standards (WSOS) tuzilmasini tahlil qilish',
      'Real musobaqa topshiriqlari (Test Project) va amaliy modullarni tuzish',
      'CIS tizimida Measurement va Judgement baholash mezonlarini qo‘llash',
      'Farg‘ona hududiy va milliy chempionatlarda ekspertlik boshqaruvi',
    ],
    syllabus: [
      {
        id: 'nef-1',
        title: '1-modul: WorldSkills standartlari va milliy ekspertlik asoslari',
        duration: '2 hafta',
        summary:
          "WorldSkills xalqaro nizomi, WSOS spetsifikatsiyalari, ekspertning huquq va majburiyatlari hamda Farg'ona musobaqalariga tayyorgarlik.",
      },
      {
        id: 'nef-2',
        title: '2-modul: Real musobaqa topshiriqlari va CIS baholash tizimi',
        duration: '2 hafta',
        summary:
          'Amaliy modullarni loyihalash, Measurement va Judgement mezonlarini yozish hamda CIS tizimida ballarni hisoblash.',
      },
      {
        id: 'nef-3',
        title: '3-modul: Amaliy simulyatsiya va kurs oxirida sertifikat himoyasi',
        duration: '2 hafta',
        summary:
          "Real musobaqa sharoitida hakamlik amaliyoti, yakuniy test loyihasi himoyasi va rasmiy sertifikat olish bosqichi.",
      },
    ],
    materials: [
      {
        id: 'mat-nef-1',
        title: "1-dars: WorldSkills Uzbekistan milliy ekspertlik reglamenti (Dadaxon Hushmurodov)",
        type: 'video',
        durationOrSize: '48 daqiqa',
        url: 'https://academy.worldskills.uz/videos/fergana-expert-1',
        description:
          "Texnik delegat Dadaxon Hushmurodov tomonidan milliy ekspertlik standartlari va musobaqa tashkiliy jarayonlari tahlili.",
      },
      {
        id: 'mat-nef-2',
        title: '2-dars: Real musobaqa topshiriqlari va CIS baholash mezonlari',
        type: 'video',
        durationOrSize: '56 daqiqa',
        url: 'https://academy.worldskills.uz/videos/fergana-expert-2',
        description:
          "Amaliy modullar bo'yicha ball taqsimoti, Measurement hamda Judgement mezonlarini tuzish amaliyoti.",
      },
      {
        id: 'mat-nef-3',
        title: "Farg'ona Milliy Ekspertlik Qo‘llanmasi va Baholash Jadvali (PDF)",
        type: 'pdf',
        durationOrSize: '3.6 MB PDF',
        url: 'https://academy.worldskills.uz/docs/wsuz-fergana-expert-guide.pdf',
        description:
          "To'liq WSOS metodologiyasi, namuna test loyihasi va baholash rubrikasi hujjati.",
      },
    ],
    telegramLink: 'https://t.me/+WSFerganaExperts2026',
    createdAt: '2026-10-01T10:00:00Z',
  },
];

export const SEED_USERS: User[] = [
  {
    id: 'user-admin',
    fullName: 'Alisher Mirzayev',
    contact: 'admin@worldskills.uz',
    login: 'admin',
    password: '123',
    role: 'admin',
    createdAt: '2026-09-01T09:00:00Z',
  },
  {
    id: 'user-aziza',
    fullName: 'Aziza Karimova',
    contact: '+998 90 123 45 67 · aziza@example.uz',
    phone: '+998 90 123 45 67',
    email: 'aziza@example.uz',
    birthYear: '2001',
    region: 'Farg‘ona viloyati',
    profession: 'Milliy ekspertlik asoslari',
    organization: 'Farg‘ona Politexnika Instituti',
    login: 'aziza',
    password: '123',
    role: 'student',
    createdAt: '2026-09-15T11:30:00Z',
  },
  {
    id: 'user-jasur',
    fullName: 'Jasur Toshmatov',
    contact: '+998 91 456 78 90 · jasur.toshmatov@mail.uz',
    phone: '+998 91 456 78 90',
    email: 'jasur.toshmatov@mail.uz',
    birthYear: '2002',
    region: 'Toshkent shahri',
    profession: 'Veb texnologiyalar (Web Technologies)',
    organization: 'Toshkent Axborot Texnologiyalari Universiteti',
    login: 'jasur',
    password: '123',
    role: 'student',
    createdAt: '2026-09-18T14:20:00Z',
  },
];

export const SEED_APPLICATIONS: EnrollmentApplication[] = [
  {
    id: 'app-1',
    userId: 'user-aziza',
    courseId: 'course-national-expert-fergana',
    status: 'approved',
    submittedAt: '2026-10-02T09:00:00Z',
    reviewedAt: '2026-10-02T11:00:00Z',
  },
  {
    id: 'app-2',
    userId: 'user-jasur',
    courseId: 'course-national-expert-fergana',
    status: 'pending',
    submittedAt: '2026-10-04T10:45:00Z',
  },
];

export const SEED_ENROLLMENTS: Enrollment[] = [
  {
    id: 'enr-1',
    userId: 'user-aziza',
    courseId: 'course-national-expert-fergana',
    enrolledAt: '2026-10-02T11:00:00Z',
    source: 'application',
  },
];

export const SEED_CERTIFICATES: Certificate[] = [];

export const SEED_REVIEWS: StudentReview[] = [];

export const INITIAL_ACADEMY_STATE: AcademyState = {
  courses: SEED_COURSES,
  users: SEED_USERS,
  applications: SEED_APPLICATIONS,
  enrollments: SEED_ENROLLMENTS,
  certificates: SEED_CERTIFICATES,
  reviews: SEED_REVIEWS,
  currentUserId: null,
};
