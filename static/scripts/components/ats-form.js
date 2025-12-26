// ATS Form Handler
export class ATSFormHandler {
  constructor() {
    this.form = document.getElementById('ats-form');
    this.resultsContainer = document.getElementById('results');
    this.fileInput = document.getElementById('resume');
    this.submitButton = this.form?.querySelector('button[type="submit"]');

    if (this.form) {
      this.init();
    }
  }

  init() {
    // Form submission handler
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));

    // File input validation
    this.fileInput?.addEventListener('change', (e) => this.validateFile(e));

    // Real-time validation
    this.setupRealtimeValidation();

    // Drag and drop for resume upload
    this.setupDragDrop();

    // Form progress tracking
    this.setupFormProgress();

    // Word count for job description
    this.setupWordCount();

    // Reset button
    const resetBtn = document.getElementById('reset-form');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetForm());
    }

    const saveTrackingBtn = document.getElementById('save-tracking');
    if (saveTrackingBtn) {
      saveTrackingBtn.addEventListener('click', () => this.saveTrackingDetails());
    }
  }

  async saveTrackingDetails() {
    const scanId = this.form.querySelector('#scan_id')?.value;
    if (!scanId) {
      this.showError('Open a scan and click “Edit & Re-analyze” first.');
      return;
    }

    const formData = new FormData(this.form);
    const payload = {};
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        continue;
      }
      payload[key] = value;
    }

    try {
      const response = await fetch(`/update_scan_details/${scanId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save tracking details');
      }

      this.updateScanCards(scanId, data.scan_html);

      if (window.AdminApp?.notificationManager) {
        window.AdminApp.notificationManager.success('Tracking details saved.');
      }
    } catch (error) {
      this.showError(error.message || 'Failed to save tracking details');
    }
  }

  updateScanCards(scanId, scanHtml) {
    const cards = document.querySelectorAll(`[data-scan-id="${scanId}"]`);
    if (cards.length === 0) {
      return;
    }

    cards.forEach(card => {
      card.outerHTML = scanHtml;
    });

    window.AdminApp?.updateCardScoreRings();
  }

  async handleSubmit(e) {
    e.preventDefault();

    if (!this.validateForm()) {
      return;
    }

    // Show loading state
    this.setLoadingState(true);

    const formData = new FormData(this.form);

    try {
      const response = await fetch('/analyze', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        this.showError(data.error);
        return;
      }

      if (window.AdminApp?.switchView) {
        window.AdminApp.switchView('new-scan', { preserveForm: true });
      }

      // Display results with animation
      this.displayResults(data);

      // Show success notification
      if (window.AdminApp?.notificationManager) {
        window.AdminApp.notificationManager.success('Analysis completed successfully!');
      }

      // Scroll to results
      setTimeout(() => {
        this.resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);

    } catch (error) {
      console.error('Form submission error:', error);
      this.showError('Failed to analyze resume. Please try again.');
    } finally {
      this.setLoadingState(false);
    }
  }

  validateForm() {
    let isValid = true;
    const requiredFields = ['job_title', 'company', 'job_description'];

    // Clear previous errors
    this.form.querySelectorAll('.is-invalid').forEach(el => {
      el.classList.remove('is-invalid');
    });

    // Validate required text fields
    requiredFields.forEach(fieldName => {
      const field = this.form.querySelector(`[name="${fieldName}"]`);
      if (!field.value.trim()) {
        field.classList.add('is-invalid');
        this.showFieldError(field, 'This field is required');
        isValid = false;
      }
    });

    // Validate file or existing resume
    const hasFile = this.fileInput?.files?.length > 0;
    const hasResumeText = this.form.querySelector('[name="resume_text"]')?.value;

    if (!hasFile && !hasResumeText) {
      this.showFieldError(this.fileInput, 'Please upload a resume file');
      isValid = false;
    }

    return isValid;
  }

  validateFile(e) {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    const maxSize = 5 * 1024 * 1024; // 5MB

    // Clear previous error
    this.fileInput.classList.remove('is-invalid');
    const errorEl = this.fileInput.parentElement?.querySelector('.invalid-feedback');
    if (errorEl) errorEl.remove();

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      this.showFieldError(this.fileInput, 'Please upload PDF, DOCX, or TXT files only');
      this.fileInput.value = '';
      return false;
    }

    // Check file size
    if (file.size > maxSize) {
      this.showFieldError(this.fileInput, 'File size must be less than 5MB');
      this.fileInput.value = '';
      return false;
    }

    // Show success state
    this.fileInput.classList.add('is-valid');
    this.showFilePreview(file);
    return true;
  }

  showFilePreview(file) {
    // Create or update file preview
    let preview = this.fileInput.parentElement?.querySelector('.file-preview');
    if (!preview) {
      preview = document.createElement('div');
      preview.className = 'file-preview mt-2 p-2 bg-light rounded d-flex align-items-center justify-content-between';
      this.fileInput.parentElement.appendChild(preview);
    }

    preview.innerHTML = `
      <div class="d-flex align-items-center">
        <i class="bi bi-file-earmark-text text-primary me-2"></i>
        <div>
          <div class="fw-medium">${file.name}</div>
          <small class="text-muted">${this.formatFileSize(file.size)}</small>
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-outline-danger" onclick="this.closest('.file-preview').previousElementSibling.value=''; this.closest('.file-preview').remove();">
        <i class="bi bi-x-lg"></i>
      </button>
    `;
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  setupDragDrop() {
    const dropZone = this.fileInput?.parentElement;
    if (!dropZone) return;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    ['dragenter', 'dragover'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.classList.add('border-primary', 'bg-primary-subtle');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.classList.remove('border-primary', 'bg-primary-subtle');
      });
    });

    dropZone.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        this.fileInput.files = files;
        this.validateFile({ target: this.fileInput });
      }
    });
  }

  setupRealtimeValidation() {
    const textFields = this.form.querySelectorAll('input[type="text"], textarea');
    textFields.forEach(field => {
      field.addEventListener('blur', () => {
        if (field.hasAttribute('required') && !field.value.trim()) {
          field.classList.add('is-invalid');
          this.showFieldError(field, 'This field is required');
        } else {
          field.classList.remove('is-invalid');
          const errorEl = field.parentElement?.querySelector('.invalid-feedback');
          if (errorEl) errorEl.remove();
        }
      });

      field.addEventListener('input', () => {
        if (field.classList.contains('is-invalid') && field.value.trim()) {
          field.classList.remove('is-invalid');
          const errorEl = field.parentElement?.querySelector('.invalid-feedback');
          if (errorEl) errorEl.remove();
        }
      });
    });
  }

  showFieldError(field, message) {
    field.classList.add('is-invalid');

    // Remove existing error
    const existingError = field.parentElement?.querySelector('.invalid-feedback');
    if (existingError) existingError.remove();

    // Add new error
    const errorDiv = document.createElement('div');
    errorDiv.className = 'invalid-feedback d-block';
    errorDiv.textContent = message;
    field.parentElement.appendChild(errorDiv);
  }

  setLoadingState(isLoading) {
    if (isLoading) {
      this.submitButton.disabled = true;
      this.submitButton.innerHTML = `
        <span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
        Analyzing...
      `;
      this.form.classList.add('pe-none', 'opacity-75');
    } else {
      this.submitButton.disabled = false;
      this.submitButton.innerHTML = `
        <i class="bi bi-send me-2"></i>Analyze Resume
      `;
      this.form.classList.remove('pe-none', 'opacity-75');
    }
  }

  displayResults(data) {
    // Show results container
    this.resultsContainer.classList.remove('hidden', 'd-none');
    this.resultsContainer.style.display = 'block';

    if (window.AdminApp?.populateResults) {
      window.AdminApp.populateResults(data);
    } else {
      const analysis = data.analysis || data;
      const atsScoreEl = document.getElementById('ats_score');
      const eligibilityScoreEl = document.getElementById('eligibility_score');
      if (atsScoreEl) atsScoreEl.textContent = `${analysis.ats_score ?? 0}%`;
      if (eligibilityScoreEl) eligibilityScoreEl.textContent = `${analysis.eligibility_score ?? 0}%`;
    }

    const scanIdField = this.form.querySelector('#scan_id');
    if (scanIdField && data.scan_id) {
      scanIdField.value = data.scan_id;
    }
    const updateScanField = this.form.querySelector('#update_scan');
    if (updateScanField) {
      updateScanField.value = data.scan_id ? '1' : '';
    }

    if (data.new_scan_html) {
      if (data.replace_scan && data.scan_id) {
        this.updateScanCards(data.scan_id, data.new_scan_html);
      } else {
        const historyList = document.getElementById('history-list');
        const historyListFull = document.getElementById('history-list-full');
        if (historyList) {
          historyList.insertAdjacentHTML('afterbegin', data.new_scan_html);
          window.AdminApp?.updateCardScoreRings(historyList);
        }
        if (historyListFull) {
          historyListFull.insertAdjacentHTML('afterbegin', data.new_scan_html);
          window.AdminApp?.updateCardScoreRings(historyListFull);
        }
      }
    }

    // Animate results appearance
    this.resultsContainer.style.opacity = '0';
    this.resultsContainer.style.transform = 'translateY(20px)';
    setTimeout(() => {
      this.resultsContainer.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      this.resultsContainer.style.opacity = '1';
      this.resultsContainer.style.transform = 'translateY(0)';
    }, 100);
  }

  animateScore(element, start, end, duration = 1500) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
      current += increment;
      if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
        current = end;
        clearInterval(timer);
      }
      element.textContent = Math.round(current) + '%';

      // Color code the score
      const score = Math.round(current);
      if (score >= 80) {
        element.className = 'display-1 fw-bold text-success';
      } else if (score >= 60) {
        element.className = 'display-1 fw-bold text-warning';
      } else {
        element.className = 'display-1 fw-bold text-danger';
      }
    }, 16);
  }

  displaySkills(listId, skills) {
    const listEl = document.getElementById(listId);
    if (!listEl) return;

    if (!skills || skills.length === 0) {
      listEl.innerHTML = '<li class="list-group-item text-muted"><i class="bi bi-check-circle me-2 text-success"></i>None - Great job!</li>';
      return;
    }

    listEl.innerHTML = skills.map(skill => `
      <li class="list-group-item">
        <i class="bi bi-exclamation-triangle me-2 text-warning"></i>
        ${skill}
      </li>
    `).join('');
  }

  updateKeywordChart(resumeKeywords, jdKeywords) {
    const canvas = document.getElementById('keyword-chart');
    if (!canvas || !resumeKeywords || !jdKeywords) return;

    // Simple keyword display for now
    const matchingKeywords = document.getElementById('matching-keywords');
    const missingKeywords = document.getElementById('missing-keywords');

    if (matchingKeywords && missingKeywords) {
      // Find matching keywords
      const resumeKeys = Object.keys(resumeKeywords);
      const jdKeys = Object.keys(jdKeywords);

      const matches = resumeKeys.filter(key => jdKeys.includes(key));
      const missing = jdKeys.filter(key => !resumeKeys.includes(key));

      matchingKeywords.innerHTML = matches.length > 0
        ? matches.map(key => `<span class="badge bg-success">${key}</span>`).join(' ')
        : '<span class="text-muted">No matching keywords found</span>';

      missingKeywords.innerHTML = missing.length > 0
        ? missing.map(key => `<span class="badge bg-danger">${key}</span>`).join(' ')
        : '<span class="text-success">All keywords present!</span>';
    }
  }

  setupFormProgress() {
    const fields = this.form.querySelectorAll('input[required], textarea[required]');
    const progressBar = document.getElementById('form-progress');

    if (!progressBar) return;

    const updateProgress = () => {
      let filledCount = 0;
      fields.forEach(field => {
        if (field.type === 'file') {
          if (field.files?.length > 0) filledCount++;
        } else if (field.value.trim()) {
          filledCount++;
        }
      });

      const progress = (filledCount / fields.length) * 100;
      progressBar.style.width = `${progress}%`;
      progressBar.setAttribute('aria-valuenow', progress);
    };

    fields.forEach(field => {
      field.addEventListener('input', updateProgress);
      field.addEventListener('change', updateProgress);
    });

    // Initial check
    updateProgress();
  }

  setupWordCount() {
    const jdField = document.getElementById('job_description');
    const wordCountEl = document.getElementById('jd-word-count');

    if (!jdField || !wordCountEl) return;

    const updateWordCount = () => {
      const text = jdField.value.trim();
      const words = text ? text.split(/\s+/).length : 0;
      wordCountEl.textContent = words;

      // Visual feedback
      if (words < 50) {
        wordCountEl.classList.add('text-warning');
        wordCountEl.classList.remove('text-success');
      } else {
        wordCountEl.classList.add('text-success');
        wordCountEl.classList.remove('text-warning');
      }
    };

    jdField.addEventListener('input', updateWordCount);
    updateWordCount();
  }

  resetForm() {
    this.form.reset();
    this.resultsContainer?.classList.add('d-none');
    const scanIdField = this.form.querySelector('#scan_id');
    if (scanIdField) scanIdField.value = '';
    const updateScanField = this.form.querySelector('#update_scan');
    if (updateScanField) updateScanField.value = '';

    // Clear file preview
    const filePreview = this.fileInput?.parentElement?.querySelector('.file-preview');
    if (filePreview) filePreview.remove();

    // Clear validation states
    this.form.querySelectorAll('.is-invalid, .is-valid').forEach(el => {
      el.classList.remove('is-invalid', 'is-valid');
    });

    // Clear error messages
    this.form.querySelectorAll('.invalid-feedback').forEach(el => el.remove());

    // Reset progress bar
    const progressBar = document.getElementById('form-progress');
    if (progressBar) {
      progressBar.style.width = '0%';
      progressBar.setAttribute('aria-valuenow', 0);
    }
  }

  showError(message) {
    if (window.AdminApp?.notificationManager) {
      window.AdminApp.notificationManager.error(message);
    } else {
      alert(message);
    }
  }
}
