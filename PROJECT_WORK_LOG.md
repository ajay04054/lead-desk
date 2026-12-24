# Lead Desk – Software Developer Internship Assignment

## Project Work Log

**Project:** Lead Desk – Lead Management System  
**Organization:** Marketing Mojito  
**Role:** Software Developer Intern Candidate  
**Repository:** https://github.com/ajay04054/lead-desk  
**Technology Stack:** React, Node.js, Express.js, SQLite, JavaScript, SQL, Vite  
**Development Environment:** Windows, Visual Studio Code, PowerShell

---

## 1. Project Overview

Lead Desk is a lead management application designed to handle customer enquiries, organize leads by sales teams, manage internal notes, and provide daily lead summaries.

The assignment involved investigating six reported production issues, identifying their root causes, implementing appropriate fixes, and adding regression tests to prevent the same problems from occurring again.

The existing application architecture was retained. Changes were made within the existing React frontend, Express backend, and SQLite database.

## 2. Development Approach

I followed a structured debugging and development process:

1. Reviewed the existing project structure and README documentation.
2. Installed dependencies and understood the application setup.
3. Examined the relevant backend routes, database migrations, frontend components, and utility functions.
4. Reproduced reported issues through focused regression tests.
5. Identified the root cause of each issue.
6. Implemented targeted fixes without rewriting the application.
7. Ran individual tests and the complete test suite.
8. Verified the production frontend build.
9. Committed the changes and pushed them to my GitHub fork.

## 3. Issues Investigated and Resolved

### Bug 1 – Late-night leads missing from the morning digest

**Investigation:** Reviewed the daily digest date calculation in `server/lib/digest.js`.

**Root Cause:** The digest start boundary depended on the server's local timezone. Cloud environments may run in UTC rather than IST.

**Implementation:**
- Reworked the digest date calculation using an explicit IST offset.
- Calculated both date boundaries independently of the server timezone.
- Used a half-open date interval to cover the complete previous IST calendar day.

**Testing:** Added a regression test in `test/digest.test.js` simulating a UTC server environment.

**Result:** The digest correctly identifies the previous IST calendar day's leads.

### Bug 2 – Dashboard daily lead counter resetting

**Investigation:** Reviewed the `/api/stats` endpoint in `server/app.js`.

**Root Cause:** The daily counter was maintained in application memory. Multiple server instances and restarts could produce inconsistent counts.

**Implementation:**
- Removed dependence on an in-memory counter.
- Calculated the current IST calendar-day boundaries.
- Retrieved the daily lead count directly from the shared database.

**Testing:** Added a regression test covering lead timestamps around the IST date boundary.

**Result:** The dashboard count is calculated from database records and is consistent across application instances.

### Bug 3 – Slow lead listing with hundreds of records

**Investigation:** Examined the `/api/leads` endpoint and its database queries.

**Root Cause:** The endpoint used an N+1 query pattern, retrieving lead information first and then executing additional queries for individual owners and note counts.

**Implementation:**
- Replaced repeated per-lead queries with a combined SQL query.
- Used `LEFT JOIN` to retrieve owner information and notes.
- Used `COUNT(notes.id)` and `GROUP BY` to calculate note counts.
- Preserved role-based filtering and sorting.

**Testing:** Added a regression test verifying owner names and note counts.

**Result:** The lead list requires fewer database queries, reducing unnecessary database round trips.

### Bug 4 – Managers accessing leads from other teams

**Investigation:** Reviewed role-based filtering in `server/lib/access.js`.

**Root Cause:** Managers and administrators shared an unrestricted lead-access scope.

**Implementation:**
- Kept administrator access unrestricted.
- Restricted managers to leads belonging to their own team.
- Preserved the existing member-level access rules.

**Testing:** Added a regression test confirming that a Sales manager cannot access Accounts team leads.

**Result:** Team-level access restrictions are enforced for managers.

### Bug 5 – Existing notes disappearing after database migration

**Investigation:** Reviewed the SQL migrations, particularly `003_notes_content.sql`.

**Root Cause:** The migration copied existing note content using an incorrect `WHERE` condition. It attempted to update rows where the new content column was already non-null.

**Implementation:**
- Corrected the migration condition to update rows where `content IS NULL`.
- Preserved existing note data when migrating from the old `body` column.

**Testing:** Added a migration regression test in `test/migrations.test.js`.

**Result:** Existing notes are successfully copied into the new content column.

### Bug 6 – Duplicate leads and thank-you emails

**Investigation:** Reviewed `web/src/EnquiryForm.jsx`, the public enquiry endpoint, and database submission handling.

**Root Cause:** The backend did not enforce idempotency for repeated form submissions. Multiple requests could create duplicate leads and send duplicate thank-you emails.

**Implementation:**
- Added database migration `004_unique_submission_id.sql`.
- Created a unique index on `leads.submission_id`.
- Used SQLite `ON CONFLICT DO NOTHING` to prevent duplicate records.
- Returned the existing lead ID for repeated submissions.
- Sent the thank-you email only when a new lead was created.

**Testing:** Added a regression test verifying that repeated submissions create only one lead and one thank-you email.

**Result:** Duplicate submissions using the same submission ID are handled safely.

## 4. Testing and Verification

The complete automated test suite was executed after implementing the fixes.

**Final test results:**
- Total tests: 10
- Passed: 10
- Failed: 0

The frontend production build was also executed successfully using:

`npm.cmd run build`

The build completed successfully with Vite.

## 5. Version Control and Deployment Preparation

All changes were committed to Git and pushed to my personal GitHub fork.

**GitHub repository:**  
https://github.com/ajay04054/lead-desk

The final changes include:
- Backend bug fixes.
- Database migration updates.
- Regression tests.
- Incident documentation.
- Project work log.

## 6. Key Technical Learnings

Through this assignment, I gained practical experience with:

- Debugging an existing full-stack application.
- Understanding Express.js API routes.
- Writing and optimizing SQL queries.
- Working with SQLite database migrations.
- Implementing role-based access restrictions.
- Handling timezone-sensitive date calculations.
- Preventing duplicate form submissions through idempotency.
- Writing automated regression tests using Node.js test tools.
- Using Git and GitHub for version control.
- Building a React application for production.

## 7. Final Outcome

All six reported issues were investigated and addressed. Regression tests were added to cover the fixes, the complete test suite passed, and the frontend production build completed successfully.

The work was committed and pushed to my personal GitHub repository for review.

**Repository:** https://github.com/ajay04054/lead-desk