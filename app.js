const ERA_KEY = "epochometer-era";
const TODO_KEY = "epochometer-todos";
const BOOKMARKS_KEY = "epochometer-bookmarks";

const modules = [
  {
    id: "calculator",
    icon: "🧮",
    title: "Калькулятор",
    description: "Быстрые вычисления с историей выражений.",
  },
  {
    id: "todo",
    icon: "✅",
    title: "To-do list",
    description: "Список задач с фильтрами и сохранением в localStorage.",
  },
  {
    id: "weather",
    icon: "⛅",
    title: "Погода по городам",
    description: "Поиск текущей погоды в разных городах через открытое API.",
  },
  {
    id: "bookmarks",
    icon: "🔖",
    title: "Менеджер закладок",
    description: "Ссылки с тегами и поиском по названию, URL и тегам.",
  },
  {
    id: "textbox",
    icon: "📝",
    title: "Text-box",
    description: "Текстовое поле с подсчетом символов, слов и строк.",
  },
  {
    id: "timer",
    icon: "⏱",
    title: "Таймер",
    description: "Обратный отсчет с управлением старт/пауза/сброс.",
  },
  {
    id: "paint",
    icon: "🎨",
    title: "Paint",
    description: "Рисование на canvas: цвет, толщина кисти, очистка и экспорт PNG.",
  },
  {
    id: "password",
    icon: "🔐",
    title: "Генератор паролей",
    description: "Генерация паролей с оценкой стойкости.",
  },
  {
    id: "converter",
    icon: "📏",
    title: "Конвертор единиц",
    description: "см-м-км, с-мин-ч, м/с-км/ч.",
  },
  {
    id: "random",
    icon: "🎲",
    title: "Случайные числа",
    description: "Генерация случайных чисел по диапазону и количеству.",
  },
];

const CONVERTER_CONFIG = {
  length: {
    label: "Длина",
    hint: "см -> м -> км",
    units: [
      { id: "cm", label: "см", factor: 0.01 },
      { id: "m", label: "м", factor: 1 },
      { id: "km", label: "км", factor: 1000 },
    ],
  },
  time: {
    label: "Время",
    hint: "с -> мин -> ч",
    units: [
      { id: "s", label: "с", factor: 1 },
      { id: "min", label: "мин", factor: 60 },
      { id: "h", label: "ч", factor: 3600 },
    ],
  },
  speed: {
    label: "Скорость",
    hint: "м/с -> км/ч",
    units: [
      { id: "mps", label: "м/с", factor: 1 },
      { id: "kmh", label: "км/ч", factor: 1 / 3.6 },
    ],
  },
};

const state = {
  era: localStorage.getItem(ERA_KEY) === "new" ? "new" : "old",
  route: getRouteFromHash(location.hash),
  todos: readJSON(TODO_KEY, []),
  bookmarks: readJSON(BOOKMARKS_KEY, []),
};

const runtime = {
  calculator: {
    expression: "",
    history: [],
  },
  todo: {
    filter: "all",
    query: "",
  },
  weather: {
    cards: [],
    status: "Введите город и нажмите \"Найти\".",
  },
  bookmarks: {
    query: "",
  },
  textBox: {
    value: "",
    status: "",
  },
  timer: {
    totalSeconds: 5 * 60,
    remainingSeconds: 5 * 60,
    running: false,
    intervalId: null,
    status: "Готов к запуску.",
  },
  paint: {
    color: "#2f7ad9",
    size: 6,
    snapshot: null,
    status: "Зажмите кнопку мыши и рисуйте.",
  },
  password: {
    length: 14,
    lower: true,
    upper: true,
    digits: true,
    symbols: true,
    value: "",
    status: "",
  },
  converter: {
    category: "length",
    value: "100",
    from: "cm",
    to: "m",
  },
  random: {
    min: 1,
    max: 100,
    count: 5,
    unique: false,
    last: [],
    status: "",
  },
};

const HTML_ESCAPE = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const pageRoot = document.getElementById("pageRoot");
const navRoot = document.getElementById("navigation");
const eraToggle = document.getElementById("eraToggle");

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE[char]);
}

