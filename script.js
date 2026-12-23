
const STORAGE_KEY = "min-tidslinje-data";

const paletteColors = [
  "#4472C4",
  "#70AD47",
  "#ED7D31",
  "#A5A5A5",
  "#FFC000",
  "#5B9BD5",
  "#8064A2",
  "#C0504D"
];

let timelines = {};
let currentTimeline = "Min tidslinje";
let gantt = null;
let editingTaskId = null;
let selectedColor = paletteColors[0];

const exampleTasks = [
  {
    id: "task-1",
    name: "Förstudie",
    start: "2026-01-01",
    end: "2026-03-31",
    progress: 100
  },
  {
    id: "task-2",
    name: "Planering",
    start: "2026-03-01",
    end: "2026-06-30",
    progress: 50
  },
  {
    id: "task-3",
    name: "Genomförande",
    start: "2026-07-01",
    end: "2027-06-30",
    progress: 0
  }
];

const exampleColors = {
  "task-1": "#4472C4",
  "task-2": "#70AD47",
  "task-3": "#ED7D31"
};

// --------------------------------------------------
// START
// --------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  loadData();
  updateTimelineSelector();
  renderTaskList();
  renderTimeline();
});

// --------------------------------------------------
// SPARA OCH LADDA DATA
// --------------------------------------------------

function loadData() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    try {
      timelines = JSON.parse(saved);
    } catch (error) {
      console.error("Kunde inte läsa sparade tidslinjer:", error);
    }
  }

  if (!timelines || Object.keys(timelines).length === 0) {
    timelines = {
      "Min tidslinje": {
        tasks: exampleTasks,
        colors: exampleColors
      }
    };
    saveData();
  }

  if (!timelines[currentTimeline]) {
    currentTimeline = Object.keys(timelines)[0];
  }

  // Säkerställ att alla tidslinjer har både aktiviteter och färger.
  Object.values(timelines).forEach(data => {
    data.tasks ||= [];
    data.colors ||= {};
  });
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(timelines));
}

function getCurrentData() {
  return timelines[currentTimeline];
}

// --------------------------------------------------
// HANTERA TIDSLINJER
// --------------------------------------------------

function updateTimelineSelector() {
  const selector = document.getElementById("timelineSelect");
  if (!selector) return;

  selector.innerHTML = "";

  Object.keys(timelines).forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    selector.appendChild(option);
  });

  selector.value = currentTimeline;
}

function createTimeline() {
  const name = prompt("Vad ska den nya tidslinjen heta?");

  if (!name || !name.trim()) return;

  const cleanName = name.trim();

  if (timelines[cleanName]) {
    alert("Det finns redan en tidslinje med det namnet.");
    return;
  }

  timelines[cleanName] = {
    tasks: [],
    colors: {}
  };

  currentTimeline = cleanName;

  saveData();
  updateTimelineSelector();
  renderTaskList();
  renderTimeline();
}

function switchTimeline(name) {
  if (!timelines[name]) return;

  currentTimeline = name;
  closeForm();

  updateTimelineSelector();
  renderTaskList();
  renderTimeline();
}

// --------------------------------------------------
// FÄRGPALETT
// --------------------------------------------------

function renderColorPalette() {
  const palette = document.getElementById("colorPalette");
  if (!palette) return;

  palette.innerHTML = "";

  paletteColors.forEach(color => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "color-option";
    button.style.backgroundColor = color;
    button.title = color;
    button.setAttribute("aria-label", "Välj färgen " + color);
    button.setAttribute("aria-pressed", String(selectedColor === color));

    if (selectedColor === color) {
      button.classList.add("selected");
    }

    button.addEventListener("click", () => selectColor(color));

    palette.appendChild(button);
  });
}

function selectColor(color) {
  selectedColor = color;

  const colorInput = document.getElementById("taskColor");
  if (colorInput) colorInput.value = color;

  renderColorPalette();
}

function openCustomColor() {
  document.getElementById("taskColor")?.click();
}

function selectCustomColor(color) {
  selectedColor = color;
  renderColorPalette();
}

// --------------------------------------------------
// SKAPA OCH REDIGERA AKTIVITETER
// --------------------------------------------------

