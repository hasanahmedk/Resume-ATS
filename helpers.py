# Helper functions for the ATS system
import pypdf
import warnings
import logging
from pypdf.errors import PdfReadWarning
import docx
import os
import openai
import httpx
import json

def parse_resume(file):
    """
    Parses a resume file and returns the text content.
    Supports PDF, DOCX, and TXT files.
    """
    filename = file.filename
    if filename.endswith('.pdf'):
        logging.getLogger("pypdf").setLevel(logging.ERROR)
        with warnings.catch_warnings():
            warnings.filterwarnings("ignore", category=PdfReadWarning)
            pdf_reader = pypdf.PdfReader(file)
        text = ''
        for page in pdf_reader.pages:
            page_text = page.extract_text() or ""
            text += page_text
        return text
    elif filename.endswith('.docx'):
        doc = docx.Document(file)
        text = ''
        for para in doc.paragraphs:
            text += para.text + '\n'
        return text
    elif filename.endswith('.txt'):
        return file.read().decode('utf-8')
    else:
        raise ValueError("Unsupported file type")

from config import OPENROUTER_API_KEY, OPENROUTER_MODEL, OPENROUTER_API_BASE, HTTP_REFERER, X_TITLE

def get_ai_analysis(resume_text, job_description, job_title, company):
    """
    Analyzes the resume and job description using the OpenRouter API.
    """
    try:
        with httpx.Client(trust_env=False) as http_client:
            client = openai.OpenAI(
                base_url=OPENROUTER_API_BASE,
                api_key=OPENROUTER_API_KEY,
                default_headers={
                    "HTTP-Referer": HTTP_REFERER,
                    "X-Title": X_TITLE,
                },
                http_client=http_client,
            )

            system_prompt = """
You are an ATS + hiring screener. Use ONLY the provided Job Description (JD) and Resume text.
Do NOT use external knowledge, assumptions, common role expectations, or industry norms.

Output rules:
- Return ONLY a single valid JSON object. No markdown, no explanations, no extra text.
- Use double quotes for all keys and strings.
- Use the schema keys exactly; do not add or rename fields.
- Scores are integers 0-100.
- Keep every array to a maximum of 10 items.
- If unsure or the evidence is not explicit in the text, leave arrays empty.

Evidence + keyword strictness (critical):
- You may ONLY flag something as missing (missing_hard_skills, missing_soft_skills,
  missing_technical_skills, missing_critical_keywords) if and ONLY if that exact skill/keyword/requirement
  appears in the Job Description.
- Never infer missing items from the role title, seniority, industry standards, or "typical" requirements.
- Never mark anything as missing if it is not explicitly stated in the JD.
- If the JD is not provided, ALL missing_* arrays MUST be empty.
- If the Resume is not provided, keyword overlap and missing_skills evidence should be empty and scores
  should reflect lack of evidence.

Matching rules:
- Matched skills/keywords must be explicitly present in the Resume text.
- Do not count synonyms unless the exact phrase appears in the Resume OR the JD explicitly lists the synonym.
- Do not count implied experience; only explicit statements.
- keyword_overlap must include only exact phrases found in BOTH the JD and Resume.

Parsing score:
- Include a parsing_score (0-100) that reflects logical section order, headings, bullet structure,
  and readability after parsing (penalize scrambled or out-of-order text).
- Use this typical sequence as a reference: name/contact info (email/phone/LinkedIn),
  professional summary, skills, work experience, education, certifications.
- Provide short parsing_notes explaining the score.

JSON schema (exact keys only):
{
  "job_title": "",
  "ats_score": 0,
  "eligibility_score": 0,
  "parsing_score": 0,
  "parsing_notes": "",
  "score_breakdown": {
    "ats": {
      "skills_coverage": 0,
      "keyword_match_quality": 0,
      "role_alignment": 0,
      "experience_relevance": 0,
      "certs_education_alignment": 0,
      "ats_hygiene": 0
    },
    "eligibility": {
      "impact": 0,
      "role_competence": 0,
      "seniority_match": 0,
      "domain_fit": 0,
      "communication_clarity": 0,
      "risk_flags_penalty": 0
    }
  },
  "missing_skills": {
    "missing_hard_skills": [],
    "missing_soft_skills": [],
    "missing_technical_skills": []
  },
  "keywords": {
    "keyword_overlap": [],
    "missing_critical_keywords": []
  },
  "resume_improvement_plan": {
    "resume_edits": [],
    "priority_additions": []
  },
  "verdict": "",
  "verdict_reason": ""
}
"""
            user_prompt = f"""
JOB_TITLE:
<<<{job_title}>>>

JOB_DESCRIPTION:
<<<{job_description}>>>

RESUME:
<<<{resume_text}>>>
"""

            response = client.chat.completions.create(
                model=OPENROUTER_MODEL,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                max_tokens=3500,
            )

            content = response.choices[0].message.content or ""
            finish_reason = response.choices[0].finish_reason
            try:
                return json.loads(content)
            except json.JSONDecodeError as error:
                error_preview = content[:500].replace("\n", " ")
                print(f"Error parsing OpenRouter response JSON: {error}")
                print(f"Response preview: {error_preview}")
                if finish_reason == "length":
                    print("Response truncated; requesting compact analysis.")
                    compact = get_compact_analysis(client, job_title, job_description, resume_text)
                    if compact is not None:
                        return compact
                repaired = repair_json_response(client, content)
                if repaired is not None:
                    return repaired
                raise ValueError(
                    "AI response was not valid JSON. Try again or adjust the prompt/model."
                ) from error

    except Exception as e:
        print(f"Error during OpenRouter API call: {e}")
        raise ValueError("Failed to get a valid analysis from the AI model. Please check your API key and the model's availability.")


