
const STORAGE_KEY = "min-tidslinje-data";

let timelines = {};
let currentTimeline = "Min tidslinje";
let gantt = null;
let editingTaskId = null;

// Exempelaktiviteter som visas första gången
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

const defaultColors = {
  "task-1": "#4A90E2",
  "task-2": "#27AE60",
  "task-3": "#E67E22"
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
// DATA OCH SPARNING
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
        colors: defaultColors
      }
    };
    saveData();
  }

  if (!timelines[currentTimeline]) {
    currentTimeline = Object.keys(timelines)[0];
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(timelines));
}

function getCurrentData() {
  return timelines[currentTimeline];
}

// --------------------------------------------------
// TIDSLINJER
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

  updateTimelineSelector();
  renderTaskList();
  renderTimeline();
}

// --------------------------------------------------
// AKTIVITETER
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
  document.getElementById("taskColor").value =
    task ? getCurrentData().colors[task.id] || "#4A90E2" : "#4A90E2";

  const heading = document.getElementById("taskFormHeading");
  if (heading) {
    heading.textContent = task ? "Redigera aktivitet" : "Ny aktivitet";
  }

  container.hidden = false;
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
  const color = document.getElementById("taskColor").value;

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

    data.colors[editingTaskId] = color;
  } else {
    const id = "task-" + Date.now();

    data.tasks.push({
      id,
      name,
      start,
      end,
      progress: 0
    });

    data.colors[id] = color;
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
// LISTA ÖVER AKTIVITETER
// --------------------------------------------------

function renderTaskList() {
  const list = document.getElementById("taskList");
  if (!list) return;

  list.innerHTML = "";

  getCurrentData().tasks.forEach(task => {
    const item = document.createElement("div");
    item.className = "task-list-item";

    const color = getCurrentData().colors[task.id] || "#4A90E2";

    const name = document.createElement("span");
    name.textContent = task.name;
    name.style.borderLeft = `5px solid ${color}`;
    name.style.paddingLeft = "10px";

    const edit = document.createElement("button");
    edit.textContent = "Redigera";
    edit.type = "button";
    edit.addEventListener("click", () => openForm(task.id));

    const remove = document.createElement("button");
    remove.textContent = "Ta bort";
    remove.type = "button";
    remove.addEventListener("click", () => deleteTask(task.id));

    item.append(name, edit, remove);
    list.appendChild(item);
  });
}

// --------------------------------------------------
// RITA TIDSLINJEN
// --------------------------------------------------

function renderTimeline() {
  const container = document.getElementById("timeline");
  if (!container) return;

  container.innerHTML = "";

  const tasks = getCurrentData().tasks;

  if (tasks.length === 0) {
    container.textContent = "Lägg till en aktivitet för att börja.";
    gantt = null;
    return;
  }

  const preparedTasks = tasks.map(task => ({
    ...task,
    custom_class: "task-" + task.id.replace(/[^a-zA-Z0-9_-]/g, "")
  }));

  if (typeof Gantt === "undefined") {
    container.textContent = "Tidslinjebiblioteket kunde inte laddas. Kontrollera internetanslutningen.";
    return;
  }

  gantt = new Gantt("#timeline", preparedTasks, {
    view_mode: "Month",
    date_format: "YYYY-MM-DD",
    bar_height: 24,
    padding: 18,
    language: "en",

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
    const safeId = "task-" + id.replace(/[^a-zA-Z0-9_-]/g, "");

    const wrapper = document.querySelector(
      `#timeline .${CSS.escape(safeId)}`
    );

    const bar = wrapper?.querySelector(".bar");

    if (bar) {
      bar.style.fill = color;
    }
  });
}

// --------------------------------------------------
// VISA OLIKA TIDSPERIODER
// --------------------------------------------------

function changeView(mode) {
  if (!gantt) return;

  gantt.change_view_mode(mode);
}

// --------------------------------------------------
// EXPORTERA OCH IMPORTERA JSON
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
// EXPORTERA SVG
// --------------------------------------------------

function exportSVG() {
  const svg = document.querySelector("#timeline svg");

  if (!svg) {
    alert("Det finns ingen tidslinje att exportera.");
    return;
  }

  const clone = svg.cloneNode(true);

  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  const styles = `
    text { font-family: Arial, sans-serif; }
    .bar { stroke: none; }
  `;

  const styleElement = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "style"
  );

  styleElement.textContent = styles;
  clone.insertBefore(styleElement, clone.firstChild);

  const svgText = new XMLSerializer().serializeToString(clone);

  downloadFile(
    svgText,
    "tidslinje.svg",
    "image/svg+xml"
  );
}

// --------------------------------------------------
// EXPORTERA PNG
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
  const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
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
// GEMMA FIL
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
