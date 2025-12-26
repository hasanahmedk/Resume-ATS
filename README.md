# ATS Resume Analyzer

A Flask-based ATS resume analyzer that scores resume-job description compatibility, identifies missing skills, and tracks job applications with detailed insights.

## Tags
`flask` • `ats` • `resume-analyzer` • `job-search` • `openai` • `python` • `resume-parser` • `applicant-tracking-system`

## About
AI-powered resume analysis tool that compares resumes against job descriptions, tracks applications, and provides compatibility, eligibility, and parsing scores. Built for fast resume insights and lightweight job tracking with OpenAI/OpenRouter integration.

## Features
- Resume analysis with ATS, eligibility, and parsing scores.
- Missing skills and keyword insights.
- Job tracking fields (status, link, dates, salary, location, notes).
- Scan history with filters and editable records.

## Project Structure
- `app.py` – Flask routes, database access, and API responses.
- `helpers.py` – Resume parsing and OpenRouter analysis.
- `templates/` – HTML templates.
- `static/` – JS, CSS, icons, and assets.
- `schema.sql` – SQLite schema.

## Setup
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
flask --app app init-db
```

## Run Locally
```bash
python app.py
```
Open `http://127.0.0.1:5000`.

## Configuration

### Getting Your OpenRouter API Key
1. Sign up at [OpenRouter.ai](https://openrouter.ai/)
2. Navigate to your [API Keys](https://openrouter.ai/keys) page
3. Create a new API key
4. Copy the key (starts with `sk-or-v1-...`)

### Setting Up config.py
Create a `config.py` file in the project root with your OpenRouter credentials:

```python
OPENROUTER_API_KEY = "sk-or-v1-your-api-key-here"  # Replace with your actual key
OPENROUTER_MODEL = "openai/gpt-oss-120b:free"  # Or any other available model
OPENROUTER_API_BASE = "https://openrouter.ai/api/v1"
HTTP_REFERER = "http://localhost:5000"
X_TITLE = "ATS Resume Scanner"
```

**Security Note:** Never commit your actual API key to version control. Use environment variables for production deployments.

## Notes
- Supported resume formats: PDF, DOCX, TXT.
- Parsing score checks resume structure order and readability post-parsing.

## License
Open source • Free • Built for jobs in 2026.
