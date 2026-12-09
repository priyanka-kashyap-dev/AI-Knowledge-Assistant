import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface ScenarioExample {
  id: string;
  label: string;
  badgeClass: string;
  question: string;
  questionType: string;
  containsAnswer: string;
  conditions: string[];
  finalStatus: string;
  why: string;
}

@Component({
  selector: 'app-workflow',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-container">
      <!-- Top Header -->
      <div class="card" style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%); color: #fff; border: none;">
        <div class="space-between">
          <div>
            <span class="badge" style="background: rgba(255,255,255,0.18); color: #e0e7ff; margin-bottom: 8px;">
              Architecture &amp; Meeting Presentation
            </span>
            <h1 style="color: #fff; margin: 6px 0 4px;">AI Knowledge &amp; Decision Assistant — System Workflow</h1>
            <p style="margin: 0; color: #c7d2fe; max-width: 720px;">
              Multi-tenant SaaS MVP combining <strong>Gemini</strong> (language understanding &amp; grounded writing),
              <strong>Laya System 1</strong> (structured decisions), and <strong>deterministic JavaScript</strong>
              (numeric rules &amp; status combination).
            </p>
          </div>
          <div class="row">
            <a routerLink="/dev-script" style="background: #fff; color: #312e81; padding: 9px 14px; border-radius: 8px; font-weight: 600; font-size: 0.88rem;">
              Developer Script &rarr;
            </a>
            <a routerLink="/login" style="background: rgba(255,255,255,0.15); color: #fff; padding: 9px 14px; border-radius: 8px; font-weight: 600; font-size: 0.88rem;">
              App Login
            </a>
          </div>
        </div>
      </div>

      <!-- Core Design Principle -->
      <div class="card">
        <h2>Why Hybrid AI (Not a Single LLM Prompt)?</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;">
          <div style="padding: 14px; background: #eef2ff; border-radius: 10px; border: 1px solid #c7d2fe;">
            <strong style="color: #3730a3;">1. Gemini (System 2 LLM)</strong>
            <p class="muted" style="margin: 6px 0 0; color: #334155;">
              Understands messy user questions, decomposes multi-condition queries into schema-validated JSON, and writes grounded answers with page citations. <em>Never makes final eligibility decisions.</em>
            </p>
          </div>
          <div style="padding: 14px; background: #ecfdf5; border-radius: 10px; border: 1px solid #a7f3d0;">
            <strong style="color: #065f46;">2. Laya (System 1 Encoder)</strong>
            <p class="muted" style="margin: 6px 0 0; color: #334155;">
              Self-hosted on <code>:8000</code> behind <code>DecisionProvider</code>. Runs fast single-pass <code>choice</code>, <code>noul</code> (boolean), and <code>score</code> checks with calibrated confidence scores.
            </p>
          </div>
          <div style="padding: 14px; background: #fffbeb; border-radius: 10px; border: 1px solid #fde68a;">
            <strong style="color: #92400e;">3. Plain JavaScript (Code Logic)</strong>
            <p class="muted" style="margin: 6px 0 0; color: #334155;">
              Executes exact numeric comparisons (<code>GPA &gt;= 3.5</code>, <code>months &gt;= 12</code>), checks confidence thresholds (<code>&lt; 0.6 &rarr; human_review</code>), and combines condition outcomes.
            </p>
          </div>
        </div>
      </div>

      <!-- Tech Stack Used -->
      <div class="card">
        <h2>Tech Stack &amp; Responsibilities</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; font-size: 0.88rem;">
          <div style="padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>Frontend</strong><br />
            <span class="muted">Angular 21 Standalone, Signals, <code>/demo.html</code> iframe</span>
          </div>
          <div style="padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>Backend API</strong><br />
            <span class="muted">Node.js + Express, JWT + bcrypt, Multer (memory), Rate Limiter</span>
          </div>
          <div style="padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>PDF &amp; Chunking</strong><br />
            <span class="muted"><code>pdfjs-dist</code> per page &rarr; ~200-word chunks (30-word overlap)</span>
          </div>
          <div style="padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>Vector Storage</strong><br />
            <span class="muted">MongoDB Atlas + <code>gemini-embedding-001</code> (768-dim) + Node cosine</span>
          </div>
          <div style="padding: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>LLM &amp; System 1</strong><br />
            <span class="muted"><code>gemini-4-hydrogen</code> (low thinking) + fallback, self-hosted Laya</span>
          </div>
        </div>
      </div>

      <!-- Phase A: Knowledge Ingestion Flow -->
      <div class="card">
        <h2>Flow 1 — Organization Setup &amp; PDF Ingestion</h2>
        <div class="row" style="gap: 8px; align-items: stretch;">
          @for (step of ingestionSteps; track $index) {
            <div style="flex: 1; min-width: 165px; padding: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;">
              <div style="font-size: 0.75rem; font-weight: 700; color: #4f46e5;">STEP {{ $index + 1 }}</div>
              <div style="font-weight: 700; margin: 4px 0;">{{ step.title }}</div>
              <div class="muted" style="font-size: 0.82rem;">{{ step.detail }}</div>
            </div>
          }
        </div>
      </div>

      <!-- Phase B: 9-Step /api/ask Pipeline -->
      <div class="card">
        <h2>Flow 2 — Visitor Question Processing (<code>POST /api/ask</code>)</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 10px;">
          @for (step of askSteps; track $index) {
            <div style="padding: 12px; border-radius: 10px; border: 1px solid #e2e8f0; background: #fff;">
              <div class="space-between" style="margin-bottom: 4px;">
                <span style="font-size: 0.75rem; font-weight: 700; color: #4f46e5;">STEP {{ $index + 1 }}</span>
                <span class="badge" [ngClass]="step.tagClass">{{ step.tag }}</span>
              </div>
              <div style="font-weight: 700; margin-bottom: 4px;">{{ step.title }}</div>
              <div class="muted" style="font-size: 0.84rem;">{{ step.detail }}</div>
            </div>
          }
        </div>
      </div>

      <!-- Interactive Decision Outcomes Demo -->
      <div class="card">
        <h2>Interactive Decision Outcomes (Click to Inspect in Meetings)</h2>
        <div class="row" style="margin-bottom: 14px;">
          @for (sc of scenarios; track sc.id) {
            <button
              type="button"
              [class.secondary]="selectedScenario().id !== sc.id"
              (click)="selectedScenario.set(sc)"
            >
              {{ sc.label }}
            </button>
          }
        </div>

        @if (selectedScenario(); as sc) {
          <div style="padding: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px;">
            <div class="space-between" style="margin-bottom: 10px;">
              <strong>Question: "{{ sc.question }}"</strong>
              <span class="badge" [ngClass]="sc.badgeClass">{{ sc.finalStatus }}</span>
            </div>
            <div style="font-size: 0.9rem; margin-bottom: 8px;">
              <strong>Laya Choice:</strong> <code>{{ sc.questionType }}</code> &nbsp;|&nbsp;
              <strong>Laya Grounding (noul):</strong> <code>{{ sc.containsAnswer }}</code>
            </div>
            @if (sc.conditions.length > 0) {
              <div style="margin-bottom: 8px;">
                <strong style="font-size: 0.88rem;">Condition Evaluations:</strong>
                <ul style="margin: 6px 0 0 18px; font-size: 0.88rem;">
                  @for (c of sc.conditions; track $index) {
                    <li>{{ c }}</li>
                  }
                </ul>
              </div>
            }
            <div class="muted" style="color: #334155;"><strong>Why this status:</strong> {{ sc.why }}</div>
          </div>
        }
      </div>

      <!-- Security & Multi-Tenant Isolation -->
      <div class="card">
        <h2>Security &amp; Multi-Tenant Isolation Guarantees</h2>
        <ul style="margin: 0; padding-left: 20px; font-size: 0.92rem; line-height: 1.7;">
          <li><strong>Tenant-Scoped Retrieval:</strong> Every MongoDB query (<code>Document</code>, <code>Chunk</code>) filters by <code>orgId</code> <em>before</em> cosine similarity ranking.</li>
          <li><strong>Strict Identity Source:</strong> <code>orgId</code> comes only from verified admin JWT or server-side lookup of the 32-byte <code>assistantToken</code>.</li>
          <li><strong>Token Separation &amp; Rotation:</strong> Assistant tokens have zero admin access; regenerating immediately invalidates the old embed/chat URL.</li>
          <li><strong>Private PDFs &amp; Prompt Safety:</strong> PDFs are parsed in memory (never publicly served), wrapped in <code>&lt;knowledge_base_data&gt;</code> tags, and treated strictly as data—never instructions.</li>
          <li><strong>Abuse &amp; Failure Safeguards:</strong> <code>/api/ask</code> is rate-limited (30 req/min); any Laya outage or low confidence escalates safely to <code>human_review</code>.</li>
        </ul>
      </div>
    </div>
  `,
})
export class WorkflowComponent {
  ingestionSteps = [
    {
      title: 'Admin Auth & Token',
      detail: 'Org registers/logs in via JWT + bcrypt and gets a random 32-byte assistantToken.',
    },
    {
      title: 'Memory Upload & Limits',
      detail: 'Multer holds PDF in RAM. Enforces <=10 PDFs/org, <=20 pages, <=10 MB, valid %PDF-.',
    },
    {
      title: 'Page Extraction & Chunking',
      detail: 'pdfjs-dist reads each page; chunkService splits into ~200-word chunks (Laya 512-token safe).',
    },
    {
      title: 'Embed & Store by orgId',
      detail: 'gemini-embedding-001 produces 768-dim vectors saved in MongoDB with fileName & pageNumber.',
    },
  ];

  askSteps = [
    {
      title: 'Validate Token → orgId',
      tag: 'Security',
      tagClass: 'badge-answered',
      detail: 'Server looks up assistantToken in MongoDB to derive orgId; rejects invalid tokens (401).',
    },
    {
      title: 'Org-Scoped Retrieval',
      tag: 'MongoDB + Node',
      tagClass: 'badge-answered',
      detail: 'Fetches Chunk.find({ orgId }) FIRST, then ranks top chunks via cosine similarity in Node.',
    },
    {
      title: 'Question Classification',
      tag: 'Laya choice',
      tagClass: 'badge-eligible',
      detail: 'Classifies into direct, policy, procedural, multi_condition, or comparison.',
    },
    {
      title: 'Knowledge Grounding Gate',
      tag: 'Laya noul',
      tagClass: 'badge-eligible',
      detail: 'Parallel noul check per chunk. If false, returns not_in_knowledge_base without calling Gemini.',
    },
    {
      title: 'Condition Decomposition',
      tag: 'Gemini JSON',
      tagClass: 'badge-needs_more_info',
      detail: 'For multi_condition, Gemini decomposes into schema-validated atomic conditions + numeric specs.',
    },
    {
      title: 'Parallel Condition Checks',
      tag: 'Laya Promise.all',
      tagClass: 'badge-eligible',
      detail: 'Matches 1 best ~200-word chunk per condition; runs noul + policy_support score in parallel.',
    },
    {
      title: 'Deterministic JS Combiner',
      tag: 'Plain JS',
      tagClass: 'badge-needs_more_info',
      detail: 'Evaluates numeric comparisons (>=, <=) in code and gates low confidence (<0.6) to human_review.',
    },
    {
      title: 'Grounded Answer Writing',
      tag: 'Gemini LLM',
      tagClass: 'badge-needs_more_info',
      detail: 'Writes explanation strictly from <knowledge_base_data> and authoritative JS status.',
    },
    {
      title: 'Traceable JSON Response',
      tag: 'Response',
      tagClass: 'badge-answered',
      detail: 'Returns { answer, sources: [{file, page}], decisions, status } and updates org usage metrics.',
    },
  ];

  scenarios: ScenarioExample[] = [
    {
      id: 'eligible',
      label: 'Eligible (Multi-Condition)',
      badgeClass: 'badge-eligible',
      question: 'I am in year 3 with a 3.7 GPA and no sports scholarship. Am I eligible for the Merit Scholarship?',
      questionType: 'multi_condition',
      containsAnswer: 'true (p=0.846)',
      conditions: [
        'Year >= 2: JS check 3 >= 2 → PASSED',
        'GPA >= 3.5: JS check 3.7 >= 3.5 → PASSED',
        'No active sports scholarship: Laya noul=0.819, score=1.71 → PASSED',
      ],
      finalStatus: 'eligible',
      why: 'Every numeric check passed in JavaScript and Laya confirmed the non-numeric condition above confidence threshold (0.6).',
    },
    {
      id: 'not_eligible',
      label: 'Not Eligible (Numeric Fail)',
      badgeClass: 'badge-not_eligible',
      question: 'I am in year 3 with a 3.2 GPA and no sports scholarship. Am I eligible?',
      questionType: 'multi_condition',
      containsAnswer: 'true (p=0.804)',
      conditions: [
        'Year >= 2: JS check 3 >= 2 → PASSED',
        'GPA >= 3.5: JS check 3.2 >= 3.5 → FAILED',
        'No sports scholarship: Laya noul=0.819 → PASSED',
      ],
      finalStatus: 'not_eligible',
      why: 'Numeric thresholds are never left to probabilistic guessing—plain JS deterministically evaluated 3.2 >= 3.5 as false.',
    },
    {
      id: 'needs_more_info',
      label: 'Needs More Info',
      badgeClass: 'badge-needs_more_info',
      question: 'I have a 3.8 GPA and no sports scholarship. Am I eligible?',
      questionType: 'multi_condition',
      containsAnswer: 'true (p=0.831)',
      conditions: [
        'Academic year >= 2: userProvidedInfo=false → NEEDS MORE INFO',
        'GPA >= 3.5: JS check 3.8 >= 3.5 → PASSED',
        'No sports scholarship: Laya noul=0.819 → PASSED',
      ],
      finalStatus: 'needs_more_info',
      why: 'Gemini marked enrollment year as missing from the user prompt, so the JS combiner asks for missing info rather than guessing.',
    },
    {
      id: 'not_in_kb',
      label: 'Not in Knowledge Base',
      badgeClass: 'badge-not_in_knowledge_base',
      question: 'What is the GPA requirement for the Northstar Merit Scholarship? (asked to Crestview Clinic)',
      questionType: 'multi_condition',
      containsAnswer: 'false (p=0.071)',
      conditions: [],
      finalStatus: 'not_in_knowledge_base',
      why: 'Retrieval only saw Crestview Health Clinic chunks. Laya noul returned false, so Gemini was never called and zero answer was invented.',
    },
    {
      id: 'human_review',
      label: 'Human Review (Low Confidence / Fallback)',
      badgeClass: 'badge-human_review',
      question: 'What is the annual deadline to apply and what room is the Student Aid Office in?',
      questionType: 'direct',
      containsAnswer: 'true (p=0.546, conf < 0.6)',
      conditions: [],
      finalStatus: 'human_review',
      why: 'Confidence (0.55) fell below 0.6 (or if Laya is unreachable). The pipeline escalates to human_review and never lets Gemini decide.',
    },
  ];

  selectedScenario = signal<ScenarioExample>(this.scenarios[0]);
}
