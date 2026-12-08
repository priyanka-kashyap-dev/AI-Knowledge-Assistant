import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Chunk } from '../src/models/Chunk.js';
import { Document } from '../src/models/Document.js';
import { Organization } from '../src/models/Organization.js';
import { chunkPages } from '../src/services/chunkService.js';
import { embedTexts } from '../src/services/geminiService.js';
import { extractPdfPages } from '../src/services/pdfService.js';
import { buildPdfBuffer } from '../src/utils/pdfBuilder.js';

const SEED_ORGS = [
  {
    name: 'Northstar University',
    email: 'admin@northstar.edu',
    password: 'Northstar123!',
    docs: [
      {
        fileName: 'Northstar_Scholarship_Rules.pdf',
        pages: [
          {
            title: 'Northstar University - Scholarship Eligibility Policy',
            body: [
              'Merit Scholarship Program:',
              '1. Applicants must be enrolled in academic year 2 or higher.',
              '2. Applicants must hold a cumulative GPA of 3.5 or above.',
              '3. Applicants must not hold an active varsity sports or athletic scholarship.',
              '4. The Merit Scholarship provides a fixed award of 5,000 USD per academic year and is renewable annually if the 3.5 GPA is maintained.',
              '',
              'Need-Based Grant Program:',
              '1. Applicants must demonstrate household income of 45,000 USD or below.',
              '2. Applicants must be enrolled full-time with at least 12 credits per semester.',
              '3. The Need-Based Grant covers up to 7,500 USD per year based on verified financial need.',
            ].join('\n'),
          },
          {
            title: 'Program Comparison - Merit vs Need-Based Aid',
            body: [
              'Key Differences Between Aid Programs:',
              'The Merit Scholarship awards 5,000 USD strictly on academic merit (minimum GPA 3.5, year 2 or higher, no athletic scholarship).',
              'In contrast, the Need-Based Grant awards up to 7,500 USD based on household income (45,000 USD or lower) and full-time enrollment (12 or more credits), and is open to first-year students as well.',
              'Students may not combine a varsity sports scholarship with the Merit Scholarship, though Need-Based Grant recipients may hold partial departmental awards up to tuition cost.',
            ].join('\n'),
          },
        ],
      },
      {
        fileName: 'Northstar_Application_Guide.pdf',
        pages: [
          {
            title: 'Northstar Financial Aid - Application Procedure',
            body: [
              'How to Apply for Scholarships and Grants:',
              'Step 1: Log into the Northstar Student Portal and complete the Annual Aid Form.',
              'Step 2: Upload an official academic transcript showing your current GPA and enrollment year.',
              'Step 3: For Need-Based Grants, submit household tax verification documents.',
              'Step 4: Submit the complete packet before the October 15 annual deadline. Late applications are not accepted.',
            ].join('\n'),
          },
          {
            title: 'Appeals, Disbursement & Contact Information',
            body: [
              'Appeals: Denied applicants may submit a written appeal within 14 calendar days of receiving their decision letter.',
              'Disbursement: Approved awards are credited directly to student tuition accounts two weeks before classes begin.',
              'Contact: Northstar Student Aid Office, Room Admin-204, Email: finaid@northstar.edu, Phone: 555-0140.',
            ].join('\n'),
          },
        ],
      },
      {
        fileName: 'Northstar_Housing_Policy.pdf',
        pages: [
          {
            title: 'Northstar Campus Housing & Dining Rules',
            body: [
              'First-year full-time students are guaranteed on-campus residence hall placement if they apply by June 1.',
              'Quiet hours in all residence halls run from 10:00 PM to 7:00 AM Sunday through Thursday, and 12:00 AM to 8:00 AM on weekends.',
              'Standard Meal Plan A includes 14 meals per week; Unlimited Meal Plan B covers unlimited dining hall entry.',
            ].join('\n'),
          },
        ],
      },
    ],
  },
  {
    name: 'Crestview Health Clinic',
    email: 'admin@crestview.org',
    password: 'Crestview123!',
    docs: [
      {
        fileName: 'Crestview_Leave_and_Benefits.pdf',
        pages: [
          {
            title: 'Crestview Health Clinic - Employee Leave & Benefits Policy',
            body: [
              'Paid Parental Leave Policy:',
              '1. Employees must have completed at least 12 months of continuous employment at Crestview Health Clinic.',
              '2. Employees must be in full-time status working at least 32 hours per week.',
              '3. Eligible employees receive 12 weeks of 100% paid parental leave within 6 months of birth or adoption.',
              '',
              'Continuing Education Stipend:',
              '1. Staff must have at least 6 months of tenure and prior written approval from their department manager.',
              '2. Reimbursement is capped at 2,500 USD per calendar year for accredited clinical certifications or courses.',
            ].join('\n'),
          },
          {
            title: 'Benefit Comparison - Parental Leave vs Education Stipend',
            body: [
              'Paid Parental Leave requires 12 months of tenure and full-time status (32+ hours/week) and provides paid time off (12 weeks).',
              'The Continuing Education Stipend requires only 6 months of tenure plus manager approval and provides up to 2,500 USD in tuition or certification reimbursement.',
              'Part-time staff working fewer than 32 hours per week are not eligible for Paid Parental Leave, but part-time staff working 20+ hours/week may request prorated Education Stipend support up to 1,250 USD.',
            ].join('\n'),
          },
        ],
      },
      {
        fileName: 'Crestview_Patient_Intake_SOP.pdf',
        pages: [
          {
            title: 'Crestview Patient Check-In & Intake Procedure',
            body: [
              'Standard Patient Check-In Steps:',
              'Step 1: Arrive at least 15 minutes prior to your scheduled appointment time.',
              'Step 2: Present a valid government-issued photo ID and current health insurance card at the front desk.',
              'Step 3: Complete the digital symptom and consent questionnaire via the kiosk or intake@crestview.org portal link.',
              'Step 4: Pay the applicable visit copay before being escorted to the exam room.',
            ].join('\n'),
          },
          {
            title: 'Medical Records & Prescription Refills',
            body: [
              'Patients can request prescription refills 72 hours in advance through the Crestview Patient Portal.',
              'Medical record copies are processed within 5 business days at no charge for electronic delivery.',
            ].join('\n'),
          },
        ],
      },
      {
        fileName: 'Crestview_Clinic_Hours_and_Telehealth.pdf',
        pages: [
          {
            title: 'Clinic Hours, Telehealth & Copay Schedule',
            body: [
              'Operating Hours: Monday through Friday 8:00 AM to 6:00 PM; Saturday 9:00 AM to 1:00 PM; closed Sundays.',
              'Telehealth Video Visits have a flat copay of 20 USD for insured patients.',
              'In-person Specialist Consultations carry a standard copay of 45 USD, compared to 25 USD for primary care visits.',
              'Emergency care is not provided on-site; patients with life-threatening symptoms should call 911 immediately.',
            ].join('\n'),
          },
        ],
      },
    ],
  },
];

