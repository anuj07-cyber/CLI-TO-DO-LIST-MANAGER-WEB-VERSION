const STORAGE_KEY = "todo-website-tasks";

const taskForm = document.getElementById("taskForm");
const taskDescriptionInput = document.getElementById("taskDescription");
const taskCategoryInput = document.getElementById("taskCategory");
const taskDueDateInput = document.getElementById("taskDueDate");
const tasksList = document.getElementById("tasksList");
const clearCompletedButton = document.getElementById("clearCompletedButton");
const alertsContainer = document.getElementById("alertsContainer");
const searchInput = document.getElementById("searchInput");
const exportButton = document.getElementById("exportButton");
const importButton = document.getElementById("importButton");
const importInput = document.getElementById("importInput");
const totalTasksEl = document.getElementById("totalTasks");
const completedTasksEl = document.getElementById("completedTasks");
const pendingTasksEl = document.getElementById("pendingTasks");
const overdueTasksEl = document.getElementById("overdueTasks");

const addButton = document.getElementById("addButton");

let tasks = [];
let searchTerm = "";

function loadTasks() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        tasks = stored ? JSON.parse(stored) : [];
    } catch (error) {
        tasks = [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        // localStorage not available
    }
}

function formatDueDate(value) {
    if (!value) return "No due date";
    const date = new Date(value);
    return date.toLocaleString([], {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function getOverdueTasks() {
    const now = new Date();
    return tasks.filter(task => {
        if (task.completed || !task.dueTime) {
            return false;
        }
        return new Date(task.dueTime) < now;
    });
}

function renderStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const overdue = getOverdueTasks().length;

    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
    overdueTasksEl.textContent = overdue;
}

function renderAlerts() {
    const overdue = getOverdueTasks();
    if (!overdue.length) {
        alertsContainer.innerHTML = "";
        return;
    }

    const alertHTML = overdue.map(task => `<div class=\"alert-card\">Alert: Overdue: ${escapeHtml(task.description)}</div>`).join("");
    alertsContainer.innerHTML = alertHTML;
}

function renderTasks() {
    const filteredTasks = tasks.filter(task =>
        task.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.category && task.category.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (!filteredTasks.length) {
        tasksList.innerHTML = `
            <div class="task-card">
                <p>${searchTerm ? 'No tasks match your search.' : 'Your task list is empty. Add a task to get started.'}</p>
            </div>
        `;
        return;
    }

    tasksList.innerHTML = filteredTasks
        .map((task, index) => {
            const cardClass = task.completed ? "task-card completed" : "task-card";
            const statusLabel = task.completed ? "Completed" : "Pending";
            const categoryBadge = (task.category && task.category !== 'General') ? `<span class="category-badge">${escapeHtml(task.category)}</span>` : '';
            return `
                <div class="${cardClass}">
                    <div class="task-title">
                        <span>${escapeHtml(task.description)}</span>
                        ${categoryBadge}
                        <span>${statusLabel}</span>
                    </div>
                    <div class="task-meta">
                        <span>Due: ${formatDueDate(task.dueTime)}</span>
                        <span>Added: ${new Date(task.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div class="task-actions">
                        <button class="task-button complete" data-action="complete" data-index="${tasks.indexOf(task)}">Mark Complete</button>
                        <button class="task-button delete" data-action="delete" data-index="${tasks.indexOf(task)}">Delete</button>
                    </div>
                </div>
            `;
        })
        .join("");
}

function escapeHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#039;");
}

function addTask() {
    const description = taskDescriptionInput.value.trim();
    const category = taskCategoryInput.value || null;
    const dueTime = taskDueDateInput.value || null;
    if (!description) {
        taskDescriptionInput.focus();
        return;
    }

    tasks.push({
        description,
        category,
        dueTime,
        completed: false,
        createdAt: new Date().toISOString(),
    });

    saveTasks();
    renderTasks();
    renderAlerts();
    renderStats();
    searchTerm = "";
    searchInput.value = "";
    taskDescriptionInput.value = "";
    taskCategoryInput.value = "";
    taskDueDateInput.value = "";
    addButton.textContent = 'Task Added!';
    setTimeout(() => { addButton.textContent = 'Add Task'; }, 2000);
    taskDescriptionInput.focus();
}

function handleTaskAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const index = Number(button.dataset.index);
    const action = button.dataset.action;

    if (action === "complete") {
        tasks[index].completed = true;
    }
    if (action === "delete") {
        tasks.splice(index, 1);
    }

    saveTasks();
    renderTasks();
    renderAlerts();
    renderStats();
}

function exportTasks() {
    const dataStr = JSON.stringify(tasks, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tasks.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function importTasks(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedTasks = JSON.parse(e.target.result);
            if (Array.isArray(importedTasks)) {
                tasks = importedTasks;
                saveTasks();
                renderTasks();
                renderAlerts();
                renderStats();
            } else {
                alert('Invalid file format.');
            }
        } catch (error) {
            alert('Error reading file.');
        }
    };
    reader.readAsText(file);
    // Reset input
    event.target.value = '';
}

function handleSearch() {
    searchTerm = searchInput.value.trim();
    renderTasks();
}

function init() {
    if (!addButton) {
        console.error('addButton not found');
        return;
    }
    if (!tasksList) {
        console.error('tasksList not found');
        return;
    }
    if (!alertsContainer) {
        console.error('alertsContainer not found');
        return;
    }
    if (!totalTasksEl) {
        console.error('totalTasksEl not found');
        return;
    }
    if (!taskDescriptionInput) {
        console.error('taskDescriptionInput not found');
        return;
    }

    loadTasks();
    try {
        renderTasks();
    } catch (e) {
        console.error('renderTasks error:', e);
        return;
    }
    renderAlerts();
    renderStats();

    addButton.textContent = 'Ready';
    addButton.addEventListener("click", addTask);
    tasksList.addEventListener("click", handleTaskAction);
    clearCompletedButton.addEventListener("click", clearCompleted);
    searchInput.addEventListener("input", handleSearch);
    exportButton.addEventListener("click", exportTasks);
    importButton.addEventListener("click", () => importInput.click());
    importInput.addEventListener("change", importTasks);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
