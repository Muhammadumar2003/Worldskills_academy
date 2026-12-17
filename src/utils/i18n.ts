import type { CategoryItem, CourseCategory, Language } from '../types/academy';

export const CATEGORY_LIST: CourseCategory[] = ['WorldSkills milliy eksperti'];

export const UZ_REGIONS: string[] = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Farg‘ona viloyati',
  'Andijon viloyati',
  'Namangan viloyati',
  'Samarqand viloyati',
  'Buxoro viloyati',
  'Navoiy viloyati',
  'Qashqadaryo viloyati',
  'Surxondaryo viloyati',
  'Jizzax viloyati',
  'Sirdaryo viloyati',
  'Xorazm viloyati',
  'Qoraqalpog‘iston Respublikasi',
];

export const WORLDSKILLS_PROFESSIONS: string[] = [
  'WorldSkills milliy eksperti',
  'Veb texnologiyalar (Web Technologies)',
  'Tarmoq va tizim boshqaruvi (IT Network Systems Administration)',
  'Kiberxavfsizlik (Cyber Security)',
  'Grafik dizayn texnologiyasi (Graphic Design Technology)',
  'Mobil robototexnika (Mobile Robotics)',
  'Mexatronika (Mechatronics)',
  'Muhandislik CAD grafikasi (Mechanical Engineering CAD)',
  'Elektronika (Electronics)',
  'Payvandlash texnologiyalari (Welding)',
  'CNC frezerlash va tokarlik (CNC Milling / Turning)',
  'Oshpazlik ishi (Cooking)',
  'Tikuvchilik va moda texnologiyasi (Fashion Technology)',
  'Mehmonxona boshqaruvi (Hotel Reception)',
  'Boshqa yo‘nalish',
];

export const CATEGORY_LABELS: Record<Language, Record<string, string>> = {
  uz: {
    all: 'Barchasi',
    'WorldSkills milliy eksperti': 'WorldSkills milliy eksperti',
  },
  ru: {
    all: 'Все',
    'WorldSkills milliy eksperti': 'Национальный эксперт WorldSkills',
  },
};

export function getCategoryLabel(
  categoryName: string,
  categories: CategoryItem[],
  lang: Language
): string {
  if (categoryName === 'all') {
    return lang === 'ru' ? 'Все' : 'Barchasi';
  }
  const normalized =
    categoryName === 'Ekspertlik asoslari' ? 'WorldSkills milliy eksperti' : categoryName;
  const matched = categories.find(
    (c) => c.nameUz.toLowerCase() === normalized.toLowerCase()
  );
  if (matched) {
    return lang === 'ru' ? matched.nameRu || matched.nameUz : matched.nameUz;
  }
  return CATEGORY_LABELS[lang][normalized] ?? normalized;
}