function getRouteFromHash(hash) {
  const route = hash.replace(/^#\/?/, "");
  return modules.some((module) => module.id === route) ? route : modules[0].id;
}

function getActiveModule() {
  return modules.find((module) => module.id === state.route) || modules[0];
}

function getConverterUnit(category, unitId) {
  const config = CONVERTER_CONFIG[category];
  return config.units.find((unit) => unit.id === unitId) || config.units[0];
}

function toTimeString(date) {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return "0";
  }

  const rounded = Math.round(value * 1_000_000) / 1_000_000;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }

  return rounded.toString();
}

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (safe % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function randomIntInclusive(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function saveTodos() {
  writeJSON(TODO_KEY, state.todos);
}

function saveBookmarks() {
  writeJSON(BOOKMARKS_KEY, state.bookmarks);
}

function applyEra() {
  document.body.classList.remove("era-old", "era-new");
  document.body.classList.add(`era-${state.era}`);
  eraToggle.checked = state.era === "new";
}

function renderNavigation() {
  navRoot.innerHTML = modules
    .map(
      (module) => `
        <a class="nav-item ${module.id === state.route ? "active" : ""}" href="#/${module.id}">
          <span class="nav-icon">${module.icon}</span>
          <span>${module.title}</span>
        </a>
      `
    )
    .join("");
}

function renderModuleContent(moduleId) {
  switch (moduleId) {
    case "calculator":
      return renderCalculator();
    case "todo":
      return renderTodo();
    case "weather":
      return renderWeather();
    case "bookmarks":
      return renderBookmarks();
    case "textbox":
      return renderTextBox();
    case "timer":
      return renderTimer();
    case "paint":
      return renderPaint();
    case "password":
      return renderPassword();
    case "converter":
      return renderConverter();
    case "random":
      return renderRandom();
    default:
      return "<p>Модуль не найден.</p>";
  }
}

function renderPage() {
  const module = getActiveModule();
  pageRoot.innerHTML = `
    <section class="screen">
      <div class="screen-head">
        <div>
          <h2>${module.title}</h2>
          <p>${module.description}</p>
        </div>
        <span class="era-badge">${state.era === "old" ? "Старая тема" : "Новая тема"}</span>
      </div>
      <div class="tool-root">
        ${renderModuleContent(module.id)}
      </div>
    </section>
  `;
  initModule(module.id);
}

function renderApp() {
  applyEra();
  renderNavigation();
  renderPage();
}

function syncHash() {
  const expected = `#/${state.route}`;
  if (location.hash !== expected) {
    location.hash = `/${state.route}`;
  }
}

function renderCalculator() {
  const keys = [
    "C",
    "DEL",
    "(",
    ")",
    "7",
    "8",
    "9",
    "/",
    "4",
    "5",
    "6",
    "*",
    "1",
    "2",
    "3",
    "-",
    "0",
    ".",
    "%",
    "+",
    "=",
  ];

  return `
    <div class="tool-grid tool-grid-2">
      <section class="module-card">
        <div id="calcDisplay" class="calc-display">${escapeHtml(runtime.calculator.expression || "0")}</div>
        <div class="calc-keys">
          ${keys
            .map(
              (key) => `
                <button type="button" class="btn calc-key ${key === "=" ? "calc-key-eq" : ""}" data-key="${key}">
                  ${key}
                </button>
              `
            )
            .join("")}
        </div>
      </section>

      <section class="module-card">
        <h3>История</h3>
        <ul id="calcHistory" class="simple-list"></ul>
        <p class="meta-line">Поддерживаются операции: + - * / % и скобки.</p>
      </section>
    </div>
  `;
}

function renderTodo() {
  return `
    <section class="module-card">
      <form id="todoForm" class="control-row">
        <input id="todoInput" class="input" type="text" placeholder="Новая задача" maxlength="180" />
        <button class="btn" type="submit">Добавить</button>
        <button id="todoClearDone" class="btn btn-ghost" type="button">Удалить выполненные</button>
      </form>

      <div class="control-row">
        <input
          id="todoSearch"
          class="input"
          type="text"
          placeholder="Поиск задачи"
          value="${escapeHtml(runtime.todo.query)}"
        />
        <select id="todoFilter" class="input input-select">
          <option value="all" ${runtime.todo.filter === "all" ? "selected" : ""}>Все</option>
          <option value="active" ${runtime.todo.filter === "active" ? "selected" : ""}>Активные</option>
          <option value="done" ${runtime.todo.filter === "done" ? "selected" : ""}>Выполненные</option>
        </select>
      </div>

      <ul id="todoList" class="todo-list"></ul>
      <p id="todoMeta" class="meta-line"></p>
    </section>
  `;
}

function renderWeather() {
  return `
    <section class="module-card">
      <form id="weatherForm" class="control-row">
        <input id="weatherCity" class="input" type="text" placeholder="Введите город" />
        <button class="btn" type="submit">Найти</button>
      </form>
      <p id="weatherStatus" class="meta-line">${escapeHtml(runtime.weather.status)}</p>
      <div id="weatherList" class="cards-grid"></div>
    </section>
  `;
}

function renderBookmarks() {
  return `
    <section class="module-card">
      <form id="bookmarkForm" class="bookmark-form">
        <input id="bookmarkTitle" class="input" type="text" placeholder="Название" maxlength="120" required />
        <input id="bookmarkUrl" class="input" type="text" placeholder="URL (например, github.com)" required />
        <input id="bookmarkTags" class="input" type="text" placeholder="Теги через запятую" maxlength="150" />
        <button class="btn" type="submit">Сохранить</button>
      </form>

      <div class="control-row">
        <input
          id="bookmarkSearch"
          class="input"
          type="text"
          placeholder="Поиск по названию, URL или тегам"
          value="${escapeHtml(runtime.bookmarks.query)}"
        />
      </div>

      <div id="bookmarkStatus" class="meta-line"></div>
      <div id="bookmarkList" class="cards-grid"></div>
    </section>
  `;
}

function renderTextBox() {
  return `
    <section class="module-card">
      <textarea id="textBoxInput" class="text-box" rows="12" placeholder="Введите текст...">${escapeHtml(
        runtime.textBox.value
      )}</textarea>
      <div class="control-row">
        <button id="textUpper" class="btn btn-ghost" type="button">ВЕРХНИЙ РЕГИСТР</button>
        <button id="textLower" class="btn btn-ghost" type="button">нижний регистр</button>
        <button id="textTrim" class="btn btn-ghost" type="button">Очистить пробелы</button>
        <button id="textCopy" class="btn" type="button">Копировать</button>
        <button id="textClear" class="btn btn-danger" type="button">Очистить</button>
      </div>
      <div class="stats-grid" id="textStats"></div>
      <p id="textStatus" class="meta-line">${escapeHtml(runtime.textBox.status)}</p>
    </section>
  `;
}

function renderTimer() {
  const minutes = Math.floor(runtime.timer.totalSeconds / 60);
  const seconds = runtime.timer.totalSeconds % 60;

  return `
    <section class="module-card">
      <div id="timerDisplay" class="timer-display">${formatTime(runtime.timer.remainingSeconds)}</div>

      <div class="control-row">
        <label class="field-inline">
          Минуты
          <input id="timerMinutes" class="input" type="number" min="0" max="999" value="${minutes}" />
        </label>
        <label class="field-inline">
          Секунды
          <input id="timerSeconds" class="input" type="number" min="0" max="59" value="${seconds}" />
        </label>
        <button id="timerSet" class="btn btn-ghost" type="button">Установить</button>
      </div>

      <div class="control-row">
        <button id="timerStart" class="btn" type="button">Старт</button>
        <button id="timerPause" class="btn btn-ghost" type="button">Пауза</button>
        <button id="timerReset" class="btn btn-danger" type="button">Сброс</button>
      </div>

      <p id="timerStatus" class="meta-line">${escapeHtml(runtime.timer.status)}</p>
    </section>
  `;
}

function renderPaint() {
  return `
    <section class="module-card">
      <div class="control-row">
        <label class="field-inline">
          Цвет
          <input id="paintColor" type="color" value="${escapeHtml(runtime.paint.color)}" />
        </label>
        <label class="field-inline">
          Кисть
          <input id="paintSize" type="range" min="1" max="40" value="${runtime.paint.size}" />
          <span id="paintSizeValue">${runtime.paint.size}px</span>
        </label>
        <button id="paintClear" class="btn btn-danger" type="button">Очистить</button>
        <button id="paintDownload" class="btn" type="button">Скачать PNG</button>
      </div>

      <canvas id="paintCanvas" class="paint-canvas" width="1000" height="560"></canvas>
      <p id="paintStatus" class="meta-line">${escapeHtml(runtime.paint.status)}</p>
    </section>
  `;
}

function renderPassword() {
  return `
    <section class="module-card">
      <div class="control-row">
        <label class="field-inline field-range">
          Длина
          <input id="pwLength" type="range" min="6" max="64" value="${runtime.password.length}" />
          <span id="pwLengthValue">${runtime.password.length}</span>
        </label>
      </div>

      <div class="control-row">
        <label class="check-inline"><input id="pwLower" type="checkbox" ${
          runtime.password.lower ? "checked" : ""
        } /> a-z</label>
        <label class="check-inline"><input id="pwUpper" type="checkbox" ${
          runtime.password.upper ? "checked" : ""
        } /> A-Z</label>
        <label class="check-inline"><input id="pwDigits" type="checkbox" ${
          runtime.password.digits ? "checked" : ""
        } /> 0-9</label>
        <label class="check-inline"><input id="pwSymbols" type="checkbox" ${
          runtime.password.symbols ? "checked" : ""
        } /> !@#$</label>
      </div>

      <div class="control-row">
        <button id="pwGenerate" class="btn" type="button">Сгенерировать</button>
        <button id="pwCopy" class="btn btn-ghost" type="button">Копировать</button>
      </div>

      <input id="pwOutput" class="input" type="text" readonly value="${escapeHtml(runtime.password.value)}" />

      <div class="strength-track">
        <div id="pwStrengthBar" class="strength-bar"></div>
      </div>
      <p id="pwStrengthText" class="meta-line"></p>
      <p id="pwStatus" class="meta-line">${escapeHtml(runtime.password.status)}</p>
    </section>
  `;
}

function renderConverterUnitOptions(category, selectedId) {
  return CONVERTER_CONFIG[category].units
    .map((unit) => `<option value="${unit.id}" ${selectedId === unit.id ? "selected" : ""}>${unit.label}</option>`)
    .join("");
}

function renderConverterCategoryOptions(selectedId) {
  return Object.entries(CONVERTER_CONFIG)
    .map(
      ([id, config]) =>
        `<option value="${id}" ${selectedId === id ? "selected" : ""}>${config.label}</option>`
    )
    .join("");
}

function renderConverter() {
  const category = runtime.converter.category;
  const hint = CONVERTER_CONFIG[category].hint;

  return `
    <section class="module-card">
      <div class="control-row">
        <label class="field-inline">
          Тип
          <select id="converterCategory" class="input input-select">${renderConverterCategoryOptions(category)}</select>
        </label>
      </div>

      <div class="converter-grid">
        <label class="field-inline">
          Значение
          <input id="converterValue" class="input" type="number" step="any" value="${escapeHtml(runtime.converter.value)}" />
        </label>

        <label class="field-inline">
          Из
          <select id="converterFrom" class="input input-select">${renderConverterUnitOptions(
            category,
            runtime.converter.from
          )}</select>
        </label>

        <label class="field-inline">
          В
          <select id="converterTo" class="input input-select">${renderConverterUnitOptions(category, runtime.converter.to)}</select>
        </label>
      </div>

      <div id="converterResult" class="result-box"></div>
      <p id="converterHint" class="meta-line">Поддержка: ${hint}</p>
    </section>
  `;
}

function renderRandom() {
  return `
    <section class="module-card">
      <div class="random-grid">
        <label class="field-inline">
          Min
          <input id="randomMin" class="input" type="number" value="${runtime.random.min}" />
        </label>
        <label class="field-inline">
          Max
          <input id="randomMax" class="input" type="number" value="${runtime.random.max}" />
        </label>
        <label class="field-inline">
          Кол-во
          <input id="randomCount" class="input" type="number" min="1" max="200" value="${runtime.random.count}" />
        </label>
        <label class="check-inline random-check">
          <input id="randomUnique" type="checkbox" ${runtime.random.unique ? "checked" : ""} />
          Без повторов
        </label>
      </div>

      <div class="control-row">
        <button id="randomGenerate" class="btn" type="button">Сгенерировать</button>
      </div>

      <p id="randomStatus" class="meta-line">${escapeHtml(runtime.random.status)}</p>
      <div id="randomOutput" class="chips chips-output"></div>
      <p id="randomStats" class="meta-line"></p>
    </section>
  `;
}

function initModule(moduleId) {
  switch (moduleId) {
    case "calculator":
      initCalculator();
      break;
    case "todo":
      initTodo();
      break;
    case "weather":
      initWeather();
      break;
    case "bookmarks":
      initBookmarks();
      break;
    case "textbox":
      initTextBox();
      break;
    case "timer":
      initTimer();
      break;
    case "paint":
      initPaint();
      break;
    case "password":
      initPassword();
      break;
    case "converter":
      initConverter();
      break;
    case "random":
      initRandom();
      break;
    default:
      break;
  }
}

function renderCalculatorState() {
  const display = document.getElementById("calcDisplay");
  if (display) {
    display.textContent = runtime.calculator.expression || "0";
  }

  const history = document.getElementById("calcHistory");
  if (!history) {
    return;
  }

  if (!runtime.calculator.history.length) {
    history.innerHTML = '<li class="placeholder">Пока пусто</li>';
    return;
  }

  history.innerHTML = runtime.calculator.history
    .map((item) => `<li class="history-item">${escapeHtml(item)}</li>`)
    .join("");
}

function evaluateExpression(expression) {
  const value = expression.trim();
  if (!value) {
    throw new Error("Введите выражение");
  }

  if (!/^[0-9+\-*/().%\s]+$/.test(value)) {
    throw new Error("Недопустимые символы");
  }

  const result = Function(`"use strict"; return (${value});`)();
  if (!Number.isFinite(result)) {
    throw new Error("Невозможно вычислить");
  }

  return formatNumber(result);
}

function initCalculator() {
  renderCalculatorState();

  const keysRoot = document.querySelector(".calc-keys");
  if (!keysRoot) {
    return;
  }

  keysRoot.addEventListener("click", (event) => {
    const button = event.target.closest("[data-key]");
    if (!button) {
      return;
    }

    const key = button.dataset.key;

    if (key === "C") {
      runtime.calculator.expression = "";
      renderCalculatorState();
      return;
    }

    if (key === "DEL") {
      runtime.calculator.expression = runtime.calculator.expression.slice(0, -1);
      renderCalculatorState();
      return;
    }

    if (key === "=") {
      try {
        const expression = runtime.calculator.expression;
        const result = evaluateExpression(expression);
        runtime.calculator.history.unshift(`${expression} = ${result}`);
        runtime.calculator.history = runtime.calculator.history.slice(0, 12);
        runtime.calculator.expression = result;
      } catch (error) {
        runtime.calculator.expression = "Ошибка";
      }
      renderCalculatorState();
      return;
    }

    if (runtime.calculator.expression === "Ошибка") {
      runtime.calculator.expression = "";
    }

    runtime.calculator.expression += key;
    renderCalculatorState();
  });
}

function getFilteredTodos() {
  const query = runtime.todo.query.trim().toLowerCase();

  return state.todos.filter((todo) => {
    const passesFilter =
      runtime.todo.filter === "all" ||
      (runtime.todo.filter === "active" && !todo.done) ||
      (runtime.todo.filter === "done" && todo.done);

    const passesQuery = !query || todo.text.toLowerCase().includes(query);
    return passesFilter && passesQuery;
  });
}

function renderTodoList() {
  const list = document.getElementById("todoList");
  const meta = document.getElementById("todoMeta");

  if (!list || !meta) {
    return;
  }

  const filtered = getFilteredTodos();

  if (!filtered.length) {
    list.innerHTML = '<li class="placeholder">Задач не найдено</li>';
  } else {
    list.innerHTML = filtered
      .map(
        (todo) => `
          <li class="todo-item ${todo.done ? "done" : ""}">
            <label class="todo-main">
              <input type="checkbox" data-action="toggle" data-id="${todo.id}" ${todo.done ? "checked" : ""} />
              <span>${escapeHtml(todo.text)}</span>
            </label>
            <button class="btn btn-ghost" type="button" data-action="delete" data-id="${todo.id}">Удалить</button>
          </li>
        `
      )
      .join("");
  }

  const doneCount = state.todos.filter((todo) => todo.done).length;
  meta.textContent = `Всего: ${state.todos.length} | Выполнено: ${doneCount}`;
}

function initTodo() {
  renderTodoList();

  const form = document.getElementById("todoForm");
  const input = document.getElementById("todoInput");
  const search = document.getElementById("todoSearch");
  const filter = document.getElementById("todoFilter");
  const list = document.getElementById("todoList");
  const clearDone = document.getElementById("todoClearDone");

  if (!form || !input || !search || !filter || !list || !clearDone) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {
      return;
    }

    state.todos.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      text,
      done: false,
    });

    input.value = "";
    saveTodos();
    renderTodoList();
  });

  search.addEventListener("input", () => {
    runtime.todo.query = search.value;
    renderTodoList();
  });

  filter.addEventListener("change", () => {
    runtime.todo.filter = filter.value;
    renderTodoList();
  });

  list.addEventListener("change", (event) => {
    const checkbox = event.target.closest('input[data-action="toggle"]');
    if (!checkbox) {
      return;
    }

    const id = Number(checkbox.dataset.id);
    const todo = state.todos.find((item) => item.id === id);
    if (!todo) {
      return;
    }

    todo.done = checkbox.checked;
    saveTodos();
    renderTodoList();
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest('button[data-action="delete"]');
    if (!button) {
      return;
    }

    const id = Number(button.dataset.id);
    state.todos = state.todos.filter((todo) => todo.id !== id);
    saveTodos();
    renderTodoList();
  });

  clearDone.addEventListener("click", () => {
    state.todos = state.todos.filter((todo) => !todo.done);
    saveTodos();
    renderTodoList();
  });
}

