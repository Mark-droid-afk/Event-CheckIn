import EventWorkspace from "@/features/events/EventWorkspace";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventWorkspace id={id} />;
}
