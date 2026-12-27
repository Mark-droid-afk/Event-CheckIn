"use client";
import { useEffect, useRef, useState } from "react";
import { usePrefs } from "@/features/prefs/PrefsProvider";
import { scanTicket } from "@/features/attendance/data/attendanceRepository";
import { describeScan, type ScanMode, type Tone } from "@/features/attendance/domain/attendance";
import { cue } from "./cue";

type Props = { eventId: string; sessionId: string; onDone: () => void };
const MODES: [ScanMode, string][] = [["in", "Time in"], ["out", "Time out"]];

export default function Scanner({ eventId, sessionId, onDone }: Props) {
  const { prefs } = usePrefs();
  const [on, setOn] = useState(false);
  const [mode, setMode] = useState<ScanMode>("in");
  const [result, setResult] = useState<{ tone: Tone; text: string } | null>(null);
  const last = useRef("");

  // the camera callback is created once, so it reads the latest values from here
  const latest = useRef({ prefs, mode, sessionId, onDone });
  latest.current = { prefs, mode, sessionId, onDone };

  useEffect(() => { last.current = ""; setResult(null); }, [mode, sessionId]);

  useEffect(() => {
    if (!on) return;
    let stop = () => {}, dead = false;
    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (dead) return;
      const scanner = new Html5QrcodeScanner("reader", { fps: 8, qrbox: 220 }, false);
      scanner.render(async code => {
        if (code === last.current) return;
        last.current = code;
        setTimeout(() => { if (last.current === code) last.current = ""; }, 3000);
        const now = latest.current;
        const r = await scanTicket(eventId, now.sessionId, code, now.mode);
        const message = describeScan(r.result, r.person);
        setResult(message);
        cue(message.tone, now.prefs);
        now.onDone();
      }, () => {});
      stop = () => { scanner.clear().catch(() => {}); };
    });
    return () => { dead = true; stop(); };
  }, [on, eventId]);

  return (
    <section className="tile wide">
      <h2>Scan</h2>
      <div className="ap-filters">
        {MODES.map(([key, label]) => <button key={key} className={`ap-tab ${mode === key ? "on" : ""}`} onClick={() => setMode(key)}>{label}</button>)}
      </div>
      <button onClick={() => setOn(!on)}>{on ? "Stop camera" : "Start camera"}</button>
      {on && <div id="reader" />}
      {result && <p role="status" className={`ap-result ${result.tone}`}>{result.text}</p>}
    </section>
  );
}