function describeWeatherCode(code) {
  const map = {
    0: "Ясно",
    1: "Преимущественно ясно",
    2: "Переменная облачность",
    3: "Пасмурно",
    45: "Туман",
    48: "Изморозь",
    51: "Легкая морось",
    53: "Морось",
    55: "Сильная морось",
    56: "Ледяная морось",
    57: "Сильная ледяная морось",
    61: "Небольшой дождь",
    63: "Дождь",
    65: "Сильный дождь",
    66: "Ледяной дождь",
    67: "Сильный ледяной дождь",
    71: "Снег",
    73: "Снегопад",
    75: "Сильный снег",
    77: "Снежные зерна",
    80: "Ливень",
    81: "Ливень",
    82: "Сильный ливень",
    85: "Снегопад",
    86: "Сильный снегопад",
    95: "Гроза",
    96: "Гроза с градом",
    99: "Сильная гроза с градом",
  };

  return map[code] || "Нет данных";
}

function setWeatherStatus(text, isError = false) {
  runtime.weather.status = text;
  const status = document.getElementById("weatherStatus");
  if (!status) {
    return;
  }
  status.textContent = text;
  status.classList.toggle("error", isError);
}

function renderWeatherCards() {
  const list = document.getElementById("weatherList");
  if (!list) {
    return;
  }

  if (!runtime.weather.cards.length) {
    list.innerHTML = '<p class="placeholder">Пока нет результатов</p>';
    return;
  }

  list.innerHTML = runtime.weather.cards
    .map(
      (card) => `
        <article class="mini-card">
          <div class="mini-head">
            <strong>${escapeHtml(card.city)}</strong>
            <button class="btn btn-ghost" type="button" data-weather-remove="${card.id}">Удалить</button>
          </div>
          <div class="weather-temp">${Math.round(card.temperature)}°C</div>
          <p>${escapeHtml(card.description)}</p>
          <div class="chips">
            <span class="chip">Влажность: ${card.humidity}%</span>
            <span class="chip">Ветер: ${Math.round(card.wind)} км/ч</span>
          </div>
          <p class="meta-line">Обновлено: ${escapeHtml(card.updated)}</p>
        </article>
      `
    )
    .join("");
}

