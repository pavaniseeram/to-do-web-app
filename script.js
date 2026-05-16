/* =====================================================
   TaskFlow – To-Do Web App | script.js
   Features: Add / Edit / Delete / Complete tasks,
   Categories, Search, Date+Time, Local Storage
   ===================================================== */

'use strict';

// ─── STATE ────────────────────────────────────────────
let tasks = [];
let editingId = null;
let deleteTargetId = null;
let activeCategory = 'all';
let searchQuery = '';

// ─── DOM REFS ─────────────────────────────────────────
const greetingEl      = document.getElementById('greeting-text');
const totalCountEl    = document.getElementById('total-count');
const doneCountEl     = document.getElementById('done-count');
const pendingCountEl  = document.getElementById('pending-count');

const searchInput     = document.getElementById('search-input');
const searchClear     = document.getElementById('search-clear');

const categoryPills   = document.querySelectorAll('.pill');
const todayList       = document.getElementById('today-list');
const futureList      = document.getElementById('future-list');
const completedList   = document.getElementById('completed-list');
const todayBadge      = document.getElementById('today-badge');
const futureBadge     = document.getElementById('future-badge');
const completedBadge  = document.getElementById('completed-badge');
const todayEmpty      = document.getElementById('today-empty');
const futureEmpty     = document.getElementById('future-empty');
const completedEmpty  = document.getElementById('completed-empty');

const fabBtn          = document.getElementById('fab-btn');
const navItems        = document.querySelectorAll('.nav-item');

const modalOverlay    = document.getElementById('modal-overlay');
const modalClose      = document.getElementById('modal-close');
const modalTitle      = document.getElementById('modal-title');
const taskForm        = document.getElementById('task-form');
const taskTitleInput  = document.getElementById('task-title');
const taskDescInput   = document.getElementById('task-desc');
const taskDateInput   = document.getElementById('task-date');
const taskTimeInput   = document.getElementById('task-time');
const titleCount      = document.getElementById('title-count');
const submitLabel     = document.getElementById('submit-label');

const deleteOverlay   = document.getElementById('delete-overlay');
const deleteCancel    = document.getElementById('delete-cancel');
const deleteConfirmBtn= document.getElementById('delete-confirm');

const toastEl         = document.getElementById('toast');

// ─── INIT ─────────────────────────────────────────────
function init() {
  loadFromStorage();
  setGreeting();
  setDefaultDate();
  renderAll();
  bindEvents();
}

// ─── GREETING ─────────────────────────────────────────
function setGreeting() {
  const h = new Date().getHours();
  const msg = h < 12 ? 'Good Morning 👋'
            : h < 17 ? 'Good Afternoon 👋'
            : h < 21 ? 'Good Evening 👋'
            : 'Good Night 🌙';
  greetingEl.textContent = msg;
}

// ─── LOCAL STORAGE ────────────────────────────────────
function loadFromStorage() {
  try {
    const saved = localStorage.getItem('taskflow_tasks');
    tasks = saved ? JSON.parse(saved) : getSampleTasks();
  } catch { tasks = getSampleTasks(); }
}

function saveToStorage() {
  localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// ─── SAMPLE TASKS (first run) ─────────────────────────
function getSampleTasks() {
  const today = getTodayStr();
  return [
    { id: uid(), title: 'Review project proposal', desc: 'Check the latest draft and add comments.', category: 'work', priority: 'high', date: today, time: '10:00', completed: false, createdAt: Date.now() },
    { id: uid(), title: 'Buy groceries', desc: 'Milk, eggs, bread, fruits.', category: 'personal', priority: 'medium', date: today, time: '18:00', completed: false, createdAt: Date.now() - 100 },
    { id: uid(), title: 'Learn JavaScript closures', desc: '', category: 'personal', priority: 'low', date: futureDateStr(2), time: '', completed: false, createdAt: Date.now() - 200 },
    { id: uid(), title: 'Buy new headphones', desc: 'Check deals on Amazon.', category: 'wishlist', priority: 'low', date: futureDateStr(5), time: '', completed: false, createdAt: Date.now() - 300 },
    { id: uid(), title: 'Morning workout', desc: '30 min cardio + stretching.', category: 'personal', priority: 'medium', date: today, time: '07:00', completed: true, createdAt: Date.now() - 400 },
  ];
}

// ─── HELPERS ──────────────────────────────────────────
function uid() { return '_' + Math.random().toString(36).slice(2, 10); }

function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

function futureDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function setDefaultDate() {
  taskDateInput.value = getTodayStr();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate()+1);
  if (d.getTime() === today.getTime())    return 'Today';
  if (d.getTime() === tomorrow.getTime()) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12  = h % 12 || 12;
  return `${h12}:${String(m).padStart(2,'0')} ${ampm}`;
}

