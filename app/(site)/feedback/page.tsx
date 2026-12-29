import Link from "next/link";
import FeedbackForm from "@/features/feedback/FeedbackForm";
export const metadata = { title: "Feedback | GatePass" };
export default function FeedbackPage() {
  return (
    <>
      <section className="bleed page-head">
        <div className="inner enter">
          <h1>Feedback</h1>
          <p>Tell us how GatePass worked for your event.</p>
        </div>
      </section>
      <section className="block">
        <div className="fb-band">
          <div className="fb-band-text">
            <h3>Your words help us improve</h3>
            <ol className="fb-steps">
              <li>Send your message and rating.</li>
              <li>An officer reads it.</li>
              <li>Approved messages join the wall on the home page.</li>
            </ol>
            <p>
              <Link href="/#feedback">See what others say</Link>
            </p>
          </div>
          <FeedbackForm />
        </div>
      </section>
    </>
  );
}
