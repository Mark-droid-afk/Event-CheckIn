import InfoPage, { type InfoData } from "@/features/ui/InfoPage";

const page: InfoData = {
  title: "FAQ",
  intro: "Answers for guests, officers and admins.",
  blocks: [],
  more: "",
  qa: [
    ["Do guests need an app?", "No. Their ticket is a web page with a QR code."],
    ["Do I need a special scanner?", "No. A phone or laptop camera can scan the tickets."],
    ["Can I import my guest list?", "Yes. Upload a CSV with name and section columns."],
    ["Can two officers scan at once?", "Yes. The count refreshes every few seconds."],
    ["Who can see the attendee list?", "Only signed-in officers that have been approved."],
    ["What if a guest is not on the list?", "Add them as a walk-in and check them in right away."],
    ["How do I get the records?", "Export them as a CSV file, which opens in any spreadsheet app."],
    ["The camera will not start. What now?", "Allow camera access in your browser settings, then reload the page."],
  ],
};

export default function FaqPage() {
  return <InfoPage page={page} n="04" tag="Quick answers" accent="#c8f169" />;
}
