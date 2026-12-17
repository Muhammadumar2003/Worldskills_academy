import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type User as FirebaseUser,
} from 'firebase/auth';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  storage,
} from '../firebase';
import { SEED_CATEGORIES, SEED_COURSES } from '../data/seedData';
import {
  DEFAULT_CATEGORY_NAME,
  type CategoryItem,
  type Certificate,
  type Course,
  type CourseMaterial,
  type Enrollment,
  type EnrollmentApplication,
  type StudentReview,
  type User,
} from '../types/academy';
import {
  validateCategoryInput,
  validateCourseThumbnail,
  type CategoryInput,
  type CourseInput,
  type ReviewInput,
  type UpdateProfilePayload,
  type UploadCertificatePayload,
} from '../utils/academyLogic';

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function clampStr(val: unknown, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmailPassword(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmailPassword(email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await sendEmailVerification(cred.user);
  return cred;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) return;
  await sendEmailVerification(auth.currentUser);
}

export async function reloadAndVerifyCurrentUser(): Promise<boolean> {
  if (!auth.currentUser) return false;
  await reload(auth.currentUser);
  if (auth.currentUser.emailVerified) {
    await auth.currentUser.getIdToken(true);
    return true;
  }
  return false;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export function hasPasswordSignInProvider(user: FirebaseUser | null | undefined): boolean {
  return Boolean(user?.providerData?.some((provider) => provider.providerId === 'password'));
}

export async function changeCurrentUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw Object.assign(new Error('No authenticated user'), { code: 'auth/user-not-found' });
  }

  if (hasPasswordSignInProvider(user)) {
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
    return;
  }

  const passwordCred = EmailAuthProvider.credential(user.email, newPassword);
  try {
    await linkWithCredential(user, passwordCred);
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(user, googleProvider);
      await linkWithCredential(user, passwordCred);
      return;
    }
    if (code === 'auth/provider-already-linked') {
      await reauthenticateWithPopup(user, googleProvider);
      await updatePassword(user, newPassword);
      return;
    }
    throw error;
  }
}

export function mapUserDoc(id: string, data: Record<string, unknown>): User {
  const phone = clampStr(data.phone, 32);
  const email = clampStr(data.email, 160);
  return {
    id,
    uid: clampStr(data.uid, 128) || id,
    fullName: clampStr(data.fullName, 120),
    phone,
    email,
    contact: [phone, email].filter(Boolean).join(' · '),
    birthYear: clampStr(data.birthYear, 4) || undefined,
    region: clampStr(data.region, 80) || undefined,
    profession: clampStr(data.profession, 140) || undefined,
    organization: clampStr(data.organization, 180) || undefined,
    additionalInfo: clampStr(data.additionalInfo, 600) || undefined,
    login: email.split('@')[0] || id.slice(0, 10),
    role: data.role === 'admin' ? 'admin' : 'student',
    createdAt: toIsoString(data.createdAt),
  };
}

export function mapCourseDoc(id: string, data: Record<string, unknown>): Course {
  const rawCategory = clampStr(data.category, 100);
  const category =
    !rawCategory || rawCategory === 'Ekspertlik asoslari' ? DEFAULT_CATEGORY_NAME : rawCategory;
  return {
    id,
    title: clampStr(data.title, 180),
    skillCode: clampStr(data.skillCode, 32),
    category,
    instructor: clampStr(data.instructor, 120),
    instructorTitle: clampStr(data.instructorTitle, 160),
    rating: typeof data.rating === 'number' ? data.rating : 5.0,
    studentsCount: typeof data.studentsCount === 'number' ? data.studentsCount : 0,
    duration: clampStr(data.duration, 60),
    price: typeof data.price === 'number' ? data.price : 0,
    thumbnail: clampStr(data.thumbnail, 200000) || 'svg:default',
    shortDescription: clampStr(data.shortDescription, 600),
    worldSkillsOverview: clampStr(data.worldSkillsOverview, 2000),
    targetSkills: Array.isArray(data.targetSkills)
      ? data.targetSkills.map((s) => clampStr(s, 200)).slice(0, 20)
      : [],
    syllabus: Array.isArray(data.syllabus) ? (data.syllabus as Course['syllabus']).slice(0, 20) : [],
    materials: [],
    telegramLink: '',
    createdAt: toIsoString(data.createdAt),
  };
}

