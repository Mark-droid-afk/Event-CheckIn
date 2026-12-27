import LiveScreen from "@/features/live/LiveScreen";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LiveScreen id={id} />;
}
