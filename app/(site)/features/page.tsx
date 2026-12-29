import InfoPage, { type InfoData } from "@/features/ui/InfoPage";

const page: InfoData = {
  title: "Features",
  intro: "What GatePass does before, during and after your event.",
  blocks: [
    {
      h: "QR tickets",
      p: "Every guest gets a personal ticket page with a unique code. It opens in a browser, so there is nothing to install.",
      list: [
        "Guests show the code from their phone",
        "Each ticket belongs to one person on your list",
        "Remind guests to open their ticket before reaching the door",
      ],
    },
    {
      h: "Fast scanning",
      p: "Officers scan with the camera on a phone or laptop, so you don’t need to buy or borrow a scanner.",
      list: [
        "Allow camera access when the browser asks",
        "Turn up screen brightness if a code is hard to read",
        "Add a second officer when the line gets long",
      ],
    },
    {
      h: "Live headcount",
      p: "The count refreshes every few seconds while people arrive, so you can decide when to begin.",
      list: ["See arrivals as they happen", "Works with more than one officer scanning", "No hand counting afterwards"],
    },
    {
      h: "Walk-ins",
      p: "Someone who is not on the list can be added at the door and checked in right away.",
      list: [
        "Keeps everyone in one record",
        "No separate paper list",
        "Check the spelling of the name and section as you add it",
      ],
    },
    {
      h: "Import and export",
      p: "Bring your guest list in as a CSV file and take the attendance out the same way.",
      list: [
        "Use name and section columns",
        "Open exports in any spreadsheet app",
        "Attach the file to your event report",
      ],
    },
    {
      h: "Controlled access",
      p: "Only signed-in officers who have been approved can see the attendee list.",
      list: [
        "Ask for approval before event day",
        "Sign out on shared devices",
        "Share exported files only with people who need them",
      ],
    },
  ],
  more: "Who uses what",
  qa: [
    ["Officers", "Scan guests, add walk-ins and watch the live count."],
    ["Students", "Open their ticket and show it at the door."],
    ["Admins", "Review attendance and export the records."],
  ],
};

export default function FeaturesPage() {
  return <InfoPage page={page} n="01" tag="What it does" accent="#c8f169" />;
}
