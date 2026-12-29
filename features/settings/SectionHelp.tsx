import { useCurrentProfile } from "@/features/auth/ProfileContext";

const TIPS: Record<string, string[]> = {
  profile: [
    "Your nickname is used in the dashboard greeting.",
    "Your organization shows under your name.",
    "Only an admin can change your role.",
  ],
  appearance: [
    "Dark mode is easier on the eyes at night events.",
    "Compact spacing fits more rows on small screens.",
    "Colors are checked so text stays readable.",
  ],
  scanner: [
    "Turn sound on so you can scan without looking.",
    "Use the test buttons before the doors open.",
    "Keyboard: I time in, O time out, C camera, M type a code.",
  ],
  organization: [
    "These details appear on every Excel, PDF and CSV file.",
    "Names you enter here are printed above the signature lines.",
    "The logo is the one in public/logo.png.",
  ],
  security: [
    "Use a password you do not use anywhere else.",
    "You are signed out after 15 to 30 minutes of no activity.",
    "Always sign out on a shared computer.",
  ],
};

export default function SectionHelp({ section }: { section: string }) {
  const me = useCurrentProfile();
  return (
    <aside className="ap-panel ap-help">
      <h2>Good to know</h2>
      <ul className="ap-list">
        {TIPS[section].map((tip) => (
          <li key={tip}>
            <div>{tip}</div>
          </li>
        ))}
      </ul>
      <dl className="ap-facts">
        <div>
          <dt>Signed in as</dt>
          <dd>{me.email}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{me.role}</dd>
        </div>
      </dl>
    </aside>
  );
}
