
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

## Bug 4: Managers could view leads from other teams

### How I found it
Reviewed the lead access-control logic in `server/lib/access.js`. The code comments described team-based manager access, but the implementation gave managers unrestricted access.

### Root cause
The admin and manager roles shared the same condition, which returned `1 = 1` and allowed managers to view every lead.

### Fix
Separated admin and manager permissions. Admins retain access to all leads. Managers are restricted to leads belonging to their own team. Existing member restrictions remain unchanged.

### Verification
Added a regression test in `test/leads.test.js` confirming that a Sales manager cannot see Accounts leads.

Full test suite: 6 passed, 0 failed.

