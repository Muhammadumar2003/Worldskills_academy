import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { ADMIN_EMAIL, auth } from './firebase';
import { SEED_CATEGORIES, SEED_COURSES } from './data/seedData';
import type {
  AcademyState,
  CategoryItem,
  Certificate,
  Course,
  CourseCategory,
  CourseMaterial,
  Enrollment,
  EnrollmentApplication,
  Language,
  StudentReview,
  User,
} from './types/academy';
import {
  filterCourses,
  getUserApplicationStatus,
  isUserEnrolled,
  validatePasswordChange,
  type CategoryInput,
  type CourseInput,
  type ReviewInput,
  type UpdateProfilePayload,
  type UploadCertificatePayload,
} from './utils/academyLogic';
import {
  approveApplicationDoc,
  assignUserToCourseDoc,
  changeCurrentUserPassword,
  createApplicationDoc,
  createReviewDoc,
  deleteCategoryDoc,
  deleteCertificateDoc,
  deleteCourseDoc,
  deleteReviewDoc,
  ensureSeedCourseForAdmin,
  fetchCoursePrivateAccess,
  hasPasswordSignInProvider,
  isSeedCourseMarkedDeleted,
  registerWithEmailPassword,
  rejectApplicationDoc,
  reloadAndVerifyCurrentUser,
  removeUserFromCourseDoc,
  resendVerificationEmail,
  saveCategoryDoc,
  saveCourseDoc,
  saveUserProfileDoc,
  sendPasswordReset,
  signInWithEmailPassword,
  signInWithGooglePopup,
  signOutAccount,
  subscribeAdminFlag,
  subscribeAllUsers,
  subscribeApplications,
  subscribeCertificates,
  subscribeEnrollments,
  subscribeOwnProfile,
  subscribePublicCategories,
  subscribePublicCourses,
  subscribePublicReviews,
  toggleAdminGrantDoc,
  updateCourseCoverDoc,
  uploadCertificateDoc,
  uploadCourseCoverFile,
} from './services/academyFirestore';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { Footer } from './components/Footer';
import { CourseDetailView } from './components/CourseDetailView';
import { AuthModal } from './components/AuthModal';
import { StudentDashboard } from './components/StudentDashboard';
import { AdminDashboard } from './components/AdminDashboard';

