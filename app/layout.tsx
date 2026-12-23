import Navbar from "@/features/nav/Navbar";
import Footer from "@/features/ui/Footer";
import Wipe from "@/features/ui/Wipe";
// @ts-ignore: Next.js processes global CSS imports.
import "./globals.css";
export const metadata = { title: "GatePass", description: "GatePass: scan, check in, enjoy. QR attendance for school and organization events." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Wipe /><Navbar /><main>{children}</main><Footer /></body></html>;
}