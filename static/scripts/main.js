// ==========================================================================
// Bootstrap Admin Template - Modern JavaScript Entry Point
// ES6+ Modules with Bootstrap 5
// ==========================================================================

// Import Bootstrap 5 JavaScript components (only those actively used)
import {
  Collapse,
  Dropdown,
  Modal,
  Offcanvas,
  Popover,
  Tab,
  Toast,
  Tooltip,
} from 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.esm.min.js';

// Import our custom modules
import { ThemeManager } from './utils/theme-manager.js';
import { NotificationManager } from './utils/notifications.js';
import { iconManager } from './utils/icon-manager.js';

// Import Alpine.js for reactive components
import Alpine from 'alpinejs';

// Import styles (Bootstrap Icons are included in SCSS)


// Import user components
// import { UsersComponent } from './components/users.js';
// import { AnalyticsComponent } from './components/analytics.js';
// import { FormsComponent } from './components/forms.js';

// Application Class
class AdminApp {
  constructor() {
    this.components = new Map();
    this.isInitialized = false;
  }

  // Initialize the application
  async init() {
    if (this.isInitialized) return;

    try {
      // Wait for DOM to be ready
      if (document.readyState === 'loading') {
        await new Promise(resolve => {
          document.addEventListener('DOMContentLoaded', resolve);
        });
      }

      // Initialize core managers
      this.themeManager = new ThemeManager();
      this.notificationManager = new NotificationManager();
      this.iconManager = iconManager;

      // Preload common icons for better performance
      this.iconManager.preloadIcons([
        'dashboard', 'users', 'analytics', 'settings', 'notifications',
        'search', 'menu', 'check', 'warning', 'info', 'success', 'error'
      ]);

      // Initialize Bootstrap components
      this.initBootstrapComponents();

      // Initialize page-specific components and wait for them to complete
      await this.initPageComponents();

      // Setup global event listeners
      this.setupEventListeners();
      
      // Initialize navigation
      this.initNavigation();

      // Initialize tooltips and popovers globally
      this.initTooltipsAndPopovers();

      // Initialize Alpine.js
      this.initAlpine();

      this.initKanban();

      this.updateCardScoreRings();

      this.isInitialized = true;
      console.log('🚀 Admin App initialized successfully');

      // Show initialization complete notification
      this.notificationManager.show('Application loaded successfully!', 'success');

    } catch (error) {
      console.error('❌ Failed to initialize Admin App:', error);
    }
  }
  
  // Initialize Bootstrap components
  initBootstrapComponents() {
    // Initialize dropdowns
    document.querySelectorAll('[data-bs-toggle="dropdown"]').forEach(element => {
      new Dropdown(element);
    });

    // Initialize modals
    document.querySelectorAll('.modal').forEach(element => {
      new Modal(element);
    });

    // Initialize offcanvas
    document.querySelectorAll('.offcanvas').forEach(element => {
      new Offcanvas(element);
    });

    // Initialize collapse elements
    document.querySelectorAll('[data-bs-toggle="collapse"]').forEach(element => {
      new Collapse(element);
    });

    // Initialize tabs
    document.querySelectorAll('[data-bs-toggle="tab"]').forEach(element => {
      new Tab(element);
    });

    // Initialize toasts
    document.querySelectorAll('.toast').forEach(element => {
      new Toast(element);
    });
  }

  // Initialize tooltips and popovers
  initTooltipsAndPopovers() {
    // Initialize tooltips
    document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(element => {
      new Tooltip(element);
    });

    // Initialize popovers
    document.querySelectorAll('[data-bs-toggle="popover"]').forEach(element => {
      new Popover(element);
    });
  }

