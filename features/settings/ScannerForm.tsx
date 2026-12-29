"use client";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import { cue, type Kind } from "@/features/checkin/cue";
import ToggleRow from "./ToggleRow";

const TESTS: [Kind, string][] = [
  ["ok", "Admitted"],
  ["warn", "Already in"],
  ["bad", "Rejected"],
];

export default function ScannerForm() {
  const { prefs, setPrefs } = usePrefs();
  return (
    <div>
      <ToggleRow
        title="Scanner sound"
        note="A short beep after every scan."
        checked={prefs.sound}
        onChange={(sound) => setPrefs({ sound })}
      />
      <ToggleRow
        title="Scanner vibration"
        note="A buzz on phones and tablets."
        checked={prefs.vibrate}
        onChange={(vibrate) => setPrefs({ vibrate })}
      />
      <h3 className="ap-label">Try the signals</h3>
      <div className="ap-actions">
        {TESTS.map(([kind, label]) => (
          <button type="button" key={kind} className={`ap-result ${kind}`} onClick={() => cue(kind, prefs)}>
            {label}
          </button>
        ))}
      </div>
      <p className="hint">Saved on this device.</p>
    </div>
  );
}
