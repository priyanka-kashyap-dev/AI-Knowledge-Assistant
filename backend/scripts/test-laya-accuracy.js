import { env } from '../src/config/env.js';
import { LayaProvider } from '../src/services/decision/LayaProvider.js';

const SAMPLE_CASES = [
  {
    name: 'Direct factual question',
    question: 'What is the application deadline for the Merit Scholarship?',
    chunk: 'Merit Scholarship applications must be submitted online by October 15 each academic year. Late submissions are not accepted.',
    expectedType: 'direct',
    expectedContains: true,
  },
  {
    name: 'Multi-condition eligibility',
    question: 'I am a second-year student with a 3.7 GPA and no sports scholarship. Do I qualify?',
    chunk: 'Students in year 2 or higher with at least a 3.5 GPA and no active athletic or sports scholarship are eligible for the Merit Scholarship.',
    expectedType: 'multi_condition',
    expectedContains: true,
  },
  {
    name: 'Unanswerable question',
    question: 'What is the Wi-Fi password for the student lounge?',
    chunk: 'Merit Scholarship awards cover 50% of annual tuition and are renewable if the student maintains a 3.5 GPA.',
    expectedType: 'direct',
    expectedContains: false,
  },
  {
    name: 'Comparison question',
    question: 'How does the Merit Scholarship differ from the Need-Based Grant?',
    chunk: 'The Merit Scholarship awards $5,000 based on GPA, whereas the Need-Based Grant covers up to $8,000 based on household income.',
    expectedType: 'comparison',
    expectedContains: true,
  },
];

async function main() {
  const provider = new LayaProvider({ baseUrl: env.layaBaseUrl });
  console.log(`Testing Laya accuracy against ${env.layaBaseUrl} (threshold=${env.layaConfidenceThreshold})...\n`);

  let passed = 0;
  for (const tc of SAMPLE_CASES) {
    const qType = await provider.classifyQuestionType(tc.question);
    const contains = await provider.checkKnowledgeContainsAnswer(tc.question, tc.chunk);
    const typeMatch = qType.type === tc.expectedType;
    const containsMatch = contains.containsAnswer === tc.expectedContains;
    if (typeMatch && containsMatch) passed += 1;

    console.log(`[${tc.name}]`);
    console.log(`  choice: ${qType.type} (expected ${tc.expectedType}, conf=${qType.confidence.toFixed(3)})`);
    console.log(`  noul:   ${contains.containsAnswer} (p=${contains.probability.toFixed(3)}, expected ${tc.expectedContains}, conf=${contains.confidence.toFixed(3)})`);
  }

  console.log(`\nAccuracy: ${passed}/${SAMPLE_CASES.length} exact matches.`);
}

main().catch((err) => {
  console.error('Laya accuracy test failed:', err.message);
  process.exit(1);
});
