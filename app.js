/* Week 02 - Smart Study & Task Dashboard (functional)
   ES6+ | DOM events | arrays map/filter | CRUD | localStorage
   fetch/HTTP via a SECURE PROXY (never an API key in frontend code) */
'use strict';

/* Change only the proxy URL if your instructor gives you a different endpoint. Never paste an API key here. */
const AI_PROXY_URL = '/api/ai/chat';

/* DOM hooks */
const $ = (selector) => document.querySelector(selector);
const form = $('#task-form');
const nameInput = $('#task-name');
const dueInput = $('#due-date');
const priorityInput = $('#priority');
const submitBtn = $('#submit-btn');
const formHeading = $('#form-heading');
const cancelEditBtn = $('#cancel-edit');
const taskList = $('#task-list');
const emptyState = $('#empty-state');
const searchInput = $('#search-input');
const priorityFilter = $('#priority-filter');
const notesBox = $('#study-notes');
const notesStatus = $('#notes-status');

/* State + localStorage */
const TASKS_KEY = 'sst_tasks_v2';
const NOTES_KEY = 'sst_notes_v2';

const seedTasks = () => ([
  { id: crypto.randomUUID(), title: 'Read ES6+ concepts', due: '2026-12-30', priority: 'Medium', done: true },
  { id: crypto.randomUUID(), title: 'Build CRUD for tasks', due: '2026-12-31', priority: 'High', done: false },
  { id: crypto.randomUUID(), title: 'Integrate AI (summary/quiz/plan)', due: '2026-12-31', priority: 'Medium', done: false },
  { id: crypto.randomUUID(), title: 'Deploy to GitHub Pages', due: '2026-12-31', priority: 'Low', done: true },
]);

function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return seedTasks();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

let tasks = loadTasks();
let editingId = null;
let statusFilter = 'all';
let aiMode = 'summary';

function saveTasks() {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

/* Filtering: status + priority + search */
function visibleTasks() {
  const query = searchInput.value.trim().toLowerCase();
  return tasks.filter((task) => {
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'completed' ? task.done : !task.done);
    const matchesPriority = priorityFilter.value === 'all' || task.priority === priorityFilter.value;
    const matchesSearch = !query || task.title.toLowerCase().includes(query);
    return matchesStatus && matchesPriority && matchesSearch;
  });
}

const priorityBadge = { High: 'b-high', Medium: 'b-med', Low: 'b-low' };

/* Render tasks safely with createElement and textContent */
function renderTasks() {
  const list = visibleTasks();
  taskList.innerHTML = '';

  list.forEach((task) => {
    const item = document.createElement('li');
    item.className = 'task' + (task.done ? ' done' : '');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label', `Mark "${task.title}" ${task.done ? 'pending' : 'completed'}`);
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const body = document.createElement('div');
    body.className = 't';
    const title = document.createElement('b');
    title.textContent = task.title;
    const meta = document.createElement('small');
    meta.textContent = `📅 Due: ${task.due || '—'}`;
    body.append(title, meta);

    const badge = document.createElement('span');
    badge.className = 'badge ' + (task.done ? 'b-done' : (priorityBadge[task.priority] || 'b-med'));
    badge.textContent = task.done ? 'Completed' : task.priority;

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn';
    editBtn.textContent = '✏️';
    editBtn.setAttribute('aria-label', `Edit ${task.title}`);
    editBtn.addEventListener('click', () => startEdit(task.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'icon-btn';
    deleteBtn.textContent = '🗑️';
    deleteBtn.setAttribute('aria-label', `Delete ${task.title}`);
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    item.append(checkbox, body, badge, editBtn, deleteBtn);
    taskList.appendChild(item);
  });

  emptyState.hidden = list.length !== 0;
  renderProgress();
}

/* Progress donut + priority bars */
function renderProgress() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.done).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  $('#task-count').textContent = total;
  $('#count-all').textContent = total;
  $('#count-pending').textContent = total - completed;
  $('#count-completed').textContent = completed;
  $('#legend-completed').textContent = completed;
  $('#legend-pending').textContent = total - completed;
  $('#legend-total').textContent = total;
  $('#progress-percent').textContent = `${percent}%`;
  $('#progress-text').textContent = `${completed} of ${total} tasks completed`;
  $('#progress-donut').style.background = `conic-gradient(#16a34a 0% ${percent}%, #dbeafe ${percent}% 100%)`;

  const pending = tasks.filter((task) => !task.done);
  const countByPriority = (priority) => pending.filter((task) => task.priority === priority).length;
  const max = Math.max(1, countByPriority('High'), countByPriority('Medium'), countByPriority('Low'));
  for (const priority of ['High', 'Medium', 'Low']) {
    const count = countByPriority(priority);
    $(`#num-${priority.toLowerCase()}`).textContent = count;
    $(`#bar-${priority.toLowerCase()}`).style.width = `${(count / max) * 100}%`;
  }
}

