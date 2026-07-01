import { ParticleSystem } from './particles.js';
import { SoundEffects } from './sound.js';
import { PomodoroTimer } from './timer.js';
import { ProductivityCharts } from './charts.js';
import { parseNaturalLanguageDate } from './naturalLanguage.js';

/**
 * Quantum Productivity Application Orchestrator (MVC Controller)
 */
class QuantumApp {
    constructor() {
        // Core State
        this.tasks = [];
        this.undoStack = [];
        this.redoStack = [];
        this.currentView = 'all'; // 'all', 'today', 'upcoming', 'completed'
        this.layoutMode = 'list'; // 'list', 'kanban', 'calendar'
        this.searchQuery = '';
        this.filterPriority = 'all';
        this.filterCategory = 'all';
        this.streak = 0;
        
        // Modules
        this.particles = null;
        this.timer = null;
        this.charts = null;

        // Easter eggs
        this.konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
        this.konamiIndex = 0;

        this.init();
    }

    init() {
        // Load data from LocalStorage
        this.loadState();

        // Instantiate Particle background canvas
        const canvas = document.getElementById('bg-canvas');
        if (canvas) {
            this.particles = new ParticleSystem(canvas);
        }

        // Instantiate Pomodoro widgets
        const timerDisplay = document.getElementById('timer-time');
        const timerRing = document.getElementById('timer-progress');
        const timerPlay = document.getElementById('timer-toggle');
        const timerMode = document.getElementById('timer-mode');
        if (timerDisplay) {
            this.timer = new PomodoroTimer(timerDisplay, timerRing, timerPlay, timerMode);
        }

        // Instantiate Stats visualizers
        this.charts = new ProductivityCharts('weekly-chart-svg', 'category-donut-svg');

        // Initial setup and bindings
        this.registerEvents();
        this.calculateStreak();
        this.updateStats();
        this.render();

        // Custom greeting based on local hour
        this.updateGreeting();
    }

    /* ==========================================
       STATE MANAGEMENT & LOCAL STORAGE
       ========================================== */

    saveState(trackUndo = true) {
        if (trackUndo) {
            // Keep stack capped at 10 items
            if (this.undoStack.length >= 10) this.undoStack.shift();
            this.undoStack.push(JSON.stringify(this.tasks));
            this.redoStack = []; // Clear redo stack on new action
        }
        localStorage.setItem('quantum_tasks', JSON.stringify(this.tasks));
        this.calculateStreak();
        this.updateStats();
    }

    loadState() {
        const stored = localStorage.getItem('quantum_tasks');
        if (stored) {
            try {
                this.tasks = JSON.parse(stored);
            } catch (e) {
                this.tasks = [];
            }
        } else {
            // Seed a few beautiful starting tasks
            this.tasks = [
                {
                    id: 'seed-1',
                    title: 'Welcome to Quantum Productivity! 🚀',
                    description: 'Explore the dashboard, try Ctrl+K for commands, or set a Pomodoro focus clock.',
                    completed: false,
                    completedDate: null,
                    priority: 'high',
                    category: 'Work',
                    dueDate: new Date().toISOString().split('T')[0],
                    status: 'todo',
                    subtasks: []
                },
                {
                    id: 'seed-2',
                    title: 'Double-click Quantum Logo in sidebar',
                    description: 'For a celebratory particles surprise!',
                    completed: false,
                    completedDate: null,
                    priority: 'medium',
                    category: 'Personal',
                    dueDate: '',
                    status: 'todo',
                    subtasks: []
                }
            ];
        }
    }

    undo() {
        if (this.undoStack.length > 0) {
            const prevState = this.undoStack.pop();
            this.redoStack.push(JSON.stringify(this.tasks));
            this.tasks = JSON.parse(prevState);
            localStorage.setItem('quantum_tasks', JSON.stringify(this.tasks));
            SoundEffects.playClick();
            this.render();
            this.updateStats();
        }
    }

    redo() {
        if (this.redoStack.length > 0) {
            const nextState = this.redoStack.pop();
            this.undoStack.push(JSON.stringify(this.tasks));
            this.tasks = JSON.parse(nextState);
            localStorage.setItem('quantum_tasks', JSON.stringify(this.tasks));
            SoundEffects.playClick();
            this.render();
            this.updateStats();
        }
    }

