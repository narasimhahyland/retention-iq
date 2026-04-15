import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AuthResponse, RecordItem, RetentionPolicy, DashboardData,
  AiInsight, ChatResponse, ClassificationResult, PaginatedResponse, ExceptionData
} from '../models/interfaces';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private baseUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  // Auth
  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, { email, password });
  }

  // Records
  getRecords(params: Record<string, string> = {}): Observable<PaginatedResponse<RecordItem>> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) httpParams = httpParams.set(key, value);
    });
    return this.http.get<PaginatedResponse<RecordItem>>(`${this.baseUrl}/records`, { params: httpParams });
  }

  getRecord(id: string): Observable<RecordItem> {
    return this.http.get<RecordItem>(`${this.baseUrl}/records/${id}`);
  }

  updateRecord(id: string, data: Partial<RecordItem>): Observable<RecordItem> {
    return this.http.patch<RecordItem>(`${this.baseUrl}/records/${id}`, data);
  }

  bulkAction(recordIds: string[], action: string): Observable<{ success: boolean; affected: number; newStatus: string }> {
    return this.http.post<any>(`${this.baseUrl}/records/bulk-action`, { recordIds, action });
  }

  getAllRecordIds(params: Record<string, string> = {}): Observable<{ ids: string[]; total: number }> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) httpParams = httpParams.set(key, value);
    });
    return this.http.get<{ ids: string[]; total: number }>(`${this.baseUrl}/records/ids`, { params: httpParams });
  }

  createRecord(data: any): Observable<RecordItem> {
    return this.http.post<RecordItem>(`${this.baseUrl}/records`, data);
  }

  // Policies
  getPolicies(): Observable<RetentionPolicy[]> {
    return this.http.get<RetentionPolicy[]>(`${this.baseUrl}/policies`);
  }

  getPolicy(id: string): Observable<RetentionPolicy> {
    return this.http.get<RetentionPolicy>(`${this.baseUrl}/policies/${id}`);
  }

  // Compliance
  getDashboard(params?: Record<string, string>): Observable<DashboardData> {
    let httpParams = new HttpParams();
    if (params) Object.entries(params).forEach(([k, v]) => { if (v) httpParams = httpParams.set(k, v); });
    return this.http.get<DashboardData>(`${this.baseUrl}/compliance/dashboard`, { params: httpParams });
  }

  getExceptions(params?: Record<string, string>): Observable<ExceptionData> {
    let httpParams = new HttpParams();
    if (params) Object.entries(params).forEach(([k, v]) => { if (v) httpParams = httpParams.set(k, v); });
    return this.http.get<ExceptionData>(`${this.baseUrl}/compliance/exceptions`, { params: httpParams });
  }

  runScan(recordIds?: string[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/ai/scan`, { recordIds });
  }

  // AI
  chat(message: string): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${this.baseUrl}/ai/chat`, { message });
  }

  explainRecord(recordId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/ai/explain/${recordId}`);
  }

  getInsights(): Observable<{ insights: AiInsight[] }> {
    return this.http.get<{ insights: AiInsight[] }>(`${this.baseUrl}/ai/insights`);
  }

  classifyFile(fileName: string, fileContent?: string): Observable<ClassificationResult> {
    return this.http.post<ClassificationResult>(`${this.baseUrl}/ai/classify`, { fileName, fileContent });
  }

  aiSearch(query: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/ai/search`, { query });
  }

  // Audit
  getAuditLogs(recordId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/audit/${recordId}`);
  }
}
