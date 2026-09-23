import React from "react";
import { durationDays, colorForDays, today } from "../lib/storage.js";

// The editable form body for a country study. Lives inside the bottom sheet.
// Handles both in-progress (no finishDate) and finished records.
// Props: record, onChange(field, value), onFinish(), onForget()
export default function CountryPanel({ record, onChange, onFinish, onForget }) {
  if (!record) return null;
  const finished = !!record.finishDate;
  const dur = durationDays(record);

  return (
    <div className="panel-body">
      <div className="status-row">
        {finished ? (
          <>
            <span className="swatch" style={{ background: record.color }} />
            <span className="status-txt">
              Logged in <strong>{dur} day{dur === 1 ? "" : "s"}</strong>
              <span className="muted"> · colour reflects how long it took</span>
            </span>
          </>
        ) : (
          <>
            <span className="dot-live" />
            <span className="status-txt">Currently studying — hit <strong>Logged</strong> when you're done.</span>
            <button className="primary logbtn" onClick={onFinish}>✓ Logged</button>
          </>
        )}
      </div>

      <div className="grid2">
        <Field label="Started" v={record.startDate} f="startDate" onChange={onChange} type="date" />
        <Field
          label={finished ? "Finished" : "Finished (empty = ongoing)"}
          v={record.finishDate || ""}
          f="finishDate"
          onChange={(f, v) => onChange(f, v || null)}
          type="date"
        />
        <Field label="Capital" v={record.capital} f="capital" onChange={onChange} />
        <Field label="Currency" v={record.currency} f="currency" onChange={onChange} />
        <Field label="Language(s)" v={record.languages} f="languages" onChange={onChange} />
        <Field label="Population" v={record.population} f="population" onChange={onChange} />
        <Field label="Region" v={record.region} f="region" onChange={onChange} />
      </div>

      <Area label="History" v={record.history} f="history" onChange={onChange}
        placeholder="A paragraph on this country's history…" />
      <Area label="Notes — things I learned" v={record.notes} f="notes" onChange={onChange}
        placeholder="Anything interesting: food, culture, facts…" />

      <button className="danger link" onClick={onForget}>
        forget this country
      </button>
    </div>
  );
}

function Field({ label, v, f, onChange, type = "text" }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input type={type} value={v} onChange={(e) => onChange(f, e.target.value)} />
    </div>
  );
}

function Area({ label, v, f, onChange, placeholder }) {
  return (
    <div className="field">
      <label>{label}</label>
      <textarea
        rows={4}
        value={v}
        placeholder={placeholder}
        onChange={(e) => onChange(f, e.target.value)}
      />
    </div>
  );
}