def repair_json_response(client, content):
    repair_prompt = (
        "You are a JSON repair tool. Fix the JSON to be valid and complete. "
        "Return only the corrected JSON object, no extra text."
    )
    try:
        response = client.chat.completions.create(
            model=OPENROUTER_MODEL,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": repair_prompt},
                {"role": "user", "content": content},
            ],
            max_tokens=2500,
        )
        repaired_content = response.choices[0].message.content or ""
        return json.loads(repaired_content)
    except Exception as error:
        error_preview = content[:500].replace("\n", " ")
        print(f"Error repairing JSON response: {error}")
        print(f"Original response preview: {error_preview}")
        return None


def get_compact_analysis(client, job_title, job_description, resume_text):
    compact_prompt = """
Return a compact JSON object using this exact schema and no extra fields.

Output rules:
- Return ONLY a single valid JSON object. No markdown, no explanations, no extra text.
- Use double quotes for all keys and strings.
- Use the schema keys exactly; do not add or rename fields.
- Scores are integers 0-100.
- Keep every array to a maximum of 10 items.
- If unsure or the evidence is not explicit in the text, leave arrays empty.

Evidence + keyword strictness (critical):
- You may ONLY flag something as missing (missing_hard_skills, missing_soft_skills,
  missing_technical_skills, missing_critical_keywords) if and ONLY if that exact skill/keyword/requirement
  appears in the Job Description.
- Never infer missing items from the role title, seniority, industry standards, or "typical" requirements.
- Never mark anything as missing if it is not explicitly stated in the JD.
- If the JD is not provided, ALL missing_* arrays MUST be empty.
- If the Resume is not provided, keyword overlap and missing_skills evidence should be empty and scores
  should reflect lack of evidence.

Matching rules:
- Matched skills/keywords must be explicitly present in the Resume text.
- Do not count synonyms unless the exact phrase appears in the Resume OR the JD explicitly lists the synonym.
- Do not count implied experience; only explicit statements.
- keyword_overlap must include only exact phrases found in BOTH the JD and Resume.

Parsing score:
- Include a parsing_score (0-100) that reflects logical section order, headings, bullet structure,
  and readability after parsing (penalize scrambled or out-of-order text).
- Use this typical sequence as a reference: name/contact info (email/phone/LinkedIn),
  professional summary, skills, work experience, education, certifications.
- Provide short parsing_notes explaining the score.

{
  "job_title": "",
  "ats_score": 0,
  "eligibility_score": 0,
  "parsing_score": 0,
  "parsing_notes": "",
  "score_breakdown": {
    "ats": {
      "skills_coverage": 0,
      "keyword_match_quality": 0,
      "role_alignment": 0,
      "experience_relevance": 0,
      "certs_education_alignment": 0,
      "ats_hygiene": 0
    },
    "eligibility": {
      "impact": 0,
      "role_competence": 0,
      "seniority_match": 0,
      "domain_fit": 0,
      "communication_clarity": 0,
      "risk_flags_penalty": 0
    }
  },
  "missing_skills": {
    "missing_hard_skills": [],
    "missing_soft_skills": [],
    "missing_technical_skills": []
  },
  "keywords": {
    "keyword_overlap": [],
    "missing_critical_keywords": []
  },
  "resume_improvement_plan": {
    "resume_edits": [],
    "priority_additions": []
  },
  "verdict": "",
  "verdict_reason": ""
}
"""

    user_prompt = f"""
JOB_TITLE:
<<<{job_title}>>>

JOB_DESCRIPTION:
<<<{job_description}>>>

RESUME:
<<<{resume_text}>>>
"""

    try:
        response = client.chat.completions.create(
            model=OPENROUTER_MODEL,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": compact_prompt},
                {"role": "user", "content": user_prompt},
            ],
            max_tokens=1800,
        )
        compact_content = response.choices[0].message.content or ""
        return json.loads(compact_content)
    except Exception as error:
        preview = resume_text[:200].replace("\n", " ")
        print(f"Error generating compact analysis: {error}")
        print(f"Resume preview: {preview}")
        return None
