export default function App() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeContent: "center",
        gap: "var(--sp-3)",
        padding: "var(--sp-5)",
        textAlign: "center",
      }}
    >
      <span className="label">Control room</span>
      <h1 style={{ fontSize: "var(--fs-3xl)" }}>Termlink</h1>
      <p style={{ color: "var(--ink-muted)" }}>Share code drops to any terminal.</p>
      <p className="mono" style={{ fontSize: "var(--fs-xs)", color: "var(--ink-muted)" }}>
        v0.0.0
      </p>
    </main>
  );
}
