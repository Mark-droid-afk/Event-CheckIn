import Brand from "@/features/ui/Brand";
import Icon from "@/features/ui/Icon";
import AuthLink from "./AuthLink";

const Home = () => (
  <p className="auth-home">
    <AuthLink href="/" exit="fade">
      ← Back to homepage
    </AuthLink>
  </p>
);
type Props = { title: string; subtitle: string; side?: "left" | "right" | "center"; children: React.ReactNode };
export default function AuthShell({ title, subtitle, side = "right", children }: Props) {
  if (side === "center") {
    return (
      <div className="auth center">
        <div className="center-wrap">
          <Brand />
          <div className="auth-card">
            <span className="lock">
              <Icon name="lock" size={28} />
            </span>
            <h1>{title}</h1>
            <p className="sub">{subtitle}</p>
            {children}
            <Home />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={`auth ${side === "left" ? "panel-left" : ""}`}>
      <section className="auth-art">
        <Brand />
        <blockquote>Check in guests in seconds, not minutes.</blockquote>
        <p>Scan · Check in · Enjoy</p>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="sub">{subtitle}</p>
          {children}
          <Home />
        </div>
      </section>
    </div>
  );
}
