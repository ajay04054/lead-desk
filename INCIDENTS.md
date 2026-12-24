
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


## Bug 2: Dashboard "Leads today" counter reset on the live site

### How I found it
Reviewed the dashboard statistics endpoint in `server/app.js` and added a regression test using a fixed clock and database records with known timestamps.

### Root cause
The dashboard counter was stored in a JavaScript variable in the API process. In production, multiple server instances run independently, and instances can restart. Each instance therefore had its own counter, which could reset to zero or show an incomplete count.

### Fix
Removed the in-memory counter. The `/api/stats` endpoint now counts leads directly from the shared database using the current Indian Standard Time (IST) day's UTC start and end timestamps.

### Verification
Added a regression test in `test/leads.test.js` confirming that the endpoint counts leads belonging to the current IST day and excludes leads from the previous day.

Full test suite: 7 passed, 0 failed.

## Bug 3: Leads list became slow with hundreds of records

### How I found it
Reviewed the `/api/leads` endpoint in `server/app.js`. The route first fetched all leads, then ran separate database queries for each lead's owner and notes count.

### Root cause
The endpoint used an N+1 query pattern. It performed one query to fetch leads and up to two additional queries per lead. In production, each database query incurs a network round trip, making the list slow as the number of leads grows.

### Fix
Replaced the per-lead lookups with one SQL query using `LEFT JOIN` for users and notes and `COUNT(notes.id)` with `GROUP BY leads.id`. The existing role-based lead scope and sort order are preserved.

### Verification
Added a regression test in `test/leads.test.js` confirming that owner names and notes counts are returned correctly.

Full test suite: 8 passed, 0 failed.
## Bug 3: Leads list became slow with hundreds of records

### How I found it
Reviewed the `/api/leads` endpoint in `server/app.js`. The route fetched all leads and then ran separate database queries for each lead's owner and notes count.

### Root cause
The endpoint used an N+1 query pattern. It performed one query to fetch leads and up to two additional queries per lead. In production, each database query incurs a network round trip, making the list slow as the number of leads grows.

### Fix
Replaced the per-lead lookups with one SQL query using LEFT JOIN for users and notes and COUNT(notes.id) with GROUP BY leads.id. The existing role-based lead scope and sort order are preserved.

### Verification
Added a regression test in `test/leads.test.js` confirming that owner names and notes counts are returned correctly.

Full test suite: 8 passed, 0 failed.
## Bug 1: Late-night leads missing from the morning digest

### How I found it
Reviewed `server/lib/digest.js` and added a regression test that simulates a UTC server environment while checking the previous IST calendar day's boundaries.

### Root cause
The digest calculated its start time using the server's local timezone, assuming that the server ran in IST. Cloud server environments can use UTC, causing the digest window to start at the wrong time and miss late-night leads.

### Fix
Updated the digest to calculate the previous calendar day using an explicit IST offset. Both start and end boundaries are now timezone-independent. The query uses a half-open interval (`>= start` and `< end`) to cover the complete IST day.

### Verification
Added a regression test in `test/digest.test.js` confirming that the digest window covers the complete previous IST calendar day when the server timezone is UTC.

Full test suite: 9 passed, 0 failed.
## Bug 6: Duplicate leads and thank-you emails

### How I found it
Reviewed the public enquiry endpoint in `server/app.js` and the frontend form in `web/src/EnquiryForm.jsx`. The frontend already generated a submission UUID, but the backend did not use it to prevent duplicate submissions.

### Root cause
The backend sent the thank-you email before inserting the lead and did not check whether the submission ID had already been processed. Repeated requests could therefore create duplicate leads and send duplicate emails.

### Fix
Added a unique database index on `leads.submission_id`. Updated the enquiry endpoint to insert the lead only once using `ON CONFLICT DO NOTHING`. Duplicate requests return the existing lead ID without sending another email.

### Verification
Added a regression test in `test/leads.test.js` confirming that repeated submissions create exactly one lead and one thank-you email.

Full test suite: 10 passed, 0 failed.
