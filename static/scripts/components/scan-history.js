import { Modal, Tooltip } from 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.esm.min.js';

// Scan History Manager
export class ScanHistoryManager {
  constructor() {
    this.historyContainer = document.getElementById('history-list');
    this.historyFullContainer = document.getElementById('history-list-full');
    this.filterInput = document.getElementById('scan-search');
    this.statusFilter = document.getElementById('scan-status-filter');
    this.jobTypeFilter = document.getElementById('scan-type-filter');
    this.emptyFilterMessage = document.getElementById('history-empty-filter');

    this.init();
  }

  init() {
    // Event delegation for dynamically added scan items
    document.addEventListener('click', (e) => {
      const scanCard = e.target.closest('.scan-item');
      if (!scanCard) return;

      // View button
      if (e.target.closest('.view-btn')) {
        e.preventDefault();
        this.viewScan(scanCard);
      }

      // Delete button
      if (e.target.closest('.delete-btn')) {
        e.preventDefault();
        const scanId = scanCard.dataset.scanId;
        if (scanId) {
          this.confirmDelete(scanId);
        }
      }
    });

    // Initialize tooltips for scan items
    this.initTooltips();

    // Filter handlers
    [this.filterInput, this.statusFilter, this.jobTypeFilter].forEach(element => {
      if (!element) return;
      element.addEventListener('input', () => this.applyFilters());
      element.addEventListener('change', () => this.applyFilters());
    });
  }

  applyFilters() {
    const container = this.historyFullContainer || document;
    const searchTerm = (this.filterInput?.value || '').trim().toLowerCase();
    const status = this.statusFilter?.value || '';
    const jobType = this.jobTypeFilter?.value || '';
    const cards = container.querySelectorAll('.scan-item');
    let visibleCount = 0;

    cards.forEach((card, index) => {
      const cardStatus = card.dataset.status || '';
      const cardJobType = card.dataset.jobType || '';
      const searchText = (card.dataset.search || '').toLowerCase();

      const matchesSearch = !searchTerm || searchText.includes(searchTerm);
      const matchesStatus = !status || cardStatus === status;
      const matchesType = !jobType || cardJobType === jobType;
      const shouldShow = matchesSearch && matchesStatus && matchesType;

      const parentCol = card.closest('.col');
      const element = parentCol || card;

      if (shouldShow) {
        // Fade in with stagger effect
        element.classList.remove('filtering-out');
        element.style.display = '';

        // Stagger animation for smooth appearance
        setTimeout(() => {
          element.style.opacity = '1';
          element.style.transform = 'scale(1)';
        }, index * 30); // 30ms stagger for each card

        visibleCount += 1;
      } else {
        // Fade out smoothly
        element.classList.add('filtering-out');

        // Hide after animation completes
        setTimeout(() => {
          element.style.display = 'none';
        }, 300); // Match CSS transition duration
      }
    });

    if (this.emptyFilterMessage) {
      this.emptyFilterMessage.classList.toggle('d-none', visibleCount > 0);
    }
  }

  viewScan(scanCard) {
    if (!scanCard) return;

    const scanDataElement = scanCard.querySelector('.scan-data');
    const scanDataStr = scanDataElement?.textContent || scanCard.dataset.scan;
    if (!scanDataStr) return;

    try {
      const scanData = JSON.parse(scanDataStr);
      this.showScanModal(scanData);
    } catch (error) {
      try {
        const decoded = this.decodeHtmlEntities(scanDataStr);
        const scanData = JSON.parse(decoded);
        this.showScanModal(scanData);
      } catch (fallbackError) {
        console.error('Error parsing scan data:', error);
        console.error('Error parsing decoded scan data:', fallbackError);
      }
    }
  }

  showScanModal(scan) {
    // Check if modal exists, create if not
    let modal = document.getElementById('scan-detail-modal');

    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal fade';
      modal.id = 'scan-detail-modal';
      modal.setAttribute('tabindex', '-1');
      modal.setAttribute('aria-labelledby', 'scanDetailModalLabel');
      modal.setAttribute('aria-hidden', 'true');
      document.body.appendChild(modal);
    }

    const analysis = scan.analysis || {};
    const score = typeof scan.score === 'number'
      ? scan.score
      : analysis.ats_score ?? 0;

    const missingSkills = analysis.missing_skills || {
      missing_hard_skills: analysis.missing_hard_skills || [],
      missing_soft_skills: analysis.missing_soft_skills || [],
      missing_technical_skills: analysis.missing_technical_skills || [],
    };

