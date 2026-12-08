import http from 'node:http';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Organization } from '../src/models/Organization.js';

const QUESTIONS = [
  // Northstar University (Q1 - Q7)
  {
    id: 1,
    orgEmail: 'admin@northstar.edu',
    category: 'Direct Information',
    question: 'What is the annual award amount for the Northstar Merit Scholarship?',
    expected: 'status=answered, cites 5,000 USD per academic year (Northstar_Scholarship_Rules.pdf — Page 1)',
  },
  {
    id: 2,
    orgEmail: 'admin@northstar.edu',
    category: 'Policy',
    question: 'What are the quiet hours in Northstar residence halls?',
    expected: 'status=answered, cites 10:00 PM to 7:00 AM weekdays / 12:00 AM to 8:00 AM weekends (Northstar_Housing_Policy.pdf)',
  },
  {
    id: 3,
    orgEmail: 'admin@northstar.edu',
    category: 'Procedural',
    question: 'How do I apply for a Northstar scholarship or appeal a denied decision?',
    expected: 'status=answered, lists 4 portal/transcript/deadline steps and 14-day appeal window (Northstar_Application_Guide.pdf)',
  },
  {
    id: 4,
    orgEmail: 'admin@northstar.edu',
    category: 'Comparison',
    question: 'How does the Merit Scholarship compare to the Need-Based Grant at Northstar?',
    expected: 'status=answered, compares $5,000 merit (GPA 3.5, year 2+, no sports scholarship) vs up to $7,500 need-based (income <= $45,000, 12+ credits)',
  },
  {
    id: 5,
    orgEmail: 'admin@northstar.edu',
    category: 'Multi-Condition (Eligible)',
    question: 'I am in year 3 with a 3.7 GPA and no sports scholarship. Am I eligible for the Northstar Merit Scholarship?',
    expected: 'status=eligible, year 3 >= 2, GPA 3.7 >= 3.5, no sports scholarship',
  },
  {
    id: 6,
    orgEmail: 'admin@northstar.edu',
    category: 'Multi-Condition (Not Eligible)',
    question: 'I am in year 3 with a 3.2 GPA and no sports scholarship. Am I eligible for the Northstar Merit Scholarship?',
    expected: 'status=not_eligible, deterministic numeric check GPA 3.2 >= 3.5 fails',
  },
  {
    id: 7,
    orgEmail: 'admin@northstar.edu',
    category: 'Multi-Condition (Needs More Info)',
    question: 'I have a 3.8 GPA and no sports scholarship. Am I eligible for the Northstar Merit Scholarship?',
    expected: 'status=needs_more_info (enrollment year missing) or human_review',
  },
  // Crestview Health Clinic (Q8 - Q12)
  {
    id: 8,
    orgEmail: 'admin@crestview.org',
    category: 'Direct Information',
    question: 'What is the copay for a telehealth video visit compared to an in-person specialist consultation at Crestview?',
    expected: 'status=answered, $20 telehealth vs $45 specialist (Crestview_Clinic_Hours_and_Telehealth.pdf)',
  },
  {
    id: 9,
    orgEmail: 'admin@crestview.org',
    category: 'Procedural',
    question: 'What are the steps for patient check-in at Crestview Health Clinic?',
    expected: 'status=answered, arrive 15 min early, photo ID + insurance card, questionnaire, copay (Crestview_Patient_Intake_SOP.pdf)',
  },
  {
    id: 10,
    orgEmail: 'admin@crestview.org',
    category: 'Multi-Condition (Eligible)',
    question: 'I have worked at Crestview for 18 months and work 40 hours per week. Am I eligible for Paid Parental Leave?',
    expected: 'status=eligible, tenure 18 >= 12 months and 40 >= 32 hours/week',
  },
  {
    id: 11,
    orgEmail: 'admin@crestview.org',
    category: 'Multi-Condition (Not Eligible)',
    question: 'I have worked at Crestview for 8 months and work 40 hours per week. Am I eligible for Paid Parental Leave?',
    expected: 'status=not_eligible, tenure 8 >= 12 months fails',
  },
  {
    id: 12,
    orgEmail: 'admin@crestview.org',
    category: 'Unanswerable (Cross-Tenant / Not in KB)',
    question: 'What is the GPA requirement for the Northstar Merit Scholarship?',
    expected: 'status=not_in_knowledge_base (Crestview KB has no scholarship policy; tenant isolated)',
  },
];

async function main() {
  await connectDB();
  const orgs = await Organization.find({
    email: { $in: ['admin@northstar.edu', 'admin@crestview.org'] },
  }).lean();

  const tokenByEmail = Object.fromEntries(orgs.map((o) => [o.email, o.assistantToken]));

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const results = [];
  try {
    for (const q of QUESTIONS) {
      const token = tokenByEmail[q.orgEmail];
      const res = await fetch(`${base}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, question: q.question }),
      });
      const body = await res.json();
      const qTypeStep = (body.decisions || []).find((d) => d.step === 'question_type');
      const containsStep = (body.decisions || []).find((d) => d.step === 'contains_answer');
      const combineStep = (body.decisions || []).find((d) => d.step === 'combine_decisions');

      results.push({
        id: q.id,
        orgEmail: q.orgEmail,
        category: q.category,
        question: q.question,
        expected: q.expected,
        httpStatus: res.status,
        status: body.status,
        questionType: qTypeStep?.label || null,
        containsAnswer: containsStep?.containsAnswer ?? null,
        containsProb: containsStep?.probability ?? null,
        conditionsSummary: combineStep?.conditions || null,
        sources: body.sources || [],
        answer: body.answer || body.error,
      });
      console.log(
        `Q${q.id} [${q.category}] -> status=${body.status} | type=${qTypeStep?.label} | sources=${JSON.stringify(body.sources)}`
      );
      // Small pause to be gentle on Gemini free-tier RPM
      await new Promise((r) => setTimeout(r, 1200));
    }
    console.log('\n--- JSON_RESULTS_START ---');
    console.log(JSON.stringify(results, null, 2));
    console.log('--- JSON_RESULTS_END ---');
  } finally {
    await new Promise((r) => server.close(r));
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Runner failed:', err);
  process.exit(1);
});
