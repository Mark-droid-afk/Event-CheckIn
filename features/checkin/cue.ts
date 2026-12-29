export type Kind = "ok" | "warn" | "bad";

/** A short beep and buzz so officers can scan without looking at the screen. */
export function cue(kind: Kind, opts: { sound: boolean; vibrate: boolean }) {
  if (opts.vibrate && "vibrate" in navigator) navigator.vibrate(kind === "ok" ? 80 : [120, 60, 120]);
  if (!opts.sound) return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = kind === "ok" ? 880 : kind === "warn" ? 520 : 220;
    gain.gain.value = 0.08;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
    setTimeout(() => ctx.close(), 300);
  } catch {}
}
