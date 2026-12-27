"use client";
import { useState } from "react";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import { PALETTES, readableUnderDark, readableUnderWhite, type Density, type Prefs, type Theme } from "@/features/prefs/prefs";

const THEMES: [Theme, string][] = [["system", "System"], ["light", "Light"], ["dark", "Dark"]];
const DENSITIES: [Density, string][] = [["comfortable", "Comfortable"], ["compact", "Compact"]];
const SWITCHES: [keyof Pick<Prefs, "motion" | "sound" | "vibrate">, string, string][] = [
  ["motion", "Animations", "Slides, fades and moving highlights."],
  ["sound", "Scanner sound", "A short beep after every scan."],
  ["vibrate", "Scanner vibration", "A buzz on phones and tablets."],
];

export default function PreferencesForm() {
  const { prefs, setPrefs } = usePrefs();
  const [err, setErr] = useState("");

  const pickPalette = (id: string) => {
    const p = PALETTES.find(x => x.id === id);
    if (!p) return;
    setErr("");
    setPrefs({ palette: id, accent: p.accent, hot: p.hot, cool: p.cool });
  };
  const custom = (key: "accent" | "hot" | "cool", value: string) => {
    const ok = key === "hot" ? readableUnderWhite(value) : readableUnderDark(value);
    if (!ok) return setErr(key === "hot" ? "Pick a darker highlight so white text stays readable." : "Pick a lighter color so dark text stays readable.");
    setErr("");
    setPrefs({ palette: "custom", ...({ [key]: value } as Partial<Prefs>) });
  };

  return (
    <div className="ap-prefs">
      <div className="field">
        <label>Theme</label>
        <div className="ap-seg" role="radiogroup" aria-label="Theme">
          {THEMES.map(([key, label]) => <button type="button" key={key} role="radio" aria-checked={prefs.theme === key} className={prefs.theme === key ? "on" : ""} onClick={() => setPrefs({ theme: key })}>{label}</button>)}
        </div>
      </div>

      <div className="field">
        <label>Color palette</label>
        <div className="ap-swatches">
          {PALETTES.map(p => (
            <button type="button" key={p.id} className={`ap-swatch ${prefs.palette === p.id ? "on" : ""}`} aria-pressed={prefs.palette === p.id} onClick={() => pickPalette(p.id)}>
              <i style={{ background: p.accent }} /><i style={{ background: p.hot }} /><i style={{ background: p.cool }} />{p.name}
            </button>
          ))}
        </div>
        <div className="ap-colors">
          {([["accent", "Main color"], ["hot", "Highlight"], ["cool", "Second color"]] as const).map(([key, label]) => (
            <label key={key}>{label}<input type="color" value={prefs[key]} onChange={e => custom(key, e.target.value)} /></label>
          ))}
        </div>
        {err && <p className="err" role="alert">{err}</p>}
      </div>

      <div className="field">
        <label>Spacing</label>
        <div className="ap-seg" role="radiogroup" aria-label="Spacing">
          {DENSITIES.map(([key, label]) => <button type="button" key={key} role="radio" aria-checked={prefs.density === key} className={prefs.density === key ? "on" : ""} onClick={() => setPrefs({ density: key })}>{label}</button>)}
        </div>
      </div>

      <div>
        {SWITCHES.map(([key, title, note]) => (
          <label key={key} className="ap-switch">
            <span><b>{title}</b><br /><small className="ap-muted">{note}</small></span>
            <input type="checkbox" checked={prefs[key]} onChange={e => setPrefs({ [key]: e.target.checked } as Partial<Prefs>)} />
          </label>
        ))}
      </div>
      <p className="hint">These settings are saved on this device.</p>
    </div>
  );
}