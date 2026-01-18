// ===============================
// ESTADO GLOBAL
// ===============================
let activeNotes = null;
let notes = JSON.parse(localStorage.getItem("notes")) || [];

// ===============================
// COMPATIBILIDADE COM NOTAS ANTIGAS
// ===============================
notes = notes.map(note => {
  if (!note.dateISO) {
    const now = new Date();
    note.dateISO = now.toISOString();
    note.dateBR = now.toLocaleDateString("pt-BR");
    note.category = note.category || "geral";
  }
  return note;
});

localStorage.setItem("notes", JSON.stringify(notes));

// ===============================
// SALVAR NOTA
// ===============================
function saveNote() {
  const title = document.getElementById("title").value;
  const text = document.getElementById("text").value;
  const category = document.getElementById("category").value || "geral";

  if (!title || !text) {
    alert("Preencha todos os campos");
    return;
  }

  const now = new Date();

  notes.push({
    id: Date.now(),
    title,
    text,
    category,
    dateISO: now.toISOString(),
    dateBR: now.toLocaleDateString("pt-BR")
  });

  localStorage.setItem("notes", JSON.stringify(notes));

  document.getElementById("title").value = "";
  document.getElementById("text").value = "";
  document.getElementById("category").value = "";

  activeNotes = null;
  renderNotes(getOrder());
  renderCalendar();
}

// ===============================
// RENDERIZAÇÃO DE NOTAS
// ===============================
function renderNotes(order = "recent") {
  const container = document.getElementById("notes");
  container.innerHTML = "";

  let list = activeNotes || notes;

  list.sort((a, b) =>
    order === "recent"
      ? new Date(b.dateISO) - new Date(a.dateISO)
      : new Date(a.dateISO) - new Date(b.dateISO)
  );

  list.forEach(note => {
    const div = document.createElement("div");
    div.className = "note";
    div.onclick = () => openFocus(note.id);

    div.innerHTML = `
      <strong>${note.title}</strong>
      <small>${note.dateBR} • ${note.category}</small>
      <p>${note.text}</p>

      <button onclick="event.stopPropagation(); deleteNote(${note.id})">
        Excluir
      </button>
      <button onclick="event.stopPropagation(); editNote(${note.id})">
        Editar
      </button>
    `;

    container.appendChild(div);
  });
}

// ===============================
// EXCLUIR NOTA
// ===============================
function deleteNote(id) {
  if (!confirm("Excluir esta nota?")) return;

  notes = notes.filter(note => note.id !== id);
  localStorage.setItem("notes", JSON.stringify(notes));

  activeNotes = null;
  renderNotes(getOrder());
  renderCalendar();
}

// ===============================
// ORDEM
// ===============================
function getOrder() {
  const select = document.getElementById("order");
  return select ? select.value : "recent";
}

// ===============================
// CALENDÁRIO
// ===============================
let currentMonth = new Date();

function renderCalendar() {
  const grid = document.getElementById("calendarGrid");
  const monthLabel = document.getElementById("calendarMonth");

  grid.innerHTML = "";

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  monthLabel.textContent = currentMonth.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    grid.appendChild(document.createElement("div"));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const dateStr = date.toISOString().split("T")[0];

    const div = document.createElement("div");
    div.className = "calendar-day";
    div.textContent = day;

    if (notes.some(n => n.dateISO.startsWith(dateStr))) {
      div.classList.add("has-note");
    }

    div.onclick = () => {
      activeNotes = notes.filter(n =>
        n.dateISO.startsWith(dateStr)
      );

      renderNotes(getOrder());

      document
        .querySelectorAll(".calendar-day")
        .forEach(d => d.classList.remove("active"));

      div.classList.add("active");
    };

    grid.appendChild(div);
  }
}

function changeMonth(offset) {
  currentMonth.setMonth(currentMonth.getMonth() + offset);
  renderCalendar();
}

// ===============================
// EDIÇÃO DE NOTAS
// ===============================
function editNote(id) {
  const note = notes.find(n => n.id === id);
  if (!note) return;

  document.getElementById("title").value = note.title;
  document.getElementById("text").value = note.text;
  document.getElementById("category").value = note.category;

  showSection("create");

  const saveButton = document.querySelector("button.primary");
  saveButton.textContent = "Atualizar";

  saveButton.onclick = function () {
    note.title = document.getElementById("title").value;
    note.text = document.getElementById("text").value;
    note.category = document.getElementById("category").value || "geral";

    localStorage.setItem("notes", JSON.stringify(notes));

    document.getElementById("title").value = "";
    document.getElementById("text").value = "";
    document.getElementById("category").value = "";

    saveButton.textContent = "Salvar";
    saveButton.onclick = saveNote;

    activeNotes = null;
    renderNotes(getOrder());
    renderCalendar();
    showSection("library");
  };
}

// ===============================
// MODO FOCO (LEITURA)
// ===============================
function openFocus(id) {
  const note = notes.find(n => n.id === id);
  if (!note) return;

  document.getElementById("focusTitle").textContent = note.title;
  document.getElementById("focusMeta").textContent =
    `${note.dateBR} • ${note.category}`;
  document.getElementById("focusText").textContent = note.text;

  document.getElementById("focusMode").classList.remove("hidden");
}

function closeFocus() {
  document.getElementById("focusMode").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");

  focusNotes = [];
  focusIndex = 0;
}


// ===============================
// EXPORTAR NOTAS
// ===============================
function exportNotes() {
  if (!notes.length) {
    alert("Não há notas para exportar.");
    return;
  }

  const blob = new Blob(
    [JSON.stringify(notes, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "biblioteca-notas.json";
  a.click();
  URL.revokeObjectURL(url);
}

// ===============================
// IMPORTAR NOTAS
// ===============================
document.getElementById("importFile").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw "Formato inválido";

      notes = notes.concat(imported);
      localStorage.setItem("notes", JSON.stringify(notes));

      activeNotes = null;
      renderNotes(getOrder());
      renderCalendar();
    } catch {
      alert("Arquivo inválido.");
    }
  };

  reader.readAsText(file);
});

// ===============================
// INIT
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  renderNotes(getOrder());
  renderCalendar();
});