/* CRUD handlers */
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const task = {
    id: editingId ?? crypto.randomUUID(),
    title: nameInput.value.trim(),
    due: dueInput.value,
    priority: priorityInput.value,
    done: tasks.find((item) => item.id === editingId)?.done ?? false,
  };
  if (!task.title || !task.due) return;

  tasks = editingId
    ? tasks.map((item) => (item.id === editingId ? task : item))
    : [task, ...tasks];

  saveTasks();
  resetForm();
  renderTasks();
});

function toggleTask(id) {
  tasks = tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task);
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (task && confirm(`Delete "${task.title}"?`)) {
    tasks = tasks.filter((item) => item.id !== id);
    saveTasks();
    renderTasks();
  }
}

function startEdit(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  editingId = id;
  nameInput.value = task.title;
  dueInput.value = task.due;
  priorityInput.value = task.priority;
  formHeading.textContent = 'Edit Task';
  submitBtn.textContent = 'Save Changes';
  cancelEditBtn.hidden = false;
  nameInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  priorityInput.value = 'Medium';
  formHeading.textContent = 'Add New Task';
  submitBtn.textContent = 'Add Task';
  cancelEditBtn.hidden = true;
}
cancelEditBtn.addEventListener('click', resetForm);

/* Filters */
document.querySelectorAll('.tabs .tab[data-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tabs .tab[data-filter]').forEach((tab) => tab.classList.remove('active'));
    button.classList.add('active');
    statusFilter = button.dataset.filter;
    renderTasks();
  });
});
priorityFilter.addEventListener('change', renderTasks);
searchInput.addEventListener('input', renderTasks);

/* Notes: save / clear / restore */
function loadNotes() {
  notesBox.value = localStorage.getItem(NOTES_KEY) || '';
}
$('#save-notes').addEventListener('click', () => {
  localStorage.setItem(NOTES_KEY, notesBox.value);
  notesStatus.textContent = '✅ Notes saved (localStorage)';
});
$('#clear-notes').addEventListener('click', () => {
  notesBox.value = '';
  localStorage.removeItem(NOTES_KEY);
  notesStatus.textContent = 'Notes cleared. Type and Save Notes to store them again.';
});

/* AI assistant via secure proxy, with clearly labelled demo fallback */
const modePrompts = {
  summary: (notes, ask) => ask || `Create a short summary of my notes:\n${notes}`,
  quiz: (notes, ask) => ask || `Create 3 quiz questions from my notes:\n${notes}`,
  'study-plan': (notes, ask) => ask || `Create a simple study plan from my notes:\n${notes}`,
};
const modeTitles = { summary: '✨ Summary', quiz: '❓ Quiz', 'study-plan': '🗓️ Study Plan' };
document.querySelectorAll('.ai-tabs .tab').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.ai-tabs .tab').forEach((tab) => tab.classList.remove('active'));
    button.classList.add('active');
    aiMode = button.dataset.mode;
    $('#ai-output-title').textContent = modeTitles[aiMode];
  });
});

function demoFallback(notes) {
  const clean = notes.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Add some study notes first, then press Generate again.';
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (aiMode === 'quiz') {
    const first = sentences[0] || clean;
    return `Demo fallback (no proxy configured): turn your first note into a question — "What does this describe: ${first.slice(0, 120)}${first.length > 120 ? '…' : ''}"`;
  }
  if (aiMode === 'study-plan') {
    return 'Demo fallback (no proxy configured):\n1) Read your notes once.\n2) Say the key ideas aloud.\n3) Write one practice question.\n4) Revisit tomorrow.';
  }
  return `Demo fallback (no proxy configured): ${sentences.slice(0, 3).join(' ')}`;
}

const aiOutput = $('#ai-output');
const aiStatus = $('#ai-status');
const generateBtn = $('#ai-generate');
generateBtn.addEventListener('click', async () => {
  const notes = notesBox.value.trim();
  const prompt = modePrompts[aiMode](notes, $('#ai-input').value.trim());
  generateBtn.disabled = true;
  aiStatus.textContent = '⏳ Generating via secure AI proxy…';
  aiOutput.textContent = 'Please wait…';

  try {
    const response = await fetch(AI_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: aiMode, prompt, notes }),
    });
    if (!response.ok) throw new Error(`Proxy returned ${response.status}`);
    const data = await response.json();
    aiOutput.textContent = data.reply || data.output || 'The proxy responded, but with no text.';
    aiStatus.textContent = '✅ Generated via secure AI proxy';
  } catch (error) {
    aiOutput.textContent = demoFallback(notes);
    aiStatus.textContent = 'Demo fallback — proxy not reachable from this page';
    console.warn('AI proxy unavailable, using demo fallback:', error.message);
  } finally {
    generateBtn.disabled = false;
  }
});

/* Init */
loadNotes();
renderTasks();