async function fetchWeather(cityName) {
  const geoResponse = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=ru&format=json`
  );

  if (!geoResponse.ok) {
    throw new Error("Ошибка геокодирования");
  }

  const geoData = await geoResponse.json();
  const place = geoData.results && geoData.results[0];

  if (!place) {
    throw new Error("Город не найден");
  }

  const weatherResponse = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`
  );

  if (!weatherResponse.ok) {
    throw new Error("Ошибка получения погоды");
  }

  const weatherData = await weatherResponse.json();
  const current = weatherData.current;

  if (!current) {
    throw new Error("Нет текущих данных погоды");
  }

  const id = `${place.latitude.toFixed(3)}:${place.longitude.toFixed(3)}`;
  return {
    id,
    city: `${place.name}${place.country ? `, ${place.country}` : ""}`,
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    wind: current.wind_speed_10m,
    description: describeWeatherCode(current.weather_code),
    updated: toTimeString(new Date()),
  };
}

function initWeather() {
  renderWeatherCards();
  setWeatherStatus(runtime.weather.status);

  const form = document.getElementById("weatherForm");
  const cityInput = document.getElementById("weatherCity");
  const list = document.getElementById("weatherList");

  if (!form || !cityInput || !list) {
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const city = cityInput.value.trim();

    if (!city) {
      setWeatherStatus("Введите название города", true);
      return;
    }

    setWeatherStatus("Загрузка...");

    try {
      const card = await fetchWeather(city);
      runtime.weather.cards = [card, ...runtime.weather.cards.filter((item) => item.id !== card.id)].slice(0, 8);
      renderWeatherCards();
      setWeatherStatus(`Готово: ${card.city}`);
      cityInput.value = "";
    } catch (error) {
      setWeatherStatus(error.message || "Ошибка запроса", true);
    }
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-weather-remove]");
    if (!button) {
      return;
    }

    const id = button.dataset.weatherRemove;
    runtime.weather.cards = runtime.weather.cards.filter((card) => card.id !== id);
    renderWeatherCards();
  });
}

function normalizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Допустимы только http/https ссылки");
  }

  return parsed.toString();
}

function parseTags(rawTags) {
  return rawTags
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
    .filter((tag, index, array) => array.indexOf(tag) === index)
    .slice(0, 12);
}

function setBookmarkStatus(text, isError = false) {
  const status = document.getElementById("bookmarkStatus");
  if (!status) {
    return;
  }

  status.textContent = text;
  status.classList.toggle("error", isError);
}

function renderBookmarkList() {
  const list = document.getElementById("bookmarkList");
  if (!list) {
    return;
  }

  const query = runtime.bookmarks.query.trim().toLowerCase();

  const filtered = state.bookmarks.filter((bookmark) => {
    if (!query) {
      return true;
    }

    const tagString = bookmark.tags.join(" ");
    return (
      bookmark.title.toLowerCase().includes(query) ||
      bookmark.url.toLowerCase().includes(query) ||
      tagString.includes(query)
    );
  });

  if (!filtered.length) {
    list.innerHTML = '<p class="placeholder">Закладок не найдено</p>';
    return;
  }

  list.innerHTML = filtered
    .map(
      (bookmark) => `
        <article class="mini-card">
          <div class="mini-head">
            <a href="${escapeHtml(bookmark.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
              bookmark.title
            )}</a>
            <button class="btn btn-ghost" type="button" data-bookmark-remove="${bookmark.id}">Удалить</button>
          </div>
          <p class="meta-line">${escapeHtml(bookmark.url)}</p>
          <div class="chips">
            ${bookmark.tags.length ? bookmark.tags.map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join("") : "<span class=\"placeholder\">Без тегов</span>"}
          </div>
        </article>
      `
    )
    .join("");
}

function initBookmarks() {
  renderBookmarkList();

  const form = document.getElementById("bookmarkForm");
  const search = document.getElementById("bookmarkSearch");
  const list = document.getElementById("bookmarkList");

  if (!form || !search || !list) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const titleInput = document.getElementById("bookmarkTitle");
    const urlInput = document.getElementById("bookmarkUrl");
    const tagsInput = document.getElementById("bookmarkTags");

    if (!titleInput || !urlInput || !tagsInput) {
      return;
    }

    const title = titleInput.value.trim();
    const rawUrl = urlInput.value.trim();

    if (!title || !rawUrl) {
      setBookmarkStatus("Заполните название и URL", true);
      return;
    }

    try {
      const normalizedUrl = normalizeUrl(rawUrl);
      const tags = parseTags(tagsInput.value);

      state.bookmarks.unshift({
        id: Date.now() + Math.floor(Math.random() * 1000),
        title,
        url: normalizedUrl,
        tags,
      });

      state.bookmarks = state.bookmarks.slice(0, 200);
      saveBookmarks();

      titleInput.value = "";
      urlInput.value = "";
      tagsInput.value = "";

      setBookmarkStatus("Ссылка сохранена");
      renderBookmarkList();
    } catch (error) {
      setBookmarkStatus(error.message || "Некорректная ссылка", true);
    }
  });

  search.addEventListener("input", () => {
    runtime.bookmarks.query = search.value;
    renderBookmarkList();
  });

  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-bookmark-remove]");
    if (!button) {
      return;
    }

    const id = Number(button.dataset.bookmarkRemove);
    state.bookmarks = state.bookmarks.filter((bookmark) => bookmark.id !== id);
    saveBookmarks();
    renderBookmarkList();
  });
}

