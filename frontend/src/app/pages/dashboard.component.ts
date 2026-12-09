import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, DashboardResponse, DocumentItem } from '../services/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-container">
      <div class="space-between" style="margin-bottom: 20px;">
        <div>
          <h1 style="margin-bottom: 4px;">
            {{ dashboard()?.organization?.name || 'Organization Dashboard' }}
          </h1>
          <span class="muted">{{ dashboard()?.organization?.email }}</span>
        </div>
        <div class="row">
          <a routerLink="/workflow" class="muted" style="font-weight: 600;">Workflow</a>
          <a routerLink="/dev-script" class="muted" style="font-weight: 600;">Dev Script</a>
          <button class="secondary" (click)="logout()">Log Out</button>
        </div>
      </div>

      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }
      @if (notice()) {
        <div class="success-banner">{{ notice() }}</div>
      }

      @if (dashboard(); as dash) {
        <!-- Usage Summary -->
        <div class="card">
          <h2>Usage Overview</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px;">
            <div style="background:#f8fafc; padding:12px; border-radius:8px; border:1px solid #e2e8f0;">
              <div class="muted">Questions Asked</div>
              <div style="font-size:1.5rem; font-weight:700;">{{ dash.organization.usage.questionsAsked }}</div>
            </div>
            <div style="background:#f0fdf4; padding:12px; border-radius:8px; border:1px solid #bbf7d0;">
              <div class="muted">Answered</div>
              <div style="font-size:1.5rem; font-weight:700; color:#166534;">{{ dash.organization.usage.answered }}</div>
            </div>
            <div style="background:#f8fafc; padding:12px; border-radius:8px; border:1px solid #e2e8f0;">
              <div class="muted">Not in Knowledge Base</div>
              <div style="font-size:1.5rem; font-weight:700; color:#475569;">{{ dash.organization.usage.unableToAnswer }}</div>
            </div>
            <div style="background:#fffbeb; padding:12px; border-radius:8px; border:1px solid #fde68a;">
              <div class="muted">Human Review</div>
              <div style="font-size:1.5rem; font-weight:700; color:#92400e;">{{ dash.organization.usage.humanReview }}</div>
            </div>
          </div>
        </div>

        <!-- Assistant URL & Embed Code -->
        <div class="card">
          <div class="space-between" style="margin-bottom: 10px;">
            <h2 style="margin-bottom: 0;">Public Assistant & Embed</h2>
            <button class="secondary" (click)="regenerateToken()" [disabled]="regenerating()">
              {{ regenerating() ? 'Regenerating...' : 'Regenerate Token' }}
            </button>
          </div>

          <p class="muted" style="margin-top: 0;">
            Visitors can ask questions without logging in. Regenerating immediately invalidates the old URL.
          </p>

          <label>Assistant URL</label>
          <div class="row" style="margin-bottom: 12px;">
            <input type="text" [value]="dash.assistantUrl" readonly style="flex:1; margin-bottom:0;" />
            <a [href]="dash.assistantUrl" target="_blank" style="font-weight:600; white-space:nowrap;">Open Chat ↗</a>
            <button type="button" class="secondary" (click)="copyText(dash.assistantUrl, 'Assistant URL copied!')">
              Copy URL
            </button>
          </div>

          <label>Iframe Embed Code</label>
          <textarea rows="3" readonly style="font-family: monospace; font-size: 0.85rem;">{{ dash.embedCode }}</textarea>
          <button type="button" class="secondary" (click)="copyText(dash.embedCode, 'Embed code copied!')">
            Copy Embed Code
          </button>
        </div>

        <!-- Knowledge Base Documents -->
        <div class="card">
          <div class="space-between" style="margin-bottom: 12px;">
            <div>
              <h2 style="margin-bottom: 4px;">Knowledge Base PDFs</h2>
              <span class="muted">
                {{ documents().length }} / {{ dash.limits.maxDocuments }} documents
                • Max {{ dash.limits.maxPagesPerPdf }} pages/PDF
                • Max {{ dash.limits.maxPdfSizeMb }} MB/PDF
              </span>
            </div>
          </div>

          <div class="row" style="margin-bottom: 16px; padding: 12px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1;">
            <input
              #fileInput
              type="file"
              accept=".pdf,application/pdf"
              (change)="onFileSelected($event)"
            />
            <button
              type="button"
              (click)="uploadSelectedFile(fileInput)"
              [disabled]="!selectedFile() || uploading() || documents().length >= dash.limits.maxDocuments"
            >
              {{ uploading() ? 'Processing & Embedding...' : 'Upload PDF' }}
            </button>
          </div>

          @if (documents().length === 0) {
            <p class="muted">No PDFs uploaded yet. Upload your first policy or FAQ document above.</p>
          } @else {
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem;">
                <thead>
                  <tr style="text-align: left; border-bottom: 1px solid #e2e8f0; color: #475569;">
                    <th style="padding: 8px;">File</th>
                    <th style="padding: 8px;">Pages</th>
                    <th style="padding: 8px;">Size</th>
                    <th style="padding: 8px;">Chunks</th>
                    <th style="padding: 8px;">Status</th>
                    <th style="padding: 8px;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (doc of documents(); track doc._id) {
                    <tr style="border-bottom: 1px solid #f1f5f9;">
                      <td style="padding: 10px 8px; font-weight: 600;">{{ doc.fileName }}</td>
                      <td style="padding: 10px 8px;">{{ doc.pageCount }}</td>
                      <td style="padding: 10px 8px;">{{ formatBytes(doc.sizeBytes) }}</td>
                      <td style="padding: 10px 8px;">{{ doc.chunkCount }}</td>
                      <td style="padding: 10px 8px;">
                        <span class="badge badge-answered">{{ doc.status }}</span>
                      </td>
                      <td style="padding: 10px 8px;">
                        <button
                          type="button"
                          class="danger"
                          style="padding: 5px 10px; font-size: 0.8rem;"
                          (click)="deleteDoc(doc)"
                          [disabled]="deletingId() === doc._id"
                        >
                          {{ deletingId() === doc._id ? 'Deleting...' : 'Delete' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else if (!error()) {
        <div class="card"><p class="muted">Loading dashboard...</p></div>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  dashboard = signal<DashboardResponse | null>(null);
  documents = signal<DocumentItem[]>([]);
  selectedFile = signal<File | null>(null);

  uploading = signal(false);
  regenerating = signal(false);
  deletingId = signal<string | null>(null);
  error = signal('');
  notice = signal('');

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.error.set('');
    this.api.getDashboard().subscribe({
      next: (dash) => this.dashboard.set(dash),
      error: (err) => {
        if (err?.status === 401) {
          this.logout();
          return;
        }
        this.error.set(err?.error?.error || 'Failed to load dashboard.');
      },
    });

    this.api.listDocuments().subscribe({
      next: (res) => this.documents.set(res.documents),
      error: (err) => {
        if (err?.status !== 401) {
          this.error.set(err?.error?.error || 'Failed to load documents.');
        }
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.error.set('');
    this.notice.set('');

    if (file) {
      const maxMb = this.dashboard()?.limits?.maxPdfSizeMb ?? 10;
      if (file.size > maxMb * 1024 * 1024) {
        this.error.set(`Selected file exceeds the ${maxMb} MB limit.`);
        this.selectedFile.set(null);
        input.value = '';
        return;
      }
    }
    this.selectedFile.set(file);
  }

  uploadSelectedFile(fileInput: HTMLInputElement): void {
    const file = this.selectedFile();
    if (!file) return;

    this.error.set('');
    this.notice.set('');
    this.uploading.set(true);

    this.api.uploadDocument(file).subscribe({
      next: (res) => {
        this.uploading.set(false);
        this.selectedFile.set(null);
        fileInput.value = '';
        this.notice.set(`Uploaded "${res.document.fileName}" (${res.chunksIndexed} chunks indexed).`);
        this.loadAll();
      },
      error: (err) => {
        this.uploading.set(false);
        if (err?.status === 0) {
          this.error.set('Cannot reach the backend server. Please verify it is running.');
          return;
        }
        this.error.set(err?.error?.error || 'Failed to upload PDF.');
      },
    });
  }

  deleteDoc(doc: DocumentItem): void {
    this.error.set('');
    this.notice.set('');
    this.deletingId.set(doc._id);

    this.api.deleteDocument(doc._id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.notice.set(`Deleted "${doc.fileName}".`);
        this.loadAll();
      },
      error: (err) => {
        this.deletingId.set(null);
        this.error.set(err?.error?.error || 'Failed to delete document.');
      },
    });
  }

  regenerateToken(): void {
    this.error.set('');
    this.notice.set('');
    this.regenerating.set(true);

    this.api.regenerateAssistantToken().subscribe({
      next: (res) => {
        this.regenerating.set(false);
        const current = this.dashboard();
        if (current) {
          this.dashboard.set({
            ...current,
            organization: {
              ...current.organization,
              assistantToken: res.assistantToken,
            },
            assistantUrl: res.assistantUrl,
            embedCode: res.embedCode,
          });
        }
        this.notice.set('Assistant token regenerated. The previous URL is now invalid.');
      },
      error: (err) => {
        this.regenerating.set(false);
        this.error.set(err?.error?.error || 'Failed to regenerate token.');
      },
    });
  }

  copyText(text: string, message: string): void {
    navigator.clipboard.writeText(text).then(
      () => this.notice.set(message),
      () => this.error.set('Could not copy to clipboard.')
    );
  }

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  logout(): void {
    this.api.clearToken();
    this.router.navigate(['/login']);
  }
}