export const UI_COPY = {
  uz: {
    categoriesBtn: "Yo'nalishlar",
    searchPlaceholder: "Kurs yoki kompetensiya izlash...",
    loginBtn: 'Kirish',
    myCoursesBtn: 'Mening kurslarim',
    adminPanelBtn: 'Admin panel',
    logoutBtn: 'Chiqish',
    heroTitle: "WorldSkills standartlari asosida xalqaro darajadagi kasb egallang",
    heroSubtitle:
      'Pedagoglar, ishlab chiqarish ta’limi ustalari va korxona mutaxassislari uchun xalqaro standartlar, baholash va ekspertlik bo‘yicha malaka oshirish kurslari',
    heroCta: "Kurslarni ko'rish",
    pillars: [
      {
        title: 'Amaliy modullar',
        desc: 'Real musobaqa topshiriqlari va amaliy modullar',
      },
      {
        title: 'WorldSkills Uzbekistan texnik delegati',
        desc: "Kurslar WorldSkills Uzbekistan texnik delegati Dadaxon Hushmurodovning o'zlari tomonidan olib borilishi",
      },
      {
        title: 'Kurs oxirida sertifikat',
        desc: 'Kursni muvaffaqiyatli yakunlaganlarga rasmiy sertifikat beriladi',
      },
      {
        title: "Qulay ta'lim",
        desc: "Istalgan vaqtda video darslar va guruh ko'magi",
      },
    ],
    howItWorksTitle: "3 Qadamda O'qishni Boshlang",
    howItWorksSubtitle:
      "Platformada ro'yxatdan o'tish va WorldSkills standartlari bo'yicha ta'lim olish jarayoni sodda va shaffof.",
    steps: [
      {
        num: '1',
        title: "Kursni tanlang",
        desc: "O'zingizga mos WorldSkills yo'nalishini toping, dastur va talab qilinadigan ko'nikmalar bilan tanishing.",
      },
      {
        num: '2',
        title: "Ariza yuboring",
        desc: "Kurs sahifasida «Obuna bo'lish» tugmasini bosing va tezkor arizangizni yuboring.",
      },
      {
        num: '3',
        title: "Materiallar va guruhga kiring",
        desc: "Admin tasdiqlaganidan so'ng video darslar, PDF test loyihalari va maxfiy Telegram guruh ochiladi.",
      },
    ],
    catalogTitle: 'Barcha kurslar',
    catalogSubtitle: "Xalqaro WorldSkills (WSOS) metodologiyasi asosida tayyorlangan o'quv dasturi",
    freeLabel: 'Bepul',
    currencyLabel: "so'm",
    emptySearch: "So'rovingiz bo'yicha kurslar topilmadi. Filtrlarni tozalab qayta urinib ko'ring.",
    resetFilters: 'Filtrlarni tozalash',
    reviewsTitle: 'Talabalar fikrlari',
    reviewsSubtitle: "Ro'yxatdan o'tgan tinglovchilarning kurs haqidagi fikr va mulohazalari",
    reviewsEmptyTitle: 'Hozircha talabalar fikrlari qoldirilmagan',
    reviewsEmptyDesc:
      "Birinchi bo'lib kurs haqidagi taassurotlaringizni yozib qoldirish uchun ro'yxatdan o'ting yoki tizimga kiring.",
    reviewsFormTitle: 'Fikr qoldirish',
    reviewsLoginPrompt: 'Fikr qoldirish uchun tizimga kiring',
    footerDesc:
      "O'zbekistonda xalqaro WorldSkills standartlari va kasbiy mahorat metodologiyasini ommalashtiruvchi zamonaviy ta'lim platformasi.",
    footerLinksTitle: 'Platforma',
    footerContactTitle: "Aloqa va manzil",
    backToCatalog: "Barcha kurslarga qaytish",
  },
  ru: {
    categoriesBtn: 'Направления',
    searchPlaceholder: 'Поиск курса или компетенции...',
    loginBtn: 'Войти',
    myCoursesBtn: 'Мои курсы',
    adminPanelBtn: 'Админ панель',
    logoutBtn: 'Выйти',
    heroTitle: 'Освойте профессию мирового уровня по стандартам WorldSkills',
    heroSubtitle:
      'Курсы повышения квалификации по международным стандартам, оценке и экспертности для педагогов, мастеров производственного обучения и специалистов предприятий',
    heroCta: 'Смотреть курсы',
    pillars: [
      {
        title: 'Практические модули',
        desc: 'Реальные конкурсные задания и практические модули',
      },
      {
        title: 'Технический делегат WorldSkills Uzbekistan',
        desc: 'Курсы лично ведёт технический делегат WorldSkills Uzbekistan Дадахон Хушмуродов',
      },
      {
        title: 'Сертификат по окончании курса',
        desc: 'Официальный сертификат после успешного завершения программы',
      },
      {
        title: 'Удобное обучение',
        desc: 'Доступ к видеоурокам и закрытой группе в любое время',
      },
    ],
    howItWorksTitle: 'Начните обучение за 3 шага',
    howItWorksSubtitle:
      'Простой и прозрачный процесс подачи заявки и получения доступа к материалам WorldSkills.',
    steps: [
      {
        num: '1',
        title: 'Выберите курс',
        desc: 'Найдите нужное направление, изучите программу модулей и целевые навыки.',
      },
      {
        num: '2',
        title: 'Отправьте заявку',
        desc: 'Нажмите кнопку подписки на странице курса и оформите быструю заявку.',
      },
      {
        num: '3',
        title: 'Откройте материалы и чат',
        desc: 'После подтверждения администратором откроются видеоуроки, PDF-проекты и секретный Telegram.',
      },
    ],
    catalogTitle: 'Все курсы',
    catalogSubtitle: 'Учебная программа, разработанная по методологии WorldSkills (WSOS)',
    freeLabel: 'Бесплатно',
    currencyLabel: 'сум',
    emptySearch: 'По вашему запросу курсы не найдены. Попробуйте сбросить фильтры.',
    resetFilters: 'Сбросить фильтры',
    reviewsTitle: 'Отзывы студентов',
    reviewsSubtitle: 'Мнения и отзывы зарегистрированных слушателей после прохождения курса',
    reviewsEmptyTitle: 'Отзывов пока нет',
    reviewsEmptyDesc:
      'Войдите или зарегистрируйтесь, чтобы оставить первый отзыв о курсе.',
    reviewsFormTitle: 'Оставить отзыв',
    reviewsLoginPrompt: 'Войдите, чтобы оставить отзыв',
    footerDesc:
      'Образовательная платформа для подготовки специалистов по международным стандартам WorldSkills.',
    footerLinksTitle: 'Платформа',
    footerContactTitle: 'Контакты',
    backToCatalog: 'Вернуться ко всем курсам',
  },
} as const;
