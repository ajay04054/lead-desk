
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('health check responds', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
  await t.close();
});

test('enquiry form creates a lead and sends a thank-you email', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/leads', {
    method: 'POST',
    body: { name: 'Test Person', email: 'test@mail.example', message: 'Hello' },
  });
  assert.equal(res.status, 201);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n, 1);
  await t.close();
});

test('enquiry form rejects a missing email', async () => {
  const t = await startTestServer();
  const res = await t.request('/api/leads', { method: 'POST', body: { name: 'A', message: 'Hi' } });
  assert.equal(res.status, 400);
  await t.close();
});

test('admin can list leads', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  await t.request('/api/leads', { method: 'POST', body: { name: 'A', email: 'a@mail.example', message: 'Hi' } });
  const res = await t.request('/api/leads', { userId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  await t.close();
});

test('manager can only see leads from their own team', async () => {
  const t = await startTestServer();

  addUser(t.db, { id: 2, role: 'manager', team: 'sales' });

  t.db.prepare(
    `INSERT INTO leads (name, email, message, team)
     VALUES (?, ?, ?, ?)`,
  ).run('Sales Lead', 'sales@test.example', 'Sales enquiry', 'sales');

  t.db.prepare(
    `INSERT INTO leads (name, email, message, team)
     VALUES (?, ?, ?, ?)`,
  ).run('Accounts Lead', 'accounts@test.example', 'Accounts enquiry', 'accounts');

  const res = await t.request('/api/leads', { userId: 2 });

  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].team, 'sales');

  await t.close();
});


test('dashboard counts leads for the current IST day from the database', async () => {
  const fixedTime = new Date('2026-12-24T18:45:00.000Z');
  const t = await startTestServer({ clock: () => fixedTime });

  t.db.prepare(
    `INSERT INTO leads (name, email, message, team, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run('Yesterday Lead', 'yesterday@test.example', 'Old lead', 'sales',
    '2026-12-24T18:29:59.999Z');

  t.db.prepare(
    `INSERT INTO leads (name, email, message, team, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run('Today Lead 1', 'today1@test.example', 'Lead one', 'sales',
    '2026-12-24T18:30:00.000Z');

  t.db.prepare(
    `INSERT INTO leads (name, email, message, team, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run('Today Lead 2', 'today2@test.example', 'Lead two', 'accounts',
    '2026-12-24T19:00:00.000Z');

  const res = await t.request('/api/stats');

  assert.equal(res.status, 200);
  assert.equal(res.body.leadsToday, 2);

  await t.close();
});

test('lead list includes owner names and notes counts', async () => {
  const t = await startTestServer();

  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  addUser(t.db, { id: 2, role: 'member', team: 'sales' });

  const lead = t.db.prepare(
    `INSERT INTO leads (name, email, message, team, owner_id)
     VALUES (?, ?, ?, ?, ?)`,
  ).run('Assigned Lead', 'assigned@test.example', 'Test enquiry', 'sales', 2);

  t.db.prepare(
    `INSERT INTO notes (lead_id, author_id, body, content)
     VALUES (?, ?, ?, ?)`,
  ).run(Number(lead.lastInsertRowid), 2, 'First note', 'First note');

  const res = await t.request('/api/leads', { userId: 1 });

  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].owner_name, 'User 2');
  assert.equal(res.body[0].notes_count, 1);

  await t.close();
});
test('duplicate submissions create only one lead and one thank-you email', async () => {
  const t = await startTestServer();

  const enquiry = {
    name: 'Test Customer',
    email: 'customer@test.example',
    message: 'I am interested in your services',
    team: 'sales',
    submission_id: 'duplicate-test-123',
  };

  const first = await t.request('/api/leads', {
    method: 'POST',
    body: enquiry,
  });

  const second = await t.request('/api/leads', {
    method: 'POST',
    body: enquiry,
  });

  const leadCount = t.db.prepare(
    'SELECT COUNT(*) AS count FROM leads WHERE submission_id = ?',
  ).get(enquiry.submission_id).count;

  const emailCount = t.db.prepare(
    'SELECT COUNT(*) AS count FROM outbox WHERE to_addr = ?',
  ).get(enquiry.email).count;

  assert.equal(first.status, 201);
  assert.equal(second.status, 200);
  assert.equal(first.body.id, second.body.id);
  assert.equal(leadCount, 1);
  assert.equal(emailCount, 1);

  await t.close();
});