  // Initialize page-specific components
  async initPageComponents() {
    const currentPage = document.body.dataset.page;

    switch (currentPage) {
      case 'dashboard':
        await this.initDashboardPage();
        break;
      case 'users':
        await this.initUsersPage();
        break;
      case 'analytics':
        await this.initAnalyticsPage();
        break;
      case 'forms':
        await this.initFormsPage();
        break;
      case 'products':
        await this.initProductsPage();
        break;
      case 'orders':
        await this.initOrdersPage();
        break;
      case 'reports':
        await this.initReportsPage();
        break;
      case 'messages':
        await this.initMessagesPage();
        break;
      case 'calendar':
        await this.initCalendarPage();
        break;
      case 'settings':
        await this.initSettingsPage();
        break;
      case 'security':
        await this.initSecurityPage();
        break;
      case 'files':
        await this.initFilesPage();
        break;
      case 'help':
        await this.initHelpPage();
        break;
      case 'elements':
        await this.initElementsPage();
        break;
      // Add more page-specific initializations here
      default:
        console.log('Page-specific components loading complete');
    }
  }

  // Initialize dashboard page
  async initDashboardPage() {
    try {
      // Import and initialize ATS form handler
      const { ATSFormHandler } = await import('./components/ats-form.js');
      this.atsFormHandler = new ATSFormHandler();

      // Import and initialize scan history manager
      const { ScanHistoryManager } = await import('./components/scan-history.js');
      this.scanHistoryManager = new ScanHistoryManager();

      console.log('📊 Dashboard page loaded with ATS components');
    } catch (error) {
      console.error('Failed to load dashboard components:', error);
    }
  }

  // Initialize forms page
  async initFormsPage() {
    try {
      // Dynamically load the forms component script (it self-registers with Alpine)
      await import('./components/forms.js');
      console.log('📝 Forms page script loaded successfully');
    } catch (error) {
      console.warn('Forms components not available:', error);
    }
  }

  async initUsersPage() {
    try {
      await import('./components/users.js');
      console.log('👥 Users page script loaded successfully');
    } catch (error) {
      console.error('Failed to load users page script:', error);
    }
  }

  async initAnalyticsPage() {
    try {
      await import('./components/analytics.js');
      console.log('📊 Analytics page script loaded successfully');
    } catch (error) {
      console.error('Failed to load analytics page script:', error);
    }
  }

  async initProductsPage() {
    try {
      await import('./components/products.js');
      console.log('📦 Products page script loaded successfully');
    } catch (error) {
      console.error('Failed to load products page script:', error);
    }
  }

  async initOrdersPage() {
    try {
      await import('./components/orders.js');
      console.log('🛒 Orders page script loaded successfully');
    } catch (error) {
      console.error('Failed to load orders page script:', error);
    }
  }

  async initReportsPage() {
    try {
      await import('./components/reports.js');
      console.log('📊 Reports page script loaded successfully');
    } catch (error) {
      console.error('Failed to load reports page script:', error);
    }
  }

  async initMessagesPage() {
    try {
      await import('./components/messages.js');
      console.log('💬 Messages page script loaded successfully');
    } catch (error) {
      console.error('Failed to load messages page script:', error);
    }
  }

  async initCalendarPage() {
    try {
      await import('./components/calendar.js');
      console.log('📅 Calendar page script loaded successfully');
    } catch (error) {
      console.error('Failed to load calendar page script:', error);
    }
  }

  async initSettingsPage() {
    try {
      await import('./components/settings.js');
      console.log('⚙️ Settings page script loaded successfully');
    } catch (error) {
      console.error('Failed to load settings page script:', error);
    }
  }

  async initSecurityPage() {
    try {
      await import('./components/security.js');
      console.log('🔒 Security page script loaded successfully');
    } catch (error) {
      console.error('Failed to load security page script:', error);
    }
  }

  async initFilesPage() {
    try {
      await import('./components/files.js');
      console.log('📁 Files page script loaded successfully');
    } catch (error) {
      console.error('Failed to load files page script:', error);
    }
  }

  async initHelpPage() {
    try {
      await import('./components/help.js');
      console.log('❓ Help page script loaded successfully');
    } catch (error) {
      console.error('Failed to load help page script:', error);
    }
  }

