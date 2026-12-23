import LoginGate from "@/features/auth/LoginGate";
import EventList from "@/features/events/EventList";
export default function Events() { return <LoginGate><EventList /></LoginGate>; }