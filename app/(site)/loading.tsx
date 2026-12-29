export default function Loading() {
  return (
    <div role="status" aria-label="Loading" style={{ display: "grid", gap: 16, padding: "48px 24px" }}>
      {[56, 24, 240].map((h) => (
        <div key={h} style={{ height: h, borderRadius: 16, background: "rgba(18,16,46,.08)" }} />
      ))}
    </div>
  );
}
