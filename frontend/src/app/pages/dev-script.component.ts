import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface ScriptSection {
  time: string;
  title: string;
  clickSteps: string[];
  sayText: string;
  devNotes: string;
}

@Component({
  selector: 'app-dev-script',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-container">
      <!-- Header -->
      <div class="card" style="background: #0f172a; color: #f8fafc; border: none;">
        <div class="space-between">
          <div>
            <span class="badge" style="background: #334155; color: #e2e8f0; margin-bottom: 8px;">
              Developer Video &amp; Tech Walkthrough Guide
            </span>
            <h1 style="color: #fff; margin: 6px 0 4px;">10-Minute Developer Script &amp; Cheat Sheet</h1>
            <p style="margin: 0; color: #94a3b8;">
              Exact click-by-click cues, simple narration, code architecture talking points, and copyable test prompts.
            </p>
          </div>
          <div class="row">
            <a routerLink="/workflow" style="background: #4f46e5; color: #fff; padding: 9px 14px; border-radius: 8px; font-weight: 600; font-size: 0.88rem;">
              Meeting Workflow &rarr;
            </a>
            <a routerLink="/login" style="background: #334155; color: #fff; padding: 9px 14px; border-radius: 8px; font-weight: 600; font-size: 0.88rem;">
              App Login
            </a>
          </div>
        </div>
      </div>

      @if (copiedMsg()) {
        <div class="success-banner">{{ copiedMsg() }}</div>
      }

      <!-- Quick Copy Cheat Sheet -->
      <div class="card">
        <h2>Pre-Recording Cheat Sheet (One-Click Copy)</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px;">
          <div style="padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>Terminal Commands</strong>
            <pre style="font-size: 0.78rem; background: #0f172a; color: #e2e8f0; padding: 10px; border-radius: 6px; overflow-x: auto;">LAYA_HOST=127.0.0.1 LAYA_PORT=8000 LAYA_MODELS=english LAYA_PRELOAD=true .venv/bin/laya-serve
npm run dev</pre>
            <button type="button" class="secondary" (click)="copy('npm run dev', 'Copied npm run dev')">
              Copy npm run dev
            </button>
          </div>

          <div style="padding: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
            <strong>Demo Logins (Seeded)</strong>
            <div style="font-size: 0.85rem; margin: 8px 0;">
              <div><strong>Northstar:</strong> <code>admin&#64;northstar.edu</code> / <code>Northstar123!</code></div>
              <div style="margin-top: 4px;"><strong>Crestview:</strong> <code>admin&#64;crestview.org</code> / <code>Crestview123!</code></div>
            </div>
            <div class="row">
              <button type="button" class="secondary" (click)="copy('admin@northstar.edu', 'Copied Northstar email')">Copy Northstar Email</button>
              <button type="button" class="secondary" (click)="copy('Northstar123!', 'Copied Northstar password')">Copy Password</button>
            </div>
          </div>
        </div>

        <div style="margin-top: 14px;">
          <strong>Live Demo Questions (Click to Copy)</strong>
          <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 8px;">
            @for (q of sampleQuestions; track $index) {
              <div class="space-between" style="padding: 8px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.86rem;">
                <span><strong>{{ q.tag }}:</strong> {{ q.text }}</span>
                <button type="button" class="secondary" style="padding: 4px 10px; font-size: 0.78rem;" (click)="copy(q.text, 'Copied: ' + q.tag)">
                  Copy
                </button>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- 10-Minute Timed Script -->
      <div class="card">
        <h2>Timed Video Script (0:00 – 10:00)</h2>
        @for (sec of sections; track $index) {
          <div style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 14px;">
            <div class="space-between" style="margin-bottom: 8px;">
              <h3 style="margin: 0;">{{ sec.time }} — {{ sec.title }}</h3>
              <span class="badge badge-answered">Section {{ $index + 1 }}</span>
            </div>

            <div style="margin-bottom: 10px;">
              <strong style="font-size: 0.84rem; color: #4f46e5;">What to Click / Show:</strong>
              <ul style="margin: 4px 0 0 18px; font-size: 0.88rem;">
                @for (step of sec.clickSteps; track $index) {
                  <li>{{ step }}</li>
                }
              </ul>
            </div>

            <div style="padding: 10px 12px; background: #f8fafc; border-left: 3px solid #4f46e5; border-radius: 4px; margin-bottom: 8px; font-size: 0.9rem;">
              <strong style="font-size: 0.8rem; color: #334155;">SAY:</strong>
              <p style="margin: 4px 0 0;">"{{ sec.sayText }}"</p>
            </div>

            <div class="muted" style="font-size: 0.82rem;">
              <strong>Developer Implementation Notes:</strong> {{ sec.devNotes }}
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class DevScriptComponent {
  copiedMsg = signal('');

  sampleQuestions = [
    {
      tag: 'Northstar Policy',
      text: 'What are the quiet hours in Northstar residence halls?',
    },
    {
      tag: 'Northstar Procedural',
      text: 'How do I apply for a Northstar scholarship or appeal a denied decision?',
    },
    {
      tag: 'Northstar Multi-Condition (Eligible)',
      text: 'I am in year 3 with a 3.7 GPA and no sports scholarship. Am I eligible for the Northstar Merit Scholarship?',
    },
    {
      tag: 'Northstar Multi-Condition (Not Eligible)',
      text: 'I am in year 3 with a 3.2 GPA and no sports scholarship. Am I eligible for the Northstar Merit Scholarship?',
    },
    {
      tag: 'Northstar Needs More Info',
      text: 'I have a 3.8 GPA and no sports scholarship. Am I eligible for the Northstar Merit Scholarship?',
    },
    {
      tag: 'Crestview Eligible',
      text: 'I have worked at Crestview for 18 months and work 40 hours per week. Am I eligible for Paid Parental Leave?',
    },
    {
      tag: 'Cross-Tenant / Unanswerable (Ask Crestview)',
      text: 'What is the GPA requirement for the Northstar Merit Scholarship?',
    },
  ];

  sections: ScriptSection[] = [
    {
      time: '0:00 – 1:00',
      title: 'Intro & Core Objective',
      clickSteps: [
        'Show /workflow page or /login page in browser.',
        'Briefly highlight the 3-layer separation: Gemini + Laya System 1 + Plain JS.',
      ],
      sayText:
        'Hi! This is my multi-tenant AI Knowledge & Decision Assistant MVP. Organizations upload internal PDFs, get a public assistant URL and iframe embed, and let visitors ask natural-language questions. Instead of throwing everything into a single LLM prompt, we separate language understanding (Gemini), structured System 1 judgments (self-hosted Laya), and deterministic numeric/combining logic (plain JavaScript).',
      devNotes:
        'App runs via single root `npm run dev` (`scripts/dev.mjs`), which auto-syncs backend port and Angular proxy.',
    },
    {
      time: '1:00 – 3:00',
      title: 'Org Login, Dashboard & PDF Limits',
      clickSteps: [
        'Log in as Northstar University (admin@northstar.edu / Northstar123!).',
        'Show usage counters, 3/10 document limit, max 20 pages/PDF, max 10 MB/PDF.',
        'Try uploading a non-PDF or test PDF to show meaningful validation errors, then delete the test upload.',
      ],
      sayText:
        'After JWT login, the admin sees their isolated dashboard. Uploads stay in memory via Multer—never written to disk or served publicly. pdfjs-dist validates the PDF header and 20-page cap, splits text into ~200-word chunks so every chunk fits inside Laya English’s 512-token window, embeds them with gemini-embedding-001, and saves vectors in MongoDB tagged with orgId.',
      devNotes:
        'Files: backend/src/routes/documentRoutes.js, pdfService.js, chunkService.js (200 words, 30 overlap). Replacing a doc = delete then upload.',
    },
    {
      time: '3:00 – 4:30',
      title: 'Assistant URL, Token Rotation & Iframe Embed',
      clickSteps: [
        'Click Open Chat ↗ to show /assistant/<token> works without login.',
        'Copy Embed Code and open http://localhost:4200/demo.html, paste token/URL, click Load Embedded Assistant.',
        'Click Regenerate Token on Dashboard and show the old iframe URL immediately returns an invalid-token error.',
      ],
      sayText:
        'Each organization gets a random 32-byte assistantToken with zero admin permissions. Visitors use the chat without logging in, and organizations can embed it anywhere using the iframe code shown here on demo.html. Regenerating the token immediately invalidates the old URL.',
      devNotes:
        'Files: orgRoutes.js, askRoutes.js, frontend/public/demo.html, assistant.component.ts (?embed=1 mode).',
    },
    {
      time: '4:30 – 6:30',
      title: 'Architecture & Code Walkthrough',
      clickSteps: [
        'Open /workflow page (or README Mermaid diagram) and briefly glance at askPipeline.js, LayaProvider.js, and decisionCombiner.js.',
      ],
      sayText:
        'Under the hood, POST /api/ask validates the token server-side to get orgId, filters MongoDB chunks by orgId BEFORE running cosine similarity in Node, classifies the question with Laya choice, and runs Laya noul in parallel across top chunks to verify the knowledge base actually has the answer. For multi-condition questions, Gemini decomposes into schema-validated JSON, Laya evaluates each condition in parallel on a single 200-word chunk via Promise.all, and plain JS evaluates numeric checks and combines everything before Gemini writes the grounded reply.',
      devNotes:
        'DecisionProvider interface keeps Laya swappable (e.g. TypeSafe Jev). Gemini has 429/503 retry + gemini-3.5-flash-lite fallback.',
    },
    {
      time: '6:30 – 8:30',
      title: 'Live AI Decision Flow & Decision Trace',
      clickSteps: [
        'Ask Northstar Policy Q ("quiet hours"), Multi-Condition Eligible ("year 3, 3.7 GPA"), Not Eligible ("3.2 GPA"), Needs More Info ("3.8 GPA, no year"), and Unanswerable ("shuttle schedule").',
        'Expand "Decision trace" on each answer to show probabilities, confidence, numericCheck, and sources.',
      ],
      sayText:
        'In the collapsible Decision Trace, you can inspect the exact structured decisions—never private chain-of-thought. Notice that 3.2 >= 3.5 is evaluated deterministically in JS code, missing facts return needs_more_info, unanswerable queries short-circuit at Laya noul without calling Gemini, and any System 1 failure or low confidence escalates safely to human_review.',
      devNotes:
        'Prompt injection defense wraps PDF chunks in <knowledge_base_data> as passive data; operator rules in decomposeConditions keep >= and <= aligned with passing conditions.',
    },
    {
      time: '8:30 – 10:00',
      title: 'Multi-Tenant Isolation & Automated Tests',
      clickSteps: [
        'Open Crestview Health Clinic assistant (admin@crestview.org / Crestview123!).',
        'Ask Crestview: "18 months, 40 hrs/week Paid Parental Leave" -> eligible.',
        'Ask Crestview: "What is the GPA requirement for the Northstar Merit Scholarship?" -> not_in_knowledge_base.',
        'Run `npm test` and `node backend/scripts/verify-live-isolation.js` in terminal.',
      ],
      sayText:
        'Finally, Crestview Health Clinic only sees its own medical/HR PDFs and cannot access Northstar scholarship rules. Our automated unit and live isolation tests verify retrieval scoping, ask isolation, cross-org document delete rejection, and token boundaries. Thanks for watching!',
      devNotes:
        'Files: backend/tests/isolation.test.js (12/12 tests), backend/scripts/verify-live-isolation.js (4/4 live checks).',
    },
  ];

  copy(text: string, label: string): void {
    navigator.clipboard.writeText(text).then(
      () => this.copiedMsg.set(label),
      () => this.copiedMsg.set('Copy failed — please copy manually.')
    );
  }
}
