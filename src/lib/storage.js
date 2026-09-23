// storage.js — all learned-country data lives in the browser (localStorage).
// No login, ever. Export/import lets you commit a JSON backup to your repo.
//
// Data shape:
// {
//   version: 1,
//   countries: {
//     "356": {                     // key = numeric ISO id
//       name: "India",
//       color: "#e07a5f",
//       dateLearned: "2026-09-15",
//       capital: "", languages: "", currency: "", population: "", region: "",
//       history: "", notes: ""
//     }, ...
//   }
// }

const KEY = "world_logger_data_v1";

const EMPTY = { version: 1, countries: {} };

export function loadData() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw);
    if (!parsed.countries) parsed.countries = {};
    return parsed;
  } catch {
    return { ...EMPTY };
  }
}

export function saveData(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

// A fresh study session for a country: in progress (no finishDate yet, no colour).
export function blankRecord(meta) {
  return {
    name: meta.name,
    alpha2: meta.alpha2,
    startDate: today(),
    finishDate: null,
    color: null,
    capital: "",
    languages: "",
    currency: "",
    population: "",
    region: "",
    history: "",
    notes: "",
  };
}

// Whole days between two YYYY-MM-DD strings (>= 0).
export function daysBetween(start, end) {
  if (!start || !end) return 0;
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(0, Math.round(ms / 86400000));
}

// Duration a finished record represents, in days (minimum 1 = same-day).
export function durationDays(rec) {
  if (!rec?.finishDate) return null;
  return Math.max(1, daysBetween(rec.startDate, rec.finishDate));
}

// Map a study duration to a fill colour: quick studies are cool/green,
// longer ones warm through yellow to deep red. Encodes effort at a glance.
const SCALE = [
  { d: 1,  c: [42, 157, 143] },   // teal — same day / a day
  { d: 5,  c: [106, 153, 78] },   // green — a few days
  { d: 12, c: [233, 196, 106] },  // yellow — a couple weeks
  { d: 25, c: [231, 111, 81] },   // orange — a few weeks
  { d: 50, c: [155, 34, 38] },    // deep red — a long haul
];
export function colorForDays(days) {
  const n = Math.max(1, days || 1);
  if (n <= SCALE[0].d) return rgb(SCALE[0].c);
  if (n >= SCALE[SCALE.length - 1].d) return rgb(SCALE[SCALE.length - 1].c);
  for (let i = 0; i < SCALE.length - 1; i++) {
    const a = SCALE[i], b = SCALE[i + 1];
    if (n >= a.d && n <= b.d) {
      const t = (n - a.d) / (b.d - a.d);
      return rgb([0, 1, 2].map((k) => Math.round(a.c[k] + (b.c[k] - a.c[k]) * t)));
    }
  }
  return rgb(SCALE[SCALE.length - 1].c);
}
function rgb([r, g, b]) { return `rgb(${r}, ${g}, ${b})`; }

export function exportJSON(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wanderlog-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importJSON(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object" || !parsed.countries)
          throw new Error("Not a World Logger file");
        resolve(parsed);
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
}
