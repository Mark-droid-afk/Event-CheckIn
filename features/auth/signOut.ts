import { db } from "@/lib/supabase";

/** Covers the screen with the color wipe, signs out behind it, then shows the login page. */
export function signOutWithWipe() {
  window.dispatchEvent(
    new CustomEvent("wipe-go", {
      detail: { href: "/login", dir: "down", before: () => db.auth.signOut() },
    }),
  );
}
