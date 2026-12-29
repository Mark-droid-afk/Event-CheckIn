import Link from "next/link";
import PageHead from "./PageHead";

export default function AdminOnly({ title }: { title: string }) {
  return (
    <>
      <PageHead title={title} eyebrow="Restricted" />
      <p className="ap-empty">
        Only admins can open this page. <Link href="/dashboard">Back to overview</Link>
      </p>
    </>
  );
}
