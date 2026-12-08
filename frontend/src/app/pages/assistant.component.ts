import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService, AskResponse } from '../services/api.service';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  response?: AskResponse;
}

@Component({
  selector: 'app-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div [style.padding]="isEmbed() ? '10px' : '24px 16px'" style="max-width: 820px; margin: 0 auto;">
      <div class="card" style="margin-bottom: 0;">
        <div class="space-between" style="border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px;">
          <div>
            <h2 style="margin-bottom: 2px;">{{ orgName() || 'AI Knowledge Assistant' }}</h2>
            <span class="muted">Ask questions grounded in organization documents</span>
          </div>
          <span class="badge badge-answered">Public Assistant</span>
        </div>

        @if (tokenError()) {
          <div class="error-banner">{{ tokenError() }}</div>
        } @else {
          <div style="min-height: 280px; max-height: 460px; overflow-y: auto; margin-bottom: 16px; display: flex; flex-direction: column; gap: 12px;">
            @if (messages().length === 0) {
              <div class="muted" style="padding: 24px; text-align: center; background: #f8fafc; border-radius: 8px;">
                Ask a policy, procedural, comparison, or multi-condition eligibility question below.
              </div>
            }

            @for (msg of messages(); track $index) {
              @if (msg.role === 'user') {
                <div style="align-self: flex-end; max-width: 80%; background: #4f46e5; color: #fff; padding: 10px 14px; border-radius: 12px 12px 2px 12px;">
                  {{ msg.text }}
                </div>
              } @else {
                <div style="align-self: flex-start; width: 100%; background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; border-radius: 12px;">
                  @if (msg.response; as res) {
                    <div style="margin-bottom: 8px;">
                      <span class="badge" [ngClass]="'badge-' + res.status">{{ formatStatus(res.status) }}</span>
                    </div>

                    <div style="white-space: pre-wrap; margin-bottom: 10px;">{{ res.answer }}</div>

                    @if (res.sources && res.sources.length > 0) {
                      <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #e2e8f0;">
                        <strong style="font-size: 0.8rem; color: #475569;">Sources:</strong>
                        <div class="row" style="margin-top: 4px; gap: 6px;">
                          @for (src of res.sources; track $index) {
                            <span style="background: #eef2ff; color: #3730a3; padding: 2px 8px; border-radius: 6px; font-size: 0.8rem;">
                              {{ src.file }} — Page {{ src.page }}
                            </span>
                          }
                        </div>
                      </div>
                    }

                    @if (res.decisions && res.decisions.length > 0) {
                      <details style="margin-top: 10px;">
                        <summary style="cursor: pointer; font-size: 0.82rem; font-weight: 600; color: #4f46e5;">
                          Decision trace ({{ res.decisions.length }} steps)
                        </summary>
                        <pre style="margin-top: 8px; padding: 10px; background: #0f172a; color: #e2e8f0; border-radius: 8px; font-size: 0.78rem; overflow-x: auto;">{{ formatJson(res.decisions) }}</pre>
                      </details>
                    }
                  } @else {
                    <div>{{ msg.text }}</div>
                  }
                </div>
              }
            }
          </div>

          @if (askError()) {
            <div class="error-banner">{{ askError() }}</div>
          }

          <form (ngSubmit)="sendQuestion()" class="row" style="align-items: stretch;">
            <input
              type="text"
              [(ngModel)]="questionInput"
              name="question"
              placeholder="Ask a question..."
              [disabled]="asking()"
              style="flex: 1; margin-bottom: 0;"
            />
            <button type="submit" [disabled]="asking()">
              {{ asking() ? 'Thinking...' : 'Ask' }}
            </button>
          </form>
        }
      </div>
    </div>
  `,
})
export class AssistantComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);

  token = signal('');
  orgName = signal('');
  isEmbed = signal(false);
  tokenError = signal('');
  askError = signal('');
  asking = signal(false);
  messages = signal<ChatMessage[]>([]);
  questionInput = '';

  ngOnInit(): void {
    const tokenParam = this.route.snapshot.paramMap.get('token') || '';
    const embedParam = this.route.snapshot.queryParamMap.get('embed');
    this.token.set(tokenParam);
    this.isEmbed.set(embedParam === '1' || embedParam === 'true');

    this.api.validateAssistantToken(tokenParam).subscribe({
      next: (res) => this.orgName.set(res.organizationName),
      error: (err) => {
        this.tokenError.set(
          err?.error?.error || 'This assistant link is invalid or has been regenerated.'
        );
      },
    });
  }

  sendQuestion(): void {
    this.askError.set('');
    const q = this.questionInput.trim();
    if (!q) {
      this.askError.set('Please enter a question before sending.');
      return;
    }

    this.messages.update((prev) => [...prev, { role: 'user', text: q }]);
    this.questionInput = '';
    this.asking.set(true);

    this.api.askAssistant(this.token(), q).subscribe({
      next: (res) => {
        this.asking.set(false);
        this.messages.update((prev) => [
          ...prev,
          { role: 'assistant', text: res.answer, response: res },
        ]);
      },
      error: (err) => {
        this.asking.set(false);
        if (err?.status === 0) {
          this.askError.set('Cannot reach the backend server. Please verify it is running.');
          return;
        }
        this.askError.set(
          err?.error?.error || 'Unable to process your question right now. Please try again.'
        );
      },
    });
  }

  formatStatus(status: string): string {
    return status.replace(/_/g, ' ');
  }

  formatJson(obj: unknown): string {
    return JSON.stringify(obj, null, 2);
  }
}
