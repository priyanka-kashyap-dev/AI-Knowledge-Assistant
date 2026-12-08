import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { Document } from '../src/models/Document.js';
import { Organization } from '../src/models/Organization.js';

async function main() {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const loginA = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@northstar.edu', password: 'Northstar123!' }),
    }).then((r) => r.json());

    const loginB = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@crestview.org', password: 'Crestview123!' }),
    }).then((r) => r.json());

    assert.ok(loginA.token && loginB.token, 'Both seeded orgs must log in');

    // 1. Retrieval isolation
    const searchA = await fetch(`${base}/api/documents/search`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'telehealth video visit copay' }),
    }).then((r) => r.json());

    for (const r of searchA.results) {
      assert.ok(r.fileName.startsWith('Northstar_'), `Org A retrieval leaked ${r.fileName}`);
    }
    console.log('1) Retrieval isolation PASS: Org A search only returned Northstar docs.');

    // 2. Ask isolation: Org A asks about Org B's telehealth copay
    const askCross = await fetch(`${base}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: loginA.organization.assistantToken,
        question: 'What is the telehealth video visit copay at Crestview Health Clinic?',
      }),
    }).then((r) => r.json());

    assert.equal(askCross.status, 'not_in_knowledge_base');
    console.log('2) /api/ask isolation PASS: Org A returned not_in_knowledge_base for Org B query.');

    // 3. Delete isolation: Org A tries to delete Org B's document ID
    const docsB = await Document.find({ orgId: loginB.organization.id }).lean();
    assert.ok(docsB.length > 0);
    const delRes = await fetch(`${base}/api/documents/${docsB[0]._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${loginA.token}` },
    });
    assert.equal(delRes.status, 404);
    const stillExists = await Document.findById(docsB[0]._id).lean();
    assert.ok(stillExists, 'Org B document must remain untouched');
    console.log('3) Delete isolation PASS: Org A got 404 deleting Org B doc; Org B doc intact.');

    // 4. Assistant token cannot access admin dashboard
    const adminAttempt = await fetch(`${base}/api/org/dashboard`, {
      headers: { Authorization: `Bearer ${loginA.organization.assistantToken}` },
    });
    assert.equal(adminAttempt.status, 401);
    console.log('4) Token boundary PASS: assistant token rejected on /api/org/dashboard (401).');
  } finally {
    await new Promise((r) => server.close(r));
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Live isolation test FAILED:', err);
  process.exit(1);
});
