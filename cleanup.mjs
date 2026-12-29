// Removes old files that are no longer used. Run once inside event-checkin:  node cleanup.mjs
import fs from "node:fs";

const OLD = [
  "features/checkin/checkIn.ts",
  "features/reports/exportCsv.ts",
  "features/settings/PreferencesForm.tsx",
  "lib/download.ts",
];
if (!fs.existsSync("features")) {
  console.error("Run this inside the event-checkin folder.");
  process.exit(1);
}
for (const file of OLD) {
  if (!fs.existsSync(file)) continue;
  fs.rmSync(file);
  console.log("removed", file);
}
console.log("Done.");
