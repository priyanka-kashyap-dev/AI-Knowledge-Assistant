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
              System Architecture Flowchart
            </span>
            <h1 style="color: #fff; margin: 6px 0 4px;">AI Knowledge &amp; Decision Assistant</h1>
            <p style="margin: 0; color: #c7d2fe; max-width: 720px; font-size: 0.94rem;">
              How Angular, Node/Express, MongoDB Atlas, Laya System 1, Gemini, and Plain JS work together with strict multi-tenant isolation.
            </p>
          </div>
          <a routerLink="/login" style="background: #fff; color: #312e81; padding: 9px 14px; border-radius: 8px; font-weight: 600; font-size: 0.88rem; white-space: nowrap;">
            &larr; Back to Login
          </a>
        </div>
      </div>

      <!-- Color Legend -->
      <div class="card" style="padding: 14px 20px;">
        <div class="row" style="gap: 16px; font-size: 0.84rem; font-weight: 600;">
          <span>Legend:</span>
          <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:14px; height:14px; border-radius:4px; background:#e0e7ff; border:2px solid #4f46e5;"></span> Angular / Express API</span>
          <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:14px; height:14px; border-radius:4px; background:#dcfce7; border:2px solid #16a34a;"></span> Laya System 1 (:8000)</span>
          <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:14px; height:14px; border-radius:4px; background:#fef3c7; border:2px solid #d97706;"></span> Gemini LLM / Embeddings</span>
          <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:14px; height:14px; border-radius:4px; background:#f1f5f9; border:2px solid #475569;"></span> MongoDB / Plain JS Logic</span>
          <span style="display:inline-flex; align-items:center; gap:6px;"><span style="width:14px; height:14px; border-radius:4px; background:#fee2e2; border:2px solid #dc2626;"></span> Guard / Fallback Exit</span>
        </div>
      </div>

      <!-- Flowchart 1: PDF Ingestion -->
      <div class="card">
        <h2>1. Knowledge Base Upload &amp; Indexing Flowchart</h2>
        <div style="overflow-x: auto;">
          <svg viewBox="0 0 980 185" style="width: 100%; min-width: 780px; height: auto; display: block;">
            <defs>
              <marker id="arrow1" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L8,3 L0,6 Z" fill="#475569" />
              </marker>
            </defs>

            <!-- Box 1 -->
            <rect x="10" y="35" width="165" height="90" rx="10" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2" />
            <text x="92" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#1e1b4b">1. Admin Dashboard</text>
            <text x="92" y="82" text-anchor="middle" font-size="11" fill="#334155">JWT Login + bcrypt</text>
            <text x="92" y="99" text-anchor="middle" font-size="11" fill="#334155">Upload PDF via Multer</text>
            <text x="92" y="114" text-anchor="middle" font-size="10" fill="#4f46e5">(In-memory RAM only)</text>

            <line x1="175" y1="80" x2="205" y2="80" stroke="#475569" stroke-width="2" marker-end="url(#arrow1)" />

            <!-- Box 2 -->
            <rect x="210" y="35" width="170" height="90" rx="10" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
            <text x="295" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">2. Validate Limits</text>
            <text x="295" y="82" text-anchor="middle" font-size="11" fill="#334155">Valid %PDF- header</text>
            <text x="295" y="99" text-anchor="middle" font-size="11" fill="#334155">&le;10 PDFs/org, &le;10 MB</text>
            <text x="295" y="114" text-anchor="middle" font-size="11" fill="#334155">&le;20 pages per PDF</text>

            <line x1="380" y1="80" x2="410" y2="80" stroke="#475569" stroke-width="2" marker-end="url(#arrow1)" />

            <!-- Box 3 -->
            <rect x="415" y="35" width="175" height="90" rx="10" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
            <text x="502" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">3. Extract &amp; Chunk</text>
            <text x="502" y="82" text-anchor="middle" font-size="11" fill="#334155">pdfjs-dist per page</text>
            <text x="502" y="99" text-anchor="middle" font-size="11" fill="#334155">~200-word chunks</text>
            <text x="502" y="114" text-anchor="middle" font-size="10" fill="#065f46">(Fits Laya 512-token cap)</text>

            <line x1="590" y1="80" x2="620" y2="80" stroke="#475569" stroke-width="2" marker-end="url(#arrow1)" />

            <!-- Box 4 -->
            <rect x="625" y="35" width="165" height="90" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2" />
            <text x="707" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#78350f">4. Embed Vectors</text>
            <text x="707" y="82" text-anchor="middle" font-size="11" fill="#334155">gemini-embedding-001</text>
            <text x="707" y="99" text-anchor="middle" font-size="11" fill="#334155">768-dim vectors</text>
            <text x="707" y="114" text-anchor="middle" font-size="10" fill="#92400e">429/503 retry backoff</text>

            <line x1="790" y1="80" x2="820" y2="80" stroke="#475569" stroke-width="2" marker-end="url(#arrow1)" />

            <!-- Box 5 -->
            <rect x="825" y="35" width="145" height="90" rx="10" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2" />
            <text x="897" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#1e1b4b">5. Save in MongoDB</text>
            <text x="897" y="82" text-anchor="middle" font-size="11" fill="#334155">Tagged with orgId</text>
            <text x="897" y="99" text-anchor="middle" font-size="11" fill="#334155">fileName + pageNumber</text>
            <text x="897" y="114" text-anchor="middle" font-size="10" fill="#4f46e5">32-byte Assistant URL</text>

            <!-- Bottom caption -->
            <text x="490" y="158" text-anchor="middle" font-size="11" fill="#64748b">
              Replacing a document = Delete old document (removes its chunks) &rarr; Upload new PDF. PDFs are never stored on disk or served publicly.
            </text>
          </svg>
        </div>
      </div>

      <!-- Flowchart 2: 9-Step /api/ask Decision Flowchart -->
      <div class="card">
        <h2>2. Visitor Question &amp; Decision Pipeline Flowchart (<code>POST /api/ask</code>)</h2>
        <div style="overflow-x: auto;">
          <svg viewBox="0 0 980 790" style="width: 100%; min-width: 780px; height: auto; display: block;">
            <defs>
              <marker id="arrow2" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L8,3 L0,6 Z" fill="#475569" />
              </marker>
              <marker id="arrowRed" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
                <path d="M0,0 L8,3 L0,6 Z" fill="#dc2626" />
              </marker>
            </defs>

            <!-- Step 1: Visitor Input -->
            <rect x="330" y="15" width="320" height="58" rx="10" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2" />
            <text x="490" y="40" text-anchor="middle" font-size="13" font-weight="700" fill="#1e1b4b">Visitor Chat / demo.html Iframe</text>
            <text x="490" y="59" text-anchor="middle" font-size="11" fill="#334155">POST /api/ask &#123; token, question &#125; (Rate limited 30/min)</text>

            <line x1="490" y1="73" x2="490" y2="98" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 2: Token & Retrieval -->
            <rect x="295" y="103" width="390" height="68" rx="10" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
            <text x="490" y="126" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">Steps 1–2: Validate Token &amp; Tenant-Scoped Retrieval</text>
            <text x="490" y="144" text-anchor="middle" font-size="11" fill="#334155">1) Server lookup assistantToken &rarr; orgId (Bad token &rarr; 401)</text>
            <text x="490" y="160" text-anchor="middle" font-size="11" fill="#334155">2) Chunk.find(&#123; orgId &#125;) FIRST &rarr; Cosine similarity in Node</text>

            <line x1="490" y1="171" x2="490" y2="196" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 3: Laya Choice -->
            <rect x="315" y="201" width="350" height="60" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2" />
            <text x="490" y="224" text-anchor="middle" font-size="13" font-weight="700" fill="#065f46">Step 3: Laya System 1 (choice)</text>
            <text x="490" y="244" text-anchor="middle" font-size="11" fill="#334155">Classify: direct | policy | procedural | multi_condition | comparison</text>

            <line x1="490" y1="261" x2="490" y2="286" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 4: Decision Diamond - Contains Answer? -->
            <polygon points="490,291 650,341 490,391 330,341" fill="#dcfce7" stroke="#16a34a" stroke-width="2" />
            <text x="490" y="336" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">Step 4: Laya (noul)</text>
            <text x="490" y="353" text-anchor="middle" font-size="11" fill="#334155">Chunks contain answer?</text>

            <!-- Left Branch: NO -> not_in_knowledge_base -->
            <line x1="330" y1="341" x2="235" y2="341" stroke="#dc2626" stroke-width="2" marker-end="url(#arrowRed)" />
            <text x="285" y="332" text-anchor="middle" font-size="11" font-weight="700" fill="#dc2626">NO</text>
            <rect x="20" y="306" width="210" height="70" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="2" />
            <text x="125" y="332" text-anchor="middle" font-size="12" font-weight="700" fill="#991b1b">not_in_knowledge_base</text>
            <text x="125" y="350" text-anchor="middle" font-size="11" fill="#7f1d1d">Stop immediately.</text>
            <text x="125" y="365" text-anchor="middle" font-size="10" fill="#7f1d1d">Gemini is NOT called (no hallucination)</text>

            <!-- Right Branch from Laya failure / low confidence -> human_review -->
            <line x1="665" y1="231" x2="755" y2="231" stroke="#dc2626" stroke-width="2" stroke-dasharray="5,4" marker-end="url(#arrowRed)" />
            <text x="710" y="222" text-anchor="middle" font-size="10" font-weight="700" fill="#dc2626">Laya error</text>
            <rect x="760" y="198" width="205" height="68" rx="10" fill="#fee2e2" stroke="#dc2626" stroke-width="2" />
            <text x="862" y="223" text-anchor="middle" font-size="12" font-weight="700" fill="#991b1b">Fallback: human_review</text>
            <text x="862" y="241" text-anchor="middle" font-size="10" fill="#7f1d1d">If Laya fails or conf &lt; 0.6,</text>
            <text x="862" y="255" text-anchor="middle" font-size="10" fill="#7f1d1d">never let Gemini decide!</text>

            <!-- Down Branch: YES -> Multi-condition diamond -->
            <line x1="490" y1="391" x2="490" y2="418" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />
            <text x="510" y="409" font-size="11" font-weight="700" fill="#16a34a">YES</text>

            <polygon points="490,423 635,465 490,507 345,465" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
            <text x="490" y="462" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Is multi_condition?</text>
            <text x="490" y="478" text-anchor="middle" font-size="10" fill="#475569">(from Step 3 choice)</text>

            <!-- Right Branch: NO (direct/policy/procedural) -->
            <line x1="635" y1="465" x2="715" y2="465" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />
            <text x="675" y="456" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">NO</text>
            <rect x="720" y="432" width="225" height="66" rx="10" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
            <text x="832" y="454" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">Direct / Policy / Procedural</text>
            <text x="832" y="471" text-anchor="middle" font-size="10" fill="#334155">Confidence Gate:</text>
            <text x="832" y="486" text-anchor="middle" font-size="10" fill="#334155">conf &lt; 0.6 &rarr; human_review</text>
            <polyline points="945,465 965,465 965,672 678,672" fill="none" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Down/Left Branch: YES (multi_condition) -> Step 5 -> Step 6 -> Step 7 -->
            <polyline points="345,465 150,465 150,535" fill="none" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />
            <text x="250" y="456" text-anchor="middle" font-size="11" font-weight="700" fill="#4f46e5">YES (multi_condition)</text>

            <!-- Step 5: Gemini Decompose -->
            <rect x="25" y="540" width="250" height="68" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2" />
            <text x="150" y="562" text-anchor="middle" font-size="12" font-weight="700" fill="#78350f">Step 5: Gemini Decompose</text>
            <text x="150" y="580" text-anchor="middle" font-size="10" fill="#334155">gemini-4-hydrogen (low thinking)</text>
            <text x="150" y="595" text-anchor="middle" font-size="10" fill="#334155">Schema-validated JSON conditions</text>

            <line x1="275" y1="574" x2="310" y2="574" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 6: Laya Parallel -->
            <rect x="315" y="540" width="265" height="68" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2" />
            <text x="447" y="562" text-anchor="middle" font-size="12" font-weight="700" fill="#065f46">Step 6: Laya Parallel (Promise.all)</text>
            <text x="447" y="580" text-anchor="middle" font-size="10" fill="#334155">1 ~200-word chunk per condition</text>
            <text x="447" y="595" text-anchor="middle" font-size="10" fill="#334155">Boolean (noul) + Policy Support (score)</text>

            <line x1="580" y1="574" x2="615" y2="574" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 7: Plain JS Combiner -->
            <rect x="620" y="540" width="285" height="68" rx="10" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
            <text x="762" y="562" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">Step 7: Plain JS Combiner</text>
            <text x="762" y="580" text-anchor="middle" font-size="10" fill="#334155">Numeric checks in code (GPA &gt;= 3.5)</text>
            <text x="762" y="595" text-anchor="middle" font-size="10" fill="#334155">eligible | not_eligible | needs_more_info | human_review</text>

            <polyline points="762,608 762,624 490,624 490,633" fill="none" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 8: Gemini Answer -->
            <rect x="310" y="638" width="360" height="68" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2" />
            <text x="490" y="659" text-anchor="middle" font-size="12" font-weight="700" fill="#78350f">Step 8: Gemini Grounded Answer</text>
            <text x="490" y="676" text-anchor="middle" font-size="10" fill="#334155">Uses ONLY &lt;knowledge_base_data&gt; + JS decision</text>
            <text x="490" y="691" text-anchor="middle" font-size="10" fill="#92400e">Never overrides decision; fallback gemini-3.5-flash-lite</text>

            <line x1="490" y1="706" x2="490" y2="722" stroke="#475569" stroke-width="2" marker-end="url(#arrow2)" />

            <!-- Step 9: Return Response -->
            <rect x="245" y="727" width="490" height="52" rx="10" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2" />
            <text x="490" y="749" text-anchor="middle" font-size="12" font-weight="700" fill="#1e1b4b">Step 9: Return JSON &amp; Update Usage Stats</text>
            <text x="490" y="766" text-anchor="middle" font-size="11" fill="#334155">&#123; answer, sources: [&#123; file, page &#125;], decisions: [...], status &#125;</text>
          </svg>
        </div>
      </div>

      <!-- Interactive Scenario Walkthrough -->
      <div class="card">
        <h2>3. Live Decision Outcomes (Click Any Case to Explain in Meetings)</h2>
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
                <strong style="font-size: 0.88rem;">Condition Checks:</strong>
                <ul style="margin: 6px 0 0 18px; font-size: 0.88rem;">
                  @for (c of sc.conditions; track $index) {
                    <li>{{ c }}</li>
                  }
                </ul>
              </div>
            }
            <div class="muted" style="color: #334155;"><strong>Result Explanation:</strong> {{ sc.why }}</div>
          </div>
        }
      </div>
    </div>
  `,
})
export class WorkflowComponent {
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
      why: 'Both numeric rules passed in JavaScript and Laya confirmed the non-numeric rule above the 0.6 confidence threshold.',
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
      why: 'Numeric checks run deterministically in plain JS code (3.2 >= 3.5 is false), never guessed by an AI model.',
    },
    {
      id: 'needs_more_info',
      label: 'Needs More Info',
      badgeClass: 'badge-needs_more_info',
      question: 'I have a 3.8 GPA and no sports scholarship. Am I eligible?',
      questionType: 'multi_condition',
      containsAnswer: 'true (p=0.831)',
      conditions: [
        'Academic year >= 2: missing from question → NEEDS MORE INFO',
        'GPA >= 3.5: JS check 3.8 >= 3.5 → PASSED',
        'No sports scholarship: Laya noul=0.819 → PASSED',
      ],
      finalStatus: 'needs_more_info',
      why: 'Because academic year was not provided by the user, the combiner asks for missing information instead of guessing.',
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
      why: 'Crestview only retrieves its own PDFs. Laya noul returned false, so Gemini was skipped and no answer was invented.',
    },
    {
      id: 'human_review',
      label: 'Human Review (Low Confidence)',
      badgeClass: 'badge-human_review',
      question: 'What is the annual deadline to apply and what room is the Student Aid Office in?',
      questionType: 'direct',
      containsAnswer: 'true (p=0.546, conf < 0.6)',
      conditions: [],
      finalStatus: 'human_review',
      why: 'Confidence (0.55) fell below 0.6 (or if Laya fails). The system flags human_review and never lets Gemini decide.',
    },
  ];

  selectedScenario = signal<ScenarioExample>(this.scenarios[0]);
}
