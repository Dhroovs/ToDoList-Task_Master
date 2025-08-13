// Main application controller
document.addEventListener('DOMContentLoaded', function() {
    // DOM elements
    const elements = {
        taskInput: document.getElementById('taskInput'),
        addBtn: document.getElementById('addTaskBtn'),
        voiceInputBtn: document.getElementById('voiceInputBtn'),
        taskList: document.getElementById('taskList'),
        themeSwitch: document.getElementById('themeSwitch'),
        filterBtns: document.querySelectorAll('.filter-btn'),
        sortSelect: document.getElementById('sortSelect'),
        clearCompleted: document.getElementById('clearCompleted'),
        totalTasks: document.getElementById('totalTasks'),
        completedTasks: document.getElementById('completedTasks'),
        currentStreak: document.getElementById('currentStreak'),
        pomodoroBtn: document.getElementById('pomodoroBtn'),
        startPomodoro: document.getElementById('startPomodoro'),
        resetPomodoro: document.getElementById('resetPomodoro'),
        pomodoroContainer: document.querySelector('.pomodoro-container'),
        currentPomodoroTask: document.getElementById('currentPomodoroTask'),
        focusModeBtn: document.getElementById('focusModeBtn'),
        prioritySelect: document.getElementById('prioritySelect'),
        notificationContainer: document.getElementById('notificationContainer'),
        views: document.querySelectorAll('.view'),
        matrixView: document.querySelector('.matrix-view'),
        habitsContainer: document.getElementById('habitsContainer'),
        habitCalendar: document.getElementById('habitCalendar'),
        streakCount: document.getElementById('streakCount'),
        habitTracker: document.querySelector('.habit-tracker')
    };

    // App state
    const state = {
        tasks: JSON.parse(localStorage.getItem('tasks')) || [],
        habits: JSON.parse(localStorage.getItem('habits')) || [],
        currentFilter: 'all',
        currentSort: 'default',
        currentView: 'inbox',
        pomodoroRunning: false,
        pomodoroTimeLeft: 25 * 60,
        pomodoroInterval: null,
        focusMode: false,
        theme: localStorage.getItem('theme') || 'light',
        lastCompletionDate: localStorage.getItem('lastCompletionDate') || null,
        currentStreak: parseInt(localStorage.getItem('currentStreak')) || 0
    };

    // Initialize the app
    function init() {
        setupEventListeners();
        applyTheme();
        renderAll();
        checkStreak();
        setupVoiceRecognition();
    }

    // Set up all event listeners
    function setupEventListeners() {
        // Task input
        elements.addBtn.addEventListener('click', addTask);
        elements.taskInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addTask();
        });

        // Theme toggle
        elements.themeSwitch.addEventListener('change', toggleTheme);

        // Filtering and sorting
        elements.filterBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                state.currentFilter = this.dataset.filter;
                document.querySelector('.filter-btn.active').classList.remove('active');
                this.classList.add('active');
                renderTasks();
            });
        });

        elements.sortSelect.addEventListener('change', function() {
            state.currentSort = this.value;
            renderTasks();
        });

        // Pomodoro timer
        elements.pomodoroBtn.addEventListener('click', togglePomodoroView);
        elements.startPomodoro.addEventListener('click', startPomodoro);
        elements.resetPomodoro.addEventListener('click', resetPomodoro);

        // Focus mode
        elements.focusModeBtn.addEventListener('click', toggleFocusMode);

        // Clear completed
        elements.clearCompleted.addEventListener('click', clearCompletedTasks);

        // View switching
        elements.views.forEach(view => {
            view.addEventListener('click', function() {
                state.currentView = this.dataset.view;
                document.querySelector('.view.active').classList.remove('active');
                this.classList.add('active');
                renderAll();
            });
        });
    }

    // Voice recognition setup
    function setupVoiceRecognition() {
        if ('webkitSpeechRecognition' in window) {
            const recognition = new webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;

            elements.voiceInputBtn.addEventListener('click', function() {
                recognition.start();
                elements.voiceInputBtn.innerHTML = '<i class="fas fa-microphone-slash"></i>';
                showNotification("Listening... Speak now");
            });

            recognition.onresult = function(event) {
                const transcript = event.results[0][0].transcript;
                elements.taskInput.value = transcript;
                elements.voiceInputBtn.innerHTML = '<i class="fas fa-microphone"></i>';
                
                // Try to parse natural language
                parseNaturalLanguage(transcript);
            };

            recognition.onerror = function() {
                elements.voiceInputBtn.innerHTML = '<i class="fas fa-microphone"></i>';
                showNotification("Voice input failed. Try again.");
            };
        } else {
            elements.voiceInputBtn.style.display = 'none';
        }
    }

    // Natural language processing for task input
    function parseNaturalLanguage(text) {
        // Simple date parsing (would be more robust in real implementation)
        const dateKeywords = {
            'today': new Date(),
            'tomorrow': new Date(Date.now() + 86400000),
            'monday': getNextDay(1),
            'tuesday': getNextDay(2),
            'wednesday': getNextDay(3),
            'thursday': getNextDay(4),
            'friday': getNextDay(5),
            'saturday': getNextDay(6),
            'sunday': getNextDay(0)
        };

        let dueDate = null;
        let parsedText = text;

        // Check for time (simple pattern)
        const timeMatch = text.match(/(\d{1,2})(:\d{2})?\s?(am|pm)?/i);
        let time = '';
        if (timeMatch) {
            time = timeMatch[0];
            parsedText = parsedText.replace(time, '').trim();
        }

        // Check for dates
        for (const [keyword, date] of Object.entries(dateKeywords)) {
            if (text.toLowerCase().includes(keyword)) {
                dueDate = formatDateForInput(date);
                parsedText = parsedText.replace(new RegExp(keyword, 'i'), '').trim();
                break;
            }
        }

        // Update UI
        elements.taskInput.value = parsedText;
        
        // In a real app, we would set the due date picker value here
        // elements.dueDateInput.value = dueDate;
        
        if (time) {
            showNotification(`Recognized time: ${time}`);
        }
        if (dueDate) {
            showNotification(`Recognized date: ${dueDate}`);
        }
    }

    // Helper to get next occurrence of a day
    function getNextDay(dayIndex) {
        const date = new Date();
        date.setDate(date.getDate() + (dayIndex - date.getDay() + 7) % 7);
        return date;
    }

    // Format date for input field
    function formatDateForInput(date) {
        return date.toISOString().split('T')[0];
    }

    // Add a new task
    function addTask() {
        const text = elements.taskInput.value.trim();
        if (!text) return;

        const newTask = {
            id: Date.now(),
            text,
            completed: false,
            priority: parseInt(elements.prioritySelect.value),
            dueDate: null, // Would be set from date picker in real implementation
            createdAt: new Date().toISOString(),
            energyLevel: 'medium', // Would be set from UI in extended version
            timeEstimate: null, // Would be set from UI in extended version
            isHabit: false
        };

        // Simple auto-suggest (would be more sophisticated in real implementation)
        if (text.toLowerCase().includes('milk') && !state.tasks.some(t => t.text.toLowerCase().includes('bread'))) {
            setTimeout(() => {
                if (confirm('Do you also need to buy bread?')) {
                    const breadTask = {
                        ...newTask,
                        id: Date.now() + 1,
                        text: 'Buy bread'
                    };
                    state.tasks.unshift(breadTask);
                    saveTasks();
                    renderTasks();
                }
            }, 500);
        }

        state.tasks.unshift(newTask);
        elements.taskInput.value = '';
        saveTasks();
        renderTasks();
        showNotification('Task added!');
    }

    // Toggle task completion
    function toggleTaskComplete(taskId) {
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            
            // Update streak if this is a habit
            if (task.isHabit && task.completed) {
                updateHabitStreak(task);
            }
            
            saveTasks();
            renderTasks();
            updateStats();
            
            // Check if all tasks are completed
            if (task.completed && state.tasks.every(t => t.completed)) {
                showNotification('All tasks completed! Great job!', 'success');
            }
        }
    }

    // Update habit streak
    function updateHabitStreak(task) {
        const today = new Date().toDateString();
        const habit = state.habits.find(h => h.id === task.habitId);
        
        if (habit) {
            // Don't count multiple completions in one day
            if (!habit.completionDates.includes(today)) {
                habit.completionDates.push(today);
                habit.currentStreak = calculateCurrentStreak(habit.completionDates);
                saveHabits();
                renderHabits();
            }
        }
    }

    // Calculate current streak
    function calculateCurrentStreak(dates) {
        if (dates.length === 0) return 0;
        
        // Sort dates newest first
        const sortedDates = [...dates].sort((a, b) => new Date(b) - new Date(a));
        
        let streak = 0;
        let currentDate = new Date();
        
        // Check for consecutive days
        for (let i = 0; i < sortedDates.length; i++) {
            const date = new Date(sortedDates[i]);
            
            if (i === 0) {
                // First date must be today or yesterday to count
                const diff = Math.floor((currentDate - date) / (1000 * 60 * 60 * 24));
                if (diff > 1) break;
                streak = 1;
            } else {
                const prevDate = new Date(sortedDates[i - 1]);
                const diff = Math.floor((prevDate - date) / (1000 * 60 * 60 * 24));
                if (diff === 1) {
                    streak++;
                } else {
                    break;
                }
            }
        }
        
        return streak;
    }

    // Check and update daily streak
    function checkStreak() {
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        
        if (state.lastCompletionDate === today) {
            // Already completed today
            return;
        }
        
        if (state.lastCompletionDate === yesterday) {
            // Consecutive day
            state.currentStreak++;
        } else if (state.lastCompletionDate && state.lastCompletionDate !== today && state.lastCompletionDate !== yesterday) {
            // Broken streak
            state.currentStreak = 0;
        }
        
        localStorage.setItem('currentStreak', state.currentStreak);
        localStorage.setItem('lastCompletionDate', today);
        updateStats();
    }

    // Delete a task
    function deleteTask(taskId) {
        state.tasks = state.tasks.filter(t => t.id !== taskId);
        saveTasks();
        renderTasks();
        updateStats();
        showNotification('Task deleted');
    }

    // Edit a task
    function editTask(taskId, newText) {
        const task = state.tasks.find(t => t.id === taskId);
        if (task && newText) {
            task.text = newText;
            saveTasks();
            renderTasks();
            showNotification('Task updated');
        }
    }

    // Clear completed tasks
    function clearCompletedTasks() {
        if (confirm('Are you sure you want to clear all completed tasks?')) {
            state.tasks = state.tasks.filter(t => !t.completed);
            saveTasks();
            renderTasks();
            updateStats();
            showNotification('Completed tasks cleared');
        }
    }

    // Toggle focus mode
    function toggleFocusMode() {
        state.focusMode = !state.focusMode;
        document.body.classList.toggle('focus-mode', state.focusMode);
        
        if (state.focusMode) {
            // In a real app, we would select the current task to focus on
            showNotification('Focus mode activated');
            elements.focusModeBtn.innerHTML = '<i class="fas fa-eye-slash"></i> Exit Focus';
        } else {
            showNotification('Focus mode deactivated');
            elements.focusModeBtn.innerHTML = '<i class="fas fa-eye"></i> Focus';
        }
    }

    // Toggle pomodoro view
    function togglePomodoroView() {
        elements.pomodoroContainer.classList.toggle('hidden');
    }

    // Start pomodoro timer
    function startPomodoro() {
        if (state.pomodoroRunning) return;
        
        state.pomodoroRunning = true;
        state.pomodoroTimeLeft = 25 * 60; // 25 minutes
        
        elements.startPomodoro.innerHTML = '<i class="fas fa-pause"></i> Pause';
        elements.startPomodoro.removeEventListener('click', startPomodoro);
        elements.startPomodoro.addEventListener('click', pausePomodoro);
        
        state.pomodoroInterval = setInterval(updatePomodoroTimer, 1000);
        showNotification('Pomodoro started! Focus for 25 minutes');
    }

    // Pause pomodoro timer
    function pausePomodoro() {
        if (!state.pomodoroRunning) return;
        
        clearInterval(state.pomodoroInterval);
        state.pomodoroRunning = false;
        
        elements.startPomodoro.innerHTML = '<i class="fas fa-play"></i> Resume';
        elements.startPomodoro.removeEventListener('click', pausePomodoro);
        elements.startPomodoro.addEventListener('click', startPomodoro);
        
        showNotification('Pomodoro paused');
    }

    // Reset pomodoro timer
    function resetPomodoro() {
        clearInterval(state.pomodoroInterval);
        state.pomodoroRunning = false;
        state.pomodoroTimeLeft = 25 * 60;
        
        elements.startPomodoro.innerHTML = '<i class="fas fa-play"></i> Start';
        elements.startPomodoro.removeEventListener('click', pausePomodoro);
        elements.startPomodoro.addEventListener('click', startPomodoro);
        
        updatePomodoroDisplay();
        showNotification('Pomodoro reset');
    }

    // Update pomodoro timer display
    function updatePomodoroTimer() {
        state.pomodoroTimeLeft--;
        updatePomodoroDisplay();
        
        if (state.pomodoroTimeLeft <= 0) {
            clearInterval(state.pomodoroInterval);
            state.pomodoroRunning = false;
            showNotification('Pomodoro complete! Take a 5 minute break', 'success');
            
            // In a real app, we would start break timer here
        }
    }

    // Update pomodoro display
    function updatePomodoroDisplay() {
        const minutes = Math.floor(state.pomodoroTimeLeft / 60);
        const seconds = state.pomodoroTimeLeft % 60;
        document.querySelector('.timer').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    // Toggle theme
    function toggleTheme() {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        applyTheme();
        localStorage.setItem('theme', state.theme);
    }

    // Apply current theme
    function applyTheme() {
        document.documentElement.setAttribute('data-theme', state.theme);
        elements.themeSwitch.checked = state.theme === 'dark';
    }

    // Save tasks to localStorage
    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(state.tasks));
    }

    // Save habits to localStorage
    function saveHabits() {
        localStorage.setItem('habits', JSON.stringify(state.habits));
    }

    // Show notification
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        elements.notificationContainer.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Update stats display
    function updateStats() {
        elements.totalTasks.textContent = state.tasks.length;
        elements.completedTasks.textContent = state.tasks.filter(t => t.completed).length;
        elements.currentStreak.textContent = state.currentStreak;
    }

    // Render everything based on current view
    function renderAll() {
        switch (state.currentView) {
            case 'inbox':
            case 'today':
                elements.taskList.classList.remove('hidden');
                elements.matrixView.classList.add('hidden');
                elements.habitTracker.classList.add('hidden');
                renderTasks();
                break;
            case 'matrix':
                elements.taskList.classList.add('hidden');
                elements.matrixView.classList.remove('hidden');
                elements.habitTracker.classList.add('hidden');
                renderMatrixView();
                break;
            case 'habits':
                elements.taskList.classList.add('hidden');
                elements.matrixView.classList.add('hidden');
                elements.habitTracker.classList.remove('hidden');
                renderHabits();
                break;
        }
        
        updateStats();
    }

    // Render tasks list
    function renderTasks() {
        let filteredTasks = [...state.tasks];
        
        // Apply filter
        switch (state.currentFilter) {
            case 'active':
                filteredTasks = filteredTasks.filter(t => !t.completed);
                break;
            case 'completed':
                filteredTasks = filteredTasks.filter(t => t.completed);
                break;
        }
        
        // Apply sort
        switch (state.currentSort) {
            case 'priority':
                filteredTasks.sort((a, b) => b.priority - a.priority);
                break;
            case 'dueDate':
                filteredTasks.sort((a, b) => {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                });
                break;
            case 'energy':
                // In a real app, we would sort by energy level
                break;
        }
        
        // Render tasks
        elements.taskList.innerHTML = '';
        
        if (filteredTasks.length === 0) {
            elements.taskList.innerHTML = '<li class="empty-message">No tasks found</li>';
            return;
        }
        
        filteredTasks.forEach(task => {
            const taskItem = document.createElement('li');
            taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
            taskItem.dataset.id = task.id;
            
            const priorityClass = 
                task.priority === 3 ? 'priority-high' : 
                task.priority === 2 ? 'priority-medium' : 'priority-low';
            
            taskItem.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <div class="task-content">
                    <div class="task-text">${task.text}</div>
                    <div class="task-meta">
                        <span class="task-priority ${priorityClass}"></span>
                        ${task.priority === 3 ? 'High' : task.priority === 2 ? 'Medium' : 'Low'}
                        ${task.dueDate ? `<span><i class="far fa-calendar-alt"></i> ${formatDate(task.dueDate)}</span>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="edit-btn"><i class="far fa-edit"></i></button>
                    <button class="delete-btn"><i class="far fa-trash-alt"></i></button>
                </div>
            `;
            
            // Add event listeners
            const checkbox = taskItem.querySelector('.task-checkbox');
            const editBtn = taskItem.querySelector('.edit-btn');
            const deleteBtn = taskItem.querySelector('.delete-btn');
            
            checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
            editBtn.addEventListener('click', () => {
                const newText = prompt('Edit task:', task.text);
                if (newText !== null) editTask(task.id, newText.trim());
            });
            deleteBtn.addEventListener('click', () => deleteTask(task.id));
            
            elements.taskList.appendChild(taskItem);
        });
    }

    // Render Eisenhower matrix view
    function renderMatrixView() {
        const quadrants = {
            urgentImportant: document.getElementById('quadrant1'),
            notUrgentImportant: document.getElementById('quadrant2'),
            urgentNotImportant: document.getElementById('quadrant3'),
            notUrgentNotImportant: document.getElementById('quadrant4')
        };
        
        // Clear all quadrants
        Object.values(quadrants).forEach(q => q.innerHTML = '');
        
        // Categorize tasks (simplified - would be more robust in real app)
        state.tasks.forEach(task => {
            let quadrant;
            
            // Simple categorization based on priority and due date
            if (task.priority === 3) {
                quadrant = quadrants.urgentImportant;
            } else if (task.priority === 2) {
                quadrant = quadrants.notUrgentImportant;
            } else if (task.dueDate && new Date(task.dueDate) < new Date(Date.now() + 86400000 * 3)) {
                quadrant = quadrants.urgentNotImportant;
            } else {
                quadrant = quadrants.notUrgentNotImportant;
            }
            
            const taskElement = document.createElement('div');
            taskElement.className = 'matrix-task';
            taskElement.textContent = task.text;
            quadrant.appendChild(taskElement);
        });
    }

    // Render habits view
    function renderHabits() {
        elements.habitsContainer.innerHTML = '';
        
        if (state.habits.length === 0) {
            elements.habitsContainer.innerHTML = '<p>No habits yet. Add your first habit!</p>';
            return;
        }
        
        state.habits.forEach(habit => {
            const habitElement = document.createElement('div');
            habitElement.className = 'habit-item';
            habitElement.innerHTML = `
                <div class="habit-name">${habit.name}</div>
                <div class="habit-streak">${habit.currentStreak} day streak</div>
            `;
            elements.habitsContainer.appendChild(habitElement);
        });
        
        // Render habit calendar (simplified)
        renderHabitCalendar();
    }

    // Render habit calendar (simplified)
    function renderHabitCalendar() {
        elements.habitCalendar.innerHTML = '';
        
        // In a real app, this would show actual completion dates
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        
        for (let i = 1; i <= daysInMonth; i++) {
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            dayElement.textContent = i;
            
            // Randomly mark some days as completed for demo
            if (Math.random() > 0.7) {
                dayElement.classList.add('completed');
            }
            
            elements.habitCalendar.appendChild(dayElement);
        }
    }

    // Format date for display
    function formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    }

    // Initialize the app
    init();
});