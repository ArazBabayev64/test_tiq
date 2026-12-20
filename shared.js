const TEST_TIQ_PREFIX = "test_tiq_";
const FONT_KEY = `${TEST_TIQ_PREFIX}font_size_v1`;
const STORAGE_KEY_WRONG = `${TEST_TIQ_PREFIX}wrong_ids_v1`;
const STORAGE_KEY_BEST = `${TEST_TIQ_PREFIX}best_score_v1`;
const STORAGE_KEY_SOUND = `${TEST_TIQ_PREFIX}sound_on_v1`;
const LETTERS = ["A", "B", "C", "D"];

let currentFontSize = parseInt(localStorage.getItem(FONT_KEY) || "15", 10);
if (!Number.isFinite(currentFontSize) || currentFontSize < 12 || currentFontSize > 22) {
  currentFontSize = 15;
}
document.documentElement.style.setProperty("--app-font-size", `${currentFontSize}px`);

function updateFontSize(delta) {
  const next = currentFontSize + delta;
  if (next < 12 || next > 22) return;
  currentFontSize = next;
  localStorage.setItem(FONT_KEY, String(currentFontSize));
  document.documentElement.style.setProperty("--app-font-size", `${currentFontSize}px`);
}

document.getElementById("fontDecBtn")?.addEventListener("click", () => updateFontSize(-1));
document.getElementById("fontIncBtn")?.addEventListener("click", () => updateFontSize(1));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightSearchTerm(text, query) {
  const escaped = escapeHtml(text);
  const trimmed = query.trim();
  const regex = trimmed
    ? new RegExp(`(${escapeHtml(trimmed).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
    : null;

  return escaped
    .split(/(\d+(?:[.,]\d+)?)/g)
    .map(part => {
      const marked = regex ? part.replace(regex, '<mark class="search-mark">$1</mark>') : part;
      return /^\d+(?:[.,]\d+)?$/.test(part)
        ? `<span class="num-highlight">${marked}</span>`
        : marked;
    })
    .join("");
}

function getRank(points) {
  if (points >= 600) return "Baş dispetçer";
  if (points >= 300) return "Maşinist";
  if (points >= 100) return "Maşinist köməkçisi";
  return "Stajçı";
}

function getBestScore() {
  const v = parseInt(localStorage.getItem(STORAGE_KEY_BEST) || "0", 10);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function saveBestScore(val) {
  const best = getBestScore();
  if (val > best) {
    localStorage.setItem(STORAGE_KEY_BEST, String(val));
    return val;
  }
  return best;
}

function getWrongIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY_WRONG) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWrongIds(ids) {
  const uniqueSorted = [...new Set(ids)].sort((a, b) => a - b);
  localStorage.setItem(STORAGE_KEY_WRONG, JSON.stringify(uniqueSorted));
}

function addWrongId(id) {
  const ids = getWrongIds();
  if (!ids.includes(id)) {
    ids.push(id);
    saveWrongIds(ids);
  }
}

function removeWrongId(id) {
  saveWrongIds(getWrongIds().filter(x => x !== id));
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/test_tiq/service-worker.js", { scope: "/test_tiq/" }).catch(() => {});
  });
}
