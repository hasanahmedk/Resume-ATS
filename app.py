from flask import Flask, render_template, request, jsonify, g, redirect, url_for
import helpers
import os
import json
import sqlite3
import uuid
from decimal import Decimal, InvalidOperation
from datetime import datetime

app = Flask(__name__)

DATABASE = 'ats.db'

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(
            DATABASE,
            detect_types=sqlite3.PARSE_DECLTYPES
        )
        g.db.row_factory = sqlite3.Row
        ensure_schema(g.db)
    return g.db


def ensure_schema(db):
    table = db.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='scans'"
    ).fetchone()
    if not table:
        return

    existing_columns = {
        row['name'] for row in db.execute('PRAGMA table_info(scans)').fetchall()
    }
    columns = {
        'job_link': 'TEXT',
        'date_applied': 'TEXT',
        'response_date': 'TEXT',
        'job_type': 'TEXT',
        'salary': 'TEXT',
        'salary_amount': 'TEXT',
        'salary_currency': 'TEXT',
        'salary_period': 'TEXT',
        'location': 'TEXT',
        'notes': 'TEXT'
    }

    for column_name, column_type in columns.items():
        if column_name not in existing_columns:
            db.execute(f'ALTER TABLE scans ADD COLUMN {column_name} {column_type}')
    db.commit()


def format_salary(amount, currency, period):
    if not amount:
        return None

    cleaned = str(amount).replace(',', '').strip()
    try:
        value = Decimal(cleaned)
    except InvalidOperation:
        formatted_amount = str(amount).strip()
    else:
        formatted_amount = f"{value:,.0f}" if value == value.to_integral() else f"{value:,.2f}"

    currency_label = currency or ''
    period_label = {
        'monthly': 'month',
        'annually': 'year'
    }.get(period, period or '')

    parts = [part for part in [currency_label, formatted_amount] if part]
    if not parts:
        return None

    salary_text = ' '.join(parts)
    if period_label:
        salary_text = f"{salary_text} / {period_label}"
    return salary_text

