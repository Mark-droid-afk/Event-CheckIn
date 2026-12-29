"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main style={{ minHeight: "70vh", display: "grid", placeContent: "center", textAlign: "center", gap: 12 }}>
      <h1>Something went wrong</h1>
      <p>Check your connection and try again.</p>
      <button className="btn dark" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
