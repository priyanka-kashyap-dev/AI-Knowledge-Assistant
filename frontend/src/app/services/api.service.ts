import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface OrgUsage {
  questionsAsked: number;
  answered: number;
  unableToAnswer: number;
  humanReview: number;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  email: string;
  assistantToken: string;
  usage: OrgUsage;
}

export interface AuthResponse {
  token: string;
  organization: OrganizationSummary;
}

export interface DocumentItem {
  _id: string;
  fileName: string;
  pageCount: number;
  sizeBytes: number;
  chunkCount: number;
  status: string;
  createdAt: string;
}

export interface DashboardResponse {
  organization: OrganizationSummary;
  assistantUrl: string;
  embedCode: string;
  limits: {
    documentCount: number;
    maxDocuments: number;
    maxPagesPerPdf: number;
    maxPdfSizeMb: number;
  };
}

export interface AskSource {
  file: string;
  page: number;
}

export interface AskResponse {
  answer: string;
  sources: AskSource[];
  decisions: any[];
  status:
    | 'answered'
    | 'eligible'
    | 'not_eligible'
    | 'needs_more_info'
    | 'human_review'
    | 'not_in_knowledge_base';
}

const JWT_STORAGE_KEY = 'aka_admin_jwt';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private apiBase = '/api';

  getToken(): string | null {
    return localStorage.getItem(JWT_STORAGE_KEY);
  }

  setToken(token: string): void {
    localStorage.setItem(JWT_STORAGE_KEY, token);
  }

  clearToken(): void {
    localStorage.removeItem(JWT_STORAGE_KEY);
  }

  isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  private authHeaders(): HttpHeaders {
    const token = this.getToken() || '';
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/auth/register`, {
      name,
      email,
      password,
    });
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBase}/auth/login`, {
      email,
      password,
    });
  }

  getDashboard(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(`${this.apiBase}/org/dashboard`, {
      headers: this.authHeaders(),
    });
  }

  regenerateAssistantToken(): Observable<{
    assistantToken: string;
    assistantUrl: string;
    embedCode: string;
  }> {
    return this.http.post<{
      assistantToken: string;
      assistantUrl: string;
      embedCode: string;
    }>(`${this.apiBase}/org/regenerate-token`, {}, { headers: this.authHeaders() });
  }

  listDocuments(): Observable<{ documents: DocumentItem[]; limits: DashboardResponse['limits'] }> {
    return this.http.get<{ documents: DocumentItem[]; limits: DashboardResponse['limits'] }>(
      `${this.apiBase}/documents`,
      { headers: this.authHeaders() }
    );
  }

  uploadDocument(file: File): Observable<{ document: DocumentItem; chunksIndexed: number }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ document: DocumentItem; chunksIndexed: number }>(
      `${this.apiBase}/documents/upload`,
      formData,
      { headers: this.authHeaders() }
    );
  }

  deleteDocument(id: string): Observable<{ deleted: boolean; documentId: string }> {
    return this.http.delete<{ deleted: boolean; documentId: string }>(
      `${this.apiBase}/documents/${id}`,
      { headers: this.authHeaders() }
    );
  }

  validateAssistantToken(token: string): Observable<{ organizationName: string; valid: boolean }> {
    return this.http.get<{ organizationName: string; valid: boolean }>(
      `${this.apiBase}/assistant/${encodeURIComponent(token)}`
    );
  }

  askAssistant(token: string, question: string): Observable<AskResponse> {
    return this.http.post<AskResponse>(`${this.apiBase}/ask`, { token, question });
  }
}