    modal.innerHTML = `
      <div class="modal-dialog modal-xl modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header">
            <div>
              <h5 class="modal-title" id="scanDetailModalLabel">${scan.job_title}</h5>
              <p class="text-muted mb-0">${scan.company}</p>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <div class="row g-4">
              <!-- Scores Column -->
              <div class="col-md-6">
                <div class="card mb-4">
                  <div class="card-body text-center">
                    <h6 class="text-muted mb-3">Compatibility Score</h6>
                    <div class="display-3 fw-bold mb-3 ${this.getScoreClass(score)}">
                      ${score}%
                    </div>
                  </div>
                </div>
                <div class="card">
                  <div class="card-body text-center">
                    <h6 class="text-muted mb-3">Parsing Score</h6>
                    <div class="display-3 fw-bold mb-3 ${this.getScoreClass(analysis.parsing_score ?? 0)}">
                      ${analysis.parsing_score ?? 0}%
                    </div>
                  </div>
                </div>
              </div>

              <!-- Missing Skills Column -->
              <div class="col-md-6">
                <div class="card h-100">
                  <div class="card-body">
                    <h6 class="card-title mb-3">
                      <i class="bi bi-exclamation-triangle me-2 text-warning"></i>
                      Missing Skills
                    </h6>
                    <div class="row">
                      <div class="col-md-4 mb-3 mb-md-0">
                        <strong class="d-block mb-2">Hard Skills:</strong>
                        ${this.renderPrioritySkillsList(missingSkills.missing_hard_skills, 'danger')}
                      </div>
                      <div class="col-md-4 mb-3 mb-md-0">
                        <strong class="d-block mb-2">Technical Skills:</strong>
                        ${this.renderPrioritySkillsList(missingSkills.missing_technical_skills, 'danger')}
                      </div>
                      <div class="col-md-4">
                        <strong class="d-block mb-2">Soft Skills:</strong>
                        ${this.renderPrioritySkillsList(missingSkills.missing_soft_skills, 'warning')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Application Details -->
              <div class="col-12">
                <div class="card">
                  <div class="card-header">
                    <h6 class="mb-0">
                      <i class="bi bi-clipboard-check me-2"></i>
                      Application Details
                    </h6>
                  </div>
                  <div class="card-body">
                    <div class="row g-3">
                      <div class="col-12 col-md-6">
                        <div class="text-muted small">Job Link</div>
                        ${scan.job_link ? `<a href="${this.escapeHtml(scan.job_link)}" target="_blank" rel="noopener">${this.escapeHtml(scan.job_link)}</a>` : '<span class="text-muted">Not provided</span>'}
                      </div>
                      <div class="col-6 col-md-3">
                        <div class="text-muted small">Date Applied</div>
                        <div>${this.escapeHtml(scan.date_applied || 'Not set')}</div>
                      </div>
                      <div class="col-6 col-md-3">
                        <div class="text-muted small">Response Date</div>
                        <div>${this.escapeHtml(scan.response_date || 'Not set')}</div>
                      </div>
                      <div class="col-6 col-md-3">
                        <div class="text-muted small">Job Type</div>
                        <div>${this.escapeHtml(scan.job_type || 'Not set')}</div>
                      </div>
                      <div class="col-6 col-md-3">
                        <div class="text-muted small">Salary</div>
                        <div>${this.escapeHtml(scan.salary_display || scan.salary || 'Not set')}</div>
                      </div>
                      <div class="col-6 col-md-3">
                        <div class="text-muted small">Location</div>
                        <div>${this.escapeHtml(scan.location || 'Not set')}</div>
                      </div>
                      <div class="col-6 col-md-3">
                        <div class="text-muted small">Status</div>
                        <div><span class="badge ${this.getStatusBadgeClass(scan.status)}">${this.escapeHtml(scan.status || 'Applied')}</span></div>
                      </div>
                      <div class="col-12">
                        <div class="text-muted small">Notes</div>
                        <div>${this.escapeHtml(scan.notes || 'Not provided')}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Job Description -->
              <div class="col-12">
                <div class="card">
                  <div class="card-header">
                    <h6 class="mb-0">
                      <i class="bi bi-file-text me-2"></i>
                      Job Description
                    </h6>
                  </div>
                  <div class="card-body">
                    <pre class="mb-0" style="white-space: pre-wrap; font-size: 0.875rem; max-height: 260px; overflow: auto;">${this.escapeHtml(scan.job_description)}</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Close</button>
            <button type="button" class="btn btn-outline-primary" data-edit-scan>
              <i class="bi bi-pencil-square me-2"></i>Edit & Re-analyze
            </button>
          </div>
        </div>
      </div>
    `;

