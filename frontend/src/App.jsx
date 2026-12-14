const Section = ({ title, children }) => (
  <section style={{ marginBottom: "var(--space-7)" }}>
    <p
      className="muted"
      style={{
        fontSize: "var(--text-xs)",
        letterSpacing: "0.12em",
        textTransform: "uppercase",
      }}
    >
      {title}
    </p>
    {children}
  </section>
);

export default function App() {
  return (
    <main className="container" style={{ padding: "var(--space-7) 0" }}>
      <Section title="Headline">
        <h1>
          Get paid by M-Pesa, with a receipt that looks like it came from a real
          business.
        </h1>
        <hr className="accent-rule" />
        <p className="muted" style={{ maxWidth: "36rem" }}>
          Send a payment link, your client pays from their phone, and a branded
          receipt reaches their inbox before they put the phone down.
        </p>
      </Section>

      <Section title="Buttons">
        <div
          style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}
        >
          <button className="btn btn-primary">Create link</button>
          <button className="btn btn-secondary">Copy link</button>
          <button className="btn btn-danger">Cancel link</button>
          <button className="btn btn-primary" disabled>
            Sending...
          </button>
        </div>
      </Section>

      <Section title="Status chips">
        <div
          style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}
        >
          <span className="chip chip-active">Active</span>
          <span className="chip chip-pending">Pending</span>
          <span className="chip chip-paid">Paid</span>
          <span className="chip">Expired</span>
          <span className="chip chip-danger">Failed</span>
        </div>
      </Section>

      <Section title="Pay page card (first draft)">
        <div
          className="card card-plain stack"
          style={{ maxWidth: "var(--form-width)" }}
        >
          <div>
            <p
              className="muted"
              style={{ margin: 0, fontSize: "var(--text-sm)" }}
            >
              Thuo Digital
            </p>
            <h2 style={{ margin: "var(--space-1) 0 0" }}>
              Logo design and brand kit
            </h2>
          </div>
          <div className="card">
            <p
              className="muted"
              style={{
                margin: 0,
                fontSize: "var(--text-xs)",
                letterSpacing: "0.1em",
              }}
            >
              AMOUNT DUE
            </p>
            <p
              className="amount"
              style={{ margin: 0, fontSize: "var(--text-3xl)" }}
            >
              KES 15,000
            </p>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="phone">
              M-Pesa phone number
            </label>
            <input
              className="input"
              id="phone"
              placeholder="0712 345 678"
              inputMode="tel"
            />
            <span className="hint">
              You will get a prompt on this phone to enter your PIN.
            </span>
          </div>
          <button className="btn btn-primary btn-block">Pay with M-Pesa</button>
        </div>
      </Section>

      <Section title="Form states and alerts">
        <div className="stack" style={{ maxWidth: "var(--form-width)" }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              className="input"
              id="email"
              defaultValue="not-an-email"
              aria-invalid="true"
            />
            <span className="field-error">Enter a valid email address</span>
          </div>
          <div className="alert alert-error">
            Could not reach M-Pesa, please try again.
          </div>
          <div className="alert alert-success">
            Payment received. Your receipt is on its way.
          </div>
        </div>
      </Section>
    </main>
  );
}
