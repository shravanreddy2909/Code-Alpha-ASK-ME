"use strict";

const DATA_FILE = "Career_QA_Dataset.csv";
const SIMILARITY_THRESHOLD = 0.20;
const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "how",
  "i", "in", "is", "it", "of", "on", "or", "that", "the", "this", "to",
  "what", "when", "where", "which", "who", "why", "with", "you", "your",
]);

const state = {
  data: [],
  documents: [],
  idf: new Map(),
  messages: JSON.parse(sessionStorage.getItem("careerAssistantMessages") || "[]"),
};

const elements = {
  messages: document.getElementById("messages"),
  emptyState: document.getElementById("emptyState"),
  questionForm: document.getElementById("questionForm"),
  questionInput: document.getElementById("questionInput"),
  clearButton: document.getElementById("clearButton"),
  loadStatus: document.getElementById("loadStatus"),
  datasetCount: document.getElementById("datasetCount"),
  faqMetric: document.getElementById("faqMetric"),
  roleMetric: document.getElementById("roleMetric"),
};

function cleanText(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .join(" ");
}

// Handles quoted fields, commas inside answers, and escaped double quotes.
function parseCSV(csv) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < csv.length; i += 1) {
    const character = csv[i];
    const next = csv[i + 1];
    if (character === '"' && quoted && next === '"') {
      field += '"';
      i += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") i += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    if (row.some((value) => value.trim())) rows.push(row);
  }

  const headers = rows.shift().map((header) => header.trim().toLowerCase());
  return rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, (values[index] || "").trim()])));
}

function createSearchIndex(data) {
  const documentFrequency = new Map();
  const documents = data.map((item) => {
    const terms = cleanText(item.question).split(" ").filter(Boolean);
    const counts = new Map();
    terms.forEach((term) => counts.set(term, (counts.get(term) || 0) + 1));
    new Set(terms).forEach((term) => documentFrequency.set(term, (documentFrequency.get(term) || 0) + 1));
    return { counts, totalTerms: terms.length, vector: new Map(), norm: 0 };
  });

  const totalDocuments = documents.length;
  const idf = new Map();
  documentFrequency.forEach((frequency, term) => {
    idf.set(term, Math.log((totalDocuments + 1) / (frequency + 1)) + 1);
  });

  documents.forEach((document) => {
    document.counts.forEach((count, term) => {
      const tf = count / Math.max(document.totalTerms, 1);
      document.vector.set(term, tf * (idf.get(term) || 0));
    });
    document.norm = Math.sqrt([...document.vector.values()].reduce((sum, value) => sum + value ** 2, 0));
  });

  state.documents = documents;
  state.idf = idf;
}

function findBestAnswer(question) {
  const terms = cleanText(question).split(" ").filter(Boolean);
  if (!terms.length) return { row: null, score: 0 };

  const counts = new Map();
  terms.forEach((term) => counts.set(term, (counts.get(term) || 0) + 1));
  const query = new Map();
  counts.forEach((count, term) => {
    if (state.idf.has(term)) query.set(term, (count / terms.length) * state.idf.get(term));
  });
  const queryNorm = Math.sqrt([...query.values()].reduce((sum, value) => sum + value ** 2, 0));
  if (!queryNorm) return { row: null, score: 0 };

  let bestIndex = 0;
  let bestScore = 0;
  state.documents.forEach((document, index) => {
    let dotProduct = 0;
    query.forEach((value, term) => { dotProduct += value * (document.vector.get(term) || 0); });
    const score = document.norm ? dotProduct / (queryNorm * document.norm) : 0;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });
  return { row: state.data[bestIndex], score: bestScore };
}

function saveMessages() {
  sessionStorage.setItem("careerAssistantMessages", JSON.stringify(state.messages));
}

function renderMessages() {
  elements.messages.innerHTML = "";
  if (!state.messages.length) {
    elements.messages.appendChild(elements.emptyState);
    return;
  }

  state.messages.forEach((message) => {
    const row = document.createElement("div");
    row.className = `message-row ${message.role}`;
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    if (message.role === "assistant") {
      const label = document.createElement("div");
      label.className = "answer-label";
      label.textContent = "Career Assistant";
      bubble.appendChild(label);
    }
    const text = document.createElement("div");
    text.textContent = message.content;
    bubble.appendChild(text);
    row.appendChild(bubble);
    elements.messages.appendChild(row);
  });
  elements.messages.scrollTop = elements.messages.scrollHeight;
}

function updateMetrics() {
  const roles = new Set(state.data.map((item) => item.role).filter(Boolean));
  elements.faqMetric.textContent = state.data.length.toLocaleString();
  elements.roleMetric.textContent = roles.size.toLocaleString();
  elements.datasetCount.textContent = `${state.data.length.toLocaleString()} career FAQs available`;
}

function setStatus(message, isError = false) {
  elements.loadStatus.textContent = message;
  elements.loadStatus.classList.toggle("error", isError);
}

function initializeData(csv) {
  initializeRows(parseCSV(csv));
}

function initializeRows(rows) {
  const validRows = rows.filter((row) => row.role && row.question && row.answer);
  if (!validRows.length) throw new Error("The selected CSV does not contain usable FAQ records.");
  state.data = validRows;
  createSearchIndex(validRows);
  updateMetrics();
  setStatus("Career guide ready");
  renderMessages();
}

function submitQuestion(question) {
  const cleanQuestion = question.trim();
  if (!cleanQuestion || !state.data.length) return;

  state.messages.push({ role: "user", content: cleanQuestion });
  const match = findBestAnswer(cleanQuestion);
  const answer = match.row && match.score >= SIMILARITY_THRESHOLD
    ? match.row.answer
    : "I couldn't find a suitable answer in our career guide. Try asking about a specific role, skill, qualification, or career path.";
  state.messages.push({ role: "assistant", content: answer });
  saveMessages();
  renderMessages();
}

async function loadDataset() {
  // The generated browser data module makes direct file opening work without a picker.
  if (window.location.protocol === "file:") {
    if (Array.isArray(window.CAREER_FAQ_DATA) && window.CAREER_FAQ_DATA.length) {
      initializeRows(window.CAREER_FAQ_DATA);
    } else {
      setStatus("FAQ data module is missing", true);
    }
    return;
  }

  try {
    const response = await fetch(DATA_FILE);
    if (!response.ok) throw new Error(`Unable to load ${DATA_FILE}.`);
    const csv = await response.text();
    initializeData(csv);
  } catch (error) {
    if (Array.isArray(window.CAREER_FAQ_DATA) && window.CAREER_FAQ_DATA.length) {
      initializeRows(window.CAREER_FAQ_DATA);
    } else {
      setStatus("Unable to load FAQ data", true);
      elements.datasetCount.textContent = "Dataset unavailable";
      elements.messages.innerHTML = "";
      const errorMessage = document.createElement("div");
      errorMessage.className = "empty-state";
      errorMessage.innerHTML = "<p>Unable to load the career guide.</p><span>Keep Career_QA_Dataset.csv in the project folder.</span>";
      elements.messages.appendChild(errorMessage);
    }
  }
}

elements.questionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitQuestion(elements.questionInput.value);
  elements.questionInput.value = "";
  elements.questionInput.focus();
});

elements.clearButton.addEventListener("click", () => {
  state.messages = [];
  saveMessages();
  renderMessages();
});

document.querySelectorAll(".topic-pill").forEach((button) => {
  button.addEventListener("click", () => {
    elements.questionInput.value = button.dataset.prompt;
    elements.questionInput.focus();
  });
});

loadDataset();
