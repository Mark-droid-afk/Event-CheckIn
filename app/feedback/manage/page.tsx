import LoginGate from "@/features/auth/LoginGate";
import FeedbackAdmin from "@/features/feedback/FeedbackAdmin";
export default function FeedbackPage() { return <LoginGate><FeedbackAdmin /></LoginGate>; }