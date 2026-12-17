import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_ACADEMY_STATE, SEED_CATEGORIES } from '../data/seedData';
import {
  approveApplication,
  assignUserToCourse,
  authenticateUser,
  createCourse,
  deleteCertificate,
  deleteReview,
  filterCourses,
  formatPriceUZS,
  getUserApplicationStatus,
  isProfileIncomplete,
  isUserEnrolled,
  registerStudent,
  rejectApplication,
  removeUserFromCourse,
  submitApplication,
  submitReview,
  updateCourse,
  updateUserProfile,
  uploadCertificate,
  validateCategoryInput,
  validateCourseThumbnail,
  validatePasswordChange,
} from './academyLogic';

test('seed data contains Fergana expert and Samarkand UN Tourism culinary courses with valid bounds', () => {
  assert.equal(INITIAL_ACADEMY_STATE.courses.length, 2);
  assert.equal(
    INITIAL_ACADEMY_STATE.courses[0].title,
    "WorldSkills milliy ekspertlik asoslari Farg'ona"
  );
  assert.equal(INITIAL_ACADEMY_STATE.courses[0].price, 2000000);
  assert.equal(INITIAL_ACADEMY_STATE.courses[0].instructor, 'Dadaxon Hushmurodov');

  const samarkand = INITIAL_ACADEMY_STATE.courses.find(
    (c) => c.id === 'course-samarkand-culinary-unwto'
  );
  assert.ok(samarkand);
  assert.equal(samarkand.skillCode, 'WSOS-34');
  assert.equal(samarkand.category, 'WorldSkills milliy eksperti');
  assert.equal(samarkand.thumbnail, 'svg:hospitality');
  assert.ok(samarkand.shortDescription.length <= 600);
  assert.ok(samarkand.worldSkillsOverview.length <= 2000);
  assert.ok(samarkand.telegramLink.length >= 8 && samarkand.telegramLink.length <= 300);
  assert.equal(samarkand.syllabus.length, 3);
  assert.equal(samarkand.materials.length, 2);

  assert.equal(INITIAL_ACADEMY_STATE.reviews.length, 0);

  const students = INITIAL_ACADEMY_STATE.users.filter((u) => u.role === 'student');
  const admins = INITIAL_ACADEMY_STATE.users.filter((u) => u.role === 'admin');
  assert.equal(students.length, 2);
  assert.equal(admins.length, 1);
});

test('filterCourses filters by category and search query', () => {
  const all = filterCourses(INITIAL_ACADEMY_STATE.courses, 'all', '');
  assert.equal(all.length, 2);

  const expOnly = filterCourses(
    INITIAL_ACADEMY_STATE.courses,
    'WorldSkills milliy eksperti',
    ''
  );
  assert.equal(expOnly.length, 2);

  const ferganaSearch = filterCourses(INITIAL_ACADEMY_STATE.courses, 'all', "Farg'ona");
  assert.equal(ferganaSearch.length, 1);
  assert.equal(ferganaSearch[0].id, 'course-national-expert-fergana');

  const samarkandSearch = filterCourses(INITIAL_ACADEMY_STATE.courses, 'all', 'Samarqand');
  assert.equal(samarkandSearch.length, 1);
  assert.equal(samarkandSearch[0].id, 'course-samarkand-culinary-unwto');
});

test('formatPriceUZS formats free and paid courses cleanly', () => {
  assert.equal(formatPriceUZS(0, 'uz'), 'Bepul');
  assert.equal(formatPriceUZS(0, 'ru'), 'Бесплатно');
  assert.equal(formatPriceUZS(2000000, 'uz'), "2 000 000 so'm");
});