    calculateStreak() {
        const completedDates = this.tasks
            .filter(t => t.completed && t.completedDate)
            .map(t => new Date(t.completedDate).toDateString());

        if (completedDates.length === 0) {
            this.streak = 0;
            this.updateStreakUI();
            return;
        }

        const uniqueDates = [...new Set(completedDates)].map(d => new Date(d));
        // Sort descending (newest first)
        uniqueDates.sort((a, b) => b - a);

        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);

        const todayStr = today.toDateString();
        const yesterdayStr = yesterday.toDateString();

        const hasCompletedToday = uniqueDates.some(d => d.toDateString() === todayStr);
        const hasCompletedYesterday = uniqueDates.some(d => d.toDateString() === yesterdayStr);

        if (!hasCompletedToday && !hasCompletedYesterday) {
            this.streak = 0;
            this.updateStreakUI();
            return;
        }

        let tempStreak = 0;
        let checkDate = hasCompletedToday ? today : yesterday;

        while (true) {
            const checkStr = checkDate.toDateString();
            const found = uniqueDates.some(d => d.toDateString() === checkStr);
            if (found) {
                tempStreak++;
                // Move back one day
                checkDate = new Date(checkDate);
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }

        this.streak = tempStreak;
        this.updateStreakUI();
    }

    updateStreakUI() {
        const counter = document.getElementById('streak-count');
        if (counter) {
            counter.textContent = this.streak;
        }
    }

    updateGreeting() {
        const greeting = document.getElementById('greeting-text');
        if (!greeting) return;
        const hr = new Date().getHours();
        if (hr < 12) greeting.textContent = "Good Morning, Commander";
        else if (hr < 18) greeting.textContent = "Good Afternoon, Commander";
        else greeting.textContent = "Good Evening, Commander";
    }

    updateStats() {
        if (this.charts) {
            this.charts.render(this.tasks);
        }

        const totalMetric = document.getElementById('total-tasks-metric');
        const efficiencyMetric = document.getElementById('efficiency-metric');

        if (totalMetric) totalMetric.textContent = this.tasks.length;
        if (efficiencyMetric) {
            const completedCount = this.tasks.filter(t => t.completed).length;
            const ratio = this.tasks.length > 0 ? Math.round((completedCount / this.tasks.length) * 100) : 0;
            efficiencyMetric.textContent = `${ratio}%`;
        }
    }

    /* ==========================================
       EVENT BINDINGS & LISTENERS
       ========================================== */

