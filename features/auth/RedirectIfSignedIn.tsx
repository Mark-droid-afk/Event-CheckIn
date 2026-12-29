"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "./useSession";

/** Signed-in people belong in the dashboard, so public and login pages send them there. */
export default function RedirectIfSignedIn({ except = [] }: { except?: string[] }) {
  const session = useSession();
  const path = usePathname();
  const router = useRouter();
  const skip = except.some((p) => path === p || path.startsWith(`${p}/`));

  useEffect(() => {
    if (session && !skip) router.replace("/dashboard");
  }, [session, skip, router]);
  return null;
}