    // Initialize and show modal
    const bsModal = new Modal(modal);
    modal.addEventListener('hidden.bs.modal', () => {
      modal.remove();
      bsModal.dispose();
    }, { once: true });

    const editButton = modal.querySelector('[data-edit-scan]');
    if (editButton) {
      editButton.addEventListener('click', () => {
        bsModal.hide();
        this.populateEditForm(scan);
      });
    }
    bsModal.show();
  }

  populateEditForm(scan) {
    const form = document.getElementById('ats-form');
    if (!form) return;

    const jobTitle = document.getElementById('job_title');
    const company = document.getElementById('company');
    const jobDescription = document.getElementById('job_description');
    const resumeText = document.getElementById('resume_text_input');
    const resumeFile = document.getElementById('resume');
    const scanIdField = document.getElementById('scan_id');
    const updateScanField = document.getElementById('update_scan');
    const jobLink = document.getElementById('job_link');
    const dateApplied = document.getElementById('date_applied');
    const responseDate = document.getElementById('response_date');
    const jobType = document.getElementById('job_type');
    const salaryAmount = document.getElementById('salary_amount');
    const salaryCurrency = document.getElementById('salary_currency');
    const salaryPeriod = document.getElementById('salary_period');
    const location = document.getElementById('location');
    const status = document.getElementById('status');
    const notes = document.getElementById('notes');
    const resultsContainer = document.getElementById('results');

    if (jobTitle) jobTitle.value = scan.job_title || '';
    if (company) company.value = scan.company || '';
    if (jobDescription) jobDescription.value = scan.job_description || '';
    if (resumeText) resumeText.value = scan.resume_text || '';
    if (jobLink) jobLink.value = scan.job_link || '';
    if (dateApplied) dateApplied.value = scan.date_applied || '';
    if (responseDate) responseDate.value = scan.response_date || '';
    if (jobType) jobType.value = scan.job_type || '';
    if (salaryAmount) salaryAmount.value = scan.salary_amount || scan.salary || '';
    if (salaryCurrency) salaryCurrency.value = scan.salary_currency || '';
    if (salaryPeriod) salaryPeriod.value = scan.salary_period || '';
    if (location) location.value = scan.location || '';
    if (status) status.value = scan.status || 'Applied';
    if (notes) notes.value = scan.notes || '';
    if (scanIdField) scanIdField.value = scan.id || '';
    if (updateScanField) updateScanField.value = '1';
    if (resumeFile) resumeFile.value = '';
    if (resultsContainer) {
      resultsContainer.classList.remove('d-none');
      resultsContainer.style.display = 'block';
    }

    document.querySelectorAll('.view').forEach(view => {
      if (view.id === 'new-scan-view') {
        view.classList.add('active-view');
        view.classList.remove('d-none');
      } else {
        view.classList.remove('active-view');
        view.classList.add('d-none');
      }
    });

    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.view === 'new-scan');
    });

    const newScanView = document.getElementById('new-scan-view');
    if (newScanView) {
      newScanView.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (window.AdminApp?.populateResults) {
      window.AdminApp.populateResults({
        analysis: scan.analysis,
        resume_text: scan.resume_text,
        job_description: scan.job_description,
        scan_id: scan.id
      });
    }

    if (window.AdminApp?.notificationManager) {
      window.AdminApp.notificationManager.info('Loaded scan data for editing.');
    }
  }

  renderSkillsList(skills) {
    if (!skills || skills.length === 0) {
      return '<p class="text-success mb-0"><i class="bi bi-check-circle me-2"></i>None - Great job!</p>';
    }

    return this.renderPrioritySkillsList(skills, 'danger');
  }

  renderPrioritySkillsList(skills, tone) {
    if (!skills || skills.length === 0) {
      return '<p class="text-success mb-0"><i class="bi bi-check-circle me-2"></i>None - Great job!</p>';
    }

    const iconClass = tone === 'warning' ? 'bi-exclamation-triangle' : 'bi-dash-circle';
    const textClass = tone === 'warning' ? 'text-warning' : 'text-danger';

    return `
      <ul class="list-unstyled mb-0">
        ${skills.map(skill => `
          <li class="mb-2 ${textClass}">
            <i class="bi ${iconClass} ${textClass} me-2"></i>${this.escapeHtml(skill)}
          </li>
        `).join('')}
      </ul>
    `;
  }

  getScoreClass(score) {
    if (score >= 80) return 'text-success';
    if (score >= 60) return 'text-warning';
    return 'text-danger';
  }

  getScoreColorClass(score) {
    if (score >= 80) return 'bg-success';
    if (score >= 60) return 'bg-warning';
    return 'bg-danger';
  }

  getScoreInterpretation(score) {
    if (score >= 80) return 'Excellent match! Strong candidate for this position.';
    if (score >= 60) return 'Good match. Some skills could be improved.';
    if (score >= 40) return 'Fair match. Several key skills are missing.';
    return 'Low match. Significant skill gaps identified.';
  }

  getStatusBadgeClass(status) {
    switch (status) {
      case 'Under Review':
        return 'bg-info text-dark';
      case 'Interview':
        return 'bg-warning text-dark';
      case 'Offered':
        return 'bg-success';
      case 'Rejected':
        return 'bg-danger';
      default:
        return 'bg-primary';
    }
  }

  async confirmDelete(scanId) {
    // Use modern confirmation dialog
    const result = await this.showConfirmDialog(
      'Delete Scan',
      'Are you sure you want to delete this scan? This action cannot be undone.',
      'danger'
    );

    if (result) {
      this.deleteScan(scanId);
    }
  }

  async showConfirmDialog(title, message, type = 'primary') {
    return new Promise((resolve) => {
      // Create modal
      const modal = document.createElement('div');
      modal.className = 'modal fade';
      modal.setAttribute('tabindex', '-1');
      modal.innerHTML = `
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">${title}</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <p class="mb-0">${message}</p>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
              <button type="button" class="btn btn-${type}" id="confirm-action">Confirm</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const bsModal = new Modal(modal);

      modal.querySelector('#confirm-action').addEventListener('click', () => {
        bsModal.hide();
        resolve(true);
      });

      modal.addEventListener('hidden.bs.modal', () => {
        modal.remove();
        resolve(false);
      });

      bsModal.show();
    });
  }

  async deleteScan(scanId) {
    try {
      const response = await fetch(`/delete_scan/${scanId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        // Remove scan card with animation
        const scanCards = document.querySelectorAll(`[data-scan-id="${scanId}"]`);
        scanCards.forEach(scanCard => {
          scanCard.style.transition = 'all 0.3s ease';
          scanCard.style.opacity = '0';
          scanCard.style.transform = 'translateX(-20px)';

          setTimeout(() => {
            scanCard.remove();

            const remainingScans = document.querySelectorAll('.scan-item');
            if (remainingScans.length === 0) {
              this.showEmptyState();
            }
          }, 300);
        });

        if (window.AdminApp?.notificationManager) {
          window.AdminApp.notificationManager.success('Scan deleted successfully');
        }
      } else {
        throw new Error(data.message || 'Failed to delete scan');
      }
    } catch (error) {
      console.error('Delete error:', error);
      if (window.AdminApp?.notificationManager) {
        window.AdminApp.notificationManager.error(error.message || 'Failed to delete scan');
      } else {
        alert('Failed to delete scan: ' + error.message);
      }
    }
  }

  showEmptyState() {
    const emptyState = `
      <div class="text-center py-5">
        <i class="bi bi-inbox display-1 text-muted mb-3"></i>
        <h5 class="text-muted">No scans yet</h5>
        <p class="text-muted">Start by creating your first resume analysis</p>
        <button class="btn btn-primary" data-view="new-scan">
          <i class="bi bi-plus-circle me-2"></i>New Scan
        </button>
      </div>
    `;

    if (this.historyContainer) {
      this.historyContainer.innerHTML = emptyState;
    }
    if (this.historyFullContainer) {
      this.historyFullContainer.innerHTML = emptyState;
    }
  }

  initTooltips() {
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    [...tooltipTriggerList].map(tooltipTriggerEl => new Tooltip(tooltipTriggerEl));
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  decodeHtmlEntities(text) {
    const div = document.createElement('div');
    div.innerHTML = text;
    return div.textContent || div.innerText || '';
  }
}
