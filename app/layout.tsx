import Wipe from "@/features/ui/Wipe";
import RegisterWorker from "@/features/ui/RegisterWorker";
// @ts-ignore: Next.js processes global CSS imports.
import "./globals.css";

export const metadata = {
  title: "GatePass",
  description: "GatePass: scan, check in, enjoy. QR attendance for school and organization events.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Anton&family=Outfit:wght@400;600&display=swap"
        />
      </head>
      <body>
        <Wipe />
        <RegisterWorker />
        {children}
      </body>
    </html>
  );
}
