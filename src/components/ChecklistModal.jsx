import React, { useMemo, useState } from "react";

// Full-catalogue modal: every country grouped by continent with a tick (logged),
// a dashed box (in progress), or an empty box (untouched). Opens from the stat.
// Props: features, metaById, records, onClose, onPick(id)
export default function ChecklistModal({ features, metaById, records, onClose, onPick }) {
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const acc = {};
    for (const f of features) {
      const m = metaById[f.id];
      if (!m || !m.continent) continue;
      const rec = records[f.id];
      const stateRank = rec ? (rec.finishDate ? 2 : 1) : 0;
      (acc[m.continent] ||= { name: m.continentName, items: [], done: 0, total: 0 })
        .items.push({ id: f.id, name: m.name, flag: m.flag, state: stateRank });
    }
    for (const g of Object.values(acc)) {
      g.total = g.items.length;
      g.done = g.items.filter((i) => i.state === 2).length;
      g.items.sort((a, b) => a.name.localeCompare(b.name));
    }
    return Object.values(acc).sort((a, b) => a.name.localeCompare(b.name));
  }, [features, metaById, records]);

  const needle = q.trim().toLowerCase();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>All countries</h2>
          <input
            className="search"
            placeholder="🔍 filter…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="x" onClick={onClose}>✕</button>
        </header>

        <div className="modal-body">
          {groups.map((g) => {
            const items = needle
              ? g.items.filter((i) => i.name.toLowerCase().includes(needle))
              : g.items;
            if (!items.length) return null;
            return (
              <section key={g.name} className="check-group">
                <h3>{g.name} <span className="cont-frac">{g.done}/{g.total}</span></h3>
                <ul className="check-list">
                  {items.map((i) => (
                    <li key={i.id}>
                      <button
                        className={"check-item s" + i.state}
                        onClick={() => { onPick(i.id); onClose(); }}
                      >
                        <span className="box">{i.state === 2 ? "✓" : i.state === 1 ? "–" : ""}</span>
                        <span className="c-flag">{i.flag}</span>
                        <span className="c-name">{i.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <footer className="modal-foot">
          <span><span className="box s2mini">✓</span> logged</span>
          <span><span className="box s1mini">–</span> in progress</span>
          <span><span className="box s0mini"></span> not yet</span>
        </footer>
      </div>
    </div>
  );
}