function calcTextStats(text) {
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, "").length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text ? text.split("\n").length : 0;

  return { chars, charsNoSpaces, words, lines };
}

function renderTextStats() {
  const target = document.getElementById("textStats");
  const status = document.getElementById("textStatus");

  if (!target || !status) {
    return;
  }

  const stats = calcTextStats(runtime.textBox.value);

  target.innerHTML = `
    <div class="stat-card"><strong>Символы</strong><span>${stats.chars}</span></div>
    <div class="stat-card"><strong>Без пробелов</strong><span>${stats.charsNoSpaces}</span></div>
    <div class="stat-card"><strong>Слова</strong><span>${stats.words}</span></div>
    <div class="stat-card"><strong>Строки</strong><span>${stats.lines}</span></div>
  `;

  status.textContent = runtime.textBox.status;
}

async function copyText(text) {
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    return false;
  }

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function initTextBox() {
  const textarea = document.getElementById("textBoxInput");
  const upperButton = document.getElementById("textUpper");
  const lowerButton = document.getElementById("textLower");
  const trimButton = document.getElementById("textTrim");
  const copyButton = document.getElementById("textCopy");
  const clearButton = document.getElementById("textClear");

  if (!textarea || !upperButton || !lowerButton || !trimButton || !copyButton || !clearButton) {
    return;
  }

  textarea.addEventListener("input", () => {
    runtime.textBox.value = textarea.value;
    runtime.textBox.status = "";
    renderTextStats();
  });

  upperButton.addEventListener("click", () => {
    runtime.textBox.value = textarea.value.toUpperCase();
    textarea.value = runtime.textBox.value;
    runtime.textBox.status = "Преобразовано в верхний регистр";
    renderTextStats();
  });

  lowerButton.addEventListener("click", () => {
    runtime.textBox.value = textarea.value.toLowerCase();
    textarea.value = runtime.textBox.value;
    runtime.textBox.status = "Преобразовано в нижний регистр";
    renderTextStats();
  });

  trimButton.addEventListener("click", () => {
    runtime.textBox.value = textarea.value
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    textarea.value = runtime.textBox.value;
    runtime.textBox.status = "Лишние пробелы удалены";
    renderTextStats();
  });

  copyButton.addEventListener("click", async () => {
    const ok = await copyText(textarea.value);
    runtime.textBox.status = ok ? "Текст скопирован" : "Не удалось скопировать";
    renderTextStats();
  });

  clearButton.addEventListener("click", () => {
    runtime.textBox.value = "";
    textarea.value = "";
    runtime.textBox.status = "Очищено";
    renderTextStats();
  });

  renderTextStats();
}

function stopTimer() {
  if (runtime.timer.intervalId) {
    clearInterval(runtime.timer.intervalId);
    runtime.timer.intervalId = null;
  }
  runtime.timer.running = false;
}

function updateTimerView() {
  const display = document.getElementById("timerDisplay");
  const status = document.getElementById("timerStatus");

  if (display) {
    display.textContent = formatTime(runtime.timer.remainingSeconds);
  }

  if (status) {
    status.textContent = runtime.timer.status;
  }
}

function tickTimer() {
  runtime.timer.remainingSeconds = Math.max(0, runtime.timer.remainingSeconds - 1);

  if (runtime.timer.remainingSeconds === 0) {
    stopTimer();
    runtime.timer.status = "Время вышло";
  }

  updateTimerView();
}

function initTimer() {
  updateTimerView();

  const minutesInput = document.getElementById("timerMinutes");
  const secondsInput = document.getElementById("timerSeconds");
  const setButton = document.getElementById("timerSet");
  const startButton = document.getElementById("timerStart");
  const pauseButton = document.getElementById("timerPause");
  const resetButton = document.getElementById("timerReset");

  if (!minutesInput || !secondsInput || !setButton || !startButton || !pauseButton || !resetButton) {
    return;
  }

  setButton.addEventListener("click", () => {
    const minutes = Math.max(0, Number.parseInt(minutesInput.value || "0", 10));
    const seconds = Math.min(59, Math.max(0, Number.parseInt(secondsInput.value || "0", 10)));
    const total = minutes * 60 + seconds;

    if (total <= 0) {
      runtime.timer.status = "Укажите время больше нуля";
      updateTimerView();
      return;
    }

    stopTimer();
    runtime.timer.totalSeconds = total;
    runtime.timer.remainingSeconds = total;
    runtime.timer.status = "Таймер установлен";
    updateTimerView();
  });

  startButton.addEventListener("click", () => {
    if (runtime.timer.running) {
      runtime.timer.status = "Таймер уже запущен";
      updateTimerView();
      return;
    }

    if (runtime.timer.remainingSeconds <= 0) {
      runtime.timer.remainingSeconds = runtime.timer.totalSeconds;
    }

    if (runtime.timer.remainingSeconds <= 0) {
      runtime.timer.status = "Укажите время больше нуля";
      updateTimerView();
      return;
    }

    runtime.timer.running = true;
    runtime.timer.status = "Таймер запущен";
    runtime.timer.intervalId = setInterval(tickTimer, 1000);
    updateTimerView();
  });

  pauseButton.addEventListener("click", () => {
    if (!runtime.timer.running) {
      runtime.timer.status = "Таймер уже на паузе";
      updateTimerView();
      return;
    }

    stopTimer();
    runtime.timer.status = "Пауза";
    updateTimerView();
  });

  resetButton.addEventListener("click", () => {
    stopTimer();
    runtime.timer.remainingSeconds = runtime.timer.totalSeconds;
    runtime.timer.status = "Сброшено";
    updateTimerView();
  });
}

function restorePaintSnapshot(ctx, canvas) {
  if (!runtime.paint.snapshot) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    runtime.paint.snapshot = canvas.toDataURL("image/png");
    return;
  }

  const image = new Image();
  image.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  };
  image.src = runtime.paint.snapshot;
}