test('registerStudent validates inputs and prevents duplicate login', () => {
  const invalid = registerStudent(INITIAL_ACADEMY_STATE, {
    fullName: 'A',
    phone: '+998 90 111 22 33',
    email: 'test@example.com',
    login: 'newuser',
    password: '123',
  });
  assert.ok(invalid.error);

  const invalidEmail = registerStudent(INITIAL_ACADEMY_STATE, {
    fullName: 'Dilnoza Rahimova',
    phone: '+998 90 111 22 33',
    email: 'invalid-email',
    login: 'newuser',
    password: '123',
  });
  assert.ok(invalidEmail.error);

  const duplicate = registerStudent(INITIAL_ACADEMY_STATE, {
    fullName: 'Test User',
    phone: '+998901112233',
    email: 'test@example.com',
    login: 'aziza',
    password: '123',
  });
  assert.ok(duplicate.error);

  const valid = registerStudent(INITIAL_ACADEMY_STATE, {
    fullName: 'Dilnoza Rahimova',
    phone: '+998 90 555 44 33',
    email: 'dilnoza@example.com',
    birthYear: '2001',
    region: 'Farg‘ona viloyati',
    profession: 'Milliy ekspertlik asoslari',
    organization: 'Farg‘ona Politexnika Instituti',
    additionalInfo: 'Amaliy modullarga tayyorgarlik',
    login: 'dilnoza',
    password: 'pass123',
  });
  assert.equal(valid.error, undefined);
  assert.ok(valid.user);
  assert.equal(valid.user.region, 'Farg‘ona viloyati');
  assert.equal(valid.user.birthYear, '2001');
  assert.equal(valid.user.organization, 'Farg‘ona Politexnika Instituti');
  assert.equal(valid.state.currentUserId, valid.user.id);

  const auth = authenticateUser(valid.state.users, 'dilnoza', 'pass123');
  assert.equal(auth.user?.fullName, 'Dilnoza Rahimova');
});

test('student application submission and admin approval flow unlocks course access', () => {
  let state = INITIAL_ACADEMY_STATE;
  const created = createCourse(state, {
    title: 'Web Technologies (Skill 17)',
    skillCode: 'WSOS-17',
    category: 'IT va Dasturlash',
    instructor: 'Dadaxon Hushmurodov',
    instructorTitle: 'WorldSkills Uzbekistan Texnik Delegati',
    duration: '8 hafta',
    price: 1500000,
    thumbnail: 'svg:default',
    shortDescription: 'Web Technologies kursi.',
    worldSkillsOverview: 'WSOS-17 moduli.',
    targetSkills: ['HTML', 'CSS'],
    syllabus: [],
    materials: [],
    telegramLink: 'https://t.me/+WS17Test',
  });
  assert.ok(created.course);
  state = created.state;

  const studentId = 'user-jasur';
  const courseId = created.course.id;

  assert.equal(isUserEnrolled(state.enrollments, studentId, courseId), false);
  assert.equal(getUserApplicationStatus(state.applications, studentId, courseId), null);

  const firstSubmit = submitApplication(state, studentId, courseId);
  assert.equal(firstSubmit.created, true);
  state = firstSubmit.state;

  assert.equal(getUserApplicationStatus(state.applications, studentId, courseId), 'pending');

  // Duplicate pending application is prevented
  const secondSubmit = submitApplication(state, studentId, courseId);
  assert.equal(secondSubmit.created, false);
  assert.equal(secondSubmit.reason, 'already_pending');

  const app = state.applications.find(
    (a) => a.userId === studentId && a.courseId === courseId
  );
  assert.ok(app);

  state = approveApplication(state, app.id);
  assert.equal(getUserApplicationStatus(state.applications, studentId, courseId), 'approved');
  assert.equal(isUserEnrolled(state.enrollments, studentId, courseId), true);
});

test('admin rejectApplication marks status rejected without enrolling', () => {
  let state = INITIAL_ACADEMY_STATE;
  // app-2 is pending for user-jasur on course-national-expert-fergana
  state = rejectApplication(state, 'app-2');
  assert.equal(
    getUserApplicationStatus(
      state.applications,
      'user-jasur',
      'course-national-expert-fergana'
    ),
    'rejected'
  );
  assert.equal(
    isUserEnrolled(state.enrollments, 'user-jasur', 'course-national-expert-fergana'),
    false
  );
});