function openForm(taskId = null) {
  const container = document.getElementById("taskFormContainer");
  const form = document.getElementById("taskForm");

  if (!container || !form) return;

  editingTaskId = taskId;
  form.reset();

  const task = taskId
    ? getCurrentData().tasks.find(t => t.id === taskId)
    : null;

  document.getElementById("taskName").value = task?.name || "";
  document.getElementById("taskStart").value = task?.start || "";
  document.getElementById("taskEnd").value = task?.end || "";

  selectedColor = task
    ? getCurrentData().colors[task.id] || paletteColors[0]
    : paletteColors[0];

  document.getElementById("taskColor").value = selectedColor;

  document.getElementById("taskFormHeading").textContent =
    task ? "Redigera aktivitet" : "Ny aktivitet";

  renderColorPalette();
  container.hidden = false;

  document.getElementById("taskName").focus();
}

function closeForm() {
  const container = document.getElementById("taskFormContainer");
  if (container) container.hidden = true;

  editingTaskId = null;
}

function saveTask() {
  const name = document.getElementById("taskName").value.trim();
  const start = document.getElementById("taskStart").value;
  const end = document.getElementById("taskEnd").value;

  if (!name || !start || !end) {
    alert("Fyll i aktivitetens namn och datum.");
    return;
  }

  if (end < start) {
    alert("Slutdatum måste vara samma dag som eller senare än startdatum.");
    return;
  }

  const data = getCurrentData();

  if (editingTaskId) {
    const task = data.tasks.find(t => t.id === editingTaskId);

    if (task) {
      task.name = name;
      task.start = start;
      task.end = end;
    }

    data.colors[editingTaskId] = selectedColor;
  } else {
    const id = "task-" + Date.now();

    data.tasks.push({
      id,
      name,
      start,
      end,
      progress: 0
    });

    data.colors[id] = selectedColor;
  }

  saveData();
  closeForm();
  renderTaskList();
  renderTimeline();
}

function deleteTask(taskId) {
  if (!confirm("Vill du ta bort aktiviteten?")) return;

  const data = getCurrentData();

  data.tasks = data.tasks.filter(t => t.id !== taskId);
  delete data.colors[taskId];

  saveData();
  renderTaskList();
  renderTimeline();
}

// --------------------------------------------------
// AKTIVITETSLISTA
// --------------------------------------------------

