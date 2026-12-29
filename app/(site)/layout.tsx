import Navbar from "@/features/nav/Navbar";
import Footer from "@/features/ui/Footer";
import RedirectIfSignedIn from "@/features/auth/RedirectIfSignedIn";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RedirectIfSignedIn except={["/ticket", "/verify"]} />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
