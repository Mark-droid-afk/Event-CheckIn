"use client";
import { useEffect, useRef, useState } from "react";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import { checkIn } from "./checkIn";
import { cue, type Kind } from "./cue";

type Result = { kind: Kind; text: string };
const classify = (text: string): Kind => (text.startsWith("Admitted") ? "ok" : text.startsWith("Already") ? "warn" : "bad");

export default function Scanner({ eventId, onDone }: { eventId: string; onDone: () => void }) {
  const { prefs } = usePrefs();
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const [on, setOn] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const last = useRef("");

  useEffect(() => {
    if (!on) return;
    let stop = () => {}, dead = false;
    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (dead) return;
      const scanner = new Html5QrcodeScanner("reader", { fps: 8, qrbox: 220 }, false);
      scanner.render(async code => {
        if (code === last.current) return;
        last.current = code;
        setTimeout(() => { if (last.current === code) last.current = ""; }, 3000); // allows a second look after 3 seconds
        const text = await checkIn(eventId, code);
        const kind = classify(text);
        setResult({ kind, text });
        cue(kind, prefsRef.current);
        onDone();
      }, () => {});
      stop = () => { scanner.clear().catch(() => {}); };
    });
    return () => { dead = true; stop(); };
  }, [on, eventId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="tile wide">
      <h2>Scan</h2>
      <button onClick={() => setOn(!on)}>{on ? "Stop camera" : "Start camera"}</button>
      {on && <div id="reader" />}
      {result && <p role="status" className={`ap-result ${result.kind}`}>{result.text}</p>}
    </section>
  );
}