// Removes old files that are no longer used. Run once inside event-checkin:  node cleanup.mjs
import fs from "node:fs";
import path from "node:path";

const OLD = [
  "features/checkin/checkIn.ts",
  "features/reports/exportCsv.ts",
  "features/settings/PreferencesForm.tsx",
  "lib/download.ts",
  "features/ai/ChatPanel.tsx",
  "app/(app)/dashboard/assistant/page.tsx",
  "app/(app)/member/assistant/page.tsx",
];
if (!fs.existsSync("features")) {
  console.error("Run this inside the event-checkin folder.");
  process.exit(1);
}
for (const file of OLD) {
  if (!fs.existsSync(file)) continue;
  fs.rmSync(file);
  console.log("removed", file);
  const folder = path.dirname(file);
  if (fs.readdirSync(folder).length === 0) fs.rmdirSync(folder);
}
// Next.js keeps types for deleted pages in .next, so start it fresh.
fs.rmSync(".next", { recursive: true, force: true });
console.log("Done.");
