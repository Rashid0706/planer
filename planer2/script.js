// ==================== ДАННЫЕ И ХРАНЕНИЕ ====================
let currentDate = new Date();
let tasks = JSON.parse(localStorage.getItem("plannerTasks")) || {};
let goals = JSON.parse(localStorage.getItem("plannerGoals")) || [];
let currentUser = localStorage.getItem("plannerUser") || "Гость";
let currentModalDateKey = null;

function saveData() {
  localStorage.setItem("plannerTasks", JSON.stringify(tasks));
  localStorage.setItem("plannerGoals", JSON.stringify(goals));
}

function getDateKey(date) {
  return date.toISOString().split("T")[0];
}

function updateUserUI() {
  document.getElementById("username-display").textContent = currentUser;
}

function setActiveNav(view) {
  document.querySelectorAll("#nav-menu a").forEach((link) => {
    link.classList.toggle("active", link.getAttribute("data-view") === view);
  });
}

// ==================== АВАТАР ПРОФИЛЯ ====================
function triggerFileUpload() {
  document.getElementById("avatar-upload").click();
}

function uploadAvatar(input) {
  const file = input.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Можно загружать только изображения");
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement("canvas");
      const MAX_SIZE = 300;

      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > MAX_SIZE) {
          height *= MAX_SIZE / width;
          width = MAX_SIZE;
        }
      } else {
        if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);

      const compressedData = canvas.toDataURL("image/jpeg", 0.8);

      localStorage.setItem("plannerAvatar", compressedData);

      const avatarDiv = document.getElementById("avatar");
      avatarDiv.style.backgroundImage = `url(${compressedData})`;
      avatarDiv.style.backgroundSize = "cover";
      avatarDiv.style.backgroundPosition = "center";
      avatarDiv.innerHTML = "";
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function resetAvatar() {
  if (confirm("Удалить фото профиля?")) {
    localStorage.removeItem("plannerAvatar");
    const avatarDiv = document.getElementById("avatar");
    avatarDiv.style.backgroundImage = "";
    avatarDiv.innerHTML = "👤";
  }
}

function loadSavedAvatar() {
  const savedAvatar = localStorage.getItem("plannerAvatar");
  const avatarDiv = document.getElementById("avatar");

  if (savedAvatar) {
    avatarDiv.style.backgroundImage = `url(${savedAvatar})`;
    avatarDiv.style.backgroundSize = "cover";
    avatarDiv.style.backgroundPosition = "center";
    avatarDiv.innerHTML = "";
  }
}