    registerEvents() {
        // Navigation clicks
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetBtn = e.currentTarget;
                document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
                targetBtn.classList.add('active');
                this.currentView = targetBtn.getAttribute('data-view');
                SoundEffects.playClick();
                this.render();
            });
        });

        // Add task handlers
        const createBtn = document.getElementById('add-task-btn');
        if (createBtn) createBtn.addEventListener('click', () => this.addTaskFromInput());

        const inputField = document.getElementById('new-task-title');
        if (inputField) {
            inputField.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.addTaskFromInput();
            });
        }

        // View Layout switcher buttons
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget;
                document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
                target.classList.add('active');
                
                const targetPanel = target.getAttribute('data-target');
                this.layoutMode = targetPanel;

                document.getElementById('view-list').classList.remove('active');
                document.getElementById('view-kanban').classList.remove('active');
                document.getElementById('view-calendar').classList.remove('active');

                document.getElementById(`view-${targetPanel}`).classList.add('active');
                SoundEffects.playClick();
                this.render();
            });
        });

        // Sidebar Footer triggers
        const muteBtn = document.getElementById('sound-mute-btn');
        if (muteBtn) {
            muteBtn.addEventListener('click', () => {
                const isMuted = !SoundEffects.getMuted();
                SoundEffects.setMuted(isMuted);
                muteBtn.style.opacity = isMuted ? '0.4' : '1';
                SoundEffects.playClick();
            });
            muteBtn.style.opacity = SoundEffects.getMuted() ? '0.4' : '1';
        }

        const focusBtn = document.getElementById('focus-mode-btn');
        if (focusBtn) {
            focusBtn.addEventListener('click', () => {
                document.body.classList.toggle('focus-mode');
                SoundEffects.playClick();
            });
        }

        document.getElementById('undo-btn')?.addEventListener('click', () => this.undo());
        document.getElementById('redo-btn')?.addEventListener('click', () => this.redo());

        // Dynamic Filtering listeners
        document.getElementById('filter-priority')?.addEventListener('change', (e) => {
            this.filterPriority = e.target.value;
            this.render();
        });
        document.getElementById('filter-category')?.addEventListener('change', (e) => {
            this.filterCategory = e.target.value;
            this.render();
        });

        // Search Bar listeners
        const searchInput = document.getElementById('search-bar');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase();
                this.render();
            });
        }

        // Command Palette listeners
        window.addEventListener('keydown', (e) => {
            // Check command palette shortcut Ctrl+K
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                this.toggleCommandPalette(true);
            }
            // Check undo/redo shortcuts
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                e.preventDefault();
                this.undo();
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
                e.preventDefault();
                this.redo();
            }
            // Escape exits command palette
            if (e.key === 'Escape') {
                this.toggleCommandPalette(false);
            }
            // Konami code hook
            this.checkKonami(e.key);
        });

        document.getElementById('command-palette-overlay')?.addEventListener('click', (e) => {
            if (e.target.id === 'command-palette-overlay') {
                this.toggleCommandPalette(false);
            }
        });

        document.getElementById('palette-search-input')?.addEventListener('input', (e) => {
            this.renderCommandResults(e.target.value);
        });

        // Theme switching dropdown
        document.getElementById('theme-selector')?.addEventListener('change', (e) => {
            this.setTheme(e.target.value);
        });

        // Brand click easter egg
        document.getElementById('brand-logo-trigger')?.addEventListener('dblclick', (e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (this.particles) {
                this.particles.triggerConfetti(rect.left + 20, rect.top + 20);
                SoundEffects.playSuccess();
            }
        });

        // Import & Export buttons
        document.getElementById('export-btn')?.addEventListener('click', () => this.exportTasksJSON());
        document.getElementById('import-btn')?.addEventListener('click', () => {
            document.getElementById('import-file-input')?.click();
        });
        document.getElementById('import-file-input')?.addEventListener('change', (e) => this.importTasksJSON(e));

        // Drag & Drop event bindings for Kanban columns
        document.querySelectorAll('.kanban-column').forEach(col => {
            col.addEventListener('dragover', (e) => {
                e.preventDefault();
                col.style.background = 'rgba(255,255,255,0.03)';
            });
            col.addEventListener('dragleave', () => {
                col.style.background = 'rgba(0, 0, 0, 0.15)';
            });
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.style.background = 'rgba(0, 0, 0, 0.15)';
                const taskId = e.dataTransfer.getData('text/plain');
                const newStatus = col.getAttribute('data-status');
                
                this.updateTaskStatus(taskId, newStatus);
            });
        });
    }

    /* ==========================================
       TASK CRUD METHODS
       ========================================== */

    addTaskFromInput() {
        const inputField = document.getElementById('new-task-title');
        const priorityField = document.getElementById('new-task-priority');
        const categoryField = document.getElementById('new-task-category');
        const dateField = document.getElementById('new-task-date');

        if (!inputField || !inputField.value.trim()) return;

        const rawText = inputField.value.trim();
        const priority = priorityField.value;
        const category = categoryField.value;

        // Run smart parser to look for text tags
        const parseResults = parseNaturalLanguageDate(rawText);
        
        let finalDueDate = dateField.value; // fallbacks to datepicker
        if (parseResults.dueDate) {
            // Format to YYYY-MM-DD
            finalDueDate = parseResults.dueDate.toISOString().split('T')[0];
        }

        const newTask = {
            id: 'task_' + Date.now(),
            title: parseResults.taskText,
            description: '',
            completed: false,
            completedDate: null,
            priority: priority,
            category: category,
            dueDate: finalDueDate,
            status: 'todo',
            subtasks: []
        };

        this.tasks.push(newTask);
        this.saveState();
        SoundEffects.playClick();
        
        // Reset fields
        inputField.value = '';
        dateField.value = '';

        this.render();

        // Add class for entrance liquid morphing
        const element = document.getElementById(`task-card-${newTask.id}`);
        if (element) {
            element.classList.add('liquid-enter');
        }
    }

    toggleTaskCompletion(id, checkboxX, checkboxY) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedDate = task.completed ? new Date().toISOString() : null;
            
            // If dragging status is completed and status is todo, update kanban column too
            if (task.completed) {
                task.status = 'done';
                if (this.particles) this.particles.triggerConfetti(checkboxX, checkboxY);
                SoundEffects.playSuccess();
            } else {
                task.status = 'todo';
                SoundEffects.playClick();
            }

            this.saveState();
            this.render();
        }
    }

    deleteTask(id, rectX, rectY) {
        const taskIndex = this.tasks.findIndex(t => t.id === id);
        if (taskIndex > -1) {
            if (this.particles) {
                this.particles.triggerDisintegration(rectX, rectY);
            }
            SoundEffects.playDelete();

            this.tasks.splice(taskIndex, 1);
            this.saveState();
            this.render();
        }
    }

    updateTaskStatus(id, newStatus) {
        const task = this.tasks.find(t => t.id === id);
        if (task && task.status !== newStatus) {
            task.status = newStatus;
            
            // Set completed logic automatically if moved to done
            if (newStatus === 'done') {
                task.completed = true;
                task.completedDate = new Date().toISOString();
                SoundEffects.playSuccess();
            } else {
                task.completed = false;
                task.completedDate = null;
                SoundEffects.playClick();
            }
            
            this.saveState();
            this.render();
        }
    }

    addSubtask(taskId, subtext) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task && subtext.trim()) {
            task.subtasks.push({
                id: 'sub_' + Date.now(),
                title: subtext.trim(),
                completed: false
            });
            this.saveState();
            this.render();
            SoundEffects.playClick();
        }
    }

    toggleSubtask(taskId, subId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            const sub = task.subtasks.find(s => s.id === subId);
            if (sub) {
                sub.completed = !sub.completed;
                SoundEffects.playClick();
                this.saveState();
                this.render();
            }
        }
    }

    /* ==========================================
       THEMES AND EASTER EGGS
       ========================================== */

    setTheme(themeName) {
        document.body.className = ''; // wipe themes
        if (themeName !== 'default') {
            document.body.classList.add(`theme-${themeName}`);
        }
        
        // Sync selectors
        const selector = document.getElementById('theme-selector');
        if (selector) selector.value = themeName;

        localStorage.setItem('quantum_theme', themeName);
        SoundEffects.playClick();
    }

    checkKonami(key) {
        if (key === this.konamiCode[this.konamiIndex]) {
            this.konamiIndex++;
            if (this.konamiIndex === this.konamiCode.length) {
                this.activateZenMode();
                this.konamiIndex = 0;
            }
        } else {
            this.konamiIndex = 0;
        }
    }

    activateZenMode() {
        this.setTheme('minimal');
        // Synthesize a beautiful double bell chime
        SoundEffects.playTimerAlert();
        setTimeout(() => SoundEffects.playTimerAlert(), 600);
        
        // Trigger particle rain
        if (this.particles) {
            const w = window.innerWidth;
            const h = window.innerHeight;
            for (let i = 0; i < 5; i++) {
                setTimeout(() => {
                    this.particles.triggerConfetti(w * Math.random(), h * Math.random());
                }, i * 300);
            }
        }
    }

    /* ==========================================
       COMMAND PALETTE CONTROLS (Ctrl + K)
       ========================================== */

    toggleCommandPalette(open) {
        const overlay = document.getElementById('command-palette-overlay');
        const input = document.getElementById('palette-search-input');
        
        if (!overlay || !input) return;

        if (open) {
            overlay.classList.add('open');
            input.value = '';
            input.focus();
            this.renderCommandResults('');
            SoundEffects.playClick();
        } else {
            overlay.classList.remove('open');
        }
    }

    renderCommandResults(query) {
        const container = document.getElementById('palette-results-container');
        if (!container) return;

        container.innerHTML = '';
        const q = query.toLowerCase().trim();

        // 1. Static Command Operations
        const commands = [
            { text: 'Switch to Default Glass Theme', icon: '🎨', action: () => this.setTheme('default') },
            { text: 'Switch to Nordic Theme', icon: '🌊', action: () => this.setTheme('nordic') },
            { text: 'Switch to Cyberpunk Theme', icon: '🌆', action: () => this.setTheme('cyberpunk') },
            { text: 'Switch to Nature Theme', icon: '🌱', action: () => this.setTheme('nature') },
            { text: 'Switch to Stark Minimal Theme', icon: '◼️', action: () => this.setTheme('minimal') },
            { text: 'Clear Completed Tasks', icon: '🧹', action: () => this.clearCompleted() },
            { text: 'Toggle Sound Synthesizer', icon: '🔊', action: () => document.getElementById('sound-mute-btn')?.click() },
            { text: 'Toggle Focus Mode', icon: '🧘', action: () => document.getElementById('focus-mode-btn')?.click() },
            { text: 'Trigger Pomodoro Focus Session', icon: '⏱️', action: () => this.timer?.toggle() }
        ];

        // 2. Filter commands by query
        const filteredCommands = commands.filter(c => c.text.toLowerCase().includes(q));

        filteredCommands.forEach(c => {
            const div = document.createElement('div');
            div.className = 'palette-item';
            div.innerHTML = `
                <div class="palette-item-left">
                    <span>${c.icon}</span>
                    <span>${c.text}</span>
                </div>
            `;
            div.addEventListener('click', () => {
                c.action();
                this.toggleCommandPalette(false);
            });
            container.appendChild(div);
        });

        // 3. Task Quick Finder
        if (q) {
            const matches = this.tasks.filter(t => t.title.toLowerCase().includes(q));
            if (matches.length > 0) {
                // Add header divider
                const header = document.createElement('div');
                header.className = 'palette-item-header';
                header.style.cssText = "font-size: 10px; color: var(--text-muted); font-weight: 700; margin-top: 10px; padding: 4px 16px; text-transform: uppercase;";
                header.textContent = "Tasks Found";
                container.appendChild(header);

                matches.forEach(t => {
                    const div = document.createElement('div');
                    div.className = 'palette-item';
                    div.innerHTML = `
                        <div class="palette-item-left">
                            <span>📌</span>
                            <span>${t.title}</span>
                        </div>
                        <span class="palette-shortcut">${t.priority}</span>
                    `;
                    div.addEventListener('click', () => {
                        this.toggleCommandPalette(false);
                        // Focus visual scroll of list
                        const el = document.getElementById(`task-card-${t.id}`);
                        if (el) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            el.style.border = '2px solid var(--accent-primary)';
                            setTimeout(() => { el.style.border = ''; }, 2000);
                        }
                    });
                    container.appendChild(div);
                });
            }
        }
    }

    clearCompleted() {
        this.tasks = this.tasks.filter(t => !t.completed);
        this.saveState();
        this.render();
        SoundEffects.playClick();
    }

    /* ==========================================
       IMPORT AND EXPORT (JSON BACKUPS)
       ========================================== */

    exportTasksJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.tasks, null, 2));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", `quantum_tasks_${Date.now()}.json`);
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
        SoundEffects.playClick();
    }

    importTasksJSON(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (Array.isArray(imported)) {
                    this.tasks = imported;
                    this.saveState();
                    this.render();
                    SoundEffects.playSuccess();
                } else {
                    alert("Invalid backup format!");
                }
            } catch (err) {
                alert("Failed to parse JSON file!");
            }
        };
        reader.readAsText(file);
    }

    /* ==========================================
       RENDERING & VISUAL PIPELINES
       ========================================== */

    getFilteredTasks() {
        return this.tasks.filter(t => {
            // Search query match
            const matchesSearch = t.title.toLowerCase().includes(this.searchQuery) || 
                                  t.description.toLowerCase().includes(this.searchQuery);

            // View filters
            let matchesView = true;
            if (this.currentView === 'today') {
                const todayStr = new Date().toISOString().split('T')[0];
                matchesView = t.dueDate === todayStr;
            } else if (this.currentView === 'upcoming') {
                const todayStr = new Date().toISOString().split('T')[0];
                matchesView = t.dueDate && t.dueDate > todayStr;
            } else if (this.currentView === 'completed') {
                matchesView = t.completed;
            }

            // Priority filter match
            const matchesPriority = this.filterPriority === 'all' || t.priority === this.filterPriority;

            // Category filter match
            const matchesCategory = this.filterCategory === 'all' || t.category === this.filterCategory;

            return matchesSearch && matchesView && matchesPriority && matchesCategory;
        });
    }

    render() {
        const filtered = this.getFilteredTasks();

        if (this.layoutMode === 'list') {
            this.renderListView(filtered);
        } else if (this.layoutMode === 'kanban') {
            this.renderKanbanView(filtered);
        } else if (this.layoutMode === 'calendar') {
            this.renderCalendarView();
        }

        // Apply theme default load once
        const storedTheme = localStorage.getItem('quantum_theme');
        if (storedTheme) {
            this.setTheme(storedTheme);
        }
    }

    renderListView(filteredTasks) {
        const container = document.getElementById('task-list-container');
        if (!container) return;
        container.innerHTML = '';

        if (filteredTasks.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: var(--text-muted);">
                    <p style="font-size: 16px;">No tasks found.</p>
                </div>
            `;
            return;
        }

        filteredTasks.forEach(t => {
            const wrapper = document.createElement('div');
            wrapper.className = 'tilt-wrapper';
            
            const daysRemaining = this.getDaysRemaining(t.dueDate);
            const countdownHTML = daysRemaining !== null && !t.completed ? `
                <span class="countdown-timer">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    ${daysRemaining}
                </span>
            ` : '';

            // Subtask lists HTML
            let subtasksHTML = '';
            if (t.subtasks && t.subtasks.length > 0) {
                const listItems = t.subtasks.map(s => `
                    <div class="subtask-item">
                        <div class="subtask-checkbox ${s.completed ? 'checked' : ''}" data-sub-id="${s.id}">
                            ${s.completed ? '✓' : ''}
                        </div>
                        <span style="${s.completed ? 'text-decoration: line-through; opacity: 0.5;' : ''}">${s.title}</span>
                    </div>
                `).join('');
                
                subtasksHTML = `
                    <div class="subtasks-panel">
                        ${listItems}
                    </div>
                `;
            }

            const card = document.createElement('div');
            card.className = `task-item ${t.completed ? 'completed' : ''}`;
            card.id = `task-card-${t.id}`;
            card.draggable = true;
            card.innerHTML = `
                <div class="task-main-row">
                    <button class="custom-checkbox ${t.completed ? 'checked' : ''}" aria-label="Mark task done" id="check-btn-${t.id}"></button>
                    <div class="task-content">
                        <h4 class="task-title">${t.title}</h4>
                        ${t.description ? `<p class="task-description">${t.description}</p>` : ''}
                    </div>
                    <div class="task-actions">
                        <button class="action-btn add-sub-trigger" title="Add Subtask" data-id="${t.id}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <line x1="12" y1="5" x2="12" y2="19"></line>
                                <line x1="5" y1="12" x2="19" y2="12"></line>
                            </svg>
                        </button>
                        <button class="action-btn delete" title="Delete Task" id="delete-btn-${t.id}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="badge-row">
                    <span class="badge priority-${t.priority}">Priority: ${t.priority}</span>
                    <span class="badge category">${t.category}</span>
                    ${t.dueDate ? `<span class="badge category">Due: ${t.dueDate}</span>` : ''}
                    ${countdownHTML}
                </div>
                ${subtasksHTML}
            `;

            // Bind click handlers to custom checkbox and delete buttons inside cards
            card.querySelector(`#check-btn-${t.id}`)?.addEventListener('click', (e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                this.toggleTaskCompletion(t.id, rect.left + rect.width / 2, rect.top + rect.height / 2);
            });

            card.querySelector(`#delete-btn-${t.id}`)?.addEventListener('click', (e) => {
                const rect = card.getBoundingClientRect();
                this.deleteTask(t.id, rect.left + rect.width / 2, rect.top + rect.height / 2);
            });

            // Bind subtask checkboxes
            card.querySelectorAll('.subtask-checkbox').forEach(box => {
                box.addEventListener('click', () => {
                    const subId = box.getAttribute('data-sub-id');
                    this.toggleSubtask(t.id, subId);
                });
            });

            // Bind subtask adder button
            card.querySelector('.add-sub-trigger')?.addEventListener('click', () => {
                const subtext = prompt("Enter subtask description:");
                if (subtext) this.addSubtask(t.id, subtext);
            });

            // 3D Tilt mouse movements
            this.bindTiltEffect(card);

            // Drag and Drop list reordering listeners
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', t.id);
                card.classList.add('dragging');
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
            });

            wrapper.appendChild(card);
            container.appendChild(wrapper);
        });

        // Setup Drag list dragover/drop inserts
        container.addEventListener('dragover', (e) => {
            e.preventDefault();
            const afterElement = this.getDragAfterElement(container, e.clientY);
            const draggable = document.querySelector('.dragging');
            if (draggable) {
                if (afterElement == null) {
                    container.appendChild(draggable.parentNode); // move wrapper
                } else {
                    container.insertBefore(draggable.parentNode, afterElement.parentNode);
                }
            }
        });

        container.addEventListener('drop', () => {
            // Resort arrays to match visual layout
            const elements = [...container.querySelectorAll('.task-item')];
            const sortedIds = elements.map(el => el.id.replace('task-card-', ''));
            
            const reorderedTasks = [];
            sortedIds.forEach(id => {
                const task = this.tasks.find(t => t.id === id);
                if (task) reorderedTasks.push(task);
            });

            // Append any tasks that were filtered out back to the end
            this.tasks.forEach(t => {
                if (!reorderedTasks.includes(t)) {
                    reorderedTasks.push(t);
                }
            });

            this.tasks = reorderedTasks;
            this.saveState();
        });
    }

    renderKanbanView(filteredTasks) {
        const cols = {
            todo: document.getElementById('kanban-todo-container'),
            progress: document.getElementById('kanban-progress-container'),
            review: document.getElementById('kanban-review-container'),
            done: document.getElementById('kanban-done-container')
        };

        // Clear containers
        Object.values(cols).forEach(el => { if (el) el.innerHTML = ''; });

        filteredTasks.forEach(t => {
            // Map status
            let status = t.status || 'todo';
            const container = cols[status];

            if (container) {
                const card = document.createElement('div');
                card.className = `task-item ${t.completed ? 'completed' : ''}`;
                card.id = `task-card-${t.id}`;
                card.draggable = true;
                card.innerHTML = `
                    <div class="task-main-row">
                        <div class="task-content">
                            <h4 class="task-title" style="font-size: 13px;">${t.title}</h4>
                        </div>
                        <button class="action-btn delete" id="kanban-del-btn-${t.id}">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="badge-row" style="margin-top: 6px;">
                        <span class="badge priority-${t.priority}" style="font-size: 8px; padding: 2px 4px;">${t.priority}</span>
                        <span class="badge category" style="font-size: 8px; padding: 2px 4px;">${t.category}</span>
                    </div>
                `;

                card.querySelector(`#kanban-del-btn-${t.id}`)?.addEventListener('click', (e) => {
                    const rect = card.getBoundingClientRect();
                    this.deleteTask(t.id, rect.left + rect.width/2, rect.top + rect.height/2);
                });

                card.addEventListener('dragstart', (e) => {
                    e.dataTransfer.setData('text/plain', t.id);
                    card.classList.add('dragging');
                });

                card.addEventListener('dragend', () => {
                    card.classList.remove('dragging');
                });

                this.bindTiltEffect(card);
                container.appendChild(card);
            }
        });

        // Update column tallies
        const counts = {
            todo: this.tasks.filter(t => t.status === 'todo').length,
            progress: this.tasks.filter(t => t.status === 'progress').length,
            review: this.tasks.filter(t => t.status === 'review').length,
            done: this.tasks.filter(t => t.status === 'done').length
        };

        for (const [status, count] of Object.entries(counts)) {
            const el = document.getElementById(`count-kanban-${status}`);
            if (el) el.textContent = count;
        }
    }

    renderCalendarView() {
        const container = document.getElementById('calendar-grid-container');
        const monthLabel = document.getElementById('calendar-month-label');
        if (!container || !monthLabel) return;

        container.innerHTML = '';

        // Current calendar focus dates
        if (!this.calendarFocusDate) {
            this.calendarFocusDate = new Date();
        }

        const year = this.calendarFocusDate.getFullYear();
        const month = this.calendarFocusDate.getMonth();

        // Month Names
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        monthLabel.textContent = `${monthNames[month]} ${year}`;

        // Navigation bindings
        document.getElementById('calendar-prev-btn')?.onclick = () => {
            this.calendarFocusDate.setMonth(this.calendarFocusDate.getMonth() - 1);
            this.renderCalendarView();
            SoundEffects.playClick();
        };

        document.getElementById('calendar-next-btn')?.onclick = () => {
            this.calendarFocusDate.setMonth(this.calendarFocusDate.getMonth() + 1);
            this.renderCalendarView();
            SoundEffects.playClick();
        };

        // Day labels
        const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        dayLabels.forEach(lbl => {
            const div = document.createElement('div');
            div.className = 'calendar-day-label';
            div.textContent = lbl;
            container.appendChild(div);
        });

        // Fetch start date of month and length
        const firstDayIdx = new Date(year, month, 1).getDay();
        const numDays = new Date(year, month + 1, 0).getDate();
        const prevMonthNumDays = new Date(year, month, 0).getDate();

        // Pad previous month's cells
        for (let i = firstDayIdx - 1; i >= 0; i--) {
            const div = document.createElement('div');
            div.className = 'calendar-cell other-month';
            div.textContent = prevMonthNumDays - i;
            container.appendChild(div);
        }

        // Fill month days
        const todayStr = new Date().toDateString();
        for (let day = 1; day <= numDays; day++) {
            const cellDate = new Date(year, month, day);
            const dateStr = cellDate.toISOString().split('T')[0];

            const div = document.createElement('div');
            div.className = 'calendar-cell';
            if (cellDate.toDateString() === todayStr) {
                div.classList.add('current-day');
            }
            div.innerHTML = `<span>${day}</span>`;

            // Draw colored task dots
            const dayTasks = this.tasks.filter(t => t.dueDate === dateStr);
            if (dayTasks.length > 0) {
                const dotsBox = document.createElement('div');
                dotsBox.className = 'calendar-dot-container';
                
                dayTasks.slice(0, 3).forEach(t => {
                    const dot = document.createElement('span');
                    dot.className = `calendar-dot ${t.priority}`;
                    dotsBox.appendChild(dot);
                });
                div.appendChild(dotsBox);
            }

            // Click cell to filter tasks for that day
            div.addEventListener('click', () => {
                this.searchQuery = '';
                const search = document.getElementById('search-bar');
                if (search) search.value = '';

                this.currentView = 'upcoming';
                // Find selector matches
                document.querySelectorAll('.nav-menu button').forEach(b => b.classList.remove('active'));
                
                // Programmatically render list layout view for that selected date
                const filtered = this.tasks.filter(t => t.dueDate === dateStr);
                this.layoutMode = 'list';
                
                document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
                document.getElementById('toggle-list').classList.add('active');

                document.getElementById('view-list').classList.add('active');
                document.getElementById('view-kanban').classList.remove('active');
                document.getElementById('view-calendar').classList.remove('active');
                
                this.renderListView(filtered);
                SoundEffects.playClick();
            });

            container.appendChild(div);
        }
    }

    /* ==========================================
       HELPERS AND TRANSITIONS
       ========================================== */

    getDaysRemaining(dueDateStr) {
        if (!dueDateStr) return null;
        const diffTime = new Date(dueDateStr) - new Date();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Tomorrow';
        if (diffDays < 0) return 'Overdue';
        return `${diffDays} days left`;
    }

    // 3D Card Tilt Transforms
    bindTiltEffect(card) {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Normalized values
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateX = ((y - centerY) / centerY) * 12; // tilt max 12deg
            const rotateY = -((x - centerX) / centerX) * 12;
            
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
            card.style.boxShadow = `0 20px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
            card.style.boxShadow = '';
        });
    }

    // Drag insertion calculations
    getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];

        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }
}

// Instantiate Quantum App Dashboard
window.addEventListener('DOMContentLoaded', () => {
    window.QuantumAppInstance = new QuantumApp();
});
