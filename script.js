// Task Manager Application with Advanced Productivity Features
class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.currentEditingId = null;
        this.searchTerm = '';
        this.sortBy = 'date-desc';
        this.settings = this.loadSettings();
        this.activeNotifications = new Map();
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.renderTasks();
        this.updateCounts();
        this.setMinDate();
        this.requestNotificationPermission();
        this.scheduleAllReminders();
        this.updateNotificationBadge();
        this.processRecurringTasks();
    }
    
    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.setActiveFilter(e.target.closest('.nav-link'));
            });
        });
        
        // Mobile menu
        document.getElementById('mobileMenuBtn').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('active');
        });
        
        // Add task button
        document.getElementById('addTaskBtn').addEventListener('click', () => {
            this.openTaskModal();
        });
        
        // Settings button
        document.getElementById('settingsBtn').addEventListener('click', () => {
            this.openSettingsModal();
        });
        
        // Demo data button
        document.getElementById('demoDataBtn').addEventListener('click', () => {
            this.loadDemoData();
        });
        
        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.renderTasks();
        });
        
        // Sort
        document.getElementById('sortTasks').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.renderTasks();
        });
        
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });
        
        // Settings form submission
        document.getElementById('settingsForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveSettings();
        });
        
        // Modal close
        document.getElementById('taskModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeTaskModal();
            }
        });
        
        document.getElementById('settingsModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeSettingsModal();
            }
        });
        
        // Close sidebar on outside click (mobile)
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                const sidebar = document.querySelector('.sidebar');
                const mobileMenuBtn = document.getElementById('mobileMenuBtn');
                
                if (!sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                    sidebar.classList.remove('active');
                }
            }
        });
        
        // Check for due tasks every minute
        setInterval(() => {
            this.scheduleAllReminders();
            this.updateNotificationBadge();
            this.processRecurringTasks();
        }, 60000);
    }
    
    setMinDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('taskDueDate').setAttribute('min', today);
    }
    
    setActiveFilter(linkElement) {
        // Remove active class from all links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        // Add active class to clicked link
        linkElement.classList.add('active');
        
        // Set current filter
        this.currentFilter = linkElement.getAttribute('data-filter');
        
        // Update header title
        const title = linkElement.textContent.trim().split(' ')[0];
        document.getElementById('currentView').textContent = title + ' Tasks';
        
        // Render tasks
        this.renderTasks();
    }
    
    openTaskModal(taskId = null) {
        this.currentEditingId = taskId;
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        const saveBtn = document.getElementById('saveTaskBtn');
        const recurringSection = document.getElementById('recurringSection');
        
        if (taskId) {
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                modalTitle.textContent = task.isRecurring ? 'Edit Recurring Task' : 'Edit Task';
                saveBtn.textContent = 'Update Task';
                this.populateForm(task);
                
                // Show recurring options for recurring tasks
                if (task.isRecurring) {
                    recurringSection.style.display = 'block';
                    document.getElementById('editSeries').checked = true;
                }
            }
        } else {
            modalTitle.textContent = 'Add New Task';
            saveBtn.textContent = 'Save Task';
            this.resetForm();
            recurringSection.style.display = 'none';
        }
        
        modal.classList.add('active');
        document.getElementById('taskTitle').focus();
    }
    
    closeTaskModal() {
        const modal = document.getElementById('taskModal');
        modal.classList.remove('active');
        this.currentEditingId = null;
        this.resetForm();
    }
    
    openSettingsModal() {
        const modal = document.getElementById('settingsModal');
        this.populateSettingsForm();
        modal.classList.add('active');
    }
    
    closeSettingsModal() {
        const modal = document.getElementById('settingsModal');
        modal.classList.remove('active');
    }
    
    populateForm(task) {
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskCategory').value = task.category;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskStatus').value = task.status;
        document.getElementById('taskDueDate').value = task.dueDate || '';
        document.getElementById('taskRecurrence').value = task.recurrence || 'none';
        document.getElementById('taskReminder').value = task.reminder || 'none';
        
        // Populate subtasks
        this.renderFormSubtasks(task.subtasks || []);
        
        // Handle recurrence visibility
        this.toggleRecurrenceOptions();
    }
    
    populateSettingsForm() {
        document.getElementById('soundNotifications').checked = this.settings.soundNotifications;
        document.getElementById('autoCompleteParent').checked = this.settings.autoCompleteParent;
        document.getElementById('notificationBadge').checked = this.settings.notificationBadge;
    }
    
    resetForm() {
        document.getElementById('taskForm').reset();
        document.getElementById('taskPriority').value = 'medium';
        document.getElementById('taskCategory').value = 'personal';
        document.getElementById('taskStatus').value = 'todo';
        document.getElementById('taskRecurrence').value = 'none';
        document.getElementById('taskReminder').value = 'none';
        document.getElementById('subtasksList').innerHTML = '';
        this.toggleRecurrenceOptions();
    }
    
    toggleRecurrenceOptions() {
        const recurrence = document.getElementById('taskRecurrence').value;
        const recurringSection = document.getElementById('recurringSection');
        
        if (recurrence !== 'none' && !this.currentEditingId) {
            recurringSection.style.display = 'none'; // Only show for existing recurring tasks
        }
    }
    
    renderFormSubtasks(subtasks) {
        const container = document.getElementById('subtasksList');
        container.innerHTML = '';
        
        subtasks.forEach((subtask, index) => {
            const subtaskDiv = document.createElement('div');
            subtaskDiv.className = 'subtask-item';
            subtaskDiv.innerHTML = `
                <input type="text" value="${this.escapeHtml(subtask.title)}" placeholder="Subtask title" class="subtask-input">
                <button type="button" class="btn-remove-subtask" onclick="taskManager.removeSubtask(${index})">
                    <i class="fas fa-times"></i>
                </button>
            `;
            container.appendChild(subtaskDiv);
        });
    }
    
    addSubtask() {
        const container = document.getElementById('subtasksList');
        const index = container.children.length;
        
        const subtaskDiv = document.createElement('div');
        subtaskDiv.className = 'subtask-item';
        subtaskDiv.innerHTML = `
            <input type="text" placeholder="Subtask title" class="subtask-input">
            <button type="button" class="btn-remove-subtask" onclick="taskManager.removeSubtask(${index})">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(subtaskDiv);
        
        // Focus the new input
        subtaskDiv.querySelector('.subtask-input').focus();
    }
    
    removeSubtask(index) {
        const container = document.getElementById('subtasksList');
        const items = container.querySelectorAll('.subtask-item');
        if (items[index]) {
            items[index].remove();
            this.updateSubtaskIndices();
        }
    }
    
    updateSubtaskIndices() {
        const container = document.getElementById('subtasksList');
        const items = container.querySelectorAll('.subtask-item');
        items.forEach((item, index) => {
            const button = item.querySelector('.btn-remove-subtask');
            button.setAttribute('onclick', `taskManager.removeSubtask(${index})`);
        });
    }
    
    getFormSubtasks() {
        const inputs = document.querySelectorAll('.subtask-input');
        const subtasks = [];
        
        inputs.forEach(input => {
            const title = input.value.trim();
            if (title) {
                subtasks.push({
                    id: this.generateId(),
                    title: title,
                    completed: false
                });
            }
        });
        
        return subtasks;
    }
    
    saveTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const category = document.getElementById('taskCategory').value;
        const priority = document.getElementById('taskPriority').value;
        const status = document.getElementById('taskStatus').value;
        const dueDate = document.getElementById('taskDueDate').value;
        const recurrence = document.getElementById('taskRecurrence').value;
        const reminder = document.getElementById('taskReminder').value;
        const subtasks = this.getFormSubtasks();
        
        if (!title) {
            alert('Please enter a task title');
            return;
        }
        
        const taskData = {
            title,
            description,
            category,
            priority,
            status,
            dueDate,
            recurrence,
            reminder,
            subtasks,
            updatedAt: new Date().toISOString()
        };
        
        if (this.currentEditingId) {
            // Handle recurring task editing
            const task = this.tasks.find(t => t.id === this.currentEditingId);
            const editSeries = document.getElementById('editSeries') && document.getElementById('editSeries').checked;
            
            if (task.isRecurring && editSeries) {
                // Update all tasks in the recurring series
                this.updateRecurringSeries(task.seriesId, taskData);
            } else {
                // Update only this task
                const taskIndex = this.tasks.findIndex(t => t.id === this.currentEditingId);
                if (taskIndex !== -1) {
                    this.tasks[taskIndex] = { ...this.tasks[taskIndex], ...taskData };
                }
            }
        } else {
            // Create new task
            const newTask = {
                id: this.generateId(),
                ...taskData,
                createdAt: new Date().toISOString(),
                isRecurring: recurrence !== 'none',
                seriesId: recurrence !== 'none' ? this.generateId() : null
            };
            this.tasks.unshift(newTask);
        }
        
        this.saveTasks();
        this.renderTasks();
        this.updateCounts();
        this.scheduleAllReminders();
        this.closeTaskModal();
        
        // Show success message
        this.showNotification(this.currentEditingId ? 'Task updated successfully!' : 'Task created successfully!');
    }
    
    updateRecurringSeries(seriesId, taskData) {
        this.tasks.forEach(task => {
            if (task.seriesId === seriesId) {
                Object.assign(task, taskData);
                task.updatedAt = new Date().toISOString();
            }
        });
    }
    
    deleteTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        
        if (task.isRecurring) {
            const deleteAll = confirm('This is a recurring task. Delete all occurrences in the series?');
            if (deleteAll) {
                this.tasks = this.tasks.filter(t => t.seriesId !== task.seriesId);
            } else if (confirm('Delete only this occurrence?')) {
                this.tasks = this.tasks.filter(t => t.id !== taskId);
            } else {
                return;
            }
        } else {
            if (!confirm('Are you sure you want to delete this task?')) {
                return;
            }
            this.tasks = this.tasks.filter(t => t.id !== taskId);
        }
        
        this.saveTasks();
        this.renderTasks();
        this.updateCounts();
        this.showNotification('Task deleted successfully!');
    }
    
    toggleTaskStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            // Cycle through statuses: todo -> in-progress -> done -> todo
            const statusCycle = {
                'todo': 'in-progress',
                'in-progress': 'done',
                'done': 'todo'
            };
            
            const oldStatus = task.status;
            task.status = statusCycle[task.status];
            task.updatedAt = new Date().toISOString();
            
            // Handle recurring task completion
            if (task.isRecurring && task.status === 'done' && oldStatus !== 'done') {
                this.createNextRecurrence(task);
            }
            
            this.saveTasks();
            this.renderTasks();
            this.updateCounts();
        }
    }
    
    toggleSubtask(taskId, subtaskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task && task.subtasks) {
            const subtask = task.subtasks.find(s => s.id === subtaskId);
            if (subtask) {
                subtask.completed = !subtask.completed;
                task.updatedAt = new Date().toISOString();
                
                // Auto-complete parent if all subtasks are done
                if (this.settings.autoCompleteParent) {
                    const allCompleted = task.subtasks.every(s => s.completed);
                    if (allCompleted && task.status !== 'done') {
                        task.status = 'done';
                        
                        // Handle recurring task
                        if (task.isRecurring) {
                            this.createNextRecurrence(task);
                        }
                    }
                }
                
                this.saveTasks();
                this.renderTasks();
                this.updateCounts();
            }
        }
    }
    
    createNextRecurrence(completedTask) {
        if (!completedTask.recurrence || completedTask.recurrence === 'none') return;
        
        const nextDate = this.calculateNextRecurrence(completedTask.dueDate, completedTask.recurrence);
        if (!nextDate) return;
        
        const nextTask = {
            ...completedTask,
            id: this.generateId(),
            status: 'todo',
            dueDate: nextDate,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            // Reset subtasks
            subtasks: completedTask.subtasks ? completedTask.subtasks.map(s => ({...s, completed: false})) : []
        };
        
        this.tasks.unshift(nextTask);
        this.saveTasks();
    }
    
    calculateNextRecurrence(dueDate, recurrence) {
        if (!dueDate) return null;
        
        const date = new Date(dueDate);
        
        switch (recurrence) {
            case 'daily':
                date.setDate(date.getDate() + 1);
                break;
            case 'weekly':
                date.setDate(date.getDate() + 7);
                break;
            case 'monthly':
                date.setMonth(date.getMonth() + 1);
                break;
            default:
                return null;
        }
        
        return date.toISOString().split('T')[0];
    }
    
    processRecurringTasks() {
        // This method checks if any recurring tasks need new instances created
        // (backup mechanism in case completion-based creation fails)
        const today = new Date().toISOString().split('T')[0];
        
        this.tasks.forEach(task => {
            if (task.isRecurring && task.status === 'done' && task.dueDate && task.dueDate < today) {
                // Check if next occurrence already exists
                const nextDate = this.calculateNextRecurrence(task.dueDate, task.recurrence);
                const nextExists = this.tasks.some(t => 
                    t.seriesId === task.seriesId && 
                    t.dueDate === nextDate && 
                    t.status !== 'done'
                );
                
                if (!nextExists && nextDate) {
                    this.createNextRecurrence(task);
                }
            }
        });
    }
    
    renderTasks() {
        const taskList = document.getElementById('taskList');
        const emptyState = document.getElementById('emptyState');
        
        let filteredTasks = this.filterTasks();
        filteredTasks = this.searchTasks(filteredTasks);
        filteredTasks = this.sortTasks(filteredTasks);
        
        if (filteredTasks.length === 0) {
            taskList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }
        
        taskList.style.display = 'grid';
        emptyState.style.display = 'none';
        
        taskList.innerHTML = filteredTasks.map(task => this.createTaskCard(task)).join('');
        
        // Add event listeners to task cards
        this.bindTaskEvents();
    }
    
    createTaskCard(task) {
        const dueDate = task.dueDate ? new Date(task.dueDate) : null;
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        
        let dueDateClass = '';
        let dueDateText = '';
        
        if (dueDate) {
            if (dueDate < today && task.status !== 'done') {
                dueDateClass = 'overdue';
                dueDateText = 'Overdue';
            } else if (dueDate.toDateString() === today.toDateString() && task.status !== 'done') {
                dueDateClass = 'due-soon';
                dueDateText = 'Due Today';
            } else if (dueDate.toDateString() === tomorrow.toDateString() && task.status !== 'done') {
                dueDateClass = 'due-soon';
                dueDateText = 'Due Tomorrow';
            } else {
                dueDateText = this.formatDate(dueDate);
            }
        }
        
        const statusIcons = {
            'todo': 'fas fa-circle',
            'in-progress': 'fas fa-spinner',
            'done': 'fas fa-check-circle'
        };
        
        const priorityBadgeClass = `badge-priority-${task.priority}`;
        const statusBadgeClass = `badge-status-${task.status}`;
        const completedClass = task.status === 'done' ? 'completed' : '';
        
        // Calculate subtask progress
        let subtaskProgress = '';
        if (task.subtasks && task.subtasks.length > 0) {
            const completed = task.subtasks.filter(s => s.completed).length;
            const total = task.subtasks.length;
            const percentage = Math.round((completed / total) * 100);
            
            subtaskProgress = `
                <div class="subtask-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <span class="progress-text">${completed}/${total} subtasks</span>
                </div>
            `;
        }
        
        // Recurrence indicator
        let recurrenceIndicator = '';
        if (task.isRecurring && task.recurrence !== 'none') {
            const icons = {
                'daily': 'fas fa-redo',
                'weekly': 'fas fa-calendar-week',
                'monthly': 'fas fa-calendar-alt'
            };
            const nextDate = this.calculateNextRecurrence(task.dueDate, task.recurrence);
            recurrenceIndicator = `
                <div class="recurrence-indicator" title="Recurring ${task.recurrence}${nextDate ? ' • Next: ' + this.formatDate(new Date(nextDate)) : ''}">
                    <i class="${icons[task.recurrence] || 'fas fa-redo'}"></i>
                    <span>${this.capitalizeFirst(task.recurrence)}</span>
                </div>
            `;
        }
        
        // Subtasks list
        let subtasksList = '';
        if (task.subtasks && task.subtasks.length > 0) {
            subtasksList = `
                <div class="subtasks-container">
                    <div class="subtasks-header">
                        <button class="toggle-subtasks" onclick="taskManager.toggleSubtasks('${task.id}')">
                            <i class="fas fa-chevron-right"></i>
                            <span>Subtasks (${task.subtasks.filter(s => s.completed).length}/${task.subtasks.length})</span>
                        </button>
                    </div>
                    <div class="subtasks-list" id="subtasks-${task.id}" style="display: none;">
                        ${task.subtasks.map(subtask => `
                            <div class="subtask-item ${subtask.completed ? 'completed' : ''}">
                                <button class="subtask-checkbox" onclick="taskManager.toggleSubtask('${task.id}', '${subtask.id}')">
                                    <i class="fas ${subtask.completed ? 'fa-check-square' : 'fa-square'}"></i>
                                </button>
                                <span class="subtask-title">${this.escapeHtml(subtask.title)}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        
        return `
            <div class="task-card ${completedClass} fade-in" data-id="${task.id}">
                <div class="task-header">
                    <div>
                        <div class="task-title">${this.escapeHtml(task.title)}</div>
                        ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                        ${subtaskProgress}
                        ${recurrenceIndicator}
                    </div>
                    <div class="task-actions">
                        <button class="task-action-btn edit" onclick="taskManager.openTaskModal('${task.id}')" title="Edit Task">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-action-btn delete" onclick="taskManager.deleteTask('${task.id}')" title="Delete Task">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                
                <div class="task-meta">
                    <div class="task-badges">
                        <span class="badge badge-category">${this.capitalizeFirst(task.category)}</span>
                        <span class="badge ${priorityBadgeClass}">${this.capitalizeFirst(task.priority)}</span>
                        <button class="badge badge-status ${statusBadgeClass}" onclick="taskManager.toggleTaskStatus('${task.id}')" title="Click to change status">
                            <i class="${statusIcons[task.status]}"></i>
                            ${this.formatStatus(task.status)}
                        </button>
                    </div>
                    ${dueDate ? `<div class="task-due-date ${dueDateClass}">
                        <i class="fas fa-calendar"></i>
                        ${dueDateText}
                    </div>` : ''}
                </div>
                
                ${subtasksList}
            </div>
        `;
    }
    
    toggleSubtasks(taskId) {
        const subtasksList = document.getElementById(`subtasks-${taskId}`);
        const toggleBtn = subtasksList.previousElementSibling.querySelector('.toggle-subtasks i');
        
        if (subtasksList.style.display === 'none') {
            subtasksList.style.display = 'block';
            toggleBtn.classList.remove('fa-chevron-right');
            toggleBtn.classList.add('fa-chevron-down');
        } else {
            subtasksList.style.display = 'none';
            toggleBtn.classList.remove('fa-chevron-down');
            toggleBtn.classList.add('fa-chevron-right');
        }
    }
    
    bindTaskEvents() {
        // Task cards click-to-edit (excluding buttons)
        document.querySelectorAll('.task-card').forEach(card => {
            card.addEventListener('click', (e) => {
                // Don't trigger if clicking on buttons or interactive elements
                if (e.target.closest('.task-action-btn') || 
                    e.target.closest('.badge-status') ||
                    e.target.closest('.toggle-subtasks') ||
                    e.target.closest('.subtask-checkbox')) {
                    return;
                }
                
                const taskId = card.getAttribute('data-id');
                this.openTaskModal(taskId);
            });
        });
    }
    
    filterTasks() {
        if (this.currentFilter === 'all') {
            return this.tasks;
        }
        
        // Status filters
        if (['todo', 'in-progress', 'done'].includes(this.currentFilter)) {
            return this.tasks.filter(task => task.status === this.currentFilter);
        }
        
        // Category filters
        return this.tasks.filter(task => task.category === this.currentFilter);
    }
    
    searchTasks(tasks) {
        if (!this.searchTerm) {
            return tasks;
        }
        
        return tasks.filter(task => 
            task.title.toLowerCase().includes(this.searchTerm) ||
            (task.description && task.description.toLowerCase().includes(this.searchTerm)) ||
            task.category.toLowerCase().includes(this.searchTerm) ||
            task.priority.toLowerCase().includes(this.searchTerm) ||
            (task.subtasks && task.subtasks.some(s => s.title.toLowerCase().includes(this.searchTerm)))
        );
    }
    
    sortTasks(tasks) {
        const sortedTasks = [...tasks];
        
        switch (this.sortBy) {
            case 'date-desc':
                return sortedTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            case 'date-asc':
                return sortedTasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            case 'priority-desc':
                const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
                return sortedTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
            case 'priority-asc':
                const priorityOrderAsc = { 'high': 3, 'medium': 2, 'low': 1 };
                return sortedTasks.sort((a, b) => priorityOrderAsc[a.priority] - priorityOrderAsc[b.priority]);
            case 'due-date':
                return sortedTasks.sort((a, b) => {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                });
            case 'alphabetical':
                return sortedTasks.sort((a, b) => a.title.localeCompare(b.title));
            default:
                return sortedTasks;
        }
    }
    
    updateCounts() {
        const counts = {
            all: this.tasks.length,
            todo: this.tasks.filter(t => t.status === 'todo').length,
            progress: this.tasks.filter(t => t.status === 'in-progress').length,
            done: this.tasks.filter(t => t.status === 'done').length,
            work: this.tasks.filter(t => t.category === 'work').length,
            personal: this.tasks.filter(t => t.category === 'personal').length,
            shopping: this.tasks.filter(t => t.category === 'shopping').length,
            health: this.tasks.filter(t => t.category === 'health').length
        };
        
        Object.keys(counts).forEach(key => {
            const element = document.getElementById(`count-${key}`);
            if (element) {
                element.textContent = counts[key];
            }
        });
    }
    
    // Notification System
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.showNotification('Notifications enabled! You\'ll receive reminders for due tasks.');
                }
            });
        }
    }
    
    scheduleAllReminders() {
        // Clear existing notifications
        this.activeNotifications.forEach((timeoutId, taskId) => {
            clearTimeout(timeoutId);
        });
        this.activeNotifications.clear();
        
        const now = new Date();
        
        this.tasks.forEach(task => {
            if (task.status === 'done' || !task.dueDate || task.reminder === 'none') return;
            
            const dueDate = new Date(task.dueDate);
            let reminderTime;
            
            switch (task.reminder) {
                case '15min':
                    reminderTime = new Date(dueDate.getTime() - 15 * 60 * 1000);
                    break;
                case '1hour':
                    reminderTime = new Date(dueDate.getTime() - 60 * 60 * 1000);
                    break;
                case '1day':
                    reminderTime = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
                    break;
                default:
                    return;
            }
            
            if (reminderTime > now) {
                const timeoutId = setTimeout(() => {
                    this.showTaskReminder(task);
                }, reminderTime.getTime() - now.getTime());
                
                this.activeNotifications.set(task.id, timeoutId);
            }
        });
    }
    
    showTaskReminder(task) {
        const message = `Reminder: ${task.title}`;
        const body = task.dueDate ? `Due: ${this.formatDate(new Date(task.dueDate))}` : 'No due date set';
        
        if ('Notification' in window && Notification.permission === 'granted') {
            const notification = new Notification(message, {
                body: body,
                icon: '/favicon.ico',
                badge: '/favicon.ico',
                requireInteraction: true
            });
            
            notification.onclick = () => {
                window.focus();
                this.openTaskModal(task.id);
                notification.close();
            };
            
            // Play sound if enabled
            if (this.settings.soundNotifications) {
                this.playNotificationSound();
            }
        } else {
            // Fallback to in-app notification
            this.showNotification(message + (task.dueDate ? ` - Due: ${this.formatDate(new Date(task.dueDate))}` : ''));
        }
    }
    
    playNotificationSound() {
        // Create a simple beep sound using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
            console.warn('Could not play notification sound:', error);
        }
    }
    
    updateNotificationBadge() {
        if (!this.settings.notificationBadge) return;
        
        const now = new Date();
        const today = now.toDateString();
        
        // Count overdue and due today tasks
        const urgentTasks = this.tasks.filter(task => 
            task.status !== 'done' && 
            task.dueDate && 
            (new Date(task.dueDate) < now || new Date(task.dueDate).toDateString() === today)
        ).length;
        
        const badge = document.getElementById('notificationBadge');
        if (urgentTasks > 0) {
            badge.textContent = urgentTasks;
            badge.style.display = 'block';
            this.updateFavicon(urgentTasks);
        } else {
            badge.style.display = 'none';
            this.updateFavicon(0);
        }
    }
    
    updateFavicon(count) {
        // Simple favicon badge (works best with a square favicon)
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        
        // Draw base favicon (simplified)
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('T', 16, 22);
        
        // Add badge if count > 0
        if (count > 0) {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(24, 8, 8, 0, 2 * Math.PI);
            ctx.fill();
            
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(count > 9 ? '9+' : count.toString(), 24, 11);
        }
        
        // Update favicon
        const link = document.querySelector('link[rel="icon"]') || document.createElement('link');
        link.type = 'image/x-icon';
        link.rel = 'icon';
        link.href = canvas.toDataURL();
        document.getElementsByTagName('head')[0].appendChild(link);
    }
    
    // Settings Management
    loadSettings() {
        try {
            const settings = localStorage.getItem('taskManager_settings');
            return settings ? JSON.parse(settings) : this.getDefaultSettings();
        } catch (error) {
            console.error('Error loading settings:', error);
            return this.getDefaultSettings();
        }
    }
    
    getDefaultSettings() {
        return {
            soundNotifications: false,
            autoCompleteParent: true,
            notificationBadge: true
        };
    }
    
    saveSettings() {
        const soundNotifications = document.getElementById('soundNotifications').checked;
        const autoCompleteParent = document.getElementById('autoCompleteParent').checked;
        const notificationBadge = document.getElementById('notificationBadge').checked;
        
        this.settings = {
            soundNotifications,
            autoCompleteParent,
            notificationBadge
        };
        
        try {
            localStorage.setItem('taskManager_settings', JSON.stringify(this.settings));
            this.showNotification('Settings saved successfully!');
            this.closeSettingsModal();
            this.updateNotificationBadge();
        } catch (error) {
            console.error('Error saving settings:', error);
            alert('Error saving settings. Please check your browser storage settings.');
        }
    }
    
    // Data Management
    loadTasks() {
        try {
            const tasks = localStorage.getItem('taskManager_tasks');
            return tasks ? JSON.parse(tasks) : this.getDefaultTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            return this.getDefaultTasks();
        }
    }
    
    saveTasks() {
        try {
            localStorage.setItem('taskManager_tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
            alert('Error saving tasks. Please check your browser storage settings.');
        }
    }
    
    getDefaultTasks() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        
        return [
            {
                id: this.generateId(),
                title: 'Welcome to Task Manager Phase II!',
                description: 'Explore the new advanced features: subtasks, recurring tasks, and smart reminders.',
                category: 'personal',
                priority: 'medium',
                status: 'todo',
                dueDate: tomorrow.toISOString().split('T')[0],
                recurrence: 'none',
                reminder: '1hour',
                subtasks: [],
                isRecurring: false,
                seriesId: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
    }
    
    loadDemoData() {
        if (!confirm('This will replace your current tasks with demo data. Continue?')) {
            return;
        }
        
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        
        this.tasks = [
            {
                id: this.generateId(),
                title: 'Daily Standup Meeting',
                description: 'Team sync meeting every weekday at 9 AM',
                category: 'work',
                priority: 'high',
                status: 'todo',
                dueDate: tomorrow.toISOString().split('T')[0],
                recurrence: 'daily',
                reminder: '15min',
                subtasks: [
                    { id: this.generateId(), title: 'Prepare progress update', completed: false },
                    { id: this.generateId(), title: 'Review team board', completed: true },
                    { id: this.generateId(), title: 'Note blockers', completed: false }
                ],
                isRecurring: true,
                seriesId: this.generateId(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Project Planning Session',
                description: 'Plan the next sprint with the development team',
                category: 'work',
                priority: 'high',
                status: 'in-progress',
                dueDate: nextWeek.toISOString().split('T')[0],
                recurrence: 'none',
                reminder: '1day',
                subtasks: [
                    { id: this.generateId(), title: 'Review user stories', completed: true },
                    { id: this.generateId(), title: 'Estimate story points', completed: true },
                    { id: this.generateId(), title: 'Assign tasks to team members', completed: false },
                    { id: this.generateId(), title: 'Set sprint goals', completed: false },
                    { id: this.generateId(), title: 'Schedule follow-up meetings', completed: false }
                ],
                isRecurring: false,
                seriesId: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Weekly Grocery Shopping',
                description: 'Buy groceries for the week',
                category: 'shopping',
                priority: 'medium',
                status: 'todo',
                dueDate: nextWeek.toISOString().split('T')[0],
                recurrence: 'weekly',
                reminder: '1hour',
                subtasks: [
                    { id: this.generateId(), title: 'Check fridge and pantry', completed: false },
                    { id: this.generateId(), title: 'Make shopping list', completed: false },
                    { id: this.generateId(), title: 'Buy fresh vegetables', completed: false },
                    { id: this.generateId(), title: 'Buy dairy products', completed: false },
                    { id: this.generateId(), title: 'Buy household items', completed: false }
                ],
                isRecurring: true,
                seriesId: this.generateId(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Monthly Health Checkup',
                description: 'Regular health monitoring and checkup',
                category: 'health',
                priority: 'high',
                status: 'todo',
                dueDate: new Date(today.getFullYear(), today.getMonth() + 1, 15).toISOString().split('T')[0],
                recurrence: 'monthly',
                reminder: '1day',
                subtasks: [
                    { id: this.generateId(), title: 'Schedule doctor appointment', completed: false },
                    { id: this.generateId(), title: 'Prepare medical history', completed: false },
                    { id: this.generateId(), title: 'Get blood tests done', completed: false },
                    { id: this.generateId(), title: 'Review medication list', completed: false }
                ],
                isRecurring: true,
                seriesId: this.generateId(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Learn New Technology',
                description: 'Spend time learning a new programming framework',
                category: 'personal',
                priority: 'low',
                status: 'in-progress',
                dueDate: null,
                recurrence: 'none',
                reminder: 'none',
                subtasks: [
                    { id: this.generateId(), title: 'Choose technology to learn', completed: true },
                    { id: this.generateId(), title: 'Find online courses', completed: true },
                    { id: this.generateId(), title: 'Set up development environment', completed: false },
                    { id: this.generateId(), title: 'Complete basic tutorials', completed: false },
                    { id: this.generateId(), title: 'Build a sample project', completed: false },
                    { id: this.generateId(), title: 'Document learnings', completed: false }
                ],
                isRecurring: false,
                seriesId: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
        
        this.saveTasks();
        this.renderTasks();
        this.updateCounts();
        this.scheduleAllReminders();
        this.showNotification('Demo data loaded! Explore the new advanced features.');
    }
    
    generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
    
    formatStatus(status) {
        const statusMap = {
            'todo': 'To-Do',
            'in-progress': 'In Progress',
            'done': 'Done'
        };
        return statusMap[status] || status;
    }
    
    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showNotification(message) {
        // Enhanced notification system with sound support
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            font-weight: 600;
            z-index: 10000;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 300px;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Remove after 4 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 4000);
    }
    
    // Export/Import functionality (enhanced)
    exportTasks() {
        const exportData = {
            tasks: this.tasks,
            settings: this.settings,
            exportDate: new Date().toISOString(),
            version: '2.0'
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `tasks_v2_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showNotification('Tasks and settings exported successfully!');
    }
    
    importTasks(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                // Support both v1 and v2 formats
                if (Array.isArray(importedData)) {
                    // v1 format (just tasks array)
                    this.tasks = importedData;
                } else if (importedData.tasks) {
                    // v2 format (with settings)
                    this.tasks = importedData.tasks;
                    if (importedData.settings) {
                        this.settings = { ...this.getDefaultSettings(), ...importedData.settings };
                        localStorage.setItem('taskManager_settings', JSON.stringify(this.settings));
                    }
                } else {
                    throw new Error('Invalid file format');
                }
                
                this.saveTasks();
                this.renderTasks();
                this.updateCounts();
                this.scheduleAllReminders();
                this.showNotification('Tasks imported successfully!');
            } catch (error) {
                alert('Error importing tasks. Please check the file format.');
            }
        };
        reader.readAsText(file);
    }
}

// Initialize the Task Manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});

// Expose functions for inline event handlers
window.openTaskModal = () => taskManager.openTaskModal();
window.closeTaskModal = () => taskManager.closeTaskModal();
window.openSettingsModal = () => taskManager.openSettingsModal();
window.closeSettingsModal = () => taskManager.closeSettingsModal();