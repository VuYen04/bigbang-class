export type UserRole = 'admin' | 'teacher' | 'student';
export type UserStatus = 'active' | 'blocked';

export interface User {
  _id: string;
  fullName: string;
  email: string;
  avatar: string;
  role: UserRole;
  status: UserStatus;
  bio: string;
  phone: string;
  lastActiveAt: string;
  createdAt: string;
  isOnline?: boolean;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  notificationPreferences: {
    assignments: boolean;
    grades: boolean;
    announcements: boolean;
    discussions: boolean;
  };
  language: 'en' | 'vi';
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  status: 'active' | 'inactive';
  courseCount?: number;
}

export interface MaterialItem {
  _id?: string;
  name: string;
  url: string;
  fileType: string;
  size: number;
  sourceType: 'upload' | 'external' | 'youtube';
}

export interface Lesson {
  _id: string;
  course: string;
  chapter: string;
  title: string;
  description: string;
  content: string;
  videoUrl: string;
  materials: MaterialItem[];
  duration: number;
  order: number;
  isPublished: boolean;
  isCompleted?: boolean;
  notes?: string;
}

export interface Chapter {
  _id: string;
  course: string;
  title: string;
  description: string;
  order: number;
  lessons: Lesson[];
}

export interface Course {
  _id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail: string;
  category: Category;
  teacher: {
    _id: string;
    fullName: string;
    email?: string;
    avatar: string;
    bio?: string;
  };
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  objectives: string[];
  requirements: string[];
  status: 'Draft' | 'Published' | 'Archived';
  startDate?: string;
  endDate?: string;
  maxStudents: number;
  estimatedDuration: string;
  meetingUrl?: string;
  studentCount?: number;
  lessonCount?: number;
  assignmentCount?: number;
  avgProgress?: number;
  isEnrolled?: boolean;
  createdAt: string;
}

export interface Enrollment {
  _id: string;
  student: string | User;
  course: Course;
  enrolledAt: string;
  status: 'active' | 'completed' | 'dropped';
  progress: number;
  completedLessons: string[];
  lastAccessedAt: string;
  totalLessons?: number;
  completedCount?: number;
  nextLesson?: Lesson | null;
}

export interface Submission {
  _id: string;
  assignment: string | Assignment;
  student: string | User;
  content: string;
  files: { name: string; url: string; fileType: string; size: number }[];
  submittedAt: string;
  status: 'Submitted' | 'Late' | 'Graded' | 'Returned';
  score?: number;
  feedback: string;
  gradedBy?: { _id: string; fullName: string };
  gradedAt?: string;
  attemptNumber: number;
}

export interface Assignment {
  _id: string;
  course: Course | { _id: string; title: string; slug: string; teacher?: User };
  title: string;
  description: string;
  attachments: { name: string; url: string; fileType: string; size: number }[];
  openDate?: string;
  dueDate: string;
  maxScore: number;
  allowLateSubmission: boolean;
  status: 'Draft' | 'Published' | 'Closed';
  submission?: Submission | null;
  derivedStatus?: string;
  submissionCount?: number;
  gradedCount?: number;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'assignment' | 'grade' | 'announcement' | 'enrollment' | 'discussion' | 'system';
  relatedId?: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Discussion {
  _id: string;
  course: { _id: string; title: string; slug: string };
  author: { _id: string; fullName: string; avatar: string; role: UserRole };
  title: string;
  content: string;
  likes: string[];
  commentCount: number;
  isPinned: boolean;
  createdAt: string;
}

export interface CommentItem {
  _id: string;
  discussion: string;
  author: { _id: string; fullName: string; avatar: string; role: UserRole };
  content: string;
  parentComment?: string | null;
  likes: string[];
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  type: 'course_start' | 'assignment_due' | 'live_session';
  courseTitle: string;
  link: string;
}
