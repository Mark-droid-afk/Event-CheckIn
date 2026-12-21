import Link from "next/link";
import "./globals.css";
export const metadata = { title: "Event Check-in" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><header><Link href="/">Event Check-in</Link></header><main>{children}</main></body></html>;
}