// ==================== КАЛЕНДАРЬ ====================
function renderCalendar() {
  const grid = document.getElementById("calendar-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  weekdays.forEach((d) => {
    const el = document.createElement("div");
    el.className = "weekday";
    el.textContent = d;
    grid.appendChild(el);
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "Январь",
    "Февраль",
    "Март",
    "Апрель",
    "Май",
    "Июнь",
    "Июль",
    "Август",
    "Сентябрь",
    "Октябрь",
    "Ноябрь",
    "Декабрь",
  ];
  document.getElementById("month-year").textContent =
    `${monthNames[month]} ${year}`;
  document.getElementById("current-period").textContent =
    `${monthNames[month]} ${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDay = firstDay === 0 ? 6 : firstDay - 1;
  const prevDays = new Date(year, month, 0).getDate();

  for (let i = startDay - 1; i >= 0; i--) {
    grid.appendChild(createDayElement(prevDays - i, month - 1, year, true));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    grid.appendChild(createDayElement(day, month, year, false));
  }

  const remaining = 42 - grid.children.length;
  for (let day = 1; day <= remaining; day++) {
    grid.appendChild(createDayElement(day, month + 1, year, true));
  }
}

function createDayElement(day, month, year, isOther) {
  const date = new Date(year, month, day);
  const dateKey = getDateKey(date);
  const dayEl = document.createElement("div");
  dayEl.className = `day ${isOther ? "other-month" : ""}`;

  const today = new Date();
  if (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  ) {
    dayEl.classList.add("today");
  }

  const count = (tasks[dateKey] || []).length;
  const taskWord = getTaskWord(count);
  dayEl.innerHTML = `
    <div class="day-number">${day}</div>
    <div class="tasks-preview">${count} ${taskWord}</div>
  `;
  dayEl.onclick = () => openDayModal(date);
  return dayEl;
}

function getTaskWord(count) {
  if (count === 0) return "задач";
  if (count % 10 === 1 && count % 100 !== 11) return "задача";
  if (
    count % 10 >= 2 &&
    count % 10 <= 4 &&
    (count % 100 < 10 || count % 100 >= 20)
  )
    return "задачи";
  return "задач";
}

function prevPeriod() {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
}

function nextPeriod() {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
}

function goToToday() {
  currentDate = new Date();
  renderCalendar();
  switchView("calendar");
}

// ==================== МОДАЛЬНОЕ ОКНО ДНЯ ====================
function openDayModal(date) {
  currentModalDateKey = getDateKey(date);
  const modal = document.getElementById("day-modal");
  document.getElementById("modal-date").textContent = date.toLocaleDateString(
    "ru-RU",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    },
  );
  renderModalTasks(currentModalDateKey);
  modal.style.display = "flex";
  document.getElementById("modal-task-input").focus();
}

function closeModal() {
  document.getElementById("day-modal").style.display = "none";
  currentModalDateKey = null;
}

function renderModalTasks(dateKey) {
  const container = document.getElementById("modal-tasks");
  container.innerHTML = "";
  const dayTasks = tasks[dateKey] || [];

  if (dayTasks.length === 0) {
    container.innerHTML =
      '<p style="color:#94a3b8; text-align:center; padding:20px;">Нет задач</p>';
    return;
  }

  dayTasks.forEach((task, i) => {
    const li = document.createElement("li");
    li.className = "task-item";
    li.innerHTML = `
      <input type="checkbox" ${task.done ? "checked" : ""} onchange="toggleTask('${dateKey}', ${i})">
      <span class="task-text ${task.done ? "done" : ""}" style="flex:1">${escapeHtml(task.text)}</span>
      <button class="delete-btn" onclick="deleteTask('${dateKey}', ${i})">✕</button>
    `;
    container.appendChild(li);
  });
}

function addTaskFromModal() {
  const text = document.getElementById("modal-task-input").value.trim();
  if (!text || !currentModalDateKey) return;

  if (!tasks[currentModalDateKey]) tasks[currentModalDateKey] = [];
  tasks[currentModalDateKey].push({ text, done: false });

  saveData();
  renderModalTasks(currentModalDateKey);
  renderCalendar();
  renderDayView();
  document.getElementById("modal-task-input").value = "";
}

function toggleTask(dateKey, index) {
  tasks[dateKey][index].done = !tasks[dateKey][index].done;
  saveData();
  renderModalTasks(dateKey);
  renderCalendar();
  renderDayView();
}

function deleteTask(dateKey, index) {
  tasks[dateKey].splice(index, 1);
  if (tasks[dateKey].length === 0) delete tasks[dateKey];
  saveData();
  renderModalTasks(dateKey);
  renderCalendar();
  renderDayView();
}

// ==================== ВИД "СЕГОДНЯ" ====================
function renderDayView() {
  const todayKey = getDateKey(new Date());
  document.getElementById("today-full-date").textContent =
    new Date().toLocaleDateString("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const container = document.getElementById("today-tasks-full");
  container.innerHTML = "";
  const dayTasks = tasks[todayKey] || [];

  if (dayTasks.length === 0) {
    container.innerHTML =
      '<p style="color:#64748b; text-align:center; padding:30px;">На сегодня задач нет 🎉</p>';
    return;
  }

  dayTasks.forEach((task, i) => {
    const li = document.createElement("li");
    li.className = "task-item";
    li.innerHTML = `
      <input type="checkbox" ${task.done ? "checked" : ""} onchange="toggleTodayTask(${i})">
      <span class="task-text ${task.done ? "done" : ""}" style="flex:1">${escapeHtml(task.text)}</span>
      <button class="delete-btn" onclick="deleteTodayTask(${i})">✕</button>
    `;
    container.appendChild(li);
  });
}

function addQuickTask() {
  const text = document.getElementById("quick-task").value.trim();
  if (!text) return;
  const todayKey = getDateKey(new Date());
  if (!tasks[todayKey]) tasks[todayKey] = [];
  tasks[todayKey].push({ text, done: false });
  saveData();
  renderDayView();
  renderCalendar();
  document.getElementById("quick-task").value = "";
}

function toggleTodayTask(index) {
  const todayKey = getDateKey(new Date());
  tasks[todayKey][index].done = !tasks[todayKey][index].done;
  saveData();
  renderDayView();
  renderCalendar();
}

function deleteTodayTask(index) {
  const todayKey = getDateKey(new Date());
  tasks[todayKey].splice(index, 1);
  if (tasks[todayKey].length === 0) delete tasks[todayKey];
  saveData();
  renderDayView();
  renderCalendar();
}

// ==================== ЦЕЛИ ====================
function renderGoals() {
  const container = document.getElementById("goals-list");
  container.innerHTML = "";

  if (goals.length === 0) {
    container.innerHTML =
      '<p style="color:#64748b; text-align:center; padding:40px;">Пока нет долгосрочных целей</p>';
    return;
  }

  goals.forEach((goal, index) => {
    const li = document.createElement("li");
    li.className = "goal-item";
    const deadline = new Date(goal.deadline);
    const isExpired = deadline < new Date() && !goal.done;
    li.innerHTML = `
      <input type="checkbox" ${goal.done ? "checked" : ""} onchange="toggleGoal(${index})">
      <div style="flex:1">
        <span class="goal-text ${goal.done ? "done" : ""} ${isExpired ? "expired" : ""}">${escapeHtml(goal.title)}</span>
        <div class="goal-deadline" style="color:${isExpired ? "#ef4444" : "#64748b"}">
          📅 ${deadline.toLocaleDateString("ru-RU")}
          ${isExpired ? " ⚠️ Просрочена" : ""}
        </div>
      </div>
      <button class="delete-btn" onclick="deleteGoal(${index})">✕</button>
    `;
    container.appendChild(li);
  });
}

function showAddGoalModal() {
  document.getElementById("goal-modal").style.display = "flex";
  document.getElementById("goal-title").focus();
}

function closeGoalModal() {
  document.getElementById("goal-modal").style.display = "none";
  document.getElementById("goal-title").value = "";
  document.getElementById("goal-deadline").value = "";
}

function addNewGoal() {
  const title = document.getElementById("goal-title").value.trim();
  const deadline = document.getElementById("goal-deadline").value;
  if (!title || !deadline) return alert("Заполните название и дедлайн");

  goals.push({ title, deadline, done: false });
  saveData();
  renderGoals();
  closeGoalModal();
}

function toggleGoal(index) {
  goals[index].done = !goals[index].done;
  saveData();
  renderGoals();
}

function deleteGoal(index) {
  goals.splice(index, 1);
  saveData();
  renderGoals();
}

// ==================== ВСЕ ЗАДАЧИ ====================
function showAllTasksView() {
  switchView("all");
  const container = document.getElementById("all-tasks-list");
  container.innerHTML = "";

  const sortedDates = Object.keys(tasks).sort().reverse();

  if (sortedDates.length === 0) {
    container.innerHTML =
      '<p style="text-align:center; color:#64748b; padding:60px;">Пока нет задач</p>';
    return;
  }

  sortedDates.forEach((dateKey) => {
    const date = new Date(dateKey);
    const group = document.createElement("div");
    group.style.marginBottom = "24px";
    group.style.borderBottom = "1px solid #e2e8f0";
    group.style.paddingBottom = "16px";

    const completedCount = tasks[dateKey].filter((t) => t.done).length;
    const totalCount = tasks[dateKey].length;

    group.innerHTML = `
      <h4 style="margin-bottom: 12px; color: #1e2937;">
        ${date.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        <span style="font-size: 12px; color: #64748b; font-weight: normal; margin-left: 8px;">
          (${completedCount}/${totalCount})
        </span>
      </h4>
    `;

    const ul = document.createElement("ul");
    ul.className = "task-list";

    tasks[dateKey].forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item";
      li.innerHTML = `
        <input type="checkbox" ${task.done ? "checked" : ""} disabled>
        <span class="task-text ${task.done ? "done" : ""}">${escapeHtml(task.text)}</span>
      `;
      ul.appendChild(li);
    });

    group.appendChild(ul);
    container.appendChild(group);
  });
}

// ==================== НАВИГАЦИЯ ====================
function switchView(view) {
  document.getElementById("calendar-view").style.display =
    view === "calendar" ? "block" : "none";
  document.getElementById("day-view").style.display =
    view === "day" ? "block" : "none";
  document.getElementById("goals-view").style.display =
    view === "goals" ? "block" : "none";
  document.getElementById("all-tasks-view").style.display =
    view === "all" ? "block" : "none";

  const titles = {
    calendar: "Календарь",
    day: "Сегодня",
    goals: "Долгосрочные цели",
    all: "Все задачи",
  };
  document.getElementById("page-title").textContent = titles[view] || "Планер";

  setActiveNav(view);

  if (view === "day") renderDayView();
  if (view === "goals") renderGoals();
}

// ==================== ЛОГИН ====================
function showLoginModal() {
  document.getElementById("login-modal").style.display = "flex";
  document.getElementById("login-username").focus();
}

function loginUser() {
  const name = document.getElementById("login-username").value.trim();
  if (name) {
    currentUser = name;
    localStorage.setItem("plannerUser", name);
    updateUserUI();
  }
  document.getElementById("login-modal").style.display = "none";
  document.getElementById("login-username").value = "";
}

// ==================== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ====================
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setupEnterHandlers() {
  const modalInput = document.getElementById("modal-task-input");
  if (modalInput) {
    modalInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addTaskFromModal();
    });
  }

  const quickTaskInput = document.getElementById("quick-task");
  if (quickTaskInput) {
    quickTaskInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addQuickTask();
    });
  }

  const loginInput = document.getElementById("login-username");
  if (loginInput) {
    loginInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") loginUser();
    });
  }

  const goalTitleInput = document.getElementById("goal-title");
  if (goalTitleInput) {
    goalTitleInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") addNewGoal();
    });
  }
}

// Закрытие модалок по клику вне области
window.onclick = function (event) {
  const dayModal = document.getElementById("day-modal");
  const goalModal = document.getElementById("goal-modal");
  const loginModal = document.getElementById("login-modal");

  if (event.target === dayModal) {
    dayModal.style.display = "none";
    currentModalDateKey = null;
  }
  if (event.target === goalModal) {
    goalModal.style.display = "none";
  }
  if (event.target === loginModal) {
    loginModal.style.display = "none";
  }
};

// ==================== ИНИЦИАЛИЗАЦИЯ ====================
function init() {
  updateUserUI();
  loadSavedAvatar();
  renderCalendar();
  renderGoals();
  setupEnterHandlers();
  setActiveNav("calendar");

  const todayKey = getDateKey(new Date());
  if (!tasks[todayKey] || tasks[todayKey].length === 0) {
    tasks[todayKey] = [
      { text: "Выпить 2 литра воды 💧", done: false },
      { text: "Проверить планы на неделю 📋", done: false },
    ];
    saveData();
  }
}

// Запуск после загрузки страницы
document.addEventListener("DOMContentLoaded", init);