function renderTaskList() {
  const list = document.getElementById("taskList");
  if (!list) return;

  list.innerHTML = "";

  const tasks = getCurrentData().tasks;

  if (tasks.length === 0) {
    list.textContent = "Inga aktiviteter ännu.";
    return;
  }

  tasks.forEach(task => {
    const item = document.createElement("div");
    item.className = "task-list-item";

    const color = getCurrentData().colors[task.id] || paletteColors[0];

    const name = document.createElement("span");
    name.className = "task-list-name";
    name.textContent = task.name;
    name.style.borderLeft = `5px solid ${color}`;

    const dates = document.createElement("span");
    dates.className = "task-list-dates";
    dates.textContent = `${task.start} – ${task.end}`;

    const actions = document.createElement("div");
    actions.className = "task-list-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Redigera";
    edit.addEventListener("click", () => openForm(task.id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Ta bort";
    remove.addEventListener("click", () => deleteTask(task.id));

    actions.append(edit, remove);
    item.append(name, dates, actions);
    list.appendChild(item);
  });
}

// --------------------------------------------------
// RITA TIDSLINJEN MED FRAPPE GANTT
// --------------------------------------------------

function renderTimeline() {
  const container = document.getElementById("timeline");
  if (!container) return;

  container.innerHTML = "";
  gantt = null;

  const tasks = getCurrentData().tasks;

  if (tasks.length === 0) {
    container.textContent = "Lägg till en aktivitet för att börja.";
    return;
  }

  if (typeof Gantt === "undefined") {
    container.textContent =
      "Tidslinjebiblioteket kunde inte laddas. Kontrollera internetanslutningen.";
    return;
  }

  const preparedTasks = tasks.map(task => ({
    ...task,
    custom_class: "activity-" + task.id.replace(/[^a-zA-Z0-9_-]/g, "")
  }));

  gantt = new Gantt("#timeline", preparedTasks, {
    view_mode: "Month",
    date_format: "YYYY-MM-DD",
    bar_height: 24,
    padding: 18,

    on_date_change: (task, start, end) => {
      const original = getCurrentData().tasks.find(t => t.id === task.id);

      if (original) {
        original.start = formatDate(start);
        original.end = formatDate(end);
        saveData();
        renderTaskList();
      }
    },

    on_click: task => {
      openForm(task.id);
    }
  });

  applyTaskColors();
}

function formatDate(date) {
  const d = new Date(date);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function applyTaskColors() {
  if (!gantt) return;

  Object.entries(getCurrentData().colors).forEach(([id, color]) => {
    const safeId = "activity-" + id.replace(/[^a-zA-Z0-9_-]/g, "");

    const wrapper = document.querySelector(
      `#timeline .bar-wrapper.${CSS.escape(safeId)}`
    );

    const bar = wrapper?.querySelector(".bar");

    if (bar) {
      bar.style.fill = color;
    }
  });
}

// --------------------------------------------------
// VYER
// --------------------------------------------------

function changeView(mode) {
  if (!gantt) return;
  gantt.change_view_mode(mode);
}

// --------------------------------------------------
// JSON-EXPORT OCH IMPORT
// --------------------------------------------------

function exportJSON() {
  const data = {
    name: currentTimeline,
    ...getCurrentData()
  };

  downloadFile(
    JSON.stringify(data, null, 2),
    currentTimeline.replace(/[^a-z0-9_-]/gi, "_") + ".json",
    "application/json"
  );
}

function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);

      if (!Array.isArray(imported.tasks)) {
        throw new Error("Filen saknar aktivitetslista.");
      }

      const name = prompt(
        "Vad ska den importerade tidslinjen heta?",
        imported.name || "Importerad tidslinje"
      );

      if (!name || !name.trim()) return;

      timelines[name.trim()] = {
        tasks: imported.tasks,
        colors: imported.colors || {}
      };

      currentTimeline = name.trim();

      saveData();
      updateTimelineSelector();
      renderTaskList();
      renderTimeline();
    } catch (error) {
      alert("Kunde inte importera filen: " + error.message);
    }

    event.target.value = "";
  };

  reader.readAsText(file);
}

// --------------------------------------------------
// SVG-EXPORT
// --------------------------------------------------

function exportSVG() {
  const svg = document.querySelector("#timeline svg");

  if (!svg) {
    alert("Det finns ingen tidslinje att exportera.");
    return;
  }

  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const style = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "style"
  );

  style.textContent = `
    text { font-family: Arial, sans-serif; }
  `;

  clone.insertBefore(style, clone.firstChild);

  const svgText = new XMLSerializer().serializeToString(clone);

  downloadFile(svgText, "tidslinje.svg", "image/svg+xml");
}

// --------------------------------------------------
// PNG-EXPORT
// --------------------------------------------------

function exportPNG() {
  const svg = document.querySelector("#timeline svg");

  if (!svg) {
    alert("Det finns ingen tidslinje att exportera.");
    return;
  }

  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const svgText = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([svgText], {
    type: "image/svg+xml;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const image = new Image();

  image.onload = () => {
    const canvas = document.createElement("canvas");
    const scale = 2;

    canvas.width = image.width * scale;
    canvas.height = image.height * scale;

    const context = canvas.getContext("2d");
    context.scale(scale, scale);
    context.drawImage(image, 0, 0);

    canvas.toBlob(png => {
      if (!png) {
        alert("Kunde inte skapa PNG-filen.");
        URL.revokeObjectURL(url);
        return;
      }

      const pngUrl = URL.createObjectURL(png);
      const link = document.createElement("a");

      link.href = pngUrl;
      link.download = "tidslinje.png";
      link.click();

      URL.revokeObjectURL(pngUrl);
      URL.revokeObjectURL(url);
    });
  };

  image.onerror = () => {
    alert("Kunde inte skapa PNG-filen.");
    URL.revokeObjectURL(url);
  };

  image.src = url;
}

// --------------------------------------------------
// GEMMA FILER
// --------------------------------------------------

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
}