export function subscribePublicCategories(
  onData: (categories: CategoryItem[]) => void
): Unsubscribe {
  const path = 'categories';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CategoryItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        const nameUz = clampStr(data.nameUz, 100) || DEFAULT_CATEGORY_NAME;
        return {
          id: d.id,
          nameUz,
          nameRu: clampStr(data.nameRu, 100) || nameUz,
          order: typeof data.order === 'number' ? data.order : 1,
          createdAt: toIsoString(data.createdAt),
          updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
        };
      });
      items.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicCourses(
  onData: (courses: Course[]) => void
): Unsubscribe {
  const path = 'courses';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapCourseDoc(d.id, d.data()));
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicReviews(
  onData: (reviews: StudentReview[]) => void
): Unsubscribe {
  const path = 'reviews';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StudentReview[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: clampStr(data.userId, 128),
          authorName: clampStr(data.authorName, 120),
          courseTitle: clampStr(data.courseTitle, 180),
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: clampStr(data.comment, 800),
          createdAt: toIsoString(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOwnProfile(
  uid: string,
  onData: (user: User | null) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapUserDoc(snap.id, snap.data()));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeAdminFlag(
  uid: string,
  onData: (isMarkedAdmin: boolean) => void
): Unsubscribe {
  const path = `admins/${uid}`;
  return onSnapshot(
    doc(db, 'admins', uid),
    (snap) => onData(snap.exists()),
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeAllUsers(onData: (users: User[]) => void): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => mapUserDoc(d.id, d.data()));
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeApplications(
  uid: string,
  isAdmin: boolean,
  onData: (apps: EnrollmentApplication[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: EnrollmentApplication[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: clampStr(data.userId, 128),
          courseId: clampStr(data.courseId, 128),
          status: (data.status as EnrollmentApplication['status']) || 'pending',
          submittedAt: toIsoString(data.submittedAt),
          reviewedAt: data.reviewedAt ? toIsoString(data.reviewedAt) : undefined,
        };
      });
      list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeEnrollments(
  uid: string,
  isAdmin: boolean,
  onData: (enrollments: Enrollment[]) => void
): Unsubscribe {
  const path = 'enrollments';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Enrollment[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: clampStr(data.userId, 128),
          courseId: clampStr(data.courseId, 128),
          source: data.source === 'admin_assigned' ? 'admin_assigned' : 'application',
          enrolledAt: toIsoString(data.enrolledAt),
        };
      });
      list.sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCertificates(
  uid: string,
  isAdmin: boolean,
  onData: (certs: Certificate[]) => void
): Unsubscribe {
  const path = 'certificates';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('userId', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Certificate[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: clampStr(data.userId, 128),
          courseId: clampStr(data.courseId, 128),
          studentName: clampStr(data.studentName, 120) || undefined,
          courseTitle: clampStr(data.courseTitle, 180) || undefined,
          title: clampStr(data.title, 200),
          certificateNumber: clampStr(data.certificateNumber, 64),
          issuedAt: clampStr(data.issuedAt, 40),
          fileName: clampStr(data.fileName, 180),
          fileType: (data.fileType as Certificate['fileType']) || 'digital',
          fileDataUrl: clampStr(data.fileUrl, 2000),
          note: clampStr(data.note, 500) || undefined,
          uploadedAt: toIsoString(data.uploadedAt),
        };
      });
      list.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function fetchCoursePrivateAccess(
  courseId: string
): Promise<{ telegramLink: string; materials: CourseMaterial[] } | null> {
  const path = `courses/${courseId}/private/access`;
  try {
    const snap = await getDoc(doc(db, 'courses', courseId, 'private', 'access'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      telegramLink: clampStr(data.telegramLink, 300),
      materials: Array.isArray(data.materials) ? (data.materials as CourseMaterial[]) : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const DELETED_SEED_PREFIX = 'ws_deleted_seed_';

export function isSeedCourseMarkedDeleted(courseId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${DELETED_SEED_PREFIX}${courseId}`) === '1';
  } catch {
    return false;
  }
}

export function markSeedCourseDeleted(courseId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${DELETED_SEED_PREFIX}${courseId}`, '1');
  } catch {
    // ignore storage access errors
  }
}

export async function ensureSeedCourseForAdmin(): Promise<void> {
  for (const seed of SEED_COURSES) {
    if (isSeedCourseMarkedDeleted(seed.id)) continue;
    const courseRef = doc(db, 'courses', seed.id);
    try {
      const existingSnap = await getDoc(courseRef);
      if (!existingSnap.exists()) {
        const batch = writeBatch(db);
        batch.set(courseRef, {
          title: clampStr(seed.title, 180),
          skillCode: clampStr(seed.skillCode, 32),
          category: seed.category,
          instructor: clampStr(seed.instructor, 120),
          instructorTitle: clampStr(seed.instructorTitle, 160),
          rating: seed.rating,
          studentsCount: seed.studentsCount,
          duration: clampStr(seed.duration, 60),
          price: seed.price,
          thumbnail: clampStr(seed.thumbnail, 200000),
          shortDescription: clampStr(seed.shortDescription, 600),
          worldSkillsOverview: clampStr(seed.worldSkillsOverview, 2000),
          targetSkills: seed.targetSkills.slice(0, 20),
          syllabus: seed.syllabus.slice(0, 20),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'courses', seed.id, 'private', 'access'), {
          telegramLink: clampStr(seed.telegramLink, 300),
          materials: seed.materials.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else if (existingSnap.data()?.category === 'Ekspertlik asoslari') {
        await updateDoc(courseRef, {
          category: DEFAULT_CATEGORY_NAME,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `courses/${seed.id}`);
    }
  }

  // Seed default single category ("WorldSkills milliy eksperti") once if categories collection is empty
  const defaultCat = SEED_CATEGORIES[0];
  if (defaultCat) {
    try {
      const existingCats = await getDocs(query(collection(db, 'categories'), limit(1)));
      if (existingCats.empty) {
        await setDoc(doc(db, 'categories', defaultCat.id), {
          nameUz: defaultCat.nameUz,
          nameRu: defaultCat.nameRu,
          order: defaultCat.order,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `categories/${defaultCat.id}`);
    }
  }
}

export async function saveCategoryDoc(
  categoryId: string | null,
  input: CategoryInput,
  existingCategories: CategoryItem[],
  affectedCourseIds: string[] = []
): Promise<string | null> {
  const checked = validateCategoryInput(input, existingCategories, categoryId);
  if (checked.error) return checked.error;

  const id = categoryId ? sanitizeId(categoryId) : sanitizeId(`cat_${Date.now()}`);
  const path = `categories/${id}`;
  try {
    const batch = writeBatch(db);
    if (!categoryId) {
      batch.set(doc(db, 'categories', id), {
        nameUz: checked.nameUz,
        nameRu: checked.nameRu,
        order: checked.order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(doc(db, 'categories', id), {
        nameUz: checked.nameUz,
        nameRu: checked.nameRu,
        order: checked.order,
        updatedAt: serverTimestamp(),
      });
      for (const cid of affectedCourseIds) {
        batch.update(doc(db, 'courses', cid), {
          category: checked.nameUz,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
    return null;
  } catch (error) {
    handleFirestoreError(error, categoryId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategoryDoc(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveUserProfileDoc(
  uid: string,
  payload: UpdateProfilePayload,
  isNew: boolean,
  role: 'student' | 'admin'
): Promise<string | null> {
  const fullName = clampStr(payload.fullName, 120);
  const phone = clampStr(payload.phone, 32);
  const email = clampStr(payload.email, 160);
  const birthYear = clampStr(payload.birthYear ?? '', 4);
  const region = clampStr(payload.region ?? '', 80);
  const profession = clampStr(payload.profession ?? '', 140);
  const organization = clampStr(payload.organization ?? '', 180);
  const additionalInfo = clampStr(payload.additionalInfo ?? '', 600);

  if (fullName.length < 2) return "F.I.Sh ni to'liq kiriting.";
  if (phone.length < 7) return "Telefon raqamingizni to'g'ri kiriting.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Email manzilingizni to'g'ri kiriting.";
  if (birthYear && !/^(19|20)\d{2}$/.test(birthYear)) {
    return "Tug'ilgan yilni 4 xonali ko'rinishda kiriting (masalan: 2002).";
  }

  const path = `users/${uid}`;
  const docPayload: Record<string, unknown> = {
    uid,
    fullName,
    phone,
    email,
    role,
    updatedAt: serverTimestamp(),
  };
  if (birthYear) docPayload.birthYear = birthYear;
  if (region) docPayload.region = region;
  if (profession) docPayload.profession = profession;
  if (organization) docPayload.organization = organization;
  if (additionalInfo) docPayload.additionalInfo = additionalInfo;

  try {
    if (isNew) {
      docPayload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'users', uid), docPayload);
    } else {
      await updateDoc(doc(db, 'users', uid), {
        fullName,
        phone,
        email,
        birthYear,
        region,
        profession,
        organization,
        additionalInfo,
        updatedAt: serverTimestamp(),
      });

      const reviewsQ = query(
        collection(db, 'reviews'),
        where('userId', '==', uid),
        limit(25)
      );
      const revSnap = await getDocs(reviewsQ);
      if (!revSnap.empty) {
        const batch = writeBatch(db);
        revSnap.docs.forEach((d) => {
          batch.update(d.ref, { authorName: fullName });
        });
        await batch.commit();
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function createApplicationDoc(
  userId: string,
  courseId: string
): Promise<{ created: boolean; reason?: 'not_seeded' }> {
  const path = 'applications';
  try {
    const courseSnap = await getDoc(doc(db, 'courses', courseId));
    if (!courseSnap.exists()) {
      return { created: false, reason: 'not_seeded' };
    }
    const appId = sanitizeId(`app_${userId}_${courseId}_${Date.now()}`);
    await setDoc(doc(db, path, appId), {
      userId,
      courseId,
      status: 'pending',
      submittedAt: serverTimestamp(),
    });
    return { created: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveApplicationDoc(
  applicationId: string,
  userId: string,
  courseId: string
): Promise<void> {
  const path = `applications/${applicationId}`;
  const enrollmentId = sanitizeId(`${userId}_${courseId}`);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'applications', applicationId), {
      status: 'approved',
      reviewedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'enrollments', enrollmentId), {
      userId,
      courseId,
      source: 'application',
      enrolledAt: serverTimestamp(),
    });
    batch.update(doc(db, 'courses', courseId), {
      studentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectApplicationDoc(applicationId: string): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      status: 'rejected',
      reviewedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignUserToCourseDoc(
  userId: string,
  courseId: string,
  pendingAppIds: string[]
): Promise<void> {
  const enrollmentId = sanitizeId(`${userId}_${courseId}`);
  const path = `enrollments/${enrollmentId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'enrollments', enrollmentId), {
      userId,
      courseId,
      source: 'admin_assigned',
      enrolledAt: serverTimestamp(),
    });
    for (const appId of pendingAppIds) {
      batch.update(doc(db, 'applications', appId), {
        status: 'approved',
        reviewedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'courses', courseId), {
      studentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeUserFromCourseDoc(
  userId: string,
  courseId: string,
  currentStudentsCount: number
): Promise<void> {
  const enrollmentId = sanitizeId(`${userId}_${courseId}`);
  const path = `enrollments/${enrollmentId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'enrollments', enrollmentId));
    batch.update(doc(db, 'courses', courseId), {
      studentsCount: Math.max(0, currentStudentsCount - 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const MAX_COVER_DATA_URL_LEN = 165000;

async function compressCoverImageToDataUrl(file: File): Promise<string> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Image compression requires a browser environment');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width || 960;
    const srcH = img.naturalHeight || img.height || 540;
    const attempts: Array<{ maxWidth: number; quality: number; mime: string }> = [
      { maxWidth: 960, quality: 0.82, mime: 'image/webp' },
      { maxWidth: 960, quality: 0.72, mime: 'image/jpeg' },
      { maxWidth: 768, quality: 0.68, mime: 'image/jpeg' },
      { maxWidth: 640, quality: 0.58, mime: 'image/jpeg' },
      { maxWidth: 480, quality: 0.5, mime: 'image/jpeg' },
    ];

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxWidth / Math.max(1, srcW));
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const dataUrl = canvas.toDataURL(attempt.mime, attempt.quality);
      if (
        /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl) &&
        dataUrl.length <= MAX_COVER_DATA_URL_LEN
      ) {
        return dataUrl;
      }
    }

    throw new Error('Rasmni yetarlicha siqib bo‘lmadi');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadCourseCoverFile(
  courseKey: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedMimes.includes(file.type.toLowerCase())) {
    return { error: 'Faqat JPG, PNG yoki WEBP rasm faylini yuklash mumkin.' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { error: 'Rasm hajmi 10 MB dan oshmasligi kerak.' };
  }

  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const key = sanitizeId(courseKey || `course_${Date.now()}`);
    const storageRef = ref(storage, `courses/covers/${key}_${Date.now()}_${safeName}`);

    // If Firebase Storage is not provisioned or rules block writes, fail fast and fall back to compressed cover
    const storageUploadPromise = (async () => {
      await uploadBytes(storageRef, file);
      return await getDownloadURL(storageRef);
    })();
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('storage-timeout')), 3500)
    );

    const url = await Promise.race([storageUploadPromise, timeoutPromise]);
    if (url.length <= 500) {
      return { url };
    }
  } catch {
    // Fallback to client-side optimized raster image stored directly in Firestore
  }

  try {
    const compressedUrl = await compressCoverImageToDataUrl(file);
    return { url: compressedUrl };
  } catch {
    return {
      error:
        "Rasm faylini qayta ishlab bo‘lmadi. Boshqa JPG/PNG rasm tanlang yoki rasm havolasini (https://...) kiriting.",
    };
  }
}

export async function updateCourseCoverDoc(
  courseId: string,
  thumbnail: string
): Promise<string | null> {
  const cleanThumb = clampStr(thumbnail, 200000);
  const thumbErr = validateCourseThumbnail(cleanThumb);
  if (thumbErr) return thumbErr;

  const path = `courses/${courseId}`;
  try {
    await updateDoc(doc(db, 'courses', courseId), {
      thumbnail: cleanThumb,
      updatedAt: serverTimestamp(),
    });
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCourseDoc(
  courseId: string | null,
  input: CourseInput
): Promise<string | null> {
  const title = clampStr(input.title, 180);
  const telegramLink = clampStr(input.telegramLink, 300);
  const thumbnail = clampStr(input.thumbnail || 'svg:default', 200000);
  if (!title) return 'Kurs nomini kiriting.';
  if (!telegramLink) return 'Maxfiy Telegram guruh havolasini kiriting.';
  const thumbErr = validateCourseThumbnail(thumbnail);
  if (thumbErr) return thumbErr;

  const id = courseId ? sanitizeId(courseId) : sanitizeId(`course_${Date.now()}`);
  const path = `courses/${id}`;
  try {
    const batch = writeBatch(db);
    const courseData: Record<string, unknown> = {
      title,
      skillCode: clampStr(input.skillCode || 'WSOS-NEW', 32),
      category: input.category,
      instructor: clampStr(input.instructor || 'Dadaxon Hushmurodov', 120),
      instructorTitle: clampStr(
        input.instructorTitle || 'WorldSkills Uzbekistan Texnik Delegati',
        160
      ),
      duration: clampStr(input.duration || '6 hafta', 60),
      price: Math.max(0, Number(input.price) || 0),
      thumbnail,
      shortDescription: clampStr(input.shortDescription, 600),
      worldSkillsOverview: clampStr(input.worldSkillsOverview || input.shortDescription, 2000),
      targetSkills: input.targetSkills.filter(Boolean).slice(0, 20),
      syllabus: input.syllabus.slice(0, 20),
      updatedAt: serverTimestamp(),
    };

    if (!courseId) {
      courseData.rating = 5.0;
      courseData.studentsCount = 0;
      courseData.createdAt = serverTimestamp();
      batch.set(doc(db, 'courses', id), courseData);
    } else {
      batch.update(doc(db, 'courses', id), courseData);
    }

    batch.set(doc(db, 'courses', id, 'private', 'access'), {
      telegramLink,
      materials: input.materials.slice(0, 40),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return null;
  } catch (error) {
    handleFirestoreError(error, courseId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCourseDoc(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'courses', courseId, 'private', 'access'));
    batch.delete(doc(db, 'courses', courseId));
    await batch.commit();
    markSeedCourseDeleted(courseId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadCertificateDoc(
  payload: UploadCertificatePayload & { studentName: string; courseTitle: string },
  file?: File | null
): Promise<string | null> {
  const title = clampStr(payload.title, 200);
  const certificateNumber = clampStr(payload.certificateNumber, 64);
  const issuedAt = clampStr(payload.issuedAt, 40);
  const studentName = clampStr(payload.studentName, 120);
  const courseTitle = clampStr(payload.courseTitle, 180);

  if (title.length < 3) return 'Sertifikat nomini kiriting.';
  if (certificateNumber.length < 2) return 'Sertifikat raqamini kiriting.';
  if (!issuedAt) return 'Berilgan sanani tanlang.';

  const certId = sanitizeId(`cert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  let fileUrl = clampStr(payload.fileDataUrl, 2000);
  let fileName = clampStr(payload.fileName, 180);
  let fileType: Certificate['fileType'] = payload.fileType;

  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      return 'Fayl hajmi 5 MB dan oshmasligi kerak.';
    }
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
      const storageRef = ref(storage, `certificates/${payload.userId}/${certId}_${safeName}`);
      await uploadBytes(storageRef, file);
      fileUrl = await getDownloadURL(storageRef);
      fileName = clampStr(file.name, 180);
      fileType = file.type.startsWith('image/') ? 'image' : 'pdf';
    } catch {
      return "Firebase Storage hali yoqilmagan yoki ruxsat etilmagan. Hujjat URL manzilini kiriting yoki raqamli sertifikat sifatida saqlang.";
    }
  } else if (!fileUrl) {
    // Issue official verified digital certificate without Storage/external URL
    fileType = 'digital';
    fileName = `${certificateNumber}.svg`;
    fileUrl = '';
  } else {
    fileType = 'link';
    fileName = fileName || `${certificateNumber}-havola`;
  }

  const path = `certificates/${certId}`;
  const docPayload: Record<string, unknown> = {
    userId: payload.userId,
    courseId: payload.courseId,
    studentName,
    courseTitle,
    title,
    certificateNumber,
    issuedAt,
    fileName,
    fileType,
    fileUrl,
    uploadedAt: serverTimestamp(),
  };
  const note = clampStr(payload.note ?? '', 500);
  if (note) docPayload.note = note;

  try {
    await setDoc(doc(db, 'certificates', certId), docPayload);
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCertificateDoc(certificateId: string): Promise<void> {
  const path = `certificates/${certificateId}`;
  try {
    await deleteDoc(doc(db, 'certificates', certificateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createReviewDoc(
  userId: string,
  authorName: string,
  input: ReviewInput
): Promise<string | null> {
  const comment = clampStr(input.comment, 800);
  if (comment.length < 5) {
    return "Fikr matni kamida 5 ta belgidan iborat bo'lishi kerak.";
  }
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const courseTitle = clampStr(
    input.courseTitle || "WorldSkills milliy ekspertlik asoslari Farg'ona",
    180
  );
  const reviewId = sanitizeId(`rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      userId,
      authorName: clampStr(authorName, 120),
      courseTitle,
      rating,
      comment,
      createdAt: serverTimestamp(),
    });
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReviewDoc(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleAdminGrantDoc(
  targetUser: User,
  grant: boolean
): Promise<void> {
  const path = `admins/${targetUser.id}`;
  try {
    const batch = writeBatch(db);
    if (grant) {
      batch.set(doc(db, 'admins', targetUser.id), {
        uid: targetUser.id,
        email: clampStr(targetUser.email || `${targetUser.id}@worldskills.uz`, 160),
        grantedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', targetUser.id), {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(doc(db, 'admins', targetUser.id));
      batch.update(doc(db, 'users', targetUser.id), {
        role: 'student',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { ADMIN_EMAIL };
