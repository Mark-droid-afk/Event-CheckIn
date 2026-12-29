import InfoPage, { type InfoData } from "@/features/ui/InfoPage";

const page: InfoData = {
  title: "About us",
  intro: "GatePass is a student-built attendance system.",
  blocks: [
    {
      h: "Why we built it",
      p: "Paper sign-in sheets slow down the door and leave records that someone has to retype. GatePass replaces them with QR tickets.",
      list: ["Events can start on time", "Records stay accurate", "Reports are a CSV export away"],
    },
    {
      h: "What we care about",
      p: "Three things guide how GatePass works.",
      list: ["Speed at the door", "Accurate records", "Respect for attendee data"],
    },
    {
      h: "Who it is for",
      p: "School and organization events, from large assemblies to small workshops.",
      list: ["Officers who run the door", "Students who attend", "Admins who review attendance"],
    },
  ],
  more: "",
  qa: [],
};

export default function AboutPage() {
  return <InfoPage page={page} n="05" tag="Our story" accent="#ff6b6b" />;
}
