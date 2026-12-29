import Link from "next/link";
import Icon from "@/features/ui/Icon";

export type InfoData = {
  title: string;
  intro: string;
  blocks: { h: string; p: string; list: string[] }[];
  more: string;
  qa: string[][];
};

export default function InfoPage({ page, n, tag, accent }: { page: InfoData; n: string; tag: string; accent: string }) {
  return (
    <div className="info" style={{ ["--acc" as string]: accent }}>
      <header className="bleed ihead">
        <div className="ihead-clip" aria-hidden="true">
          <span>{n}</span>
        </div>
        <div className="inner">
          <span className="itag">{tag}</span>
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
        </div>
      </header>

      {page.blocks.length > 0 && (
        <div className="stubs">
          {page.blocks.map((b, i) => (
            <section key={b.h} className="stub" style={{ ["--i" as string]: i }}>
              <div className="stub-no" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </div>
              <div className="stub-body">
                <h2>{b.h}</h2>
                <p>{b.p}</p>
              </div>
              <ul className="stub-list">
                {b.list.map((x) => (
                  <li key={x}>
                    <span className="ick">
                      <Icon name="check" size={14} />
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {(page.more || page.qa.length > 0) && (
        <section className="iqa">
          {page.more && <h2 className="h2">{page.more}</h2>}
          <div className="iqa-list">
            {page.qa.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <section className="bleed cta">
        <div className="inner cta-row">
          <h2>Run your next event</h2>
          <Link href="/login" className="btn dark">
            Get started
          </Link>
        </div>
      </section>
    </div>
  );
}