function initPaint() {
  const canvas = document.getElementById("paintCanvas");
  const colorInput = document.getElementById("paintColor");
  const sizeInput = document.getElementById("paintSize");
  const sizeValue = document.getElementById("paintSizeValue");
  const clearButton = document.getElementById("paintClear");
  const downloadButton = document.getElementById("paintDownload");
  const status = document.getElementById("paintStatus");

  if (!canvas || !colorInput || !sizeInput || !sizeValue || !clearButton || !downloadButton || !status) {
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  colorInput.value = runtime.paint.color;
  sizeInput.value = String(runtime.paint.size);
  sizeValue.textContent = `${runtime.paint.size}px`;
  status.textContent = runtime.paint.status;

  restorePaintSnapshot(ctx, canvas);

  let drawing = false;
  let previousPoint = null;

  const getPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const saveSnapshot = () => {
    runtime.paint.snapshot = canvas.toDataURL("image/png");
  };

  canvas.addEventListener("pointerdown", (event) => {
    drawing = true;
    previousPoint = getPoint(event);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drawing || !previousPoint) {
      return;
    }

    const point = getPoint(event);
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = runtime.paint.color;
    ctx.lineWidth = runtime.paint.size;
    ctx.moveTo(previousPoint.x, previousPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    previousPoint = point;
  });

  const finishStroke = (event) => {
    if (!drawing) {
      return;
    }

    drawing = false;
    previousPoint = null;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    saveSnapshot();
  };

  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", finishStroke);

  colorInput.addEventListener("input", () => {
    runtime.paint.color = colorInput.value;
  });

  sizeInput.addEventListener("input", () => {
    runtime.paint.size = Number(sizeInput.value);
    sizeValue.textContent = `${runtime.paint.size}px`;
  });

  clearButton.addEventListener("click", () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveSnapshot();
    runtime.paint.status = "Холст очищен";
    status.textContent = runtime.paint.status;
  });

  downloadButton.addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "paint-image.png";
    link.click();
    runtime.paint.status = "PNG сохранен";
    status.textContent = runtime.paint.status;
  });
}

function generatePassword(settings) {
  const pools = [];
  if (settings.lower) {
    pools.push("abcdefghijklmnopqrstuvwxyz");
  }
  if (settings.upper) {
    pools.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  }
  if (settings.digits) {
    pools.push("0123456789");
  }
  if (settings.symbols) {
    pools.push("!@#$%^&*()_+-={}[]:;,.?");
  }

  if (!pools.length) {
    return "";
  }

  const required = pools.map((pool) => pool[randomIntInclusive(0, pool.length - 1)]);
  const allChars = pools.join("");
  const result = [...required];

  while (result.length < settings.length) {
    result.push(allChars[randomIntInclusive(0, allChars.length - 1)]);
  }

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomIntInclusive(0, i);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result.join("").slice(0, settings.length);
}

function estimatePasswordStrength(password) {
  if (!password) {
    return { score: 0, label: "Нет данных", levelClass: "weak" };
  }

  let score = 0;

  score += Math.min(50, password.length * 3);

  if (/[a-z]/.test(password)) {
    score += 12;
  }
  if (/[A-Z]/.test(password)) {
    score += 12;
  }
  if (/\d/.test(password)) {
    score += 12;
  }
  if (/[^A-Za-z0-9]/.test(password)) {
    score += 14;
  }

  if (password.length >= 16) {
    score += 10;
  }
  if (/(.)\1{2,}/.test(password)) {
    score -= 10;
  }

  score = Math.max(0, Math.min(100, score));

  if (score < 35) {
    return { score, label: "Слабый", levelClass: "weak" };
  }
  if (score < 60) {
    return { score, label: "Средний", levelClass: "medium" };
  }
  if (score < 80) {
    return { score, label: "Сильный", levelClass: "strong" };
  }
  return { score, label: "Очень сильный", levelClass: "very-strong" };
}

function renderPasswordStrength() {
  const output = document.getElementById("pwOutput");
  const bar = document.getElementById("pwStrengthBar");
  const text = document.getElementById("pwStrengthText");

  if (!output || !bar || !text) {
    return;
  }

  output.value = runtime.password.value;

  const info = estimatePasswordStrength(runtime.password.value);
  bar.style.width = `${info.score}%`;
  bar.className = `strength-bar ${info.levelClass}`;
  text.textContent = `Стойкость: ${info.label} (${info.score}/100)`;
}

function initPassword() {
  const lengthInput = document.getElementById("pwLength");
  const lengthValue = document.getElementById("pwLengthValue");
  const lowerInput = document.getElementById("pwLower");
  const upperInput = document.getElementById("pwUpper");
  const digitsInput = document.getElementById("pwDigits");
  const symbolsInput = document.getElementById("pwSymbols");
  const generateButton = document.getElementById("pwGenerate");
  const copyButton = document.getElementById("pwCopy");
  const status = document.getElementById("pwStatus");

  if (
    !lengthInput ||
    !lengthValue ||
    !lowerInput ||
    !upperInput ||
    !digitsInput ||
    !symbolsInput ||
    !generateButton ||
    !copyButton ||
    !status
  ) {
    return;
  }

  const readSettings = () => {
    runtime.password.length = Number(lengthInput.value);
    runtime.password.lower = lowerInput.checked;
    runtime.password.upper = upperInput.checked;
    runtime.password.digits = digitsInput.checked;
    runtime.password.symbols = symbolsInput.checked;
  };

  const regenerate = () => {
    readSettings();

    if (!runtime.password.lower && !runtime.password.upper && !runtime.password.digits && !runtime.password.symbols) {
      runtime.password.status = "Выберите хотя бы один набор символов";
      status.textContent = runtime.password.status;
      return;
    }

    runtime.password.value = generatePassword(runtime.password);
    runtime.password.status = "Пароль сгенерирован";
    status.textContent = runtime.password.status;
    renderPasswordStrength();
  };

  lengthInput.addEventListener("input", () => {
    lengthValue.textContent = lengthInput.value;
    readSettings();
  });

  generateButton.addEventListener("click", regenerate);

  copyButton.addEventListener("click", async () => {
    if (!runtime.password.value) {
      runtime.password.status = "Сначала сгенерируйте пароль";
      status.textContent = runtime.password.status;
      return;
    }

    const ok = await copyText(runtime.password.value);
    runtime.password.status = ok ? "Пароль скопирован" : "Не удалось скопировать";
    status.textContent = runtime.password.status;
  });

  if (!runtime.password.value) {
    runtime.password.value = generatePassword(runtime.password);
  }

  status.textContent = runtime.password.status;
  renderPasswordStrength();
}

