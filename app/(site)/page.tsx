import Link from "next/link";
import Image from "next/image";
import Icon from "@/features/ui/Icon";
import Reveal from "@/features/ui/Reveal";
import Splash from "@/features/ui/Splash";
import FeedbackSection from "@/features/feedback/FeedbackSection";

const why = [
  ["scan", "Fast scanning", "Scan from any phone or laptop camera. No special hardware."],
  ["ticket", "Personal QR tickets", "Every guest gets their own ticket page with a unique code."],
  ["chart", "Live headcount", "Watch arrivals update while the event is running."],
  ["lock", "Officer-only access", "Only approved officers can see the attendee list."],
  ["users", "Walk-ins welcome", "Add late guests on the spot and check them in."],
  ["csv", "CSV in, CSV out", "Import your guest list and export attendance in one click."],
];
const steps = [
  ["01", "Create", "Add your event and import the guest list."],
  ["02", "Share", "Each person gets a personal QR ticket."],
  ["03", "Scan", "Check people in at the door."],
  ["04", "Export", "Download the attendance as a CSV file."],
];
const day = [
  ["Before the doors open", "Import the guest list, share the tickets and have officers sign in on their phones."],
  ["While people arrive", "Scan each ticket, add walk-ins to the list and keep an eye on the live count."],
  ["After the event", "Export the CSV and send it to your adviser or add it to your report."],
];
const compare = [
  ["Checking in", "Sign your name and wait your turn", "Show your QR ticket"],
  ["Headcount", "Counted by hand afterwards", "Updates during the event"],
  ["Walk-ins", "Squeezed into the margins", "Added to the same list"],
  ["Reports", "Retyped into a spreadsheet", "Exported as a CSV"],
];
const uses = [
  ["Assemblies", "Hundreds of students, one fast line."],
  ["Seminars", "Know exactly who showed up."],
  ["Org activities", "Attendance for points, merits and reports."],
  ["Workshops", "Handle walk-ins without the paperwork."],
];
const roles = [
  ["Officers", "Scan guests, add walk-ins and watch the live count."],
  ["Students", "Get a ticket and show it at the door."],
  ["Admins", "Review attendance and export the records."],
];
const faqs = [
  ["Do guests need an app?", "No. Their ticket is a web page with a QR code."],
  ["Can I import my guest list?", "Yes. Upload a CSV with name and section columns."],
  ["Can two officers scan at once?", "Yes. The count refreshes every few seconds."],
  ["Who can see the attendee list?", "Only signed-in officers that have been approved."],
  ["What if a guest is not on the list?", "Add them as a walk-in and check them in right away."],
  ["How do I get the attendance records?", "Export them as a CSV file, which opens in any spreadsheet app."],
];

export default function Home() {
  return (
    <>
      <Splash />
      <section className="bleed hero">
        <div className="inner">
          <div className="outline" aria-hidden="true">
            Admit
          </div>
          <div className="hero-row">
            <div className="hero-copy">
              <h1 className="rise">
                The door is <span>the dashboard</span>
              </h1>
              <p className="rise" style={{ animationDelay: ".15s" }}>
                QR check-in for school and organization events. Register, scan, count and export.
              </p>
              <div className="actions rise" style={{ animationDelay: ".3s" }}>
                <Link href="/login" className="btn">
                  Get started <Icon name="arrow" size={18} />
                </Link>
                <Link href="/#features" className="btn ghost">
                  See features
                </Link>
              </div>
            </div>
            <div className="pass float">
              <div className="pass-top">
                <b>General Assembly</b>
                <span>ADMIT ONE</span>
              </div>
              <div className="cam">
                <div className="frame" />
                <Image src="/logo.png" alt="" width={96} height={96} className="cam-logo" />
                <div className="scanline" />
              </div>
              <div className="pass-bottom">
                <div>
                  <span className="big">86</span> in (demo)
                </div>
                <b className="ok">
                  <Icon name="check" size={20} /> Admitted
                </b>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bleed show">
        <div className="inner">
          <figure className="show-photo">
            <figcaption>
              <h2>Less lining up, more showing up</h2>
              <p>One scan at the door and your guest is on the list.</p>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="bleed strip">
        <div className="inner strip-row">
          <span>QR tickets</span>
          <span>Live count</span>
          <span>CSV in, CSV out</span>
          <span>Any device</span>
        </div>
      </section>

      <section id="features" className="block">
        <Reveal>
          <h2 className="h2">Why choose us</h2>
        </Reveal>
        <div className="cards">
          {why.map(([i, t, d], n) => (
            <Reveal key={t} delay={n * 0.08} className="card-wrap">
              <article className="fcard">
                <span className="ico">
                  <Icon name={i} />
                </span>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bleed dark">
        <div className="inner block">
          <Reveal>
            <h2 className="h2">From sign-up to report</h2>
          </Reveal>
          <div className="cards">
            {steps.map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 0.1} className="card-wrap">
                <article className="step">
                  <b>{n}</b>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="block">
        <Reveal>
          <h2 className="h2">Your event day</h2>
        </Reveal>
        <ol className="day">
          {day.map(([t, d]) => (
            <li key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="block">
        <Reveal>
          <h2 className="h2">Paper vs GatePass</h2>
        </Reveal>
        <div className="table-wrap">
          <table className="versus">
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Paper sheet</th>
                <th scope="col">GatePass</th>
              </tr>
            </thead>
            <tbody>
              {compare.map(([t, a, b]) => (
                <tr key={t}>
                  <th scope="row">{t}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="block">
        <Reveal>
          <h2 className="h2">Made for every event</h2>
        </Reveal>
        <div className="cards">
          {uses.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.08} className="card-wrap">
              <article className="use">
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="block">
        <Reveal>
          <h2 className="h2">Built for three people</h2>
        </Reveal>
        <div className="cards">
          {roles.map(([t, d], i) => (
            <Reveal key={t} delay={i * 0.1} className="card-wrap">
              <article className={`role r${i}`}>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bleed about">
        <div className="inner about-row">
          <Reveal className="about-text">
            <h2 className="h2">About us</h2>
            <p>
              GatePass is a student-built attendance system. It replaces paper sign-in sheets with QR tickets so
              organizers can start on time and keep accurate records.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="about-box">
            <h3>What we care about</h3>
            <p>Speed at the door</p>
            <p>Accurate records</p>
            <p>Respect for attendee data</p>
          </Reveal>
        </div>
      </section>

      <section id="feedback" className="block">
        <FeedbackSection />
      </section>

      <section className="block faq">
        <Reveal>
          <h2 className="h2">Questions</h2>
        </Reveal>
        {faqs.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <section className="bleed cta">
        <div className="inner cta-row">
          <h2>Run your next event</h2>
          <Link href="/login" className="btn dark">
            Get started <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