test('admin direct assignment enrolls student immediately and resolves pending applications', () => {
  let state = INITIAL_ACADEMY_STATE;
  const res = assignUserToCourse(state, 'user-jasur', 'course-national-expert-fergana');
  assert.equal(res.assigned, true);
  state = res.state;

  assert.equal(
    isUserEnrolled(state.enrollments, 'user-jasur', 'course-national-expert-fergana'),
    true
  );
  assert.equal(
    getUserApplicationStatus(
      state.applications,
      'user-jasur',
      'course-national-expert-fergana'
    ),
    'approved'
  );

  // Removing enrollment revokes access
  state = removeUserFromCourse(state, 'user-jasur', 'course-national-expert-fergana');
  assert.equal(
    isUserEnrolled(state.enrollments, 'user-jasur', 'course-national-expert-fergana'),
    false
  );
});

test('admin createCourse and updateCourse persist telegram link and materials', () => {
  const created = createCourse(INITIAL_ACADEMY_STATE, {
    title: 'CNC Milling (Skill 06)',
    skillCode: 'WSOS-06',
    category: 'Muhandislik',
    instructor: 'Dadaxon Hushmurodov',
    instructorTitle: 'WorldSkills Uzbekistan Texnik Delegati',
    duration: '8 hafta',
    price: 1500000,
    thumbnail: 'svg:default',
    shortDescription: 'CNC dastgohlarida metallarga aniq ishlov berish.',
    worldSkillsOverview: 'G-code va CAM dasturlash asoslari.',
    targetSkills: ['G-code', 'CAM Mastercam'],
    syllabus: [
      { id: 's1', title: 'Modul 1', duration: '4 hafta', summary: 'G-code asoslari' },
    ],
    materials: [
      {
        id: 'm1',
        title: '1-dars: CNC Kalibrlash',
        type: 'video',
        durationOrSize: '40 daqiqa',
        url: 'https://academy.worldskills.uz/videos/cnc-1',
        description: 'Nol nuqtani olish',
      },
    ],
    telegramLink: 'https://t.me/+WSCNC06',
  });

  assert.equal(created.error, undefined);
  assert.ok(created.course);
  assert.equal(created.state.courses.length, INITIAL_ACADEMY_STATE.courses.length + 1);
  assert.equal(created.course.telegramLink, 'https://t.me/+WSCNC06');

  const updated = updateCourse(created.state, created.course.id, {
    ...created.course,
    price: 0,
    telegramLink: 'https://t.me/+WSCNC06Updated',
  });
  assert.equal(updated.error, undefined);
  const found = updated.state.courses.find((c) => c.id === created.course!.id);
  assert.equal(found?.price, 0);
  assert.equal(found?.telegramLink, 'https://t.me/+WSCNC06Updated');
});

