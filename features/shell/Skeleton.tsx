/** Loading placeholders. They copy the real layout so the page does not jump when data arrives. */
type Size = number | string;

const Skel = ({ h = 20, w, className = "" }: { h?: Size; w?: Size; className?: string }) => (
  <span className={`ap-skel ${className}`} style={{ height: h, width: w }} aria-hidden="true" />
);

function HeadSkel() {
  return (
    <div className="ap-head">
      <div className="ap-stack">
        <Skel h={14} w={150} />
        <Skel h={50} w={300} />
      </div>
    </div>
  );
}
function StatsSkel({ n = 3 }: { n?: number }) {
  return (
    <div className="ap-stats">
      {Array.from({ length: n }, (_, i) => (
        <div className="ap-skel-panel" key={i}>
          <Skel h={52} w={90} />
          <Skel h={14} w="60%" />
        </div>
      ))}
    </div>
  );
}
function PanelSkel({ span = "", h = 220 }: { span?: string; h?: number }) {
  return (
    <div className={`ap-skel-panel ${span}`}>
      <Skel h={24} w="45%" />
      <Skel h={h} />
    </div>
  );
}
export function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <HeadSkel />
      <StatsSkel />
      <div className="ap-grid">
        <PanelSkel span="ap-span-8" />
        <PanelSkel span="ap-span-4" />
      </div>
      <div className="ap-grid">
        <PanelSkel span="ap-span-5" h={140} />
        <PanelSkel span="ap-span-4" h={140} />
        <PanelSkel span="ap-span-3" h={140} />
      </div>
    </div>
  );
}
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <HeadSkel />
      <div className="ap-skel-panel">
        {Array.from({ length: rows }, (_, i) => (
          <Skel key={i} h={58} />
        ))}
      </div>
    </div>
  );
}
export function ShellSkeleton() {
  return (
    <div className="ap-root" role="status" aria-label="Loading">
      <aside className="ap-side">
        <div className="ap-stack">
          <Skel h={36} w={150} />
          {Array.from({ length: 7 }, (_, i) => (
            <Skel key={i} h={36} />
          ))}
        </div>
      </aside>
      <div className="ap-main">
        <div className="ap-topbar">
          <Skel h={40} w={40} />
          <Skel h={40} w="min(420px,60%)" />
        </div>
        <div className="ap-content">
          <OverviewSkeleton />
        </div>
      </div>
    </div>
  );
}