def close_db(e=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    db = get_db()
    with app.open_resource('schema.sql', mode='r') as f:
        db.executescript(f.read())

@app.cli.command('init-db')
def init_db_command():
    """Clear the existing data and create new tables."""
    init_db()
    print('Initialized the database.')

@app.teardown_appcontext
def teardown_db(exception):
    close_db()


@app.route('/')
def index():
    return redirect(url_for('dashboard'))

@app.route('/dashboard')
def dashboard():
    db = get_db()
    
    # Load settings
    data = {}
    cursor = db.execute('SELECT key, value FROM settings')
    for row in cursor.fetchall():
        data[row['key']] = row['value']
    
    # Load scans and group by status
    scans = {}
    statuses = ["Applied", "Under Review", "Interview", "Offered", "Rejected"]
    for status in statuses:
        scans[status] = []
        
    cursor = db.execute(
        'SELECT id, timestamp, job_title, company, score, status, job_link, date_applied, response_date, '
        'job_type, salary, salary_amount, salary_currency, salary_period, location, notes, resume_text, '
        'job_description, analysis_json FROM scans ORDER BY timestamp DESC'
    )
    for row in cursor.fetchall():
        salary_display = format_salary(
            row['salary_amount'] or row['salary'],
            row['salary_currency'],
            row['salary_period']
        )
        scan = {
            'id': row['id'],
            'timestamp': row['timestamp'],
            'job_title': row['job_title'],
            'company': row['company'],
            'score': row['score'],
            'status': row['status'],
            'job_link': row['job_link'],
            'date_applied': row['date_applied'],
            'response_date': row['response_date'],
            'job_type': row['job_type'],
            'salary': row['salary'],
            'salary_amount': row['salary_amount'],
            'salary_currency': row['salary_currency'],
            'salary_period': row['salary_period'],
            'salary_display': salary_display,
            'location': row['location'],
            'notes': row['notes'],
            'resume_text': row['resume_text'],
            'job_description': row['job_description'],
            'analysis': json.loads(row['analysis_json'])
        }
        if scan['status'] in scans:
            scans[scan['status']].append(scan)

    # Calculate dashboard metrics
    total_scans_count = sum(len(v) for v in scans.values())
    all_scans = [s for status_scans in scans.values() for s in status_scans]
    average_score = 0
    score_values = [s['score'] for s in all_scans if isinstance(s['score'], (int, float))]
    if score_values:
        average_score = round(sum(score_values) / len(score_values))
    applied_count = len(scans.get('Applied', []))
    interview_count = len(scans.get('Interview', []))

    # Prepare data for bar chart (scans per day)
    scans_per_day = {}
    for scan in all_scans:
        day = datetime.strptime(scan['timestamp'], '%Y-%m-%d %H:%M:%S').strftime('%Y-%m-%d')
        scans_per_day[day] = scans_per_day.get(day, 0) + 1
    
    chart_labels = json.dumps(list(scans_per_day.keys()))
    chart_data = json.dumps(list(scans_per_day.values()))

    return render_template('dashboard.html', data=data, scans=scans,
                           total_scans=total_scans_count, average_score=average_score,
                           applied_count=applied_count, interview_count=interview_count,
                           chart_labels=chart_labels, chart_data=chart_data,
                           statuses=statuses, all_scans=all_scans)

@app.route('/analyze', methods=['POST'])
def analyze():
    db = get_db()
    try:
        scan_id = request.form.get('scan_id')
        update_scan = request.form.get('update_scan') == '1'
        existing_scan = None
        if scan_id and update_scan:
            existing_scan = db.execute(
                'SELECT job_title, company, status, job_link, date_applied, response_date, job_type, '
                'salary, salary_amount, salary_currency, salary_period, location, notes, resume_text, '
                'job_description FROM scans WHERE id = ?',
                (scan_id,)
            ).fetchone()

        job_title = request.form.get('job_title') or (existing_scan['job_title'] if existing_scan else None)
        company = request.form.get('company') or (existing_scan['company'] if existing_scan else None)
        job_description = request.form.get('job_description') or (existing_scan['job_description'] if existing_scan else None)
        job_link = request.form.get('job_link') or (existing_scan['job_link'] if existing_scan else None)
        date_applied = request.form.get('date_applied') or (existing_scan['date_applied'] if existing_scan else None)
        response_date = request.form.get('response_date') or (existing_scan['response_date'] if existing_scan else None)
        job_type = request.form.get('job_type') or (existing_scan['job_type'] if existing_scan else None)
        salary_amount = request.form.get('salary_amount') or (existing_scan['salary_amount'] if existing_scan else None)
        salary_currency = request.form.get('salary_currency') or (existing_scan['salary_currency'] if existing_scan else None)
        salary_period = request.form.get('salary_period') or (existing_scan['salary_period'] if existing_scan else None)
        salary_display = format_salary(salary_amount, salary_currency, salary_period) or (
            existing_scan['salary'] if existing_scan else None
        )
        location = request.form.get('location') or (existing_scan['location'] if existing_scan else None)
        notes = request.form.get('notes') or (existing_scan['notes'] if existing_scan else None)
        status = request.form.get('status') or (existing_scan['status'] if existing_scan else 'Applied')

        if not job_title or not company or not job_description:
            return jsonify({'error': 'Job title, company, and job description are required.'}), 400
        
        resume_text = ""
        if 'resume_text' in request.form and request.form['resume_text']:
            resume_text = request.form['resume_text']
        elif 'resume' in request.files and request.files['resume'].filename != '':
            resume_file = request.files['resume']
            resume_text = helpers.parse_resume(resume_file)
        else:
            # Try to load resume_text from settings if not provided in form
            cursor = db.execute('SELECT value FROM settings WHERE key = "resume_text"').fetchone()
            if cursor:
                resume_text = cursor['value']

            if not resume_text and existing_scan:
                resume_text = existing_scan['resume_text']

            if not resume_text:
                return jsonify({'error': 'No resume provided or found.'}), 400

        analysis = helpers.get_ai_analysis(resume_text, job_description, job_title, company)

        # Save settings to database
        db.execute(
            'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
            ('job_title', job_title)
        )
        db.execute(
            'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
            ('company', company)
        )
        db.execute(
            'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
            ('job_description', job_description)
        )
        db.execute(
            'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
            ('resume_text', resume_text)
        )
        settings_fields = {
            'job_link': job_link,
            'date_applied': date_applied,
            'response_date': response_date,
            'job_type': job_type,
            'salary_amount': salary_amount,
            'salary_currency': salary_currency,
            'salary_period': salary_period,
            'location': location,
            'notes': notes,
            'status': status
        }
        for key, value in settings_fields.items():
            if value is not None:
                db.execute(
                    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
                    (key, value)
                )
        db.commit()

        # Save scan to database
        is_update = bool(scan_id and update_scan)
        if not is_update:
            scan_id = str(uuid.uuid4())
        new_scan_data = {
            'id': scan_id,
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'job_title': job_title,
            'company': company,
            'score': analysis.get('ats_score'),
            'status': status,
            'job_link': job_link,
            'date_applied': date_applied,
            'response_date': response_date,
            'job_type': job_type,
            'salary': salary_display,
            'salary_amount': salary_amount,
            'salary_currency': salary_currency,
            'salary_period': salary_period,
            'location': location,
            'notes': notes,
            'resume_text': resume_text,
            'job_description': job_description,
            'analysis_json': json.dumps(analysis)
        }
        if is_update:
            db.execute(
                'UPDATE scans SET timestamp = ?, job_title = ?, company = ?, score = ?, status = ?, job_link = ?, '
                'date_applied = ?, response_date = ?, job_type = ?, salary = ?, salary_amount = ?, '
                'salary_currency = ?, salary_period = ?, location = ?, notes = ?, resume_text = ?, '
                'job_description = ?, analysis_json = ? WHERE id = ?',
                (new_scan_data['timestamp'], new_scan_data['job_title'], new_scan_data['company'],
                 new_scan_data['score'], new_scan_data['status'], new_scan_data['job_link'],
                 new_scan_data['date_applied'], new_scan_data['response_date'], new_scan_data['job_type'],
                 new_scan_data['salary'], new_scan_data['salary_amount'], new_scan_data['salary_currency'],
                 new_scan_data['salary_period'], new_scan_data['location'], new_scan_data['notes'],
                 new_scan_data['resume_text'], new_scan_data['job_description'],
                 new_scan_data['analysis_json'], new_scan_data['id'])
            )
        else:
            db.execute(
                'INSERT INTO scans (id, timestamp, job_title, company, score, status, job_link, date_applied, response_date, '
                'job_type, salary, salary_amount, salary_currency, salary_period, location, notes, resume_text, '
                'job_description, analysis_json) '
                'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                (new_scan_data['id'], new_scan_data['timestamp'], new_scan_data['job_title'],
                 new_scan_data['company'], new_scan_data['score'], new_scan_data['status'],
                 new_scan_data['job_link'], new_scan_data['date_applied'], new_scan_data['response_date'],
                 new_scan_data['job_type'], new_scan_data['salary'], new_scan_data['salary_amount'],
                 new_scan_data['salary_currency'], new_scan_data['salary_period'],
                 new_scan_data['location'], new_scan_data['notes'], new_scan_data['resume_text'],
                 new_scan_data['job_description'], new_scan_data['analysis_json'])
            )
        db.commit()

        # Prepare new_scan for rendering the template
        new_scan = {
            'id': scan_id,
            'timestamp': new_scan_data['timestamp'],
            'job_title': job_title,
            'company': company,
            'score': new_scan_data['score'],
            'analysis': analysis,
            'status': new_scan_data['status'],
            'job_link': new_scan_data['job_link'],
            'date_applied': new_scan_data['date_applied'],
            'response_date': new_scan_data['response_date'],
            'job_type': new_scan_data['job_type'],
            'salary': new_scan_data['salary'],
            'salary_amount': new_scan_data['salary_amount'],
            'salary_currency': new_scan_data['salary_currency'],
            'salary_period': new_scan_data['salary_period'],
            'salary_display': new_scan_data['salary'],
            'location': new_scan_data['location'],
            'notes': new_scan_data['notes'],
            'resume_text': resume_text,
            'job_description': job_description,
        }

        response_data = {
            'analysis': analysis,
            'new_scan_html': render_template('scan_item.html', scan=new_scan),
            'resume_text': resume_text,
            'job_description': job_description,
            'scan_id': scan_id,
            'replace_scan': is_update
        }
        
        return jsonify(response_data)

    except Exception as e:
        print(f"ERROR in /analyze: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/update_scan_status/<scan_id>', methods=['POST'])
def update_scan_status(scan_id):
    db = get_db()
    try:
        status = request.json.get('status')
        if not status:
            return jsonify({'success': False, 'message': 'New status not provided.'}), 400

        cursor = db.execute('UPDATE scans SET status = ? WHERE id = ?', (status, scan_id))
        db.commit()

        if cursor.rowcount > 0:
            return jsonify({'success': True, 'message': 'Scan status updated.'})
        else:
            return jsonify({'success': False, 'message': 'Scan not found.'}), 404

    except Exception as e:
        print(f"ERROR in /update_scan_status: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500


@app.route('/update_scan_details/<scan_id>', methods=['POST'])
def update_scan_details(scan_id):
    db = get_db()
    try:
        payload = request.json or {}
        salary_amount = payload.get('salary_amount')
        salary_currency = payload.get('salary_currency')
        salary_period = payload.get('salary_period')
        salary_display = format_salary(salary_amount, salary_currency, salary_period)

        db.execute(
            'UPDATE scans SET job_title = ?, company = ?, status = ?, job_link = ?, date_applied = ?, '
            'response_date = ?, job_type = ?, salary = ?, salary_amount = ?, salary_currency = ?, '
            'salary_period = ?, location = ?, notes = ?, resume_text = ?, job_description = ? WHERE id = ?',
            (
                payload.get('job_title'),
                payload.get('company'),
                payload.get('status') or 'Applied',
                payload.get('job_link'),
                payload.get('date_applied'),
                payload.get('response_date'),
                payload.get('job_type'),
                salary_display,
                salary_amount,
                salary_currency,
                salary_period,
                payload.get('location'),
                payload.get('notes'),
                payload.get('resume_text'),
                payload.get('job_description'),
                scan_id,
            )
        )
        db.commit()

        row = db.execute(
            'SELECT id, timestamp, job_title, company, score, status, job_link, date_applied, response_date, '
            'job_type, salary, salary_amount, salary_currency, salary_period, location, notes, resume_text, '
            'job_description, analysis_json FROM scans WHERE id = ?',
            (scan_id,)
        ).fetchone()

        if not row:
            return jsonify({'success': False, 'message': 'Scan not found.'}), 404

        salary_display = format_salary(
            row['salary_amount'] or row['salary'],
            row['salary_currency'],
            row['salary_period']
        )
        scan = {
            'id': row['id'],
            'timestamp': row['timestamp'],
            'job_title': row['job_title'],
            'company': row['company'],
            'score': row['score'],
            'status': row['status'],
            'job_link': row['job_link'],
            'date_applied': row['date_applied'],
            'response_date': row['response_date'],
            'job_type': row['job_type'],
            'salary': row['salary'],
            'salary_amount': row['salary_amount'],
            'salary_currency': row['salary_currency'],
            'salary_period': row['salary_period'],
            'salary_display': salary_display,
            'location': row['location'],
            'notes': row['notes'],
            'resume_text': row['resume_text'],
            'job_description': row['job_description'],
            'analysis': json.loads(row['analysis_json'])
        }

        return jsonify({
            'success': True,
            'scan_id': scan_id,
            'scan_html': render_template('scan_item.html', scan=scan)
        })

    except Exception as e:
        print(f"ERROR in /update_scan_details: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/delete_scan/<scan_id>', methods=['POST'])
def delete_scan(scan_id):
    db = get_db()
    try:
        cursor = db.execute('DELETE FROM scans WHERE id = ?', (scan_id,))
        db.commit()
        if cursor.rowcount > 0:
            return jsonify({'success': True, 'message': 'Scan deleted.'})
        else:
            return jsonify({'success': False, 'message': 'Scan not found.'}), 404

    except Exception as e:
        print(f"ERROR in /delete_scan: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
