import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import "../styles/landing.css";

const LINKEDIN_URL = "https://www.linkedin.com/in/samsonthuo";
const GITHUB_URL = "https://github.com/thuodev/mpesa-paylink";

const STEPS = [
  {
    title: "Create a link",
    text: "Say what it is for and how much. Add your client's name and email if you want their receipt sent automatically.",
  },
  {
    title: "Share it",
    text: "Send it on WhatsApp in one tap. There is no app to download and no account for your client.",
  },
  {
    title: "Get paid",
    text: "Your client enters their M-Pesa number and approves the prompt on their phone. You see the payment the moment it lands.",
  },
];

const FEATURES = [
  {
    title: "A link for every payment",
    text: "Each payment gets its own short link, with an optional expiry. Cancel it whenever you like.",
  },
  {
    title: "M-Pesa on their own phone",
    text: "Clients approve a prompt with their M-Pesa PIN. Nothing to install and nothing to sign up for.",
  },
  {
    title: "Receipts that write themselves",
    text: "A branded PDF receipt is emailed as soon as a payment is confirmed, and stays downloadable.",
  },
  {
    title: "A page that updates itself",
    text: 'Clients watch their payment confirm in real time. No refreshing, no "did it go through?".',
  },
  {
    title: "Works like an app",
    text: "Add it to your phone's home screen and run your payments from a bottom tab bar, one-handed.",
  },
  {
    title: "Safe by design",
    text: "A payment is only marked paid when Safaricom confirms it. Links cannot be guessed, and abuse is rate limited.",
  },
];

const FAQ = [
  {
    q: "Is real money moving?",
    a: "Not yet. Paylink runs on Safaricom's sandbox, which behaves like M-Pesa without moving real money. Going live needs Safaricom's approval and a paybill or till for each business.",
  },
  {
    q: "Does my client need an account or an app?",
    a: "No. They open your link, enter the number they use for M-Pesa, and approve the prompt on their phone.",
  },
  {
    q: "What if the payment fails or they cancel?",
    a: "The page tells them plainly and lets them try again. The link stays active until it is paid, expires, or you cancel it.",
  },
  {
    q: "Can you build this into my own website or app?",
    a: "Yes. Paylink was built to show what I can do with M-Pesa, and I take on integration work. Message me on LinkedIn.",
  },
];

// A real screenshot of the client's pay screen, inside a phone frame
function PhonePreview() {
  return (
    <div className="phone">
      <img
        className="phone-shot"
        src="/screens/pay-page.png"
        width="390"
        height="640"
        alt="The Paylink payment page on a phone: business name, amount due, a phone number field and a Pay with M-Pesa button"
      />
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const startTo = user ? "/dashboard" : "/register";
  const startLabel = user ? "Open your dashboard" : "Create a payment link";

  return (
    <>
      <header className="container landing-header">
        <Link to="/" className="wordmark">
          Paylink
        </Link>
        <nav className="landing-nav" aria-label="Main">
          {user ? (
            <Link to="/dashboard" className="btn btn-secondary btn-sm">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Log in
              </Link>
              <Link to="/register" className="btn btn-secondary btn-sm">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="container hero">
          <div>
            <p className="eyebrow">M-Pesa payment links</p>
            <h1>Get paid by M-Pesa with a link.</h1>
            <hr className="accent-rule" />
            <p className="hero-lead">
              Send a payment link on WhatsApp. Your client pays from their
              phone, and a branded receipt reaches their inbox before they put
              the phone down.
            </p>
            <div className="hero-actions">
              <Link to={startTo} className="btn btn-primary btn-lg">
                {startLabel}
              </Link>
              <a href="#how" className="btn btn-text btn-lg">
                See how it works <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="hero-note">
              Runs on Safaricom's sandbox, so you can try it without any real
              money moving.
            </p>
          </div>
          <PhonePreview />
        </section>

        <section id="how" className="section">
          <div className="container">
            <div className="section-head">
              <h2>How it works</h2>
              <p className="muted">
                Three steps, and no integration code to write.
              </p>
            </div>
            <ol className="steps">
              {STEPS.map((step, index) => (
                <li key={step.title} className="step">
                  <span className="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Built for freelancers and small businesses</h2>
              <p className="muted">
                Everything you need to collect a payment and prove you were
                paid.
              </p>
            </div>
            <div className="features">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="card feature">
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="section">
          <div className="container">
            <div className="section-head">
              <h2>Questions</h2>
            </div>
            <div className="faq">
              {FAQ.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-band">
              <h2>Need M-Pesa payments in your own website or app?</h2>
              <p>
                Paylink is one example of what I build. If you want STK push,
                receipts and a dashboard inside your own product, let's talk.
              </p>
              <div className="hero-actions">
                <a
                  className="btn btn-primary btn-lg"
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  Message me on LinkedIn
                </a>
                <a
                  className="btn btn-text btn-lg"
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                >
                  View the code
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="container landing-footer">
        <span>
          © {new Date().getFullYear()} Paylink. Built by Samson Thuo. Payments
          by Safaricom M-Pesa.
        </span>
        <span className="footer-links">
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </span>
      </footer>
    </>
  );
}
