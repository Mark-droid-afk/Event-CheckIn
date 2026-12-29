import InfoPage, { type InfoData } from "@/features/ui/InfoPage";

const page: InfoData = {
  title: "Event types",
  intro: "How to set up GatePass for the events schools and organizations run.",
  blocks: [
    {
      h: "Assemblies",
      p: "Large crowds arrive at once, so the goal is a line that keeps moving.",
      list: [
        "Use several officers and entrances",
        "Open check-in early",
        "Group guests by section if your venue allows",
      ],
    },
    {
      h: "Seminars",
      p: "Organizers usually need to know exactly who attended.",
      list: [
        "Import registrants ahead of time",
        "Scan at the door as people enter",
        "Export the list to prepare certificates",
      ],
    },
    {
      h: "Org activities",
      p: "Attendance often counts toward points, merits or reports.",
      list: [
        "Create a separate event for each activity",
        "Keep the exported files together",
        "Check names against your member list",
      ],
    },
    {
      h: "Workshops",
      p: "Smaller sessions often get people who did not sign up.",
      list: [
        "Add walk-ins on the spot",
        "Watch the count against your seats and materials",
        "Export afterwards to plan the next session",
      ],
    },
  ],
  more: "Choosing your setup",
  qa: [
    ["Small event", "One officer with one phone can handle the door."],
    ["Large event", "Add officers and give each one an entrance."],
    ["Repeat event", "Reuse your CSV file, after updating the names."],
  ],
};

export default function EventTypesPage() {
  return <InfoPage page={page} n="03" tag="Setup guide" accent="#22d3ee" />;
}
