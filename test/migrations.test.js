
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { readFileSync } from 'node:fs';

test('migration preserves existing notes in the content column', () => {
  const db = openDb(':memory:');

  try {
    // Apply the original schema and notes migration only.
    db.exec(readFileSync(
      new URL('../server/migrations/001_init.sql', import.meta.url),
      'utf8',
    ));

    db.exec(readFileSync(
      new URL('../server/migrations/002_notes.sql', import.meta.url),
      'utf8',
    ));

    db.prepare(
      `INSERT INTO users (id, name, email, role, team)
       VALUES (1, 'Test User', 'test@example.com', 'admin', 'sales')`,
    ).run();

    const lead = db.prepare(
      `INSERT INTO leads (name, email, message, team)
       VALUES ('Test Lead', 'lead@example.com', 'Hello', 'sales')`,
    ).run();

    db.prepare(
      'INSERT INTO notes (lead_id, author_id, body) VALUES (?, ?, ?)',
    ).run(Number(lead.lastInsertRowid), 1, 'Existing note');

    // Apply the actual third migration.
    db.exec(readFileSync(
      new URL('../server/migrations/003_notes_content.sql', import.meta.url),
      'utf8',
    ));

    const note = db.prepare('SELECT body, content FROM notes').get();

    assert.equal(note.content, 'Existing note');
  } finally {
    db.close();
  }
});
