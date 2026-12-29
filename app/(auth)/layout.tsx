import RedirectIfSignedIn from "@/features/auth/RedirectIfSignedIn";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RedirectIfSignedIn except={["/reset-password"]} />
      <main>{children}</main>
    </>
  );
}