function updateConverterResult() {
  const result = document.getElementById("converterResult");
  if (!result) {
    return;
  }

  const category = runtime.converter.category;
  const fromUnit = getConverterUnit(category, runtime.converter.from);
  const toUnit = getConverterUnit(category, runtime.converter.to);
  const sourceValue = Number.parseFloat(String(runtime.converter.value).replace(",", "."));

  if (!Number.isFinite(sourceValue)) {
    result.textContent = "Введите числовое значение";
    result.classList.add("error");
    return;
  }

  const baseValue = sourceValue * fromUnit.factor;
  const converted = baseValue / toUnit.factor;

  result.classList.remove("error");
  result.textContent = `${formatNumber(sourceValue)} ${fromUnit.label} = ${formatNumber(converted)} ${toUnit.label}`;
}

function refreshConverterUnits() {
  const fromSelect = document.getElementById("converterFrom");
  const toSelect = document.getElementById("converterTo");

  if (!fromSelect || !toSelect) {
    return;
  }

  fromSelect.innerHTML = renderConverterUnitOptions(runtime.converter.category, runtime.converter.from);
  toSelect.innerHTML = renderConverterUnitOptions(runtime.converter.category, runtime.converter.to);
}

function initConverter() {
  const categorySelect = document.getElementById("converterCategory");
  const valueInput = document.getElementById("converterValue");
  const fromSelect = document.getElementById("converterFrom");
  const toSelect = document.getElementById("converterTo");
  const hint = document.getElementById("converterHint");

  if (!categorySelect || !valueInput || !fromSelect || !toSelect || !hint) {
    return;
  }

  categorySelect.addEventListener("change", () => {
    runtime.converter.category = categorySelect.value;
    const units = CONVERTER_CONFIG[runtime.converter.category].units;
    runtime.converter.from = units[0].id;
    runtime.converter.to = units[1] ? units[1].id : units[0].id;

    refreshConverterUnits();
    hint.textContent = `Поддержка: ${CONVERTER_CONFIG[runtime.converter.category].hint}`;
    updateConverterResult();
  });

  valueInput.addEventListener("input", () => {
    runtime.converter.value = valueInput.value;
    updateConverterResult();
  });

  fromSelect.addEventListener("change", () => {
    runtime.converter.from = fromSelect.value;
    updateConverterResult();
  });

  toSelect.addEventListener("change", () => {
    runtime.converter.to = toSelect.value;
    updateConverterResult();
  });

  updateConverterResult();
}

function renderRandomOutput() {
  const output = document.getElementById("randomOutput");
  const stats = document.getElementById("randomStats");
  const status = document.getElementById("randomStatus");

  if (!output || !stats || !status) {
    return;
  }

  status.textContent = runtime.random.status;

  if (!runtime.random.last.length) {
    output.innerHTML = '<span class="placeholder">Сгенерированных значений пока нет</span>';
    stats.textContent = "";
    return;
  }

  output.innerHTML = runtime.random.last.map((value) => `<span class="chip">${value}</span>`).join("");

  const sum = runtime.random.last.reduce((acc, value) => acc + value, 0);
  const average = sum / runtime.random.last.length;

  stats.textContent = `Минимум: ${Math.min(...runtime.random.last)} | Максимум: ${Math.max(
    ...runtime.random.last
  )} | Среднее: ${formatNumber(average)}`;
}

function generateRandomNumbers(min, max, count, unique) {
  if (unique) {
    const rangeSize = max - min + 1;
    if (count > rangeSize) {
      throw new Error("Диапазон меньше количества уникальных чисел");
    }

    const selected = new Set();
    while (selected.size < count) {
      selected.add(randomIntInclusive(min, max));
    }
    return [...selected];
  }

  return Array.from({ length: count }, () => randomIntInclusive(min, max));
}

function initRandom() {
  const minInput = document.getElementById("randomMin");
  const maxInput = document.getElementById("randomMax");
  const countInput = document.getElementById("randomCount");
  const uniqueInput = document.getElementById("randomUnique");
  const generateButton = document.getElementById("randomGenerate");

  if (!minInput || !maxInput || !countInput || !uniqueInput || !generateButton) {
    return;
  }

  renderRandomOutput();

  generateButton.addEventListener("click", () => {
    const min = Number.parseInt(minInput.value, 10);
    const max = Number.parseInt(maxInput.value, 10);
    const count = Number.parseInt(countInput.value, 10);
    const unique = uniqueInput.checked;

    runtime.random.min = min;
    runtime.random.max = max;
    runtime.random.count = count;
    runtime.random.unique = unique;

    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(count) || count <= 0) {
      runtime.random.status = "Введите корректные значения";
      runtime.random.last = [];
      renderRandomOutput();
      return;
    }

    if (max < min) {
      runtime.random.status = "Max должен быть больше или равен Min";
      runtime.random.last = [];
      renderRandomOutput();
      return;
    }

    try {
      runtime.random.last = generateRandomNumbers(min, max, count, unique);
      runtime.random.status = "Готово";
      renderRandomOutput();
    } catch (error) {
      runtime.random.status = error.message || "Ошибка генерации";
      runtime.random.last = [];
      renderRandomOutput();
    }
  });
}

eraToggle.addEventListener("change", (event) => {
  state.era = event.target.checked ? "new" : "old";
  localStorage.setItem(ERA_KEY, state.era);
  renderApp();
});

window.addEventListener("hashchange", () => {
  const nextRoute = getRouteFromHash(location.hash);

  if (nextRoute !== state.route) {
    state.route = nextRoute;
    renderApp();
    return;
  }

  if (location.hash !== `#/${state.route}`) {
    syncHash();
  }
});

window.addEventListener("beforeunload", () => {
  stopTimer();
});

syncHash();
renderApp();
