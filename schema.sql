DROP TABLE IF EXISTS settings;
DROP TABLE IF EXISTS scans;

CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE scans (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    job_title TEXT NOT NULL,
    company TEXT NOT NULL,
    score INTEGER,
    status TEXT NOT NULL DEFAULT 'Applied',
    job_link TEXT,
    date_applied TEXT,
    response_date TEXT,
    job_type TEXT,
    salary TEXT,
    salary_amount TEXT,
    salary_currency TEXT,
    salary_period TEXT,
    location TEXT,
    notes TEXT,
    resume_text TEXT NOT NULL,
    job_description TEXT NOT NULL,
    analysis_json TEXT NOT NULL
);
