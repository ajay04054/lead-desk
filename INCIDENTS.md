
# Incident Report

## Bug 5: Existing lead notes disappeared after database migration

### How I found it
Reviewed the database migrations and traced how notes are stored and retrieved. Migration 002 stored note text in the `body` column. Migration 003 introduced a new `content` column, but its data-copy statement only updated rows where `content` was already NOT NULL.

### Root cause
The new `content` column was NULL for existing records. The migration used the incorrect condition:

`WHERE content IS NOT NULL`

As a result, existing note content was never copied.

### Fix
Updated migration 003 to copy existing note text into the new column when `content IS NULL`:

`UPDATE notes SET content = body WHERE content IS NULL;`

### Verification
Added a regression test in `test/migrations.test.js`. The test reproduced the data-loss issue before the fix and passed after the migration was corrected.

Full test suite: 5 passed, 0 failed.
