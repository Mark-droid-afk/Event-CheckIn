/** The line shown under each page title. */
const PAGES: Record<string, string> = {
  "/dashboard": "A quick look at your events, attendance and everything waiting for you.",
  "/dashboard/events": "Create events, open one to scan people in, and compare check-ins.",
  "/dashboard/calendar": "Every event and blocked day in one place.",
  "/dashboard/reports": "Compare attendance across past events and sections.",
  "/dashboard/clearance": "Each person's attendance, fines and payments for the semester.",
  "/dashboard/insights": "Trends, forecasts and who needs a follow-up, worked out from your records.",
  "/dashboard/assistant": "Ask questions about events and attendance in your own words.",
  "/member/assistant": "Ask about events, your attendance, places and announcements.",
  "/dashboard/requests": "Review the event ideas sent in by members, then approve or decline them.",
  "/dashboard/excuses": "Read and answer letters from members who cannot attend.",
  "/dashboard/members": "Students with an account, their attendance and the member list.",
  "/dashboard/announcements": "Post news that your members will see.",
  "/dashboard/places": "Manage the venues where events happen and block unavailable days.",
  "/dashboard/equipment": "Keep track of what you own, who borrowed it and when it is due.",
  "/dashboard/feedback": "Review what people send and choose what appears on the home page.",
  "/dashboard/officers": "Approve accounts and choose who can use GatePass.",
  "/dashboard/activity": "A record of the last 500 actions and who made them.",
  "/dashboard/settings": "Change your profile, appearance, scanner and security options.",
  "/dashboard/scan": "Choose today's event and start checking people in.",
  "/member": "See what is coming up, which places are free and the latest news.",
  "/member/events": "Browse the events open to members and register for them.",
  "/member/tickets": "Show the QR code at the entrance to check in.",
  "/member/qr": "One code that works for every event you joined.",
  "/member/checkin": "Check yourself in with the code posted at the venue.",
  "/member/requests": "Suggest an event, pick a place and follow the answer.",
  "/member/places": "See where events can be held.",
  "/member/gallery": "Photos from past events.",
  "/member/announcements": "News from your officers.",
  "/member/history": "Your attendance record, points and certificates.",
  "/member/excuses": "Tell the officers when you cannot attend.",
  "/member/settings": "Change your profile, appearance and security options.",
};

export const describe = (path: string) =>
  PAGES[path] ??
  (path.startsWith("/dashboard/events/") ? "Scan people in, manage attendees and see how this event went." : "");
