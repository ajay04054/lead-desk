-- A submission ID can identify only one lead.
-- SQLite allows multiple NULL values in a unique index.
CREATE UNIQUE INDEX idx_leads_submission_id
ON leads(submission_id);