test('only registered/logged-in users can submit reviews and reviews populate state', () => {
  const guestAttempt = submitReview(INITIAL_ACADEMY_STATE, null, {
    courseTitle: "WorldSkills milliy ekspertlik asoslari Farg'ona",
    rating: 5,
    comment: 'Juda foydali kurs!',
  });
  assert.ok(guestAttempt.error);
  assert.equal(guestAttempt.state.reviews.length, 0);

  const shortAttempt = submitReview(INITIAL_ACADEMY_STATE, 'user-aziza', {
    courseTitle: "WorldSkills milliy ekspertlik asoslari Farg'ona",
    rating: 5,
    comment: 'Zo',
  });
  assert.ok(shortAttempt.error);

  const valid = submitReview(INITIAL_ACADEMY_STATE, 'user-aziza', {
    courseTitle: "WorldSkills milliy ekspertlik asoslari Farg'ona",
    rating: 5,
    comment: "Dadaxon Hushmurodov darslari orqali CIS baholash tizimini to'liq o'zlashtirdim.",
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.state.reviews.length, 1);
  assert.equal(valid.state.reviews[0].authorName, 'Aziza Karimova');

  // Non-author non-admin cannot delete; author can delete
  const unauthorizedDelete = deleteReview(valid.state, valid.review!.id, 'user-jasur');
  assert.equal(unauthorizedDelete.reviews.length, 1);

  const authorDelete = deleteReview(valid.state, valid.review!.id, 'user-aziza');
  assert.equal(authorDelete.reviews.length, 0);
});

test('student can update personal profile fields and changes reflect on reviews', () => {
  const revRes = submitReview(INITIAL_ACADEMY_STATE, 'user-aziza', {
    courseTitle: "WorldSkills milliy ekspertlik asoslari Farg'ona",
    rating: 5,
    comment: 'Ajoyib darslar!',
  });
  let state = revRes.state;

  const badEmail = updateUserProfile(state, 'user-aziza', {
    fullName: 'Aziza Karimova',
    phone: '+998 90 123 45 67',
    email: 'bad-email',
  });
  assert.ok(badEmail.error);

  const updated = updateUserProfile(state, 'user-aziza', {
    fullName: 'Aziza Karimova-Aliyeva',
    phone: '+998 90 999 00 11',
    email: 'aziza.new@worldskills.uz',
    birthYear: '2000',
    region: 'Andijon viloyati',
    profession: 'Veb texnologiyalar (Web Technologies)',
    organization: 'Andijon Mashinasozlik Instituti',
    additionalInfo: 'Yangilangan izoh',
  });
  assert.equal(updated.error, undefined);
  assert.equal(updated.user?.fullName, 'Aziza Karimova-Aliyeva');
  assert.equal(updated.user?.region, 'Andijon viloyati');
  assert.equal(updated.user?.contact, '+998 90 999 00 11 · aziza.new@worldskills.uz');
  assert.equal(updated.state.reviews[0].authorName, 'Aziza Karimova-Aliyeva');
});

test('admin can upload and delete certificates for a student', () => {
  const invalid = uploadCertificate(INITIAL_ACADEMY_STATE, {
    userId: 'user-aziza',
    courseId: 'course-national-expert-fergana',
    title: '',
    certificateNumber: 'WSUZ-01',
    issuedAt: '2026-12-15',
    fileName: 'cert.pdf',
    fileType: 'pdf',
    fileDataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=',
  });
  assert.ok(invalid.error);

  const uploaded = uploadCertificate(INITIAL_ACADEMY_STATE, {
    userId: 'user-aziza',
    courseId: 'course-national-expert-fergana',
    title: "WorldSkills milliy ekspertlik asoslari Farg'ona — Sertifikat",
    certificateNumber: 'WSUZ-2026-0042',
    issuedAt: '2026-12-15',
    fileName: 'aziza_sertifikat.pdf',
    fileType: 'pdf',
    fileDataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=',
    note: 'Imtihondan muvaffaqiyatli o‘tgani uchun',
  });
  assert.equal(uploaded.error, undefined);
  assert.ok(uploaded.certificate);
  assert.equal(uploaded.state.certificates.length, 1);
  assert.equal(uploaded.state.certificates[0].userId, 'user-aziza');
  assert.equal(uploaded.state.certificates[0].certificateNumber, 'WSUZ-2026-0042');

  const afterDelete = deleteCertificate(uploaded.state, uploaded.certificate.id);
  assert.equal(afterDelete.certificates.length, 0);
});

test('isProfileIncomplete detects missing dashboard profile fields and clears once completed', () => {
  const minimalUser = {
    id: 'user-1',
    fullName: 'Sardorbek Alimov',
    phone: '+998 90 123 45 67',
    email: 'sardor@example.com',
    contact: '+998 90 123 45 67 · sardor@example.com',
    role: 'student' as const,
    createdAt: '2026-12-15T00:00:00.000Z',
  };
  assert.equal(isProfileIncomplete(minimalUser), true);

  assert.equal(
    isProfileIncomplete({
      ...minimalUser,
      birthYear: '2001',
      region: 'Farg‘ona viloyati',
      profession: 'Milliy ekspertlik asoslari',
      organization: 'Farg‘ona Politexnika Instituti',
    }),
    false
  );
});

test('validatePasswordChange enforces current password, length, match, and uniqueness', () => {
  assert.ok(
    validatePasswordChange({
      currentPassword: '',
      newPassword: 'newpassword1',
      confirmPassword: 'newpassword1',
      requiresCurrentPassword: true,
    })
  );

  assert.ok(
    validatePasswordChange({
      currentPassword: 'oldpassword',
      newPassword: '123',
      confirmPassword: '123',
      requiresCurrentPassword: true,
    })
  );

  assert.ok(
    validatePasswordChange({
      currentPassword: 'oldpassword',
      newPassword: 'newpassword1',
      confirmPassword: 'newpassword2',
      requiresCurrentPassword: true,
    })
  );

  assert.ok(
    validatePasswordChange({
      currentPassword: 'samepassword',
      newPassword: 'samepassword',
      confirmPassword: 'samepassword',
      requiresCurrentPassword: true,
    })
  );

  assert.equal(
    validatePasswordChange({
      currentPassword: 'oldpassword',
      newPassword: 'newpassword1',
      confirmPassword: 'newpassword1',
      requiresCurrentPassword: true,
    }),
    null
  );

  // Google-only users setting a password for the first time do not need currentPassword
  assert.equal(
    validatePasswordChange({
      currentPassword: '',
      newPassword: 'newpassword1',
      confirmPassword: 'newpassword1',
      requiresCurrentPassword: false,
    }),
    null
  );
});

test('validateCourseThumbnail accepts presets, local asset paths, HTTPS URLs, and compressed raster images while rejecting unsafe or oversized values', () => {
  assert.equal(validateCourseThumbnail('svg:default'), null);
  assert.equal(validateCourseThumbnail('svg:cyber-security'), null);
  assert.equal(
    validateCourseThumbnail('/src/assets/images/course_web_tech_1797274849424.jpg'),
    null
  );
  assert.equal(
    validateCourseThumbnail('https://firebasestorage.googleapis.com/v0/b/app/o/cover.jpg'),
    null
  );
  assert.equal(validateCourseThumbnail('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), null);
  assert.equal(validateCourseThumbnail('data:image/webp;base64,UklGRh4AAABXRUJQ'), null);

  assert.ok(validateCourseThumbnail(''));
  assert.ok(validateCourseThumbnail('javascript:alert(1)'));
  assert.ok(validateCourseThumbnail('data:image/svg+xml;base64,PHN2Zz4='));
  assert.ok(validateCourseThumbnail('data:text/html;base64,PHNjcmlwdD4='));
  assert.ok(validateCourseThumbnail(`data:image/jpeg;base64,${'A'.repeat(190000)}`));
  assert.ok(validateCourseThumbnail(`https://example.com/${'a'.repeat(500)}.jpg`));
});

test('SEED_CATEGORIES only contains WorldSkills milliy eksperti and validateCategoryInput validates add/edit', () => {
  assert.equal(SEED_CATEGORIES.length, 1);
  assert.equal(SEED_CATEGORIES[0].nameUz, 'WorldSkills milliy eksperti');

  const shortErr = validateCategoryInput({ nameUz: 'A' }, SEED_CATEGORIES);
  assert.ok(shortErr.error);

  const reservedErr = validateCategoryInput({ nameUz: 'Barchasi' }, SEED_CATEGORIES);
  assert.ok(reservedErr.error);

  const dupErr = validateCategoryInput(
    { nameUz: 'worldskills milliy eksperti' },
    SEED_CATEGORIES
  );
  assert.ok(dupErr.error);

  // Editing the same category with the same name is allowed
  const editSame = validateCategoryInput(
    { nameUz: 'WorldSkills milliy eksperti', nameRu: 'Эксперт', order: 2 },
    SEED_CATEGORIES,
    SEED_CATEGORIES[0].id
  );
  assert.equal(editSame.error, undefined);
  assert.equal(editSame.nameRu, 'Эксперт');
  assert.equal(editSame.order, 2);

  // Adding a new category mirrors nameUz to nameRu when omitted
  const addValid = validateCategoryInput(
    { nameUz: 'Veb texnologiyalar', order: 3 },
    SEED_CATEGORIES
  );
  assert.equal(addValid.error, undefined);
  assert.equal(addValid.nameUz, 'Veb texnologiyalar');
  assert.equal(addValid.nameRu, 'Veb texnologiyalar');
});


