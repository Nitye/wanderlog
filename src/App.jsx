import React, { useEffect, useMemo, useState, useRef } from "react";
import { feature } from "topojson-client";
import Globe from "./components/Globe.jsx";
import CountryPanel from "./components/CountryPanel.jsx";
import ContinentsPanel from "./components/ContinentsPanel.jsx";
import ChecklistModal from "./components/ChecklistModal.jsx";
import { countryMeta } from "./lib/countries.js";
import {
  loadData, saveData, blankRecord, exportJSON, importJSON,
  today, durationDays, colorForDays,
} from "./lib/storage.js";

export default function App() {
  const [features, setFeatures] = useState([]);
  const [metaById, setMetaById] = useState({});
  const [data, setData] = useState(() => loadData());
  const [selectedId, setSelectedId] = useState(null);
  const [spinning, setSpinning] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [suggesting, setSuggesting] = useState(false); // random pick awaiting approval
  const [search, setSearch] = useState("");
  const [checklist, setChecklist] = useState(false);
  const [focusNonce, setFocusNonce] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const fileRef = useRef(null);

  // Load the world map once.
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}countries-50m.json`)
      .then((r) => r.json())
      .then((topo) => {
        const fc = feature(topo, topo.objects.countries);
        const feats = fc.features.map((f) => ({ ...f, id: String(f.id).padStart(3, "0") }));
        setFeatures(feats);
        const map = {};
        for (const f of feats) map[f.id] = countryMeta(f.id, f.properties?.name);
        setMetaById(map);
      });
  }, []);

  useEffect(() => { saveData(data); }, [data]);

  const records = data.countries;
  const selectedMeta = selectedId ? metaById[selectedId] : null;
  const selectedRecord = selectedId ? records[selectedId] : null;

  function selectCountry(id, { keepSuggest = false } = {}) {
    setSelectedId(id);
    if (id) setSpinning(false);
    setSheetOpen(false);
    if (!keepSuggest) setSuggesting(false);
  }

  // Select AND rotate the globe to bring the country into view (list/search picks).
  function focusCountry(id, opts) {
    selectCountry(id, opts);
    if (id) setFocusNonce((n) => n + 1);
  }

  // Create/replace a record so it recomputes its colour if it's finished.
  function writeRecord(id, rec) {
    const next = { ...rec };
    if (next.finishDate) next.color = colorForDays(durationDays(next));
    else next.color = null;
    setData((d) => ({ ...d, countries: { ...d.countries, [id]: next } }));
  }

  function updateRecord(field, value) {
    writeRecord(selectedId, { ...records[selectedId], [field]: value });
  }

  // Begin a study session (from a manual pick or an approved random suggestion).
  function startStudy() {
    if (!selectedId || !metaById[selectedId]) return;
    writeRecord(selectedId, blankRecord(metaById[selectedId]));
    setSuggesting(false);
    setSheetOpen(true);
  }

  // Mark the current study finished — stamps today's date and colours it.
  function finishStudy() {
    const rec = records[selectedId];
    if (!rec) return;
    writeRecord(selectedId, { ...rec, finishDate: rec.finishDate || today() });
  }

  function forget() {
    setData((d) => {
      const next = { ...d.countries };
      delete next[selectedId];
      return { ...d, countries: next };
    });
    setSheetOpen(false);
  }

  function rollRandom() {
    const id = pickRandomId(features, records, metaById);
    if (id) { focusCountry(id, { keepSuggest: true }); setSuggesting(true); }
  }

  async function onImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await importJSON(file);
      setData(parsed);
      setSelectedId(null);
      alert("Imported ✓");
    } catch (err) {
      alert("Could not import: " + err.message);
    }
    e.target.value = "";
  }

  // Search-to-select (manual entry, e.g. start with Uruguay).
  const allNames = useMemo(
    () => Object.entries(metaById).map(([id, m]) => ({ id, name: m.name })).sort((a, b) => a.name.localeCompare(b.name)),
    [metaById]
  );
  function onSearchChange(v) {
    setSearch(v);
    const hit = allNames.find((m) => m.name.toLowerCase() === v.trim().toLowerCase());
    if (hit) { focusCountry(hit.id); setSearch(""); setSearchOpen(false); }
  }

  const learnedCount = Object.values(records).filter((r) => r.finishDate).length;
  const state = !selectedRecord ? "new" : selectedRecord.finishDate ? "done" : "wip";

  return (
    <div className="app">
      <header className="topbar">
        <h1><span className="logo">🧭</span><span className="btn-label"> Wanderlog</span></h1>
        <button className="stats" onClick={() => setChecklist(true)} title="See the full country checklist">
          {learnedCount}<span className="btn-label"> / {features.length || "…"}</span> logged
        </button>
        <button
          className="search-toggle"
          title="Find a country"
          aria-label="Find a country"
          onClick={() => { setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 0); }}
        >🔍</button>
        <input
          ref={searchRef}
          className={"search" + (searchOpen ? " open" : "")}
          list="country-names"
          placeholder="🔍 pick a country…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onBlur={() => { if (!search) setSearchOpen(false); }}
        />
        <datalist id="country-names">
          {allNames.map((m) => <option key={m.id} value={m.name} />)}
        </datalist>
        <div className="actions">
          <button className="primary" onClick={rollRandom}>🎲<span className="btn-label"> Random</span></button>
          <button onClick={() => setSpinning((s) => !s)} title={spinning ? "Pause" : "Spin"}>
            {spinning ? "⏸" : "▶"}<span className="btn-label">{spinning ? " Pause" : " Spin"}</span>
          </button>
          <button onClick={() => exportJSON(data)} title="Export data" aria-label="Export">⬇</button>
          <button onClick={() => fileRef.current?.click()} title="Import data" aria-label="Import">⬆</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
        </div>
      </header>

      <main className="stage">
        <Globe
          features={features}
          records={records}
          selectedId={selectedId}
          spinning={spinning}
          focusId={selectedId}
          focusNonce={focusNonce}
          onSelect={(id) => selectCountry(id)}
        />
        <ContinentsPanel
          features={features}
          metaById={metaById}
          records={records}
          selectedId={selectedId}
          onPick={(id) => focusCountry(id)}
        />
      </main>

      {selectedMeta && (
        <div className={"sheet" + (sheetOpen ? " open" : "")}>
          <div className="ribbon">
            <span className="flag">{selectedMeta.flag}</span>
            <span className="ribbon-name">{selectedMeta.name}</span>

            {suggesting && state === "new" ? (
              <span className="ribbon-actions">
                <span className="suggest-tag">random pick —</span>
                <button className="primary" onClick={startStudy}>✓ Wandered</button>
                <button onClick={rollRandom}>🎲 Reroll</button>
              </span>
            ) : state === "new" ? (
              <button className="primary pull" onClick={startStudy}>🧭 Wandered</button>
            ) : (
              <button className="pull" onClick={() => setSheetOpen((o) => !o)}>
                {sheetOpen ? "▾ Close" : state === "wip" ? "▴ Continue" : "▴ View / edit"}
              </button>
            )}

            <button className="x" onClick={() => { setSelectedId(null); setSheetOpen(false); setSuggesting(false); }}>✕</button>
          </div>

          {sheetOpen && selectedRecord && (
            <div className="sheet-content">
              <CountryPanel
                record={selectedRecord}
                onChange={updateRecord}
                onFinish={finishStudy}
                onForget={forget}
              />
            </div>
          )}
        </div>
      )}

      {checklist && (
        <ChecklistModal
          features={features}
          metaById={metaById}
          records={records}
          onClose={() => setChecklist(false)}
          onPick={(id) => focusCountry(id)}
        />
      )}
    </div>
  );
}

// Pick a random country you HAVEN'T logged/started yet (falls back to any).
function pickRandomId(features, records, metaById) {
  if (!features.length) return null;
  const fresh = features.filter((f) => !records[f.id] && metaById[f.id]?.alpha2);
  const pool = fresh.length ? fresh : features;
  return pool[Math.floor(Math.random() * pool.length)].id;
}
