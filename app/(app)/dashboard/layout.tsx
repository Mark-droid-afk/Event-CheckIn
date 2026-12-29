// @ts-ignore: Next.js processes global CSS imports.
import "./dashboard.css";
import AppGate from "@/features/auth/AppGate";
import AppShell from "@/features/shell/AppShell";

export const metadata = { title: "Dashboard | GatePass" };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppGate>
      <AppShell>{children}</AppShell>
    </AppGate>
  );
}
