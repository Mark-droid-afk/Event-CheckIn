import Link from "next/link";
import Icon from "@/features/ui/Icon";
import Reveal from "@/features/ui/Reveal";
import FeedbackWall from "./FeedbackWall";
export default function FeedbackSection() {
  return (
    <>
      <Reveal className="fb-head">
        <p className="eyebrow">Kind words</p>
        <h2 className="h2">What people say</h2>
        <p className="fb-sub">Messages from the officers, students and advisers who use GatePass.</p>
      </Reveal>
      <Reveal>
        <FeedbackWall />
      </Reveal>
      <Reveal className="fb-cta">
        <p>Used GatePass at your event?</p>
        <Link href="/feedback" className="btn dark">
          Share your feedback <Icon name="arrow" size={18} />
        </Link>
      </Reveal>
    </>
  );
}
