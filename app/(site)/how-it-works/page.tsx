import InfoPage, { type InfoData } from "@/features/ui/InfoPage";

const page: InfoData = {
  title: "How it works",
  intro: "Follow these four steps from an empty event to a finished attendance report.",
  blocks: [
    {
      h: "1. Create the event",
      p: "Sign in as an approved officer, add your event and import the guest list.",
      list: [
        "Prepare a CSV with name and section columns",
        "Remove duplicate names before importing",
        "Check the list once it is in",
      ],
    },
    {
      h: "2. Share the tickets",
      p: "Each person on the list gets a personal QR ticket. Send it through the channel your group already reads.",
      list: [
        "Send tickets a few days early",
        "Ask guests to keep their own link private",
        "Remind everyone the day before",
      ],
    },
    {
      h: "3. Scan at the door",
      p: "Officers scan each ticket as guests arrive and watch the count grow.",
      list: [
        "Charge phones and laptops first",
        "Test one scan before opening the doors",
        "Give walk-ins their own short line",
      ],
    },
    {
      h: "4. Export the results",
      p: "When the event ends, download the attendance as a CSV file.",
      list: [
        "Export on the same day",
        "Name the file with the event and date",
        "Send it to your adviser or add it to your report",
      ],
    },
  ],
  more: "Event day checklist",
  qa: [
    ["Internet", "Check the signal at the entrance beforehand."],
    ["Devices", "Bring a charger or power bank."],
    ["People", "Decide who scans and who handles walk-ins."],
  ],
};

export default function HowItWorksPage() {
  return <InfoPage page={page} n="02" tag="Step by step" accent="#ff6b6b" />;
}