async function seed() {
  await connectDB();
  console.log('Seeding organizations and generated PDFs...\n');

  const seededSummary = [];

  for (const orgDef of SEED_ORGS) {
    const existing = await Organization.findOne({ email: orgDef.email });
    if (existing) {
      await Chunk.deleteMany({ orgId: existing._id });
      await Document.deleteMany({ orgId: existing._id });
      await Organization.deleteOne({ _id: existing._id });
    }

    const passwordHash = await bcrypt.hash(orgDef.password, 10);
    const assistantToken = crypto.randomBytes(32).toString('hex');

    const org = await Organization.create({
      name: orgDef.name,
      email: orgDef.email,
      passwordHash,
      assistantToken,
    });

    for (const docDef of orgDef.docs) {
      const pdfBuffer = buildPdfBuffer(docDef.pages);
      const { pageCount, pages } = await extractPdfPages(pdfBuffer);
      const chunks = chunkPages(pages, docDef.fileName);

      const doc = await Document.create({
        orgId: org._id,
        fileName: docDef.fileName,
        pageCount,
        sizeBytes: pdfBuffer.length,
        chunkCount: chunks.length,
        status: 'processing',
      });

      const embeddings = await embedTexts(
        chunks.map((c) => c.text),
        'RETRIEVAL_DOCUMENT'
      );

      await Chunk.insertMany(
        chunks.map((c, idx) => ({
          orgId: org._id,
          documentId: doc._id,
          fileName: c.fileName,
          pageNumber: c.pageNumber,
          chunkIndex: c.chunkIndex,
          text: c.text,
          wordCount: c.wordCount,
          embedding: embeddings[idx],
        }))
      );

      doc.status = 'ready';
      await doc.save();
      console.log(`  [${org.name}] Indexed ${doc.fileName} (${pageCount} pages, ${chunks.length} chunks)`);
    }

    const frontendBase = env.frontendUrl.replace(/\/$/, '');
    seededSummary.push({
      name: org.name,
      email: org.email,
      password: orgDef.password,
      orgId: org._id.toString(),
      assistantToken: org.assistantToken,
      assistantUrl: `${frontendBase}/assistant/${org.assistantToken}`,
    });
  }

  console.log('\nSeed complete! Demo accounts:');
  console.log(JSON.stringify(seededSummary, null, 2));
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
