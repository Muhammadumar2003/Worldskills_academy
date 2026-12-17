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
  {
    id: 'course-samarkand-culinary-unwto',
    title: 'Samarqandda Oshpazlik Kurslari (WorldSkills & UN Tourism)',
    skillCode: 'WSOS-34',
    category: 'WorldSkills milliy eksperti',
    instructor: 'WorldSkills Uzbekistan & UN Tourism',
    instructorTitle: 'Xalqaro turizm akademiyasi — Samarqand kampusi',
    rating: 5.0,
    studentsCount: 0,
    duration: '1–3 oy',
    price: 0,
    thumbnail: 'svg:hospitality',
    shortDescription:
      "WorldSkills Uzbekistan Academy va Samarqand UN Tourism (UNWTO) akademiyasi hamkorligida oshpazlarni WorldSkills metodikasi asosida tayyorlash va malakasini oshirish kurslari. Boshlang‘ich (3 oy), malaka oshirish (1 oy) va chuqurlashtirilgan (2 oy) yo‘nalishlar; kunduzgi va kechki guruhlarda 15 nafargacha tinglovchi.",
    worldSkillsOverview:
      "WorldSkills Uzbekistan Academy hamda Samarqand UN Tourism (UNWTO) akademiyasi hamkorligida oshpazlarni xalqaro standartlar asosida tayyorlash va malakasini oshirish dasturi.\n\nO‘quv yo‘nalishlari va mashg‘ulotlar: Boshlang‘ich kasbiy tayyorlash (3 oy), Malaka oshirish (1 oy) va Chuqurlashtirilgan malaka oshirish (2 oy). Darslar kunduzgi va kechki guruhlarda olib borilib, har bir guruhda atigi 15 nafar tinglovchi qatnashadi.\n\nDastur ustunliklari: WorldSkills xalqaro kasbiy standartlari (WSOS) asosida tayyorgarlik, zamonaviy oshpazlik texnologiyalari, milliy va xalqaro gastronomiya, amaliy mashg‘ulotlar, individual yondashuv, kasbiy kompetensiyalarni mustaqil baholash, sertifikatlash va SkillsPassport olish hamda milliy va xalqaro chempionatlarga tayyorlanish imkoniyati.\n\nMuhim sanalar va manzil: Ro‘yxatdan o‘tish 2026-yil 16-dekabrdan, o‘qish 2027-yil 4-yanvardan boshlanadi. Manzil: Samarqand shahri, Bobur Mirzo ko‘chasi, 3A-uy (mo‘ljal: Universitet xiyoboni, «Ipak yo‘li» turizm va madaniy meros xalqaro universiteti yaqinida, Xalqaro turizm akademiyasi — Samarqand kampusi).\n\nRo‘yxatdan o‘tish: Instagram Direct (https://ig.me/m/worldskillsuzbekistan) orqali «OSHPAZ» so‘zini yuboring yoki bevosita elektron anketani to‘ldiring: https://docs.google.com/forms/d/e/1FAIpQLSceupOeSxKwOpfDfXdwWGGdTAkhvA0obL7oKBr6sYcUQi4OpA/viewform",
    targetSkills: [
      'WorldSkills xalqaro kasbiy standartlari (WSOS) asosida oshpazlik amaliyoti',
      'Zamonaviy oshpazlik texnologiyalari va oshxona jarayonlarini boshqarish',
      'Milliy va xalqaro gastronomiya taomlarini standart asosida tayyorlash',
      'SkillsPassport sertifikatlash va milliy/xalqaro chempionatlarga tayyorgarlik',
    ],
    syllabus: [
      {
        id: 'smk-cook-1',
        title: '1-yo‘nalish: Boshlang‘ich kasbiy tayyorlash',
        duration: '3 oy',
        summary:
          "Kunduzgi va kechki guruhlarda (15 nafargacha) WSOS asoslari, sanitariya-gigiyena me’yorlari, zamonaviy oshpazlik texnologiyalari va milliy gastronomiya amaliyoti.",
      },
      {
        id: 'smk-cook-2',
        title: '2-yo‘nalish: Malaka oshirish kursi',
        duration: '1 oy',
        summary:
          "Amaliyotchi oshpazlar uchun xalqaro gastronomiya texnikalari, individual yondashuv va kasbiy kompetensiyalarni mustaqil baholash bosqichi.",
      },
      {
        id: 'smk-cook-3',
        title: '3-yo‘nalish: Chuqurlashtirilgan malaka oshirish va SkillsPassport',
        duration: '2 oy',
        summary:
          "WorldSkills chempionat modullari bo‘yicha intensiv amaliyot, yakuniy mustaqil baholash, sertifikatlash va SkillsPassport rasmiylashtirish.",
      },
    ],
    materials: [
      {
        id: 'mat-smk-form',
        title: 'Elektron anketa: Samarqand oshpazlik kurslariga ro‘yxatdan o‘tish',
        type: 'pdf',
        durationOrSize: 'Google Forms',
        url: 'https://docs.google.com/forms/d/e/1FAIpQLSceupOeSxKwOpfDfXdwWGGdTAkhvA0obL7oKBr6sYcUQi4OpA/viewform',
        description:
          "2026-yil 16-dekabrdan boshlab qabul uchun rasmiy elektron ariza shakli (o‘qish 2027-yil 4-yanvardan).",
      },
      {
        id: 'mat-smk-ig',
        title: 'Instagram Direct chatbot (@worldskillsuzbekistan — «OSHPAZ»)',
        type: 'criteria',
        durationOrSize: 'Instagram DM',
        url: 'https://ig.me/m/worldskillsuzbekistan',
        description:
          "Instagram Direct orqali OSHPAZ so‘zini yuboring — chatbot avtomatik tarzda ma’lumot va elektron anketani taqdim etadi.",
      },
    ],
    telegramLink:
      'https://docs.google.com/forms/d/e/1FAIpQLSceupOeSxKwOpfDfXdwWGGdTAkhvA0obL7oKBr6sYcUQi4OpA/viewform',
    createdAt: '2026-12-16T09:00:00Z',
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
