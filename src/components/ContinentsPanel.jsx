import React, { useMemo, useState } from "react";

// Top-left overlay: per-continent progress, collapsible.
// Picking a continent drills into a submenu (the other continents hide) that
// lists the countries explored there in a fixed-height, scrollable list.
// Props:
//   features   : all map features (with .id)
//   metaById   : { id: { name, flag, continent, continentName } }
//   records    : { id: {...} } learned countries
//   onPick(id) : select a country
export default function ContinentsPanel({ features, metaById, records, selectedId, onPick }) {
  const [collapsed, setCollapsed] = useState(false);
  const [openCode, setOpenCode] = useState(null); // continent drilled into

  // Totals + explored counts per continent.
  const stats = useMemo(() => {
    const acc = {}; // code -> { name, total, done, countries: [] }
    for (const f of features) {
      const m = metaById[f.id];
      if (!m || !m.continent) continue;
      const c = (acc[m.continent] ||= {
        code: m.continent,
        name: m.continentName,
        total: 0,
        done: 0,
        countries: [],
      });
      c.total += 1;
      const rec = records[f.id];
      if (rec) {
        if (rec.finishDate) c.done += 1;
        c.countries.push({ id: f.id, ...m, finished: !!rec.finishDate });
      }
    }
    for (const c of Object.values(acc))
      c.countries.sort((a, b) => a.name.localeCompare(b.name));
    return Object.values(acc).sort((a, b) => a.name.localeCompare(b.name));
  }, [features, metaById, records]);

  if (!stats.length) return null;

  const openCont = openCode ? stats.find((c) => c.code === openCode) : null;

  return (
    <div className="continents">
      <div className="cont-head">
        {openCont ? (
          <button className="back" onClick={() => setOpenCode(null)}>‹ Back</button>
        ) : (
          <strong>Progress</strong>
        )}
        <button className="collapse" onClick={() => setCollapsed((c) => !c)}>
          {collapsed ? "▸" : "▾"}
        </button>
      </div>

      {!collapsed && !openCont && (
        <ul className="cont-list">
          {stats.map((c) => {
            const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
            return (
              <li key={c.code}>
                <button className="cont-row" onClick={() => setOpenCode(c.code)}>
                  <span className="cont-name">{c.name}</span>
                  <span className="cont-frac">{c.done}/{c.total}</span>
                  <span className="chev">›</span>
                  <span className="bar">
                    <span className="bar-fill" style={{ width: pct + "%" }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {!collapsed && openCont && (
        <div className="submenu">
          <div className="submenu-title">
            {openCont.name}
            <span className="cont-frac">{openCont.done}/{openCont.total}</span>
          </div>
          <div className="cont-countries">
            {openCont.countries.length === 0 ? (
              <p className="none">Nothing explored here yet — go study one!</p>
            ) : (
              <ul>
                {openCont.countries.map((x) => (
                  <li key={x.id}>
                    <button
                      className={"chip" + (x.id === selectedId ? " on" : "")}
                      onClick={() => onPick(x.id)}
                    >
                      {x.finished ? (
                        <span className="dot" style={{ background: records[x.id].color }} />
                      ) : (
                        <span className="dot wip" title="in progress" />
                      )}
                      {x.flag} {x.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
