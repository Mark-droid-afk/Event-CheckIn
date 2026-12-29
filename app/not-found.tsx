import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ minHeight: "70vh", display: "grid", placeContent: "center", textAlign: "center", gap: 12 }}>
      <h1>Page not found</h1>
      <p>That link does not lead anywhere.</p>
      <Link href="/" className="btn dark">
        Go home
      </Link>
    </main>
  );
}
