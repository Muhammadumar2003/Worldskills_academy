export type Language = 'uz' | 'ru';

export type CourseCategory = string;

export const DEFAULT_CATEGORY_NAME = 'WorldSkills milliy eksperti';

export interface CategoryItem {
  id: string;
  nameUz: string;
  nameRu: string;
  order: number;
  createdAt: string;
  updatedAt?: string;
}

export type UserRole = 'admin' | 'student';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface SyllabusModule {
  id: string;
  title: string;
  duration: string;
  summary: string;
}

export interface CourseMaterial {
  id: string;
  title: string;
  type: 'video' | 'pdf' | 'criteria';
  durationOrSize: string;
  url: string;
  description: string;
}

export interface Course {
  id: string;
  title: string;
  skillCode: string;
  category: CourseCategory;
  instructor: string;
  instructorTitle: string;
  rating: number;
  studentsCount: number;
  duration: string;
  price: number; // 0 means Bepul
  thumbnail: string; // image path or 'svg:...'
  shortDescription: string;
  worldSkillsOverview: string;
  targetSkills: string[];
  syllabus: SyllabusModule[];
  materials: CourseMaterial[];
  telegramLink: string;
  createdAt: string;
}

export interface User {
  id: string;
  uid?: string;
  fullName: string;
  contact: string;
  phone?: string;
  email?: string;
  birthYear?: string;
  region?: string;
  profession?: string;
  organization?: string;
  additionalInfo?: string;
  login?: string;
  password?: string;
  role: UserRole;
  createdAt: string;
}

export interface Certificate {
  id: string;
  userId: string;
  courseId: string;
  studentName?: string;
  courseTitle?: string;
  title: string;
  certificateNumber: string;
  issuedAt: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'link' | 'digital';
  fileDataUrl: string;
  note?: string;
  uploadedAt: string;
}

export interface EnrollmentApplication {
  id: string;
  userId: string;
  courseId: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedAt?: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  source: 'application' | 'admin_assigned';
}

export interface StudentReview {
  id: string;
  userId: string;
  authorName: string;
  courseTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AcademyState {
  courses: Course[];
  users: User[];
  applications: EnrollmentApplication[];
  enrollments: Enrollment[];
  certificates: Certificate[];
  reviews: StudentReview[];
  currentUserId: string | null;
}
