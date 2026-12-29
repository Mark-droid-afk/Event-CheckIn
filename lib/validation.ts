export type Rule = { allow: RegExp; test: RegExp; max: number; msg: string };
export const RULES = {
  name: {
    allow: /[^\p{L}\p{M} .'-]/gu,
    test: /^\p{L}[\p{L}\p{M} .'-]{1,79}$/u,
    max: 80,
    msg: "Use letters, spaces, . ' or - only (2 to 80 characters).",
  },
  email: {
    allow: /[^A-Za-z0-9@._+-]/g,
    test: /^[A-Za-z0-9._+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/,
    max: 100,
    msg: "Enter a valid email like name@example.com.",
  },
  eventName: {
    allow: /[^\p{L}\p{N}\p{M} .,&():'-]/gu,
    test: /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .,&():'-]{1,99}$/u,
    max: 100,
    msg: "Use letters, numbers, spaces and . , & ( ) : ' - only (2 to 100 characters).",
  },
  section: {
    allow: /[^\p{L}\p{N} .-]/gu,
    test: /^[\p{L}\p{N} .-]{0,30}$/u,
    max: 30,
    msg: "Use letters, numbers, spaces, . and - only (up to 30 characters).",
  },
  message: {
    allow: /[^\p{L}\p{N}\p{M} .,!?'"():;&@#%/+\n-]/gu,
    test: /^[\p{L}\p{N}\p{M} .,!?'"():;&@#%/+\n-]{10,400}$/u,
    max: 400,
    msg: "Write 10 to 400 characters. Letters, numbers and basic punctuation only.",
  },
  code: {
    allow: /[^A-Fa-f0-9-]/g,
    test: /^[A-Fa-f0-9-]{8,36}$/,
    max: 36,
    msg: "Type the 8-character code from the ticket.",
  },
  number: { allow: /\D/g, test: /^([1-9]\d{0,4})?$/, max: 5, msg: "Enter a number from 1 to 99999, or leave empty." },
  extra: {
    allow: /[^\p{L}\p{N}\p{M} .,&()'/+-]/gu,
    test: /^[\p{L}\p{N}\p{M} .,&()'/+-]{0,60}$/u,
    max: 60,
    msg: "Use letters, numbers and basic punctuation only.",
  },
  fields: {
    allow: /[^\p{L}\p{N}\p{M} .,:&()'/+\n-]/gu,
    test: /^[\p{L}\p{N}\p{M} .,:&()'/+\n-]{0,600}$/u,
    max: 600,
    msg: "Use one field per line: Label: option, option",
  },
  text: {
    allow: /[^\p{L}\p{N}\p{M} .,!?'"():;&@#%/+\n-]/gu,
    test: /^[\p{L}\p{N}\p{M} .,!?'"():;&@#%/+\n-]{0,600}$/u,
    max: 600,
    msg: "Up to 600 characters. Letters, numbers and basic punctuation only.",
  },
  search: {
    allow: /[^\p{L}\p{N} .'-]/gu,
    test: /^[\p{L}\p{N} .'-]{0,50}$/u,
    max: 50,
    msg: "Use letters, numbers, spaces, . ' and - only.",
  },
} satisfies Record<string, Rule>;
export const clean = (v: string, r: Rule) =>
  v
    .replace(/<[^>]*>/g, "")
    .replace(r.allow, "")
    .slice(0, r.max);
export const check = (v: string, r: Rule) => (r.test.test(v.trim()) ? "" : r.msg);
export function checkPassword(p: string) {
  if (p.length < 8 || p.length > 72) return "Use 8 to 72 characters.";
  if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p))
    return "Include a lowercase letter, an uppercase letter and a number.";
  return "";
}
export function checkDate(d: string) {
  const t = Date.parse(`${d}T00:00:00Z`);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d;
  const y = Number(d.slice(0, 4));
  return ok && y >= 2020 && y <= 2100 ? "" : "Pick a valid date between 2020 and 2100.";
}