const PUBLIC_PREVIEW_COURSES: Course[] = SEED_COURSES.map((course) => ({
  ...course,
  materials: [],
  telegramLink: '',
}));

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [manualEmailVerified, setManualEmailVerified] = useState(false);
  const [passwordProviderTick, setPasswordProviderTick] = useState(0);
  const [ownProfile, setOwnProfile] = useState<User | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [adminFlag, setAdminFlag] = useState(false);

  const [firestoreCategories, setFirestoreCategories] = useState<CategoryItem[]>([]);
  const [categoriesLoadedFromDb, setCategoriesLoadedFromDb] = useState(false);
  const [firestoreCourses, setFirestoreCourses] = useState<Course[]>([]);
  const [coursesLoadedFromDb, setCoursesLoadedFromDb] = useState(false);
  const [privateAccessMap, setPrivateAccessMap] = useState<
    Record<string, { telegramLink: string; materials: CourseMaterial[] }>
  >({});

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [applications, setApplications] = useState<EnrollmentApplication[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [reviews, setReviews] = useState<StudentReview[]>([]);

  const [lang, setLang] = useState<Language>('uz');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CourseCategory | 'all'>('all');
  const [activeView, setActiveView] = useState<'landing' | 'course' | 'student' | 'admin'>(
    'landing'
  );
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [adminEditingCourseId, setAdminEditingCourseId] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [pendingCourseAfterAuth, setPendingCourseAfterAuth] = useState<string | null>(null);

  const adminSeededRef = useRef(false);
  const creatingAdminProfileRef = useRef(false);
  const justSignedInRef = useRef(false);

  // 1. Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setManualEmailVerified(false);
      setAuthReady(true);
      if (!user) {
        setOwnProfile(null);
        setProfileLoaded(false);
        setAdminFlag(false);
        setAllUsers([]);
        setApplications([]);
        setEnrollments([]);
        setCertificates([]);
        setPrivateAccessMap({});
        adminSeededRef.current = false;
        creatingAdminProfileRef.current = false;
        justSignedInRef.current = false;
      }
    });
    return () => unsub();
  }, []);

  // 2. Public Firestore listeners (categories + courses + reviews)
  useEffect(() => {
    const unsubCategories = subscribePublicCategories((items) => {
      setFirestoreCategories(items);
      setCategoriesLoadedFromDb(true);
    });
    const unsubCourses = subscribePublicCourses((items) => {
      setFirestoreCourses(items);
      setCoursesLoadedFromDb(true);
    });
    const unsubReviews = subscribePublicReviews((items) => {
      setReviews(items);
    });
    return () => {
      unsubCategories();
      unsubCourses();
      unsubReviews();
    };
  }, []);

  const isEmailVerified = Boolean(
    firebaseUser && (firebaseUser.emailVerified || manualEmailVerified)
  );
  const isVerifiedAuth = Boolean(authReady && firebaseUser && isEmailVerified);
  const needsEmailVerification = Boolean(authReady && firebaseUser && !isEmailVerified);
  const hasPasswordProvider = useMemo(
    () => Boolean(passwordProviderTick >= 0 && hasPasswordSignInProvider(firebaseUser)),
    [firebaseUser, passwordProviderTick]
  );

  // 3. Own profile & admin flag listeners
  useEffect(() => {
    if (!isVerifiedAuth || !firebaseUser) return;
    setProfileLoaded(false);
    const unsubProfile = subscribeOwnProfile(firebaseUser.uid, (profile) => {
      setOwnProfile(profile);
      setProfileLoaded(true);
    });
    const unsubAdmin = subscribeAdminFlag(firebaseUser.uid, (flag) => {
      setAdminFlag(flag);
    });
    return () => {
      unsubProfile();
      unsubAdmin();
    };
  }, [isVerifiedAuth, firebaseUser]);

  const isAdmin = Boolean(
    isVerifiedAuth &&
      firebaseUser &&
      (firebaseUser.email?.toLowerCase() === ADMIN_EMAIL ||
        adminFlag ||
        ownProfile?.role === 'admin')
  );

  // 4. Auto-initialize Admin profile and default seed course once on Admin sign-in
  useEffect(() => {
    if (!isVerifiedAuth || !firebaseUser || !isAdmin) return;

    if (!adminSeededRef.current) {
      adminSeededRef.current = true;
      void ensureSeedCourseForAdmin();
    }

    if (profileLoaded && !ownProfile && !creatingAdminProfileRef.current) {
      creatingAdminProfileRef.current = true;
      void saveUserProfileDoc(
        firebaseUser.uid,
        {
          fullName: firebaseUser.displayName || 'Dadaxon Hushmurodov',
          phone: '+998 71 200 45 90',
          email: firebaseUser.email || ADMIN_EMAIL,
        },
        true,
        'admin'
      ).finally(() => {
        creatingAdminProfileRef.current = false;
      });
    }
  }, [isVerifiedAuth, firebaseUser, isAdmin, profileLoaded, ownProfile]);

  const needsProfileCompletion = Boolean(
    isVerifiedAuth && !isAdmin && profileLoaded && !ownProfile
  );

  // Open verification or profile completion modal automatically when required
  useEffect(() => {
    if (needsEmailVerification || needsProfileCompletion) {
      setAuthModalOpen(true);
    }
  }, [needsEmailVerification, needsProfileCompletion]);

  // Close login modal & route after an explicit Google Sign-In when profile already exists
  useEffect(() => {
    if (!isVerifiedAuth || !firebaseUser || needsProfileCompletion) return;
    if (!justSignedInRef.current) return;
    if (!ownProfile && !isAdmin) return;

    justSignedInRef.current = false;
    setAuthModalOpen(false);

    if (isAdmin) {
      setPendingCourseAfterAuth(null);
      setActiveView('admin');
      return;
    }

    if (pendingCourseAfterAuth) {
      const targetCourseId = pendingCourseAfterAuth;
      setPendingCourseAfterAuth(null);
      setSelectedCourseId(targetCourseId);
      setActiveView('course');
    }
  }, [
    isVerifiedAuth,
    firebaseUser,
    needsProfileCompletion,
    ownProfile,
    isAdmin,
    pendingCourseAfterAuth,
  ]);

  // 5. Private Firestore listeners (applications, enrollments, certificates, users for admin)
  useEffect(() => {
    if (!isVerifiedAuth || !firebaseUser || (!ownProfile && !isAdmin)) return;

    const unsubApps = subscribeApplications(firebaseUser.uid, isAdmin, setApplications);
    const unsubEnrollments = subscribeEnrollments(firebaseUser.uid, isAdmin, setEnrollments);
    const unsubCertificates = subscribeCertificates(firebaseUser.uid, isAdmin, setCertificates);
    const unsubUsers = isAdmin ? subscribeAllUsers(setAllUsers) : undefined;

    return () => {
      unsubApps();
      unsubEnrollments();
      unsubCertificates();
      unsubUsers?.();
    };
  }, [isVerifiedAuth, firebaseUser, ownProfile, isAdmin]);

  // 6. Hydrate /courses/{courseId}/private/access for admin or enrolled students
  useEffect(() => {
    if (!isVerifiedAuth || !firebaseUser || firestoreCourses.length === 0) return;

    const accessibleCourseIds = firestoreCourses
      .filter((c) => isAdmin || isUserEnrolled(enrollments, firebaseUser.uid, c.id))
      .map((c) => c.id);

    accessibleCourseIds.forEach((courseId) => {
      if (privateAccessMap[courseId]) return;
      void fetchCoursePrivateAccess(courseId).then((access) => {
        if (!access) return;
        setPrivateAccessMap((prev) => ({
          ...prev,
          [courseId]: access,
        }));
      });
    });
  }, [isVerifiedAuth, firebaseUser, isAdmin, firestoreCourses, enrollments, privateAccessMap]);

  const currentUser: User | null = useMemo(() => {
    if (!isVerifiedAuth || !firebaseUser) return null;
    if (ownProfile) {
      return isAdmin && ownProfile.role !== 'admin'
        ? { ...ownProfile, role: 'admin' }
        : ownProfile;
    }
    if (isAdmin) {
      const email = firebaseUser.email || ADMIN_EMAIL;
      return {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        fullName: firebaseUser.displayName || 'Dadaxon Hushmurodov',
        phone: '+998 71 200 45 90',
        email,
        contact: email,
        role: 'admin',
        createdAt: new Date().toISOString(),
      };
    }
    return null;
  }, [isVerifiedAuth, firebaseUser, ownProfile, isAdmin]);

  const categories: CategoryItem[] = useMemo(() => {
    if (!categoriesLoadedFromDb || firestoreCategories.length === 0) {
      return SEED_CATEGORIES;
    }
    return firestoreCategories;
  }, [categoriesLoadedFromDb, firestoreCategories]);

  const rawCourses: Course[] = useMemo(() => {
    if (!coursesLoadedFromDb || firestoreCourses.length === 0) {
      return PUBLIC_PREVIEW_COURSES.filter((c) => !isSeedCourseMarkedDeleted(c.id));
    }
    const existingIds = new Set(firestoreCourses.map((c) => c.id));
    const missingSeeds = PUBLIC_PREVIEW_COURSES.filter(
      (c) => !existingIds.has(c.id) && !isSeedCourseMarkedDeleted(c.id)
    );
    if (missingSeeds.length === 0) {
      return firestoreCourses;
    }
    return [...missingSeeds, ...firestoreCourses].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }, [coursesLoadedFromDb, firestoreCourses]);

  const courses: Course[] = useMemo(
    () =>
      rawCourses.map((course) => {
        const priv = privateAccessMap[course.id];
        return priv
          ? {
              ...course,
              telegramLink: priv.telegramLink,
              materials: priv.materials,
            }
          : course;
      }),
    [rawCourses, privateAccessMap]
  );

  const state: AcademyState = useMemo(
    () => ({
      courses,
      users: isAdmin ? allUsers : currentUser ? [currentUser] : [],
      applications,
      enrollments,
      certificates,
      reviews,
      currentUserId: currentUser?.id ?? null,
    }),
    [courses, isAdmin, allUsers, currentUser, applications, enrollments, certificates, reviews]
  );

  const filteredCourses = useMemo(
    () => filterCourses(courses, selectedCategory, searchQuery),
    [courses, selectedCategory, searchQuery]
  );

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) ?? null,
    [courses, selectedCourseId]
  );

  const navigateHome = () => {
    setActiveView('landing');
    setSelectedCourseId(null);
    setAdminEditingCourseId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setActiveView('course');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mapFirebaseAuthError = (error: unknown): string => {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return "Kirish oynasi yopildi. Davom etish uchun qaytadan urinib ko'ring.";
    }
    if (code === 'auth/popup-blocked') {
      return "Brauzer qalqib chiquvchi oynani blokladi. Iltimos, popup oynaga ruxsat bering.";
    }
    if (code === 'auth/operation-not-allowed') {
      return "Email va parol orqali kirish Firebase Console → Authentication → Sign-in method bo'limidan yoqilishi kerak.";
    }
    if (code === 'auth/invalid-email') {
      return "Email manzilini to'g'ri kiriting (masalan: ism@gmail.com).";
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return "Email yoki parol noto'g'ri.";
    }
    if (code === 'auth/email-already-in-use') {
      return "Bu email bilan hisob allaqachon ro'yxatdan o'tgan. «Kirish» bo'limidan kiring.";
    }
    if (code === 'auth/weak-password') {
      return "Parol kamida 6 ta belgidan iborat bo'lishi kerak.";
    }
    if (code === 'auth/requires-recent-login') {
      return "Xavfsizlik uchun tizimdan chiqib qayta kiring va yana urinib ko'ring.";
    }
    if (code === 'auth/too-many-requests') {
      return "Juda ko'p urinish bo'ldi. Biroz kutib qayta urinib ko'ring.";
    }
    return "Kirishda xatolik yuz berdi. Qaytadan urinib ko'ring.";
  };

  const handleGoogleSignIn = async (): Promise<string | null> => {
    setIsAuthSubmitting(true);
    justSignedInRef.current = true;
    try {
      await signInWithGooglePopup();
      return null;
    } catch (error) {
      justSignedInRef.current = false;
      return mapFirebaseAuthError(error);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleEmailSignIn = async (
    emailInput: string,
    passwordInput: string
  ): Promise<string | null> => {
    const cleanEmail = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return "To'liq email manzilini kiriting (masalan: admin@worldskills.uz).";
    }
    if (passwordInput.length < 6) {
      return "Parol kamida 6 ta belgidan iborat bo'lishi kerak.";
    }
    setIsAuthSubmitting(true);
    justSignedInRef.current = true;
    try {
      await signInWithEmailPassword(cleanEmail, passwordInput);
      return null;
    } catch (error) {
      justSignedInRef.current = false;
      return mapFirebaseAuthError(error);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleEmailRegister = async (
    emailInput: string,
    passwordInput: string
  ): Promise<string | null> => {
    const cleanEmail = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return "To'liq email manzilini kiriting (masalan: ism@gmail.com).";
    }
    if (passwordInput.length < 6) {
      return "Parol kamida 6 ta belgidan iborat bo'lishi kerak.";
    }
    setIsAuthSubmitting(true);
    justSignedInRef.current = true;
    try {
      await registerWithEmailPassword(cleanEmail, passwordInput);
      return null;
    } catch (error) {
      justSignedInRef.current = false;
      return mapFirebaseAuthError(error);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleCheckVerification = async (): Promise<string | null> => {
    setIsAuthSubmitting(true);
    try {
      const verified = await reloadAndVerifyCurrentUser();
      if (!verified) {
        return "Email hali tasdiqlanmagan. Pochtangizdagi tasdiqlash havolasini bosing va qayta tekshiring.";
      }
      setManualEmailVerified(true);
      return null;
    } catch (error) {
      return mapFirebaseAuthError(error);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleResendVerification = async (): Promise<string | null> => {
    setIsAuthSubmitting(true);
    try {
      await resendVerificationEmail();
      return null;
    } catch (error) {
      return mapFirebaseAuthError(error);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleResetPassword = async (emailInput: string): Promise<string | null> => {
    const cleanEmail = emailInput.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return "Parolni tiklash uchun avval email manzilingizni kiriting.";
    }
    setIsAuthSubmitting(true);
    try {
      await sendPasswordReset(cleanEmail);
      return null;
    } catch (error) {
      return mapFirebaseAuthError(error);
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleCompleteProfile = async (payload: UpdateProfilePayload): Promise<string | null> => {
    if (!firebaseUser) return 'Tizimga kiring.';
    setIsAuthSubmitting(true);
    try {
      const err = await saveUserProfileDoc(
        firebaseUser.uid,
        payload,
        true,
        isAdmin ? 'admin' : 'student'
      );
      if (err) return err;

      setAuthModalOpen(false);
      if (pendingCourseAfterAuth) {
        const targetCourseId = pendingCourseAfterAuth;
        setPendingCourseAfterAuth(null);
        setSelectedCourseId(targetCourseId);
        setActiveView('course');
      } else {
        setActiveView(isAdmin ? 'admin' : 'student');
      }
      return null;
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await signOutAccount();
    setAuthModalOpen(false);
    setPendingCourseAfterAuth(null);
    if (activeView === 'student' || activeView === 'admin') {
      setActiveView('landing');
    }
  };

  const handleRequestEnroll = async (courseId: string) => {
    if (!currentUser) {
      setPendingCourseAfterAuth(courseId);
      setAuthModalOpen(true);
      return;
    }

    const existingStatus = getUserApplicationStatus(applications, currentUser.id, courseId);
    if (existingStatus === 'pending') {
      return;
    }

    await createApplicationDoc(currentUser.id, courseId);
  };

  const handleCreateCourse = async (input: CourseInput): Promise<string | null> => {
    const err = await saveCourseDoc(null, input);
    if (err) return err;
    return null;
  };

  const handleUpdateCourse = async (
    courseId: string,
    input: CourseInput
  ): Promise<string | null> => {
    const err = await saveCourseDoc(courseId, input);
    if (err) return err;
    setPrivateAccessMap((prev) => ({
      ...prev,
      [courseId]: {
        telegramLink: input.telegramLink,
        materials: input.materials,
      },
    }));
    return null;
  };

  const handleUpdateCourseCover = async (
    courseId: string,
    thumbnail: string
  ): Promise<string | null> => {
    return updateCourseCoverDoc(courseId, thumbnail);
  };

  const handleDeleteCourse = async (courseId: string) => {
    await deleteCourseDoc(courseId);
    setPrivateAccessMap((prev) => {
      const next = { ...prev };
      delete next[courseId];
      return next;
    });
  };

  const handleSaveCategory = async (
    categoryId: string | null,
    input: CategoryInput
  ): Promise<string | null> => {
    const oldCat = categoryId ? categories.find((c) => c.id === categoryId) : null;
    const affectedCourseIds = oldCat
      ? courses
          .filter((c) => c.category.toLowerCase() === oldCat.nameUz.toLowerCase())
          .map((c) => c.id)
      : [];
    const err = await saveCategoryDoc(categoryId, input, categories, affectedCourseIds);
    if (!err && oldCat && selectedCategory === oldCat.nameUz) {
      setSelectedCategory(input.nameUz.trim());
    }
    return err;
  };

  const handleDeleteCategory = async (categoryId: string) => {
    const target = categories.find((c) => c.id === categoryId);
    await deleteCategoryDoc(categoryId);
    if (target && selectedCategory === target.nameUz) {
      setSelectedCategory('all');
    }
  };

  const handleApproveApplication = async (
    applicationId: string,
    userId: string,
    courseId: string
  ) => {
    await approveApplicationDoc(applicationId, userId, courseId);
  };

  const handleRejectApplication = async (applicationId: string) => {
    await rejectApplicationDoc(applicationId);
  };

  const handleAssignUser = async (userId: string, courseId: string): Promise<boolean> => {
    if (isUserEnrolled(enrollments, userId, courseId)) {
      return false;
    }
    const pendingAppIds = applications
      .filter((a) => a.userId === userId && a.courseId === courseId && a.status === 'pending')
      .map((a) => a.id);
    await assignUserToCourseDoc(userId, courseId, pendingAppIds);
    return true;
  };

  const handleRemoveUserEnrollment = async (userId: string, courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    await removeUserFromCourseDoc(userId, courseId, course?.studentsCount ?? 1);
  };

  const handleUploadCertificate = async (
    payload: UploadCertificatePayload & { studentName: string; courseTitle: string },
    file?: File | null
  ): Promise<string | null> => {
    const err = await uploadCertificateDoc(payload, file);
    if (err) return err;
    return null;
  };

  const handleDeleteCertificate = async (certificateId: string) => {
    await deleteCertificateDoc(certificateId);
  };

  const handleToggleAdmin = async (targetUser: User, grant: boolean) => {
    if (targetUser.email?.toLowerCase() === ADMIN_EMAIL && !grant) {
      return;
    }
    await toggleAdminGrantDoc(targetUser, grant);
  };

  const handleSubmitReview = async (input: ReviewInput): Promise<string | null> => {
    if (!currentUser) return 'Fikr qoldirish uchun tizimga kiring.';
    const err = await createReviewDoc(currentUser.id, currentUser.fullName, input);
    if (err) return err;
    return null;
  };

  const handleDeleteReview = async (reviewId: string) => {
    await deleteReviewDoc(reviewId);
  };

  const handleUpdateProfile = async (payload: UpdateProfilePayload): Promise<string | null> => {
    if (!currentUser) return 'Tizimga kiring.';
    const err = await saveUserProfileDoc(currentUser.id, payload, false, currentUser.role);
    if (err) return err;
    return null;
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<string | null> => {
    const validationErr = validatePasswordChange({
      currentPassword,
      newPassword,
      confirmPassword,
      requiresCurrentPassword: hasPasswordProvider,
    });
    if (validationErr) return validationErr;

    try {
      await changeCurrentUserPassword(currentPassword, newPassword);
      setPasswordProviderTick((n) => n + 1);
      return null;
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password'
      ) {
        return "Joriy parol noto'g'ri.";
      }
      return mapFirebaseAuthError(error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        lang={lang}
        onChangeLang={setLang}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        currentUser={currentUser}
        activeView={activeView}
        onNavigateHome={navigateHome}
        onOpenStudentDashboard={() => {
          setActiveView('student');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdminDashboard={() => {
          setAdminEditingCourseId(null);
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAuth={() => {
          setPendingCourseAfterAuth(null);
          setAuthModalOpen(true);
        }}
        onLogout={() => void handleLogout()}
      />

      <div className="flex-1">
        {activeView === 'landing' && (
          <LandingPage
            lang={lang}
            courses={filteredCourses}
            allCourses={courses}
            categories={categories}
            reviews={reviews}
            currentUser={currentUser}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            onSelectCategory={setSelectedCategory}
            onResetFilters={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            onOpenCourse={openCourse}
            onOpenAuth={() => {
              setPendingCourseAfterAuth(null);
              setAuthModalOpen(true);
            }}
            onSubmitReview={handleSubmitReview}
            onDeleteReview={handleDeleteReview}
          />
        )}

        {activeView === 'course' && selectedCourse && (
          <CourseDetailView
            lang={lang}
            course={selectedCourse}
            categories={categories}
            currentUser={currentUser}
            isEnrolled={isUserEnrolled(enrollments, currentUser?.id, selectedCourse.id)}
            applicationStatus={getUserApplicationStatus(
              applications,
              currentUser?.id,
              selectedCourse.id
            )}
            onBack={navigateHome}
            onRequestEnroll={(id) => void handleRequestEnroll(id)}
            onOpenAuthForCourse={(courseId) => {
              setPendingCourseAfterAuth(courseId);
              setAuthModalOpen(true);
            }}
            onOpenStudentDashboard={() => setActiveView('student')}
            onOpenAdminEditCourse={(courseId) => {
              setAdminEditingCourseId(courseId);
              setActiveView('admin');
            }}
          />
        )}

        {activeView === 'student' && currentUser?.role === 'student' && (
          <StudentDashboard
            lang={lang}
            student={currentUser}
            hasPasswordProvider={hasPasswordProvider}
            courses={courses}
            categories={categories}
            enrollments={enrollments}
            applications={applications}
            certificates={certificates}
            onBackToCatalog={navigateHome}
            onOpenCourse={openCourse}
            onUpdateProfile={handleUpdateProfile}
            onChangePassword={handleChangePassword}
          />
        )}

        {activeView === 'admin' && currentUser?.role === 'admin' && (
          <AdminDashboard
            lang={lang}
            state={state}
            categories={categories}
            hasPasswordProvider={hasPasswordProvider}
            initialEditingCourseId={adminEditingCourseId}
            onBackToCatalog={navigateHome}
            onCreateCourse={handleCreateCourse}
            onUpdateCourse={handleUpdateCourse}
            onUpdateCourseCover={handleUpdateCourseCover}
            onUploadCourseCoverFile={uploadCourseCoverFile}
            onDeleteCourse={handleDeleteCourse}
            onSaveCategory={handleSaveCategory}
            onDeleteCategory={handleDeleteCategory}
            onApproveApplication={handleApproveApplication}
            onRejectApplication={handleRejectApplication}
            onAssignUserToCourse={handleAssignUser}
            onRemoveUserFromCourse={handleRemoveUserEnrollment}
            onUploadCertificate={handleUploadCertificate}
            onDeleteCertificate={handleDeleteCertificate}
            onToggleAdmin={handleToggleAdmin}
            onOpenCourse={openCourse}
            onChangePassword={handleChangePassword}
          />
        )}
      </div>

      <Footer
        lang={lang}
        currentUser={currentUser}
        onNavigateHome={navigateHome}
        onOpenAuth={() => {
          setPendingCourseAfterAuth(null);
          setAuthModalOpen(true);
        }}
        onOpenStudentDashboard={() => {
          setActiveView('student');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdminDashboard={() => {
          setAdminEditingCourseId(null);
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        needsEmailVerification={needsEmailVerification}
        needsProfileCompletion={needsProfileCompletion}
        initialFullName={firebaseUser?.displayName ?? ''}
        initialEmail={firebaseUser?.email ?? ''}
        isSubmitting={isAuthSubmitting}
        onClose={() => {
          if (!needsEmailVerification && !needsProfileCompletion) {
            setAuthModalOpen(false);
            setPendingCourseAfterAuth(null);
            justSignedInRef.current = false;
          }
        }}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailRegister={handleEmailRegister}
        onResendVerification={handleResendVerification}
        onCheckVerification={handleCheckVerification}
        onResetPassword={handleResetPassword}
        onCompleteProfile={handleCompleteProfile}
        onSignOut={handleLogout}
      />
    </div>
  );
}
