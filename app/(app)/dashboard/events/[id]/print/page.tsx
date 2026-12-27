import PrintSheet from "@/features/print/PrintSheet";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PrintSheet id={id} />;
}
