export type UserRole = 'STUDENT' | 'FACULTY' | 'ADMIN';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';
export type TaskStatus = 'PENDING' | 'COMPLETED';

export interface UserView {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: UserView;
}

export interface SubjectView {
  id: string;
  name: string;
  subjectCode: string;
  description: string | null;
  active: boolean;
}

export interface SubjectAttendance {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  attended: number;
  total: number;
  absent: number;
  late: number;
  percentage: number | null;
}

export interface AttendanceSummary {
  subjectCount: number;
  attended: number;
  total: number;
  percentage: number | null;
  subjects: SubjectAttendance[];
}

export interface AttendanceHistoryItem {
  sessionId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sessionDate: string;
  status: AttendanceStatus;
}

export interface AcademicTask {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  status: TaskStatus;
  overdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentDashboard {
  subjectCount: number;
  attended: number;
  total: number;
  percentage: number | null;
  subjects: SubjectAttendance[];
  upcomingTasks: AcademicTask[];
  overdueTaskCount: number;
}

export interface FacultyDashboardSubject {
  id: string;
  subjectCode: string;
  name: string;
  enrolledStudents: number;
  sessions: number;
}

export interface AttendanceSession {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sessionDate: string;
  note: string | null;
}

export interface FacultyRecord {
  studentId: string;
  studentName: string;
  studentEmail: string;
  status: AttendanceStatus;
  sessionDate: string;
}

export interface AdminDashboard {
  userCount: number;
  activeUserCount: number;
  subjectCount: number;
  activeSubjectCount: number;
  facultyAssignmentCount: number;
  enrollmentCount: number;
}

export interface Relationship {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
}

export interface ApiError {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}
