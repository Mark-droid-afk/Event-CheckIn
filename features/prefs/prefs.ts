export type Theme = "system" | "light" | "dark";
export type Density = "comfortable" | "compact";
export type Prefs = {
  theme: Theme;
  palette: string;
  accent: string;
  hot: string;
  cool: string;
  density: Density;
  motion: boolean;
  sound: boolean;
  vibrate: boolean;
};
type Palette = { id: string; name: string; accent: string; hot: string; cool: string };

export const PALETTES: Palette[] = [
  { id: "gatepass", name: "GatePass", accent: "#c8f169", hot: "#ff6b6b", cool: "#22d3ee" },
  { id: "sunset", name: "Sunset", accent: "#ffd166", hot: "#ef476f", cool: "#f9a8d4" },
  { id: "ocean", name: "Ocean", accent: "#7dd3fc", hot: "#f43f5e", cool: "#a5f3fc" },
  { id: "forest", name: "Forest", accent: "#86efac", hot: "#f97316", cool: "#5eead4" },
  { id: "grape", name: "Grape", accent: "#d8b4fe", hot: "#e11d48", cool: "#67e8f9" },
];

const DEFAULT_PREFS: Prefs = {
  theme: "system",
  palette: "gatepass",
  accent: "#c8f169",
  hot: "#ff6b6b",
  cool: "#22d3ee",
  density: "comfortable",
  motion: true,
  sound: true,
  vibrate: true,
};

const KEY = "gp-prefs";

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Accent and cool colors sit under dark text, so they must be light enough to read. */
export const readableUnderDark = (hex: string) => isHex(hex) && luminance(hex) >= 0.3;
/** The highlight color sits under white text, so it must be dark enough. */
export const readableUnderWhite = (hex: string) => isHex(hex) && luminance(hex) <= 0.45;

function sanitize(raw: Partial<Prefs>): Prefs {
  const d = DEFAULT_PREFS;
  return {
    theme: raw.theme === "light" || raw.theme === "dark" ? raw.theme : "system",
    palette: typeof raw.palette === "string" ? raw.palette : d.palette,
    accent: readableUnderDark(raw.accent ?? "") ? raw.accent! : d.accent,
    hot: readableUnderWhite(raw.hot ?? "") ? raw.hot! : d.hot,
    cool: readableUnderDark(raw.cool ?? "") ? raw.cool! : d.cool,
    density: raw.density === "compact" ? "compact" : "comfortable",
    motion: raw.motion !== false,
    sound: raw.sound !== false,
    vibrate: raw.vibrate !== false,
  };
}
export function loadPrefs(): Prefs {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return DEFAULT_PREFS;
  }
}
export function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}