  async initElementsPage() {
    try {
      await import('./components/elements.js');
      console.log('🧩 Elements page script loaded successfully');
    } catch (error) {
      console.error('Failed to load elements page script:', error);
    }
  }

  // Setup global event listeners
  setupEventListeners() {
    // Theme toggle
    document.addEventListener('click', (e) => {
      const toggleButton = e.target.closest('[data-theme-toggle]');
      if (toggleButton) {
        this.themeManager.toggleTheme();
      }
    });

    // Full screen toggle
    document.addEventListener('click', (e) => {
      const fullscreenButton = e.target.closest('[data-fullscreen-toggle]');
      if (fullscreenButton) {
        e.preventDefault();
        this.toggleFullscreen();
      }
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      this.handleKeyboardShortcuts(e);
    });
  }

  // Handle keyboard shortcuts
  handleKeyboardShortcuts(event) {
    // Ctrl/Cmd + K for search
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      // Open search modal or focus search input
      const searchInput = document.querySelector('[data-search-input]');
      if (searchInput) {
        searchInput.focus();
      }
    }
  }

  // Toggle fullscreen
  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Fullscreen toggle failed:', error);
    }
  }

  // Get component instance
  getComponent(name) {
    return this.components.get(name);
  }

  // Initialize navigation functionality
  initNavigation() {
    const viewLinks = document.querySelectorAll('[data-view]');
    const views = document.querySelectorAll('.view');
    const form = document.getElementById('ats-form');
    const resultsContainer = document.getElementById('results');
    const historyList = document.getElementById('history-list');
    const historyListFull = document.getElementById('history-list-full');

    const jobTitleEl = document.getElementById('job_title');
    const companyEl = document.getElementById('company');
    const jobDescriptionEl = document.getElementById('job_description');
    const resumeFileEl = document.getElementById('resume');
    const jobLinkEl = document.getElementById('job_link');
    const dateAppliedEl = document.getElementById('date_applied');
    const responseDateEl = document.getElementById('response_date');
    const jobTypeEl = document.getElementById('job_type');
    const salaryAmountEl = document.getElementById('salary_amount');
    const salaryCurrencyEl = document.getElementById('salary_currency');
    const salaryPeriodEl = document.getElementById('salary_period');
    const locationEl = document.getElementById('location');
    const statusEl = document.getElementById('status');
    const notesEl = document.getElementById('notes');
    const resetFormBtn = document.getElementById('reset-form');

    if (resetFormBtn) {
        resetFormBtn.addEventListener('click', () => {
            form.reset(); // Resets all form fields to their initial state
            resultsContainer.classList.add('d-none'); // Hide results section
            // Clear specific fields if form.reset() doesn't handle them for pre-filled values
            jobTitleEl.value = '';
            companyEl.value = '';
            jobDescriptionEl.value = '';
            if (jobLinkEl) jobLinkEl.value = '';
            if (dateAppliedEl) dateAppliedEl.value = '';
            if (responseDateEl) responseDateEl.value = '';
            if (jobTypeEl) jobTypeEl.value = '';
            if (salaryAmountEl) salaryAmountEl.value = '';
            if (salaryCurrencyEl) salaryCurrencyEl.value = '';
            if (salaryPeriodEl) salaryPeriodEl.value = '';
            if (locationEl) locationEl.value = '';
            if (statusEl) statusEl.value = 'Applied';
            if (notesEl) notesEl.value = '';
            if (resumeFileEl) {
                resumeFileEl.value = ''; // Clear file input
            }
            this.notificationManager.show('Form reset successfully!', 'info');
        });
    }

    viewLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchView(link.dataset.view);
        });
    });

    const listsContainer = document.getElementById('admin-main');
    listsContainer.addEventListener('click', async (e) => {
        const viewBtn = e.target.closest('.view-btn');
        const deleteBtn = e.target.closest('.delete-btn');

        if (viewBtn) {
            e.preventDefault();
            const scanItem = viewBtn.closest('.scan-item');
            const scanData = JSON.parse(scanItem.dataset.scan);
            
            this.populateResults(scanData);
            
            document.getElementById('job_title').value = scanData.job_title;
            document.getElementById('company').value = scanData.company;
            document.getElementById('job_description').value = scanData.job_description;

            this.switchView('new-scan', { preserveForm: true });
            resultsContainer.classList.remove('d-none');
        }

        if (deleteBtn) {
            e.preventDefault();
            const scanItem = deleteBtn.closest('.scan-item');
            const scanId = scanItem.dataset.scanId;

            if (confirm('Are you sure you want to delete this scan?')) {
                try {
                    const response = await fetch(`/delete_scan/${scanId}`, {
                        method: 'POST'
                    });
                    const result = await response.json();
                    if (result.success) {
                        scanItem.remove();
                        this.notificationManager.show('Scan deleted successfully!', 'success');
                    } else {
                        throw new Error(result.message);
                    }
                } catch (error) {
                    console.error('Error deleting scan:', error);
                    this.notificationManager.show(error.message, 'error');
                }
            }
        }
    });
  }

  switchView(viewName, options = {}) {
    const views = document.querySelectorAll('.view');
    const viewLinks = document.querySelectorAll('.sidebar-nav .nav-link');
    const form = document.getElementById('ats-form');
    const resultsContainer = document.getElementById('results');

    views.forEach(view => {
        if (view.id === `${viewName}-view`) {
            view.classList.remove('d-none');
            view.classList.add('active-view');
        } else {
            view.classList.add('d-none');
            view.classList.remove('active-view');
        }
    });

    viewLinks.forEach(link => {
        if (link.dataset.view === viewName) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    if (viewName === 'new-scan' && !options.preserveForm) {
        form.reset();
        resultsContainer.classList.add('d-none');
        document.getElementById('job_title').value = '';
        document.getElementById('company').value = '';
        document.getElementById('job_description').value = '';
        if (jobLinkEl) jobLinkEl.value = '';
        if (dateAppliedEl) dateAppliedEl.value = '';
        if (responseDateEl) responseDateEl.value = '';
        if (jobTypeEl) jobTypeEl.value = '';
        if (salaryAmountEl) salaryAmountEl.value = '';
        if (salaryCurrencyEl) salaryCurrencyEl.value = '';
        if (salaryPeriodEl) salaryPeriodEl.value = '';
        if (locationEl) locationEl.value = '';
        if (statusEl) statusEl.value = 'Applied';
        if (notesEl) notesEl.value = '';
        const scanIdField = document.getElementById('scan_id');
        if (scanIdField) scanIdField.value = '';
        const updateScanField = document.getElementById('update_scan');
        if (updateScanField) updateScanField.value = '';
        const resumeFileEl = document.getElementById('resume');
        if (resumeFileEl) {
            resumeFileEl.value = '';
        }
    }
  }

  populateResults(results) {
    const analysis = results.analysis || results || {};
    const scoreBreakdown = analysis.score_breakdown || { ats: {}, eligibility: {} };
    const missingSkills = analysis.missing_skills || {
      missing_hard_skills: [],
      missing_soft_skills: [],
      missing_technical_skills: [],
    };
    const improvementPlan = analysis.resume_improvement_plan || {
      priority_additions: [],
      resume_edits: [],
    };
    const keywords = analysis.keywords || {
      keyword_overlap: [],
      missing_critical_keywords: [],
    };
    
    // Scores
    const atsScoreValue = Number(analysis.ats_score ?? 0);
    const eligibilityScoreValue = Number(analysis.eligibility_score ?? 0);
    const parsingScoreValue = Number(analysis.parsing_score ?? 0);

    const atsScoreEl = document.getElementById('ats_score');
    if (atsScoreEl) atsScoreEl.textContent = `${atsScoreValue}%`;

    const eligibilityScoreEl = document.getElementById('eligibility_score');
    if (eligibilityScoreEl) eligibilityScoreEl.textContent = `${eligibilityScoreValue}%`;

    const parsingScoreEl = document.getElementById('parsing_score');
    if (parsingScoreEl) parsingScoreEl.textContent = `${parsingScoreValue}%`;

    this.updateScoreCircle('ats_score_circle', atsScoreValue);
    this.updateScoreCircle('eligibility_score_circle', eligibilityScoreValue);
    this.updateScoreCircle('parsing_score_circle', parsingScoreValue);

    const parsingNotesSummary = document.getElementById('parsing_notes_summary');
    if (parsingNotesSummary) {
      parsingNotesSummary.textContent = analysis.parsing_notes || '';
    }

    // Verdict
    const verdictEl = document.getElementById('verdict');
    if (verdictEl) verdictEl.textContent = analysis.verdict || 'N/A';

    const verdictReasonEl = document.getElementById('verdict_reason');
    if (verdictReasonEl) verdictReasonEl.textContent = analysis.verdict_reason || '';

    // Missing Skills
    const missingHardSkillsEl = document.getElementById('missing_hard_skills');
    const missingSoftSkillsEl = document.getElementById('missing_soft_skills');
    const missingTechnicalSkillsEl = document.getElementById('missing_technical_skills');

    const hardSkills = missingSkills.missing_hard_skills || [];
    const softSkills = missingSkills.missing_soft_skills || [];
    const technicalSkills = missingSkills.missing_technical_skills || [];

    if (missingHardSkillsEl) {
      missingHardSkillsEl.innerHTML = hardSkills.length
        ? hardSkills.map(skill => `<li class="list-group-item text-danger">${skill}</li>`).join('')
        : '<li class="list-group-item text-muted">No missing hard skills.</li>';
    }

    if (missingSoftSkillsEl) {
      missingSoftSkillsEl.innerHTML = softSkills.length
        ? softSkills.map(skill => `<li class="list-group-item text-warning">${skill}</li>`).join('')
        : '<li class="list-group-item text-muted">No missing soft skills.</li>';
    }

    if (missingTechnicalSkillsEl) {
      missingTechnicalSkillsEl.innerHTML = technicalSkills.length
        ? technicalSkills.map(skill => `<li class="list-group-item text-danger">${skill}</li>`).join('')
        : '<li class="list-group-item text-muted">No missing technical skills.</li>';
    }

    // Resume Improvement Plan
    const priorityAdditionsEl = document.getElementById('priority_additions');
    const resumeEditsEl = document.getElementById('resume_edits');

    const priorityAdditions = improvementPlan.priority_additions || [];
    const resumeEdits = improvementPlan.resume_edits || [];

    if (priorityAdditionsEl) {
      priorityAdditionsEl.innerHTML = priorityAdditions.length
        ? priorityAdditions.map(item => `<li class="list-group-item text-warning">${item}</li>`).join('')
        : '<li class="list-group-item text-muted">No priority additions provided.</li>';
    }

    if (resumeEditsEl) {
      resumeEditsEl.innerHTML = resumeEdits.length
        ? resumeEdits.map(item => `<li class="list-group-item text-warning">${item}</li>`).join('')
        : '<li class="list-group-item text-muted">No resume edits provided.</li>';
    }

    // Keyword Analysis
    const matchingKeywordsEl = document.getElementById('matching-keywords');
    const missingKeywordsEl = document.getElementById('missing-keywords');

    const matchingKeywords = keywords.keyword_overlap || [];
    const missingKeywords = keywords.missing_critical_keywords || [];

    if (matchingKeywordsEl) {
      matchingKeywordsEl.innerHTML = matchingKeywords.length
        ? matchingKeywords.map(keyword => `<span class="badge bg-success">${keyword}</span>`).join(' ')
        : '<span class="text-muted">No matching keywords found.</span>';
    }

    if (missingKeywordsEl) {
      missingKeywordsEl.innerHTML = missingKeywords.length
        ? missingKeywords.map(keyword => `<span class="badge bg-danger">${keyword}</span>`).join(' ')
        : '<span class="text-muted">No critical keywords missing.</span>';
    }

    // Safely set resume text if element exists
    const resumeTextField = document.getElementById('resume-text');
    if (resumeTextField) {
      resumeTextField.value = results.resume_text || '';
    }

    // Safely set job description text if element exists
    const jobDescTextField = document.getElementById('job_description_text');
    if (jobDescTextField) {
      jobDescTextField.value = results.job_description || '';
    }

    const scanIdField = document.getElementById('scan_id');
    if (scanIdField && results.scan_id) {
      scanIdField.value = results.scan_id;
    }
    const updateScanField = document.getElementById('update_scan');
    if (updateScanField) {
      updateScanField.value = results.scan_id ? '1' : '';
    }
    const resumeTextInput = document.getElementById('resume_text_input');
    if (resumeTextInput) {
      resumeTextInput.value = results.resume_text || '';
    }
  }

  updateScoreCircle(circleId, score) {
    const circle = document.getElementById(circleId);
    if (!circle) return;

    const value = Math.max(0, Math.min(100, Number(score) || 0));
    const color = value >= 80 ? '#198754' : value >= 70 ? '#ffc107' : '#dc3545';
    const progress = circle.querySelector('.score-progress');
    const label = circle.querySelector('.score-label');

    if (!progress || !label) return;

    const radius = 48;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (value / 100) * circumference;

    progress.style.stroke = color;
    progress.style.strokeDasharray = `${circumference}`;
    progress.style.strokeDashoffset = `${circumference}`;
    progress.style.transition = 'stroke-dashoffset 600ms ease';

    requestAnimationFrame(() => {
      progress.style.strokeDashoffset = `${offset}`;
    });

    label.textContent = `${value}%`;
    circle.setAttribute('aria-label', `Score ${value}%`);
  }

  updateCardScoreRings(container = document) {
    const rings = container.querySelectorAll('.card-score-ring');
    rings.forEach(ring => {
      const value = Math.max(0, Math.min(100, Number(ring.dataset.score) || 0));
      const color = value >= 80 ? '#198754' : value >= 70 ? '#ffc107' : '#dc3545';
      const progress = ring.querySelector('.card-score-progress');
      const label = ring.querySelector('.card-score-label');
      if (!progress || !label) return;

      const radius = 48;
      const circumference = 2 * Math.PI * radius;
      const offset = circumference - (value / 100) * circumference;

      progress.style.stroke = color;
      progress.style.strokeDasharray = `${circumference}`;
      progress.style.strokeDashoffset = `${offset}`;
      progress.style.transition = 'stroke-dashoffset 600ms ease';
      label.style.color = color;

      label.textContent = `${value}%`;
    });
  }

  // Initialize Alpine.js
  initAlpine() {
    // Register Alpine data components
    Alpine.data('searchComponent', () => ({
      query: '',
      results: [],
      isLoading: false,
      
      async search() {
        if (this.query.length < 2) {
          this.results = [];
          return;
        }
        
        this.isLoading = true;
        // Simulate API search
        await new Promise(resolve => setTimeout(resolve, 300));
        
        this.results = [
          { title: 'Dashboard', url: '/', type: 'page' },
          { title: 'Users', url: '/users', type: 'page' },
          { title: 'Settings', url: '/settings', type: 'page' },
          { title: 'Analytics', url: '/analytics', type: 'page' }
        ].filter(item => 
          item.title.toLowerCase().includes(this.query.toLowerCase())
        );
        
        this.isLoading = false;
      }
    }));

    Alpine.data('statsCounter', (initialValue = 0, increment = 1) => ({
      value: initialValue,
      
      init() {
        // Auto-increment every 5 seconds
        setInterval(() => {
          this.value += Math.floor(Math.random() * increment) + 1;
        }, 5000);
      }
    }));

    Alpine.data('themeSwitch', () => ({
      currentTheme: 'light',
      
      init() {
        this.currentTheme = localStorage.getItem('theme') || 'light';
      },
      
      toggle() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-bs-theme', this.currentTheme);
        localStorage.setItem('theme', this.currentTheme);
      }
    }));

    Alpine.data('iconDemo', () => ({
      currentProvider: 'bootstrap',

      switchProvider(provider) {
        this.currentProvider = provider;
        iconManager.switchProvider(provider);
        console.log(`🎨 Switched to ${provider} icons`);
      },

      getIcon(iconName) {
        return iconManager.get(iconName);
      }
    }));

    // Quick Add Form for Dashboard
    Alpine.data('quickAddForm', () => ({
      itemType: 'task',
      title: '',
      description: '',
      priority: 'medium',
      dateTime: '',
      assignee: '',

      init() {
        // Set default date to now
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        this.dateTime = now.toISOString().slice(0, 16);
      },

      resetForm() {
        this.itemType = 'task';
        this.title = '';
        this.description = '';
        this.priority = 'medium';
        this.assignee = '';
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        this.dateTime = now.toISOString().slice(0, 16);
      },

      saveItem() {
        if (!this.title.trim()) {
          window.AdminApp.notificationManager.warning('Please enter a title');
          return;
        }

        const item = {
          type: this.itemType,
          title: this.title,
          description: this.description,
          priority: this.itemType === 'task' ? this.priority : null,
          dateTime: ['event', 'reminder'].includes(this.itemType) ? this.dateTime : null,
          assignee: this.itemType === 'task' ? this.assignee : null,
          createdAt: new Date().toISOString()
        };

        // In a real app, this would send to an API
        console.log('New item created:', item);

        // Show success notification with item type
        const typeLabels = {
          task: 'Task',
          note: 'Note',
          event: 'Event',
          reminder: 'Reminder'
        };

        window.AdminApp.notificationManager.success(
          `${typeLabels[this.itemType]} "${this.title}" created successfully!`
        );

        // Reset form for next use
        this.resetForm();
      }
    }));

    // Start Alpine.js
    Alpine.start();
    window.Alpine = Alpine;
  }

  // Show demo notifications
  showDemoNotifications() {
    setTimeout(() => {
      this.notificationManager.info('New user registered', {
        action: {
          text: 'View',
          handler: 'window.location.href="/users"'
        }
      });
    }, 3000);

    setTimeout(() => {
      this.notificationManager.warning('Server maintenance in 10 minutes');
    }, 6000);

    setTimeout(() => {
      this.notificationManager.success('Backup completed successfully');
    }, 9000);
  }

  // Cleanup method
  destroy() {
    this.components.forEach(component => {
      if (component.destroy) {
        component.destroy();
      }
    });
    this.components.clear();
    this.isInitialized = false;
  }

  initKanban() {
    const kanbanColumns = document.querySelectorAll('.kanban-cards');
    kanbanColumns.forEach(column => {
        new Sortable(column, {
            group: 'kanban',
            animation: 150,
            onEnd: async (evt) => {
                const itemEl = evt.item;
                const scanId = itemEl.dataset.scanId;
                const newStatus = evt.to.dataset.columnStatus;
                
                try {
                    const response = await fetch(`/update_scan_status/${scanId}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ status: newStatus })
                    });
                    const result = await response.json();
                    if (!result.success) {
                        throw new Error(result.message);
                    }
                    this.notificationManager.show('Scan status updated!', 'success');
                } catch (error) {
                    console.error('Error updating scan status:', error);
                    this.notificationManager.show(error.message, 'error');
                    // Revert the drag-and-drop if the API call fails
                    evt.from.appendChild(itemEl);
                }
            }
        });
    });
  }
}

// Create global app instance
const app = new AdminApp();

// Initialize app when module loads
app.init();

// Export for global access
window.AdminApp = app;
window.IconManager = iconManager;

// Export the app instance for module imports
export default app; 
