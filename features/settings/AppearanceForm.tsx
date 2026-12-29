"use client";
import { useState } from "react";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import {
  PALETTES,
  readableUnderDark,
  readableUnderWhite,
  type Density,
  type Prefs,
  type Theme,
} from "@/features/prefs/prefs";
import ToggleRow from "./ToggleRow";

const THEMES: [Theme, string][] = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
];
const DENSITIES: [Density, string][] = [
  ["comfortable", "Comfortable"],
  ["compact", "Compact"],
];
const COLORS = [
  ["accent", "Main color"],
  ["hot", "Highlight"],
  ["cool", "Second color"],
] as const;

export default function AppearanceForm() {
  const { prefs, setPrefs } = usePrefs();
  const [err, setErr] = useState("");

  const pickPalette = (id: string) => {
    const p = PALETTES.find((x) => x.id === id);
    if (!p) return;
    setErr("");
    setPrefs({ palette: id, accent: p.accent, hot: p.hot, cool: p.cool });
  };
  const custom = (key: "accent" | "hot" | "cool", value: string) => {
    const ok = key === "hot" ? readableUnderWhite(value) : readableUnderDark(value);
    if (!ok)
      return setErr(
        key === "hot"
          ? "Pick a darker highlight so white text stays readable."
          : "Pick a lighter color so dark text stays readable.",
      );
    setErr("");
    setPrefs({ palette: "custom", ...({ [key]: value } as Partial<Prefs>) });
  };

  return (
    <div>
      <h3 className="ap-label">Theme</h3>
      <div className="ap-tiles" role="radiogroup" aria-label="Theme">
        {THEMES.map(([key, label]) => (
          <button
            type="button"
            key={key}
            role="radio"
            aria-checked={prefs.theme === key}
            className={`ap-tile ${prefs.theme === key ? "on" : ""}`}
            onClick={() => setPrefs({ theme: key })}
          >
            <span className={`ap-mock ${key}`}>
              <i />
              <i />
              <i />
            </span>
            {label}
          </button>
        ))}
      </div>

      <h3 className="ap-label">Color palette</h3>
      <div className="ap-tiles">
        {PALETTES.map((p) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={prefs.palette === p.id}
            className={`ap-tile ${prefs.palette === p.id ? "on" : ""}`}
            onClick={() => pickPalette(p.id)}
          >
            <span className="ap-band">
              <i style={{ background: p.accent }} />
              <i style={{ background: p.hot }} />
              <i style={{ background: p.cool }} />
            </span>
            {p.name}
          </button>
        ))}
      </div>
      <div className="ap-colors">
        {COLORS.map(([key, label]) => (
          <label key={key}>
            <input type="color" value={prefs[key]} onChange={(e) => custom(key, e.target.value)} />
            {label}
          </label>
        ))}
      </div>
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}

      <h3 className="ap-label">Spacing</h3>
      <div className="ap-seg" role="radiogroup" aria-label="Spacing">
        {DENSITIES.map(([key, label]) => (
          <button
            type="button"
            key={key}
            role="radio"
            aria-checked={prefs.density === key}
            className={prefs.density === key ? "on" : ""}
            onClick={() => setPrefs({ density: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <ToggleRow
        title="Animations"
        note="Slides, fades and moving highlights."
        checked={prefs.motion}
        onChange={(motion) => setPrefs({ motion })}
      />
      <p className="hint">Saved on this device.</p>
    </div>
  );
}