// ─── FILTER TASKS ─────────────────────────────────────
function getFiltered() {
  return tasks.filter(t => {
    const matchCat = activeCategory === 'all' || t.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchSearch = !q || t.title.toLowerCase().includes(q) || (t.desc && t.desc.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });
}

// ─── RENDER ALL ───────────────────────────────────────
function renderAll() {
  updateStats();
  renderLists();
}

function updateStats() {
  const total   = tasks.length;
  const done    = tasks.filter(t => t.completed).length;
  const pending = total - done;
  totalCountEl.textContent   = total;
  doneCountEl.textContent    = done;
  pendingCountEl.textContent = pending;
}

function renderLists() {
  const filtered = getFiltered();
  const todayStr = getTodayStr();

  const todayTasks     = filtered.filter(t => !t.completed && t.date === todayStr);
  const futureTasks    = filtered.filter(t => !t.completed && (!t.date || t.date > todayStr));
  const completedTasks = filtered.filter(t =>  t.completed);

  renderSection(todayList,     todayTasks,     todayEmpty,     todayBadge);
  renderSection(futureList,    futureTasks,    futureEmpty,    futureBadge);
  renderSection(completedList, completedTasks, completedEmpty, completedBadge);
}

function renderSection(listEl, taskArr, emptyEl, badgeEl) {
  // Remove existing cards only (keep the empty-state element)
  listEl.querySelectorAll('.task-card').forEach(c => c.remove());
  badgeEl.textContent = taskArr.length;

  if (taskArr.length === 0) {
    emptyEl.style.display = 'block';
    return;
  }
  emptyEl.style.display = 'none';
  taskArr.forEach(t => listEl.appendChild(createCard(t)));
}

function createCard(task) {
  const card = document.createElement('div');
  card.className = `task-card${task.completed ? ' completed-card' : ''}`;
  card.dataset.id = task.id;

  const dateStr = task.date ? `📅 ${formatDate(task.date)}` : '';
  const timeStr = task.time ? `🕐 ${formatTime(task.time)}` : '';
  const dtPart  = (dateStr || timeStr)
    ? `<span class="task-datetime">${[dateStr, timeStr].filter(Boolean).join('  ')}</span>`
    : '';

  card.innerHTML = `
    <div class="task-check ${task.completed ? 'checked' : ''}" data-id="${task.id}" title="Toggle complete" role="button" tabindex="0" aria-label="Mark task complete"></div>
    <div class="task-body">
      <div class="task-top">
        <span class="task-title">${escHtml(task.title)}</span>
        <div class="task-actions">
          <button class="task-action-btn edit" data-id="${task.id}" title="Edit task" aria-label="Edit task">✏️</button>
          <button class="task-action-btn del"  data-id="${task.id}" title="Delete task" aria-label="Delete task">🗑️</button>
        </div>
      </div>
      ${task.desc ? `<p class="task-desc">${escHtml(task.desc)}</p>` : ''}
      <div class="task-meta">
        <span class="task-cat ${task.category}">${catLabel(task.category)}</span>
        <span class="task-priority ${task.priority}">${capitalize(task.priority)}</span>
        ${dtPart}
      </div>
    </div>`;

  return card;
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function catLabel(c) { return c==='work'?'💼 Work': c==='personal'?'🏠 Personal':'⭐ Wishlist'; }
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// ─── BIND EVENTS ──────────────────────────────────────
function bindEvents() {

  // FAB + nav-add open modal
  fabBtn.addEventListener('click', openAddModal);
  document.getElementById('nav-add').addEventListener('click', openAddModal);

  // Modal close
  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

  // Form submit
  taskForm.addEventListener('submit', handleFormSubmit);

  // Title char count
  taskTitleInput.addEventListener('input', () => {
    titleCount.textContent = `${taskTitleInput.value.length}/100`;
  });

  // Search
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    searchClear.classList.toggle('visible', searchQuery.length > 0);
    renderLists();
  });
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClear.classList.remove('visible');
    renderLists();
    searchInput.focus();
  });

  // Category pills
  categoryPills.forEach(pill => {
    pill.addEventListener('click', () => {
      activeCategory = pill.dataset.category;
      categoryPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderLists();
    });
  });

  // Bottom nav
  navItems.forEach(item => {
    item.addEventListener('click', () => handleNav(item.dataset.view, item));
  });

  // Task list delegation (check, edit, delete)
  [todayList, futureList, completedList].forEach(list => {
    list.addEventListener('click', handleListClick);
    list.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('task-check')) {
        e.preventDefault();
        toggleComplete(e.target.dataset.id);
      }
    });
  });

  // Delete confirm modal
  deleteCancel.addEventListener('click', closeDeleteModal);
  deleteConfirmBtn.addEventListener('click', confirmDelete);
  deleteOverlay.addEventListener('click', e => { if (e.target === deleteOverlay) closeDeleteModal(); });
}

// ─── LIST CLICK DELEGATION ────────────────────────────
function handleListClick(e) {
  const checkEl = e.target.closest('.task-check');
  const editEl  = e.target.closest('.task-action-btn.edit');
  const delEl   = e.target.closest('.task-action-btn.del');

  if (checkEl) toggleComplete(checkEl.dataset.id);
  else if (editEl) openEditModal(editEl.dataset.id);
  else if (delEl)  openDeleteModal(delEl.dataset.id);
}

// ─── TOGGLE COMPLETE ──────────────────────────────────
function toggleComplete(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveToStorage();
  renderAll();
  showToast(t.completed ? '✅ Task completed!' : '↩️ Marked as pending', t.completed ? 'success' : 'info');
}

// ─── OPEN / CLOSE MODAL ───────────────────────────────
function openAddModal() {
  editingId = null;
  modalTitle.textContent = 'New Task';
  submitLabel.textContent = 'Add Task';
  taskForm.reset();
  setDefaultDate();
  document.querySelector('input[name="category"][value="personal"]').checked = true;
  document.querySelector('input[name="priority"][value="medium"]').checked   = true;
  titleCount.textContent = '0/100';
  openModal();
}

function openEditModal(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  editingId = id;
  modalTitle.textContent  = 'Edit Task';
  submitLabel.textContent = 'Save Changes';
  taskTitleInput.value    = t.title;
  taskDescInput.value     = t.desc || '';
  taskDateInput.value     = t.date || '';
  taskTimeInput.value     = t.time || '';
  titleCount.textContent  = `${t.title.length}/100`;

  const catRadio = document.querySelector(`input[name="category"][value="${t.category}"]`);
  if (catRadio) catRadio.checked = true;
  const prioRadio = document.querySelector(`input[name="priority"][value="${t.priority}"]`);
  if (prioRadio) prioRadio.checked = true;

  openModal();
}

function openModal() {
  modalOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => taskTitleInput.focus(), 350);
}

function closeModal() {
  modalOverlay.classList.remove('open');
  document.body.style.overflow = '';
  editingId = null;
}

// ─── FORM SUBMIT ──────────────────────────────────────
function handleFormSubmit(e) {
  e.preventDefault();
  const title = taskTitleInput.value.trim();
  if (!title) {
    taskTitleInput.classList.add('shake');
    setTimeout(() => taskTitleInput.classList.remove('shake'), 400);
    showToast('⚠️ Please enter a task title', 'error');
    return;
  }

  const category = document.querySelector('input[name="category"]:checked')?.value || 'personal';
  const priority  = document.querySelector('input[name="priority"]:checked')?.value  || 'medium';

  if (editingId) {
    const t = tasks.find(t => t.id === editingId);
    if (t) {
      t.title    = title;
      t.desc     = taskDescInput.value.trim();
      t.category = category;
      t.priority = priority;
      t.date     = taskDateInput.value;
      t.time     = taskTimeInput.value;
    }
    showToast('✏️ Task updated!', 'info');
  } else {
    tasks.unshift({
      id: uid(), title,
      desc:     taskDescInput.value.trim(),
      category, priority,
      date:     taskDateInput.value,
      time:     taskTimeInput.value,
      completed: false,
      createdAt: Date.now()
    });
    showToast('🎉 Task added!', 'success');
  }

  saveToStorage();
  closeModal();
  renderAll();
}

// ─── DELETE MODAL ─────────────────────────────────────
function openDeleteModal(id) {
  deleteTargetId = id;
  deleteOverlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
  deleteOverlay.classList.remove('open');
  document.body.style.overflow = '';
  deleteTargetId = null;
}

function confirmDelete() {
  if (!deleteTargetId) return;
  tasks = tasks.filter(t => t.id !== deleteTargetId);
  saveToStorage();
  closeDeleteModal();
  renderAll();
  showToast('🗑️ Task deleted', 'error');
}

// ─── BOTTOM NAV ───────────────────────────────────────
function handleNav(view, clickedItem) {
  navItems.forEach(n => n.classList.remove('active'));
  clickedItem.classList.add('active');

  if (view === 'add') {
    openAddModal();
    // re-activate prev nav item
    clickedItem.classList.remove('active');
    document.getElementById('nav-home').classList.add('active');
    return;
  }

  const sections = {
    home:   document.getElementById('today-section'),
    today:  document.getElementById('today-section'),
    done:   document.getElementById('completed-section'),
    search: document.querySelector('.search-wrapper')
  };

  const target = sections[view];
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (view === 'search') {
    setTimeout(() => searchInput.focus(), 400);
  }
}

// ─── TOAST ────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = '') {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.className   = `toast ${type} show`;
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

// ─── SHAKE ANIMATION (CSS injection) ──────────────────
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%,100%{ transform:translateX(0); }
    20%{ transform:translateX(-6px); }
    40%{ transform:translateX(6px); }
    60%{ transform:translateX(-4px); }
    80%{ transform:translateX(4px); }
  }
  .shake { animation: shake 0.35s ease; border-color: var(--red-400) !important; }
`;
document.head.appendChild(shakeStyle);

// ─── START ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
