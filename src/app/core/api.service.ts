import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AcademicTask, AdminDashboard, AttendanceHistoryItem, AttendanceSession, AttendanceSummary,
  FacultyDashboardSubject, FacultyRecord, LoginResponse, Relationship, StudentDashboard,
  SubjectView, TaskStatus, UserRole, UserView,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.base}/auth/login`, { email, password });
  }

  studentDashboard(): Observable<StudentDashboard> {
    return this.http.get<StudentDashboard>(`${this.base}/student/dashboard`);
  }
  attendance(subjectId?: string): Observable<AttendanceSummary> {
    const params = subjectId ? new HttpParams().set('subjectId', subjectId) : undefined;
    return this.http.get<AttendanceSummary>(`${this.base}/student/attendance`, { params });
  }
  attendanceHistory(subjectId?: string): Observable<AttendanceHistoryItem[]> {
    const params = subjectId ? new HttpParams().set('subjectId', subjectId) : undefined;
    return this.http.get<AttendanceHistoryItem[]>(`${this.base}/student/attendance/history`, { params });
  }
  tasks(status?: TaskStatus, overdue?: boolean): Observable<AcademicTask[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (overdue !== undefined) params = params.set('overdue', overdue);
    return this.http.get<AcademicTask[]>(`${this.base}/student/tasks`, { params });
  }
  createTask(input: { title: string; description: string; dueDate: string }): Observable<AcademicTask> {
    return this.http.post<AcademicTask>(`${this.base}/student/tasks`, input);
  }
  updateTask(id: string, input: { title: string; description: string; dueDate: string; status: TaskStatus }): Observable<AcademicTask> {
    return this.http.put<AcademicTask>(`${this.base}/student/tasks/${id}`, input);
  }
  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/student/tasks/${id}`);
  }

  facultyDashboard(): Observable<FacultyDashboardSubject[]> {
    return this.http.get<FacultyDashboardSubject[]>(`${this.base}/faculty/dashboard`);
  }
  facultySubjects(): Observable<SubjectView[]> {
    return this.http.get<SubjectView[]>(`${this.base}/faculty/subjects`);
  }
  studentsForSubject(subjectId: string): Observable<UserView[]> {
    return this.http.get<UserView[]>(`${this.base}/faculty/subjects/${subjectId}/students`);
  }
  sessionsForSubject(subjectId: string): Observable<AttendanceSession[]> {
    return this.http.get<AttendanceSession[]>(`${this.base}/faculty/subjects/${subjectId}/sessions`);
  }
  createSession(subjectId: string, sessionDate: string, note: string): Observable<AttendanceSession> {
    return this.http.post<AttendanceSession>(`${this.base}/attendance-sessions`, { subjectId, sessionDate, note });
  }
  sessionRecords(sessionId: string): Observable<FacultyRecord[]> {
    return this.http.get<FacultyRecord[]>(`${this.base}/attendance-sessions/${sessionId}/records`);
  }
  saveAttendance(sessionId: string, records: Array<{ studentId: string; status: FacultyRecord['status'] }>): Observable<FacultyRecord[]> {
    return this.http.put<FacultyRecord[]>(`${this.base}/attendance-sessions/${sessionId}/records`, { records });
  }

  adminDashboard(): Observable<AdminDashboard> {
    return this.http.get<AdminDashboard>(`${this.base}/admin/dashboard`);
  }
  users(): Observable<UserView[]> { return this.http.get<UserView[]>(`${this.base}/admin/users`); }
  createUser(input: { name: string; email: string; initialPassword: string; role: UserRole; active: boolean }): Observable<UserView> {
    return this.http.post<UserView>(`${this.base}/admin/users`, input);
  }
  updateUser(id: string, input: { name: string; email: string; active: boolean }): Observable<UserView> {
    return this.http.put<UserView>(`${this.base}/admin/users/${id}`, input);
  }
  subjects(): Observable<SubjectView[]> { return this.http.get<SubjectView[]>(`${this.base}/admin/subjects`); }
  saveSubject(id: string | null, input: { name: string; subjectCode: string; description: string; active: boolean }): Observable<SubjectView> {
    return id ? this.http.put<SubjectView>(`${this.base}/admin/subjects/${id}`, input)
      : this.http.post<SubjectView>(`${this.base}/admin/subjects`, input);
  }
  assignments(): Observable<Relationship[]> { return this.http.get<Relationship[]>(`${this.base}/admin/assignments`); }
  enrollments(): Observable<Relationship[]> { return this.http.get<Relationship[]>(`${this.base}/admin/enrollments`); }
  assignFaculty(userId: string, subjectId: string): Observable<Relationship> {
    return this.http.post<Relationship>(`${this.base}/admin/assignments`, { userId, subjectId });
  }
  enrollStudent(userId: string, subjectId: string): Observable<Relationship> {
    return this.http.post<Relationship>(`${this.base}/admin/enrollments`, { userId, subjectId });
  }
  removeAssignment(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/admin/assignments/${id}`); }
  removeEnrollment(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/admin/enrollments/${id}`); }
